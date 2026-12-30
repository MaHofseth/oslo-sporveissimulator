import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Loose } from '../src/car/loose';
import { IDLE, type Ground } from '../src/car/physics';
import { Walls } from '../src/car/walls';
import { treeShapes } from '../src/world/materials';
import { Mesher } from '../src/world/mesh';
import { Knock, MANY } from '../src/world/knock';
import { Flight, formOf } from '../src/world/knock/flight';
import { keeps, needs, sized, WEIGHTS, What } from '../src/world/knock/table';
import { Notes, type Square } from '../src/world/knock/things';
import { dice } from '../src/world/damage/shell';
import { Lamps } from '../src/shade/lamps';
import { streetLamps } from '../src/world/streetlamps';

const KMH = 1 / 3.6, SL18 = 43_000, VAN = 2500;
/** A square with trees at `trees` (x, z, size) and masts at `masts` (x, z), all drawn as in the town: one mesh for the masts, and the trees once near and once far. */
function town(trees: number[][], masts: number[][] = [], bushes: number[][] = []) {
  const X = 500, Z = -500, m = new Mesher(X, Z), notes = new Notes(); m.box(X + 1, 0, Z + 1, 1, 0, 1, 1, 1, [9, 9, 9]);
  for (const [x, z] of masts) { const end = notes.begin(m); m.post(x, -0.3, z, 0.11, 6.9, [120, 120, 120]); m.box(x, 5.95, z, 1, 0, 3, 0.07, 0.07, [120, 120, 120]); end(What.mast, x, 0, z, 6.6); }
  m.box(X + 3, 0, Z + 1, 1, 0, 1, 1, 1, [9, 9, 9]);
  const p = m.part()!, g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p.pos, 3)).setIndex(new THREE.BufferAttribute(p.idx!, 1)), mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  const shape = new THREE.CylinderGeometry(2.3, 2.3, 6, 8).translate(0, 5, 0), all = [...trees, ...bushes], wood = (list: number[][]) => { const o = new THREE.InstancedMesh(shape, new THREE.MeshBasicMaterial(), Math.max(1, list.length)); o.count = list.length; list.forEach(([x, z, s], i) => o.setMatrixAt(i, new THREE.Matrix4().makeScale(s, s, s).setPosition(x - X, -0.1, z - Z))); return o; };
  const near = wood(all), far = wood([[X + 90, Z + 90, 1], ...trees]);
  const square = (): Square => ({ key: '1_-1', x: X, z: Z, woods: all.length ? [{ mesh: near, kind: 'wild', tall: trees.length, far, from: 1 }] : [], rows: [{ rows: Float32Array.from(notes.rows), shapes: [{ mesh, geometry: g }] }] });
  let now = square(); const walls = new Walls(); all.forEach(([x, z]) => walls.addPost(near, x, z, 0, 3));
  const knock = new Knock({ squares: () => [now], square: () => now }, () => 0); knock.walls = () => walls;
  return { knock, near, far, mesh, walls, again: () => { now = square(); return now; } };
}
const flat: Ground = { height: () => 0, touch: () => undefined };
/** A tram that comes along the x axis from the left at `v`, with its nose at x = `nose`. */
function drive(t: ReturnType<typeof town>, v: number, seconds: number, nose = 590, z = -400) {
  const ground = t.knock.solid(flat), l = new Loose(ground, (back) => ({ x: nose - back, y: 0, z, dx: 1, dz: 0 }), v); l.landed();
  const view = () => ({ body: Array.from({ length: 23 }, (_, i) => l.pose(1.2 + i * 1.5)), ahead: [], dx: l.pose(0).dx, dz: l.pose(0).dz, v: l.v }), eye = new THREE.Vector3(nose, 2, z);
  for (let s = 0; s < seconds; s += 1 / 30) { l.v = t.knock.plough(view(), 1 / 30, SL18); l.step(1 / 30, { ...IDLE, gas: 0 }); t.knock.update(eye, 1 / 30, () => [view()]); }
  return l;
}

describe('what gives in', () => {
  it('stands at a crawl and breaks at speed, and a van needs more than a tram', () => {
    const tree = WEIGHTS[What.tree], mast = WEIGHTS[What.mast];
    for (const w of [tree, mast, WEIGHTS[What.lamp]]) { expect(needs(w, SL18)).toBeGreaterThanOrEqual(15 * KMH); expect(needs(w, SL18)).toBeLessThanOrEqual(20 * KMH); }
    expect(needs(tree, VAN)).toBeGreaterThan(40 * KMH); expect(needs(WEIGHTS[What.sign], SL18)).toBeLessThan(12 * KMH); expect(needs(WEIGHTS[What.bush], SL18)).toBeLessThan(8 * KMH);
  });
  it('costs a little speed, more for a big tree than for a sign, and never turns the tram round', () => {
    for (const v of [6, 14, 28]) {
      const lost = (w: typeof WEIGHTS[What.tree]) => v - keeps(w, SL18, v), tree = WEIGHTS[What.tree];
      expect(lost(sized(tree, 2.4))).toBeGreaterThan(lost(tree)); expect(lost(tree)).toBeGreaterThan(lost(WEIGHTS[What.mast])); expect(lost(WEIGHTS[What.mast])).toBeGreaterThan(lost(WEIGHTS[What.sign])); expect(lost(WEIGHTS[What.sign])).toBeGreaterThan(0); expect(lost(sized(tree, 2.4))).toBeLessThan(v * 0.3);
      expect(keeps(tree, SL18, -v)).toBeCloseTo(-keeps(tree, SL18, v), 9);
    }
    expect(keeps(WEIGHTS[What.tree], VAN, 3)).toBe(0);
  });
});

describe('the flight', () => {
  const pole = () => { const g = new THREE.CylinderGeometry(0.11, 0.11, 6.9, 6).translate(0, 3.45, 0); return formOf(g.attributes.position.array); }, shapes = treeShapes(), crown = (kind: 'wild' | 'leaf' | 'spruce') => formOf(shapes[kind].attributes.position.array, undefined, 0.18);
  const fly = (f: Flight, ground = (_x: number, _z: number): number | undefined => 0) => { let high = 0, t = 0; for (; t < 20 && !f.rests; t += 1 / 60) { f.step(1 / 60, { ground, trams: [] }); high = Math.max(high, f.p.y); } return { high, t }; };
  it('goes up and ahead, comes down and lies on the ground, neither through it nor over it', () => {
    for (const [form, kg] of [[pole(), 350], [crown('wild'), 900], [crown('leaf'), 2000], [crown('spruce'), 1200]] as const) for (const v of [6, 14, 28]) for (const slope of [0, 0.12]) for (let seed = 1; seed <= 12; seed++) {
      const f = new Flight(form, { x: 0, y: 0, z: 0 }, new THREE.Quaternion()), up = f.p.y, ground = (x: number) => x * slope; f.strike(v, 0, 0, kg, 0.3, dice(seed / 13)); const { high, t } = fly(f, ground);
      expect(f.rests).toBe(true); expect(t).toBeLessThan(13); expect(high).toBeGreaterThan(up); expect(f.p.x).toBeGreaterThan(v * 0.5);
      const ends = form.ends.map((e) => e.clone().applyQuaternion(f.q).add(f.p)), low = Math.min(...ends.map((e) => e.y - ground(e.x))); expect(low).toBeGreaterThan(-0.12); expect(low).toBeLessThan(0.12);
      expect(f.p.y - ground(f.p.x)).toBeLessThan(form.half.y * 0.8); // it does not stand
    }
  });
  it('by something slow it is pushed over ahead, and does not fall back on that', () => {
    for (let seed = 1; seed <= 12; seed++) { const f = new Flight(crown('leaf'), { x: 0, y: 0, z: 0 }, new THREE.Quaternion()); f.strike(5.5, 0, 0, 900, 0, dice(seed / 13)); fly(f); expect(new THREE.Vector3(0, 1, 0).applyQuaternion(f.q).x).toBeGreaterThan(0.4); }
  });
  it('throws light things further than heavy ones, and fast ones further than slow ones', () => {
    const far = (v: number, kg: number) => { const f = new Flight(pole(), { x: 0, y: 0, z: 0 }, new THREE.Quaternion()); f.strike(v, 0, 0, kg, 0, () => 0.5); fly(f); return f.p.x; };
    expect(far(14, 25)).toBeGreaterThan(far(14, 1500)); expect(far(25, 350)).toBeGreaterThan(far(10, 350) * 1.5);
  });
  it('turns about its middle: the foot goes ahead of the top', () => {
    const f = new Flight(pole(), { x: 0, y: 0, z: 0 }, new THREE.Quaternion()); f.strike(14, 0, 0, 350, 0, () => 0.5); for (let i = 0; i < 12; i++) f.step(1 / 60, { ground: () => 0, trams: [] });
    const at = (y: number) => new THREE.Vector3(0, y, 0).applyQuaternion(f.q).add(f.p).x; expect(at(-3)).toBeGreaterThan(at(3) + 0.5);
  });
});

describe('a tram among trees and masts', () => {
  it('goes through them when it is fast: they are gone from both meshes and from the walls, and it has lost a little speed', () => {
    const t = town([[600, -400, 1], [620, -399.4, 1.2], [600, -390, 1]], [[640, -400.5]]), pos = t.mesh.geometry.attributes.position, was = [...pos.array], l = drive(t, 16, 5);
    expect(t.knock.count).toBe(3); expect(l.v).toBeGreaterThan(5); expect(l.v).toBeLessThan(16); expect(l.pose(0).x).toBeGreaterThan(645);
    const m = new THREE.Matrix4(), size = (o: THREE.InstancedMesh, i: number) => { o.getMatrixAt(i, m); return m.getMaxScaleOnAxis(); }; expect([0, 1, 2].map((i) => size(t.near, i) > 0)).toEqual([false, false, true]); expect([0, 1, 2, 3].map((i) => size(t.far, i) > 0)).toEqual([true, false, false, true]);
    expect(t.walls.touch(600, -400, 0.5, 0, 2)).toBeUndefined(); expect(t.walls.touch(600, -390, 0.5, 0, 2)).toBeDefined();
    const now = [...pos.array], boxes = [...Array(72).keys()]; expect(boxes.map((i) => now[i])).toEqual(boxes.map((i) => was[i])); expect(now.slice(-72)).toEqual(was.slice(-72)); // its neighbours in the mesh are whole
    const own = new THREE.Box3(); for (let i = 24; i < pos.count - 24; i++) own.expandByPoint(new THREE.Vector3().fromBufferAttribute(pos, i)); expect(own.getSize(new THREE.Vector3()).length()).toBe(0);
    t.knock.clear(); expect(t.knock.count).toBe(0); expect(t.knock.flights.length).toBe(0); expect([...pos.array]).toEqual(was); expect([0, 1, 2].every((i) => size(t.near, i) > 0) && [0, 1, 2, 3].every((i) => size(t.far, i) > 0)).toBe(true); expect(t.walls.has(t.near)).toBe(false); // to be taken in anew
  });
  it('stops at them when it is slow, and brushes a bush aside even then', () => {
    for (const what of ['tree', 'mast']) { const t = what === 'tree' ? town([[600, -400, 1]]) : town([], [[600, -400]]), l = drive(t, 3.6, 5); expect(t.knock.count, what).toBe(0); expect(l.pose(0).x).toBeLessThan(600); }
    const b = town([], [], [[594, -400, 0.5]]); drive(b, 3.6, 3); expect(b.knock.count).toBe(1);
  });
  it('leaves alone what stands beside its way', () => { const t = town([[600, -397, 1]], [[600, -402.7]]); drive(t, 16, 3); expect(t.knock.count).toBe(0); });
  it('ends up with all of it lying still, none of it in the way of the tram', () => {
    const t = town([[600, -400, 1], [612, -400.8, 1], [625, -399.2, 1.3]], [[606, -400]]), l = drive(t, 20, 14); expect(t.knock.count).toBe(4); expect(t.knock.moving).toBe(0);
    for (const f of t.knock.flights) { expect(f.over).toBeGreaterThan(-0.12); for (const e of f.form.spine) { const p = e.clone().applyQuaternion(f.q).add(f.p), nose = l.pose(0); if (p.x < nose.x && p.x > nose.x - 33 && p.y < 3) expect(Math.abs(p.z - l.pose(nose.x - p.x).z)).toBeGreaterThan(1.1); } }
  });
  it('keeps no more of them than their number', () => {
    const t = town(Array.from({ length: MANY.all + 20 }, (_, i) => [560 + (i % 10) * 6, -440 + Math.floor(i / 10) * 6, 1])), eye = new THREE.Vector3(600, 2, -400);
    for (const o of [...t.knock.around(590, -415, 60)]) { t.knock.knock(o, { x: 10, y: 0, z: 0 }); for (let i = 0; i < 40; i++) t.knock.update(eye, 1 / 20, () => []); }
    expect(t.knock.count).toBe(MANY.all + 20); expect(t.knock.flights.length).toBeLessThanOrEqual(MANY.all + 1);
  });
  it('they are down again when their square comes back', () => { const t = town([[600, -400, 1]]); drive(t, 16, 2); t.near.setMatrixAt(0, new THREE.Matrix4().setPosition(100, 0, 100)); t.again(); for (let i = 0; i < 12; i++) t.knock.update(new THREE.Vector3(600, 2, -400), 1 / 60, () => []); const m = new THREE.Matrix4(); t.near.getMatrixAt(0, m); expect(m.getMaxScaleOnAxis()).toBe(0); expect(t.knock.count).toBe(1); });
});

describe('knocked over by somebody else', () => {
  it('takes what stands nearest to a place, if the push is strong enough', () => {
    const t = town([[600, -400, 1]], [[604, -400]]); expect(t.knock.knock({ x: 603.5, y: 1, z: -400 }, { x: 2, y: 0, z: 0 })).toBeUndefined(); expect(t.knock.knock({ x: 603.5, y: 1, z: -400 }, { x: 15, y: 0, z: 0 })?.what).toBe(What.mast); expect(t.knock.count).toBe(1); expect(t.knock.knock({ x: 603.5, y: 1, z: -400 }, { x: 15, y: 0, z: 0 })).toBeUndefined();
  });
  it('is thrown away from a blast', () => {
    const t = town([[600, -400, 1], [600, -390, 1], [600, -360, 1]]), hit = t.knock.blast({ x: 600, y: 1, z: -395 }, 8, 22); expect(hit.length).toBe(2);
    for (const f of t.knock.flights) expect(Math.sign(f.v.z)).toBe(Math.sign(f.p.z + 395));
  });
});

describe('lamp posts', () => {
  it('that are down neither shine nor stand there', () => {
    const lamps = new Lamps(), rows = streetLamps([{ p: [0, 0, 300, 0], w: 8, t: 'r' }] as Parameters<typeof streetLamps>[0], { x: 0, z: -100, size: 400 }, { road: (_x, z, by = 0) => Math.abs(z) < 4 + by, building: () => false, height: () => 0, rails: () => 99, platform: () => 99, town: () => true }); lamps.set('a', rows);
    const all = [...lamps.posts(150, 0, 60)]; expect(all.length).toBeGreaterThan(2); for (const p of all) { expect(p.y).toBeCloseTo(0, 5); expect(Math.abs(p.z)).toBeGreaterThan(4); }
    const count = () => { const r = () => ({ data: new Float32Array(1e4), count: 0, wide: 10, next() { return this.count++ * 10; } }), to = { pools: r(), glows: r(), posts: r(), hung: r() }; lamps.gather(150, 0, 200, 200, 200, to as never); return [to.posts.count, to.glows.count, to.pools.count]; }, was = count();
    lamps.out(all[0].x, all[0].z, true); expect(count()).toEqual(was.map((n) => n - 1)); lamps.out(all[0].x, all[0].z, false); expect(count()).toEqual(was);
  });
});
