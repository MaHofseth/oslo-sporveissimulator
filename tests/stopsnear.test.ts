import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Stops } from '../src/world/stops';
import * as platforms from '../src/world/stops/build';
import { Turns } from '../src/world/turns';
import { hasMap, loadMap } from './sim-shared';

/** Stops are put up before one can see them, and are then the same as if all had been there from the start. */
describe.skipIf(!hasMap)('stops one comes near', () => {
  const seen = (s: Stops) => [...s.squares(x, z, 1e6)].filter((q) => Math.hypot(q.x - x, q.z - z) < 960).map((q) => q.key);
  const shapes = (s: Stops, x: number, z: number, r: number) => [...s.squares(x, z, r)].map((q) => ({ key: q.key, sizes: q.rows[0].shapes.map((m) => m && [m.geometry.attributes.position.count, m.geometry.index!.count]) }));
  /** All within sight is there, and what is there is as it should be. */
  const same = (s: Stops) => { expect(seen(s)).toEqual(seen(whole)); const all = new Map(shapes(whole, x, z, 1e6).map((q) => [q.key, q])); for (const q of shapes(s, x, z, 1e6)) expect(q).toEqual(all.get(q.key)); };
  /** As often as it takes: they build a little at a time. */
  const settle = (s: Stops, at: THREE.Vector3) => { for (let n = -1; n !== up(s);) { n = up(s); for (let i = 0; i < 40; i++) s.nearby.update(at); } };
  const up = (s: Stops) => shapes(s, 0, 0, 1e6).length;
  let whole: Stops, x = 0, z = 0; const net = hasMap ? loadMap().data : undefined!;
  beforeAll(() => {
    const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => pen), set: () => true }); vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) });
    whole = new Stops(net); const p = whole.platforms.find((q) => q.site.name === 'Stortinget' || q.site.name.startsWith('Majorstuen'))!.runs.flat()[0]; x = p.x; z = p.z;
  });
  afterAll(() => { vi.unstubAllGlobals(); });

  it('are there within sight, and none far away', async () => {
    const stops = await Stops.soon(net), camera = new THREE.Vector3(x, 0, z);
    expect(shapes(stops, x, z, 1e6)).toEqual([]);
    settle(stops, camera);
    same(stops); expect(seen(stops).length).toBeGreaterThan(3);
    expect(shapes(stops, x, z, 1e6).length).toBeLessThan(shapes(whole, x, z, 1e6).length / 2);
  });
  it('show nobody on a platform that is not up yet, and everything once it is', async () => {
    const stops = await Stops.soon(net), camera = new THREE.Vector3(x, 0, z), shown = () => stops.group.children.filter((g) => g.visible && g.children.length > 1).length, look = () => stops.update(camera, () => 5, undefined, 0.1);
    const alone = () => stops.group.children.some((g) => g instanceof THREE.Group && g.visible && g.children.length === 1);
    look(); expect(shown()).toBe(0); expect(alone()).toBe(false);
    settle(stops, camera); look(); expect(shown()).toBeGreaterThan(3); expect(alone()).toBe(false);
  });
  it('take turns with the special places while something near by is missing, and no longer', async () => {
    const stops = await Stops.soon(net), turns = new Turns([stops.nearby]), camera = new THREE.Vector3(x, 0, z), go = () => turns.take(4, (a) => a.update(camera));
    go(); expect(turns.busy).toBe(true);
    let n = 1; for (; turns.busy && n < 2000; n++) go();
    expect(turns.busy).toBe(false); expect(n).toBeGreaterThan(3); same(stops);
  });
  it('come in pieces, never more than one platform in the same', async () => {
    const stops = await Stops.soon(net), built = vi.spyOn(platforms, 'buildPlatform'); let most = 0, all = 0;
    for (const b of (stops as unknown as { blocks: { rest?: Generator }[] }).blocks) for (let on = true; on;) { built.mockClear(); on = !b.rest!.next().done; most = Math.max(most, built.mock.calls.length); all += built.mock.calls.length; }
    expect(most).toBe(1); expect(all).toBe(stops.platforms.filter((p) => !p.site.own).length);
  });
});
