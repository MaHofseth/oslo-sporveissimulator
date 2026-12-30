import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Loose } from '../src/car/loose';
import { IDLE, type Ground } from '../src/car/physics';
import { Walls } from '../src/car/walls';
import { KERBS } from '../src/car/ground';
import { treeShapes } from '../src/world/materials';
import { hedges } from '../src/world/gardens';
import { Mesher } from '../src/world/mesh';
import { Knock, MANY } from '../src/world/knock';
import { Flight, formOf } from '../src/world/knock/flight';
import { keeps, needs, sized, WEIGHTS, What } from '../src/world/knock/table';
import { Notes, ROW, type Square } from '../src/world/knock/things';
import type { NetworkData } from '../src/map';
import { Atlas } from '../src/world/stops/atlas';
import { buildPlatform, fenced } from '../src/world/stops/build';
import { Builder, Faces } from '../src/world/stops/geometry';
import { layout } from '../src/world/stops/layout';
import { Stops } from '../src/world/stops';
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
    const t = town([[600, -400, 1], [612, -400.8, 1], [625, -399.2, 1.3]], [[606, -400]]), l = drive(t, 20, 14); expect(t.knock.count).toBe(4); for (let s = 0; s < 12 && t.knock.moving; s += 1 / 30) t.knock.update(new THREE.Vector3(620, 2, -400), 1 / 30, () => []); /* one hit late lies later, at the latest after 11 s (END in flight.ts) */ expect(t.knock.moving).toBe(0);
    for (const f of t.knock.flights) { expect(f.over).toBeGreaterThan(-0.12); for (const e of f.form.spine) { const p = e.clone().applyQuaternion(f.q).add(f.p), nose = l.pose(0); if (p.x < nose.x && p.x > nose.x - 33 && p.y < 3) expect(Math.hypot(p.z - l.pose(nose.x - p.x).z, Math.max(0, 1.2 - (nose.x - p.x)))).toBeGreaterThan(1.1); /* the front is round, about a place 1.2 m behind the nose */ } }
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

describe('fences and hedges', () => {
  const round = { height: () => 0, street: () => false, house: () => false, rails: () => 99, platform: () => 99 };
  /** One across the way of the tram, 60 m long, at x = 600: `k` as in gardens.ts. */
  function across(k: 1 | 2 | 3 | 4 | undefined, height = (_x: number, _z: number) => 0, off = 0) {
    const notes = new Notes(), part = hedges([{ p: [600, -430 + off, 600, -370 + off], h: 1.2, k }], 500, -500, 200, { ...round, height }, notes)!;
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(part.pos, 3)).setIndex(new THREE.BufferAttribute(part.idx!, 1)), mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
    const square: Square = { key: '1_-1', x: 500, z: -500, woods: [], rows: [{ rows: Float32Array.from(notes.rows), shapes: [{ mesh, geometry: g }], walls: true }] }, walls = new Walls(), take = () => walls.addShape(mesh, part.pos, part.idx, new THREE.Matrix4().makeTranslation(500, 0, -500).elements); take();
    const knock = new Knock({ squares: () => [square], square: () => square }, () => 0); knock.walls = () => walls;
    const ground: Ground = { height: () => 0, touch: (x, z, r, low, high) => walls.touch(x, z, r, low, high) };
    const go = (v: number, seconds = 2, slant = 0) => { const dx = Math.cos(slant), dz = Math.sin(slant), l = new Loose(knock.solid(ground), (back) => ({ x: 600 - dx * (6 + back), y: 0, z: -400 - dz * (6 + back), dx, dz }), v); l.landed(); const view = () => ({ body: Array.from({ length: 23 }, (_, i) => l.pose(1.2 + i * 1.5)), ahead: [], dx: l.pose(0).dx, dz: l.pose(0).dz, v: l.v });
      for (let s = 0; s < seconds; s += 1 / 30) { l.v = knock.plough(view(), 1 / 30, SL18); l.step(1 / 30, { ...IDLE, gas: 1 }); knock.update(new THREE.Vector3(600, 2, -400), 1 / 30, () => [view()]); } return l; };
    return { knock, walls, take, go, pos: part.pos, notes, mesh };
  }
  it('give in at a run: only the pieces in the way go, and the way is open', () => {
    for (const k of [undefined, 2, 3, 4] as const) {
      const t = across(k), was = t.pos.slice(), shut = (z: number) => !!t.walls.touch(600, z, 1, 0.4, 2); expect(shut(-400)).toBe(true); const l = t.go(5); // 18 km/h
      expect(l.pose(0).x).toBeGreaterThan(603); expect(t.knock.count).toBeGreaterThanOrEqual(1); expect(t.knock.count).toBeLessThanOrEqual(4); expect(shut(-400)).toBe(false); expect(shut(-407)).toBe(true);
      t.walls.remove(t.mesh); t.take(); expect(shut(-400)).toBe(false); // also for walls that are taken in anew
      t.knock.clear(); expect([...t.pos]).toEqual([...was]); expect(t.walls.has(t.mesh)).toBe(false); t.take(); expect(shut(-400)).toBe(true);
    }
  });
  it('give in at a slant too, however the pieces lie; only a slow tram that slides along one is held at last', () => {
    for (const k of [undefined, 3, 4] as const) for (const v of [3.4, 6, 12, 25]) for (let slant = -1.1; slant < 1.15; slant += 0.2) { if (v < 4 && Math.abs(slant) > 0.5) continue; const t = across(k, () => 0, 1 + (slant * 7) % 1), l = t.go(v, 14 / v + 1, slant); expect(l.pose(0).x, `${k} at ${v} m/s, ${slant.toFixed(1)}`).toBeGreaterThan(602); }
  });
  it('need no more than 10 to 12 km/h', () => { for (const w of [What.fence, What.hedge]) { expect(needs(WEIGHTS[w], SL18)).toBeGreaterThan(8 * KMH); expect(needs(WEIGHTS[w], SL18)).toBeLessThan(12 * KMH); } });
  it('hold where they are of stone, or where the land falls away behind them, as on a quay', () => {
    expect(across(1).notes.rows).toEqual([]); expect(across(4, (x) => (x > 601 ? -3 : 0)).notes.rows).toEqual([]); expect(across(undefined, (x) => (x > 601 ? -3 : 0)).notes.rows.length).toBeGreaterThan(0);
    const t = across(1), l = t.go(4, 3); expect(l.pose(0).x).toBeLessThan(600.5); expect(t.knock.count).toBe(0);
  });
  it('leave no hole to look into where a hedge is torn, and nothing hanging where more of it goes', () => {
    const t = across(undefined), panes = () => t.knock.group.children.filter((o) => (o as THREE.Mesh).geometry?.index?.count === 24).length, at = (z: number) => t.knock.knock({ x: 600, y: 0, z }, { x: 9, y: 0, z: 0 });
    expect(at(-401.2)).toBeDefined(); expect(panes()).toBe(2); expect(at(-398.8)).toBeDefined(); expect(panes()).toBe(2); expect(at(-428.8)).toBeDefined(); expect(panes()).toBe(3); t.knock.clear(); expect(panes()).toBe(0);
  });
});

describe('what stands at stops', () => {
  const net = JSON.parse(readFileSync('public/map/network.json', 'utf8')) as NetworkData, list = layout(net), at = (kind: string, look = (_p: (typeof list)[number]): boolean => true) => list.find((p) => !p.site.own && !p.twin && look(p) && p.items.some((i) => i.kind === kind && !i.plan && !i.style))!;
  /** One platform drawn as src/world/stops.ts does it. */
  function drawn(p: (typeof list)[number]) {
    const o: [number, number, number] = [Math.round(p.items[0].x), Math.round(p.items[0].y), Math.round(p.items[0].z)], atlas = new Atlas(), area = { solid: new Builder(o), glass: new Builder(o), faces: new Faces(o, atlas), notes: new Notes() }; buildPlatform(p, area, atlas);
    const mesh = (g: THREE.BufferGeometry) => ({ mesh: new THREE.Mesh(g, new THREE.MeshBasicMaterial()), geometry: g }), shapes: [ReturnType<typeof mesh>, ReturnType<typeof mesh>, ReturnType<typeof mesh>] = [mesh(area.solid.geometry()), mesh(area.glass.geometry()), mesh(area.faces.geometry())];
    const square: Square = { key: 'stop 0', x: o[0], y: o[1], z: o[2], woods: [], rows: [{ rows: Float32Array.from(area.notes.rows), shapes }] }, knock = new Knock({ squares: () => [square], square: () => square }, () => o[1]), walls = new Walls(); knock.walls = () => walls;
    return { knock, walls, shapes, all: [...knock.around(o[0], o[2], 120)], rows: area.notes.rows, o };
  }
  it('is noted with the corners it is drawn with, all of them by its own place', () => {
    const seen = new Set<What>();
    for (const p of [at('shelter'), at('shelter', (q) => !!q.design), at('column', (q) => !q.ways), at('bin'), at('pole'), at('advert'), at('display'), at('bench'), at('name'), list.find((q) => fenced(q) && !q.twin)!]) {
      const { rows, shapes, o } = drawn(p); expect(rows.length % ROW).toBe(0); expect(rows.length).toBeGreaterThan(0);
      for (let i = 0; i < rows.length; i += ROW) {
        seen.add(rows[i]); const [, x, y, z, high, ex, ez] = rows.slice(i, i + 7); let n = 0;
        shapes.forEach(({ geometry: { attributes: { position: a }, index } }, k) => { const [v0, v1, i0, i1] = rows.slice(i + 7 + k * 4, i + 11 + k * 4);
          for (let v = v0; v < v1; v++, n++) { expect(Math.hypot(a.getX(v) + o[0] - x, a.getZ(v) + o[2] - z)).toBeLessThan(Math.hypot(ex, ez) + 9); expect(a.getY(v) + o[1] - y).toBeGreaterThan(-0.3); expect(a.getY(v) + o[1] - y).toBeLessThan(high + 1.6); }
          for (let j = i0; j < i1; j++) { expect(index!.getX(j)).toBeGreaterThanOrEqual(v0); expect(index!.getX(j)).toBeLessThan(v1); } });
        expect(n).toBeGreaterThan(3);
      }
    }
    for (const w of [What.shelter, What.board, What.bin, What.sign, What.bench, What.fence]) expect(seen.has(w)).toBe(true);
  });
  it('is found from beside it, however far it stands from the middle of its block of stops', () => {
    const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? (_x: number, _y: number, w = 1, h = 1) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => pen), set: () => true }); vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) });
    const stops = new Stops(net), all = [...stops.squares(0, 0, 1e6)]; vi.unstubAllGlobals(); expect(all.length).toBeGreaterThan(50);
    for (const s of all) { expect(stops.square(s.key)).toBe(s); const { rows } = s.rows[0]; for (let i = 0; i < rows.length; i += ROW) expect([...stops.squares(rows[i + 1], rows[i + 3], 3)].includes(s)).toBe(true); }
  });
  it('flies with its glass and its pictures, opens the way for people, and is back at a new drive', () => {
    const t = drawn(at('shelter')), shelter = t.all.find((o) => o.what === What.shelter)!, was = t.shapes.map((s) => (s.geometry.attributes.position.array as Float32Array).slice()), l = Math.hypot(shelter.ex, shelter.ez);
    t.walls.add(KERBS + 'shelter', shelter.x - shelter.ex, shelter.z - shelter.ez, shelter.x + shelter.ex, shelter.z + shelter.ez, shelter.y, shelter.y + 2.2); t.walls.add(KERBS, shelter.x - shelter.ex, shelter.z - shelter.ez, shelter.x + shelter.ex, shelter.z + shelter.ez, shelter.y - 0.3, shelter.y + 0.2);
    const way = [-shelter.ez / l, shelter.ex / l], push = (v: number) => t.knock.knock(shelter, { x: way[0] * v, y: 0, z: way[1] * v }), shut = () => !!t.walls.touch(shelter.x, shelter.z, 0.3, shelter.y + 0.5, shelter.y + 1.8);
    expect(t.knock.touch(shelter.x, shelter.z, 1.3, shelter.y, shelter.y + 2)).toBeDefined(); expect(push(4)).toBeUndefined(); expect(shut()).toBe(true);
    expect(push(12)).toBe(shelter); expect(shut()).toBe(false); expect(!!t.walls.touch(shelter.x, shelter.z, 0.3, shelter.y - 0.1, shelter.y + 0.1)).toBe(true); expect(t.knock.group.children.filter((o) => o.children.length > 1).length).toBe(1);
    t.knock.clear(); expect(shut()).toBe(true); t.shapes.forEach((s, k) => expect([...(s.geometry.attributes.position.array as Float32Array)]).toEqual([...was[k]]));
  });
});
