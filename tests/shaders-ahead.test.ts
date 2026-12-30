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
    here.position.x = 3000; there.position.x = 5000; here.visible = there.visible = false; town.add(here, there); scene.add(town, tram); ahead.places = [town]; ahead.eye = () => eye;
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

  it('do not keep what was put together and thrown away while nobody looked, and still find what stayed', async () => {
    const { ahead, scene } = stage(), stay = thing(); let most = 0;
    scene.add(stay);
    const spy = vi.spyOn(Array.prototype, 'push').mockImplementation(function (this: unknown[], ...all) { for (const o of all) this[this.length] = o; if ((all[0] as THREE.Object3D)?.name === 'litter') most = Math.max(most, this.length); return this.length; });
    try { for (let i = 0; i < 30_000; i++) { const o = new THREE.Object3D(); o.name = 'litter'; new THREE.Group().add(o); } } finally { spy.mockRestore(); }
    expect(most).toBeGreaterThan(3000); expect(most).toBeLessThan(5000);
    ahead.look(); expect(stay.layers.mask).toBe(0); await pass(ahead, 0); expect(stay.layers.mask).toBe(5);
  });
});
