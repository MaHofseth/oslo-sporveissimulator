/** Things stay out of the picture until their shaders and pictures are ready (src/ahead.ts), and must come back into it whatever happens. */
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Ahead } from '../src/ahead';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

function stage(compileAsync: () => Promise<unknown> = async () => {}) {
  const known = new WeakMap<object, object>(), sent: THREE.Texture[] = [], scene = new THREE.Scene();
  const properties = { get: (o: object) => { let p = known.get(o); if (!p) known.set(o, p = {}); return p; } };
  const renderer = { compileAsync: vi.fn(compileAsync), properties, initTexture: (t: THREE.Texture) => { sent.push(t); (properties.get(t) as { __version: number }).__version = t.version; } };
  const ahead = new Ahead(renderer as unknown as THREE.WebGLRenderer, scene, new THREE.PerspectiveCamera()); ahead.look();
  return { ahead, scene, renderer, sent };
}
const thing = (o: THREE.MeshStandardMaterialParameters = {}): THREE.Mesh => { const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial(o)); m.layers.mask = 5; return m; };
const pass = async (ahead: Ahead, ms: number): Promise<void> => { await vi.advanceTimersByTimeAsync(ms); ahead.look(); };

describe('shaders made ahead', () => {
  it('hide a thing until its shader is there, and then show it in the layers it was in', async () => {
    let done = (): void => {}; const { ahead, scene } = stage(() => new Promise<void>((r) => { done = r; })), a = thing();
    scene.add(a); ahead.look(); expect(a.layers.mask).toBe(0);
    await pass(ahead, 100); expect(a.layers.mask).toBe(0);
    done(); await pass(ahead, 0); expect(a.layers.mask).toBe(5);
    const same = new THREE.Mesh(a.geometry, a.material); scene.add(same); ahead.look(); expect(same.layers.mask).toBe(1); // its kind is known
  });

  it.each([
    ['fails', () => Promise.reject(new Error('lost'))], ['fails at once', () => { throw new Error('lost'); }], ['never comes', () => new Promise<void>(() => {})],
  ])('show it all the same when its shader %s', async (_, compile) => {
    const { ahead, scene } = stage(compile), a = thing(), b = thing();
    scene.add(a, b); ahead.look(); await pass(ahead, 1600); await pass(ahead, 1600);
    expect([a.layers.mask, b.layers.mask]).toEqual([5, 5]);
    const c = thing(); scene.add(c); const ready = ahead.ready(); await vi.advanceTimersByTimeAsync(1600); await ready; expect(c.layers.mask).toBe(5);
  });

  it('take up a thing put together outside the scene once that is put in', async () => {
    const { ahead, scene, renderer } = stage(), a = thing(), g = new THREE.Group();
    g.add(a); ahead.look(); expect(a.layers.mask).toBe(5); expect(renderer.compileAsync).not.toHaveBeenCalled();
    scene.add(g); ahead.look(); expect(a.layers.mask).toBe(0); expect(renderer.compileAsync).toHaveBeenCalledTimes(1);
    await pass(ahead, 0); expect(a.layers.mask).toBe(5);
  });

  it('go on with the next one when a picture cannot be sent, which would else stop every picture from there on', async () => {
    const picture = (): THREE.Texture => { const t = new THREE.Texture({ width: 8, height: 8 }); t.needsUpdate = true; return t; }, told = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { ahead, scene, renderer } = stage(), broken = picture(), a = thing({ map: broken }), b = thing({ map: picture() }), send = renderer.initTexture;
    renderer.initTexture = (t) => { if (t === broken) throw new Error('not a picture'); send(t); };
    scene.add(a, b); const ready = ahead.ready(); await vi.advanceTimersByTimeAsync(100); await ready;
    expect([a.layers.mask, b.layers.mask]).toEqual([0, 5]); expect(told).toHaveBeenCalledOnce(); told.mockRestore();
  });

  it('send its picture first, but none that has been let go of meanwhile', async () => {
    const picture = (width: number): THREE.Texture => { const t = new THREE.Texture({ width, height: width }); t.needsUpdate = true; return t; };
    const { ahead, scene, sent } = stage(), kept = picture(8), closed = picture(8), a = thing({ map: kept }), b = thing({ map: closed });
    scene.add(a, b); ahead.look(); (closed.image as { width: number }).width = 0;
    await pass(ahead, 0); await pass(ahead, 0);
    expect(sent).toEqual([kept]); expect([a.layers.mask, b.layers.mask]).toEqual([5, 5]);
  });

  it('have the pictures of a place only while one is near it or sees it, but those that others wear stay', async () => {
    const picture = (): THREE.Texture => { const t = new THREE.Texture({ width: 8, height: 8 }); t.needsUpdate = true; return t; }, { ahead, scene, sent, renderer } = stage(), town = new THREE.Group(), eye = { x: 0, y: 0, z: 0 };
    const own = picture(), both = picture(), common = picture(), dropped = vi.fn(), here = thing({ map: own, roughnessMap: both, metalnessMap: common }), there = thing({ map: both }), tram = thing({ map: common }), all = [here, there, tram];
    for (const t of [own, both, common]) t.addEventListener('dispose', () => { dropped(t); delete (renderer.properties.get(t) as { __version?: number }).__version; });
    here.position.x = 3000; there.position.x = 5000; here.visible = there.visible = false; town.add(here, there); scene.add(town, tram); ahead.places = [town]; ahead.eye = () => eye; ahead.room = 0;
    const go = async (x: number) => { eye.x = x; sent.length = 0; dropped.mockClear(); const r = ahead.ready(); await vi.advanceTimersByTimeAsync(50); await r; return all.map((o) => o.layers.mask); };
    expect(await go(0)).toEqual([0, 0, 5]); expect(sent).toEqual([common]);
    expect(await go(2000)).toEqual([5, 0, 5]); expect(new Set(sent)).toEqual(new Set([own, both])); expect(dropped).not.toHaveBeenCalled();
    expect(await go(4000)).toEqual([5, 5, 5]); expect(sent).toEqual([]);
    expect(await go(6000)).toEqual([0, 5, 5]); expect(dropped.mock.calls).toEqual([[own]]); // the other one is worn there as well, and the third by the tram
    expect(await go(9000)).toEqual([0, 0, 5]); expect(dropped.mock.calls).toEqual([[both]]);
    here.visible = true; expect(await go(9000)).toEqual([5, 0, 5]); expect(new Set(sent)).toEqual(new Set([own, both])); // whoever sees it from there sees all of it
    here.visible = false; expect(await go(9000)).toEqual([0, 0, 5]);
    const bare = thing(); bare.position.x = 9000; town.add(bare); await go(9000); expect(bare.layers.mask).toBe(5); // it wears nothing at all
    ahead.blind = () => true; here.visible = true; expect(await go(9000)).toEqual([0, 0, 5]); // behind the menu nobody does
    ahead.eye = () => undefined; expect(await go(0)).toEqual([5, 5, 5]);
  });

  describe('on a computer', () => {
    /** Six places 3 km apart along a line, each with a picture of its own of 1.33 MB, and somebody who can be put down anywhere. */
    function line() {
      const { ahead, scene, sent, renderer } = stage(), town = new THREE.Group(), eye = { x: 0, y: 0, z: 0 }, rested: number[] = [];
      const all = [0, 1, 2, 3, 4, 5].map((i) => {
        const t = new THREE.Texture({ width: 500, height: 500 }); t.needsUpdate = true; t.addEventListener('dispose', () => { rested.push(i); delete (renderer.properties.get(t) as { __version?: number }).__version; });
        const o = thing({ map: t }); o.position.x = i * 3000; o.updateMatrixWorld(); o.visible = false; town.add(o); return o;
      });
      ahead.places = [town]; ahead.eye = () => eye; scene.add(town);
      return { ahead, eye, sent, rested, seen: () => all.map((o) => (o.layers.mask ? 1 : 0)).join('') };
    }
    it('nothing rests at a start, however far away, nor as long as the places hold little', async () => {
      const { ahead, eye, rested, seen } = line(); ahead.look(); for (let i = 0; i < 30; i++) await pass(ahead, 16); expect(seen()).toBe('111111');
      for (eye.x = 0; eye.x < 15000; eye.x += 500) await pass(ahead, 1000); expect(rested).toEqual([]);
    });
    it('what is far away rests when they hold too much, but only until there is room again, and never what is near', async () => {
      const { ahead, rested, seen, eye } = line(); eye.x = 7500; ahead.look(); for (let i = 0; i < 30; i++) await pass(ahead, 16);
      ahead.room = 4.5e6; for (let i = 0; i < 30; i++) await pass(ahead, 16); expect(rested).toHaveLength(3); expect(seen().replaceAll('0', '')).toHaveLength(3);
      ahead.room = 1; for (let i = 0; i < 30; i++) await pass(ahead, 16); eye.x = 6000; for (let i = 0; i < 30; i++) await pass(ahead, 16); expect(seen()).toBe('001000');
    });
    it('a little in each picture, and it comes back as one gets near', async () => {
      const { ahead, rested, eye, seen } = line(); ahead.look(); for (let i = 0; i < 30; i++) await pass(ahead, 16);
      ahead.room = 1; ahead.load = 1.4e6; await pass(ahead, 16); expect(rested.length).toBeGreaterThan(0); expect(rested.length).toBeLessThan(3); for (let i = 0; i < 9; i++) await pass(ahead, 16); expect(seen()).toBe('100000');
      ahead.room = 4e6; eye.x = 3000; for (let i = 0; i < 9; i++) await pass(ahead, 16); expect(seen()).toBe('110000');
    });
    it('but nothing that would be felt when it comes back', async () => {
      const { ahead, scene, sent } = stage(), town = new THREE.Group(), big = new THREE.Texture({ width: 2048, height: 1536 }), small = new THREE.Texture({ width: 512, height: 512 }), [a, b] = [big, small].map((map) => { map.needsUpdate = true; const o = thing({ map }); o.position.x = 9000; o.visible = false; town.add(o); return o; });
      ahead.places = [town]; ahead.eye = () => ({ x: 0, y: 0, z: 0 }); scene.add(town); ahead.look(); for (let i = 0; i < 9; i++) await pass(ahead, 16); expect(sent).toHaveLength(2);
      ahead.room = 1; for (let i = 0; i < 9; i++) await pass(ahead, 16); expect([a.layers.mask, b.layers.mask]).toEqual([5, 0]);
    });
    it('nor anything that stands at no place, such as a tram, however much the places hold', async () => {
      const { ahead, scene } = stage(), town = new THREE.Group(), close = thing(), tram = thing(); town.add(close); ahead.places = [town]; ahead.eye = () => ({ x: 0, y: 0, z: 0 }); ahead.room = 1; scene.add(town);
      for (let i = 0; i < 3; i++) await pass(ahead, 16); tram.position.x = 9000; tram.visible = false; scene.add(tram); for (let i = 0; i < 5; i++) await pass(ahead, 16); expect(tram.layers.mask).toBe(5);
    });
    it('a stack of pictures goes in several, too', async () => {
      const { ahead, scene } = stage(), t = new THREE.DataArrayTexture(new Uint8Array(4), 512, 512, 24), added: number[] = []; t.generateMipmaps = true; t.needsUpdate = true; let n = 0; t.addLayerUpdate = () => { n++; };
      const town = new THREE.Group(), o = thing(); (o.material as THREE.MeshStandardMaterial).map = t as unknown as THREE.Texture; town.add(o); ahead.places = [town]; ahead.eye = () => ({ x: 0, y: 0, z: 0 }); scene.add(town); ahead.look();
      for (let i = 0; i < 12; i++) { n = 0; await pass(ahead, 16); added.push(n); } expect(Math.max(...added)).toBe(4); expect(added.reduce((x, y) => x + y)).toBe(24); expect(o.layers.mask).toBe(5);
    });
    it('no more is sent in one picture than a few megabytes', async () => {
      const { ahead, sent } = line(); ahead.load = 2e6; ahead.look(); const each: number[] = []; let was = 0; for (let i = 0; i < 12; i++) { await pass(ahead, 16); each.push(sent.length - was); was = sent.length; }
      expect(Math.max(...each)).toBe(2); expect(sent).toHaveLength(6);
    });
  });

  it('do not keep what was put together and thrown away while nobody looked, and still find what stayed', async () => {
    const { ahead, scene } = stage(), stay = thing(); let most = 0;
    scene.add(stay);
    const spy = vi.spyOn(Array.prototype, 'push').mockImplementation(function (this: unknown[], ...all) { for (const o of all) this[this.length] = o; if ((all[0] as THREE.Object3D)?.name === 'litter') most = Math.max(most, this.length); return this.length; });
    try { for (let i = 0; i < 30_000; i++) { const o = new THREE.Object3D(); o.name = 'litter'; new THREE.Group().add(o); } } finally { spy.mockRestore(); }
    expect(most).toBeGreaterThan(3000); expect(most).toBeLessThan(5000);
    ahead.look(); expect(stay.layers.mask).toBe(0); await pass(ahead, 0); expect(stay.layers.mask).toBe(5);
  });
});
