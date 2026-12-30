import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Aboard } from '../src/car/aboard';
import { canWalkTo, sitDown, towards } from '../src/car/passage';
import type { Ground } from '../src/car/physics';
import { Walker } from '../src/car/walker';
import { withMetro } from '../src/sim/metrolines';
import { Network } from '../src/sim/network';
import { Service } from '../src/sim/service';
import type { Pose } from '../src/sim/types';
import { Vehicle } from '../src/vehicle';
import { KINDS, MX6_KIND, type TramKind } from '../src/vehicle/kinds';

/** Walking from one cab to the other and driving on from there: Vehicle.turnAbout, Aboard.turnAbout and what main.ts does with them. */
const TWO: [string, TramKind, string][] = [['SL18', KINDS.sl18, '17'], ['SL95', KINDS.sl95, '17'], ['MX3000', KINDS.mx3000, '1'], ['MX3000 of six cars', MX6_KIND, '1']], OLD = KINDS.sl79;
const network = new Network(withMetro(JSON.parse(readFileSync('public/map/network.json', 'utf8')))), DT = 1 / 60;
const TRACKS: Record<string, (back: number) => Pose> = {
  straight: (b) => ({ x: 5, y: 2, z: b, dx: 0, dz: -1 }),
  bend: (b) => { const a = b / 60; return { x: 60 * Math.cos(a), y: 2, z: 60 * Math.sin(a), dx: Math.sin(a), dz: -Math.cos(a) }; },
  hill: (b) => ({ x: 5, y: 20 - b * 0.06, z: b, dx: 0, dz: -1 }),
};
const open: Ground = { height: (_x, z, y) => (y > 5 ? 19.98 - z * 0.06 : 1.98), touch: () => undefined }, go = { ahead: 1, side: 0, run: false };
const away = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

beforeAll(() => { const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'canvas' ? { width: 8, height: 8 } : () => pen), set: () => true }); vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) }); });
afterAll(() => vi.unstubAllGlobals());

/** Goes to a place by the shortest free way, as somebody would who knows the tram. */
function make(tram: Aboard, w: Walker, x: number, back: number): boolean {
  const step = 0.03, x0 = tram.x, b0 = tram.back, at = (i: number, j: number): [number, number] => [x0 + i * step, b0 + j * step], key = (i: number, j: number) => `${i} ${j}`, from = new Map([[key(0, 0), '']]), todo: [number, number][] = [[0, 0]];
  let end: string | undefined;
  for (let n = 0; n < todo.length && !end; n++) {
    const [i, j] = todo[n], here = at(i, j); if (Math.hypot(here[0] - x, here[1] - back) < step) end = key(i, j);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + a, j + b), next = at(i + a, j + b); if (!from.has(k) && room(tram, ...next) && doorway(tram, ...here, ...next)) { from.set(k, key(i, j)); todo.push([i + a, j + b]); } }
  }
  if (!end) return false;
  const way: [number, number][] = []; for (let k = end; k; k = from.get(k)!) way.unshift(at(...(k.split(' ').map(Number) as [number, number])));
  for (const [px, pb] of way) for (let n = 0; n < 40 && Math.hypot(tram.x - px, tram.back - pb) > 0.02; n++) { const { yaw } = tram.at(tram.x, tram.back), dx = px - tram.x, db = pb - tram.back, c = Math.cos(yaw), q = Math.sin(yaw); tram.walk(w, dx * c + db * q, db * c - dx * q, () => false); }
  return Math.hypot(tram.x - x, tram.back - back) < 0.1;
}
/** Free, or in the doorway of a cab that stands open. */
const room = (tram: Aboard, x: number, back: number) => { const { booth } = tram.plan; if (booth?.holds(x, back)) return booth.fits(x, back); return tram.free(x, back); };
/** In and out of a cab one can stand in only by its doorway. */
const doorway = ({ plan: { booth } }: Aboard, x: number, d: number, x1: number, d1: number) => !booth || booth.holds(x, d) === booth.holds(x1, d1) || booth.fits((x + x1) / 2, (d + d1) / 2);
/** As main.ts has it, before every step in the saloon. */
const turned = (tram: Aboard, v?: Vehicle): boolean => { if (!tram.past) return false; tram.turnAbout(); v?.turnAbout(); return true; };

describe('walking to the other cab', () => {
  for (const [name, kind] of TWO) for (const track of Object.keys(TRACKS)) it(`${name}: past the middle all is reckoned from there, and nobody moves: ${track}`, () => {
    const { plan } = kind, tram = new Aboard(plan), w = new Walker(open), fresh = new Aboard(plan); w.tram = tram;
    tram.stand(TRACKS[track], 1, 0); fresh.stand((b) => { const p = TRACKS[track](plan.length - b); return { ...p, dx: -p.dx, dz: -p.dz }; }, -1, 0); tram.inside = true;
    for (let back = plan.length / 2 - 5; back < plan.length / 2 + 5; back += 0.37) for (const x of [-0.8, -0.3, 0, 0.45, 0.9]) {
      tram.enter(w, x, back, 1); const was = tram.at(x, back), free = tram.free(x, back), { side } = tram;
      tram.turnAbout(); const now = tram.at(tram.x, tram.back);
      expect(away(was, now)).toBeLessThan(1e-9); expect(Math.abs(wrap(now.yaw - was.yaw))).toBeCloseTo(Math.PI, 9); expect(tram.free(tram.x, tram.back), `${x} ${back}`).toBe(free); expect(tram.side).toBe(-side);
      expect(away(now, fresh.at(tram.x, tram.back))).toBeLessThan(0.02); // as it would have been laid from there
      tram.turnAbout(); expect(away(tram.at(tram.x, tram.back), was)).toBeLessThan(1e-9);
    }
  });

  for (const [name, kind] of TWO) for (const track of Object.keys(TRACKS)) it(`${name}: from one seat to the other on foot, and back again: ${track}`, () => {
    const { plan } = kind, tram = new Aboard(plan), w = new Walker(open), six = !!plan.couplings; w.tram = tram; tram.leaf = 1; tram.stand(TRACKS[track], 1, 0);
    // There is no way through between two units: one gets in at the last door.
    if (six) tram.climb(w, { index: plan.doors.length - 1, side: 1, away: 0 }); else tram.rise(w);
    for (const trip of six ? [1] : [1, 2]) {
      let was = { x: w.x, y: w.y, z: w.z }, abouts = 0; if (plan.booth && trip === 1) expect(make(tram, w, ...plan.up)).toBe(true); was = { x: w.x, y: w.y, z: w.z };
      for (let t = 0; t < 150 && !(abouts && tram.back < 4); t += 0.05) {
        if (turned(tram)) abouts++;
        w.yaw = tram.at(tram.x, tram.back).yaw + (abouts ? 0 : Math.PI); w.step(0.05, go); expect(away(w, was)).toBeLessThan(0.2); was = { x: w.x, y: w.y, z: w.z };
      }
      expect(abouts, `${tram.x.toFixed(2)} ${tram.back.toFixed(2)}`).toBe(1); expect(tram.back).toBeLessThan(4.1);
      // And in, to where one sits down.
      const [x, d] = plan.booth ? plan.booth.stand : towards(plan, tram.back, 1); expect(make(tram, w, x, d), 'to the seat').toBe(true);
      w.yaw = tram.at(tram.x, tram.back).yaw; expect(tram.atCab(w)).toBe(true); if (plan.booth) expect(tram.inCab).toBe(true);
      expect(plan.booth ? tram.inCab : canWalkTo((a, b) => tram.free(a, b), { x: tram.x, d: tram.back }, towards(plan, tram.back, 1))).toBe(true);
      const course = sitDown(plan, { x: tram.x, d: tram.back, turn: 0, pitch: 0 }, 1), seat = course.at(course.seconds); expect([seat.x, seat.d]).toEqual([...plan.eye]);
    }
  });

  it('SL79: the desk at the back and the cab in front, whichever it was driven from', () => {
    const { plan } = OLD;
    for (const rear of [false, true]) {
      const tram = new Aboard(plan), w = new Walker(open); w.tram = tram; tram.stand(TRACKS.straight, 1, 0); tram.rise(w, rear); expect(tram.toRear(rear)).toBe(rear); expect(tram.past).toBe(false);
      const [x, d] = rear ? plan.up : plan.shunt!; expect(make(tram, w, x, d)).toBe(true); expect([tram.toRear(rear), tram.past]).toEqual([!rear, false]);
      w.yaw = tram.at(tram.x, tram.back).yaw + (rear ? 0 : Math.PI); expect(tram.atCab(w, !rear)).toBe(true); expect(tram.atCab(w, rear)).toBe(false);
    }
  });
  it('from outside it is the desk that was in use', () => { const tram = new Aboard(OLD.plan); expect([tram.toRear(true), tram.toRear(false), new Aboard().past]).toEqual([true, false, false]); });
});

/** One that roams along a line, with its vehicle. */
function out(kind: TramKind, line: string, v: number) {
  const s = new Service(network, { kind: 'line', line, dir: 0 }, 'clear', () => 0.5, kind.drive); if (s.tram.doorsOpen) s.toggleDoors();
  s.leaveLine(); s.tram.s += 170; s.path.advance(s.tram.s); s.tram.v = v; s.tram.doors = 0; s.tram.setNotch(-5);
  const vehicle = new Vehicle(s.path, kind); s.onTurned = () => { vehicle.turned = vehicle.rear !== vehicle.about; }; vehicle.fitOut(); vehicle.update(s.tram, 50, false, 0.02);
  return { s, vehicle };
}
const ends = ({ path, tram }: Service) => [path.pose(tram.s), path.pose(tram.s - tram.type.length)];
const eye = (v: Vehicle) => { v.group.updateMatrixWorld(true); const at = v.cab.localToWorld(new THREE.Vector3(0, 2.2, 0)), dir = v.cab.getWorldDirection(new THREE.Vector3()).negate(); return { at, dir }; };

describe('driving on from there', () => {
  for (const [name, kind, line] of TWO) for (const v of [0, 6]) it(`${name}: ${v ? 'it still rolls and brakes' : 'at a standstill'}: the cab is where one sat down, nothing jumps, and it drives the way one looks`, () => {
    const { s, vehicle } = out(kind, line, v), first = eye(vehicle), front = vehicle.front, lies = vehicle.lie, before = ends(s);
    vehicle.turnAbout(); vehicle.update(s.tram, 50, false, 0);
    const other = eye(vehicle); expect(away(other.at, first.at)).toBeGreaterThan(kind.plan.length - 6); expect(other.dir.dot(first.dir)).toBeLessThan(-0.3);
    // Its sections are where they were, the last one first, and what leads still does.
    vehicle.lie.forEach((l, i) => expect(away(l, lies[lies.length - 1 - i])).toBeLessThan(0.03)); expect(away(vehicle.front, front)).toBeLessThan(0.03); expect(vehicle.turned).toBe(true);
    ends(s).forEach((p, i) => expect(away(p, before[i])).toBe(0)); expect(s.tram.backing).toBe(false);
    // Down in the seat.
    expect(s.changeCab()).toBe(true); vehicle.settle(); vehicle.update(s.tram, 50, true, 0);
    const now = eye(vehicle); expect(away(now.at, other.at)).toBeLessThan(0.03); expect(now.dir.dot(other.dir)).toBeGreaterThan(0.999); expect(s.tram.backing).toBe(v > 0);
    for (let t = 0; s.tram.v && t < 20; t += DT) s.step(DT);
    expect([s.tram.v, s.tram.backing]).toEqual([0, false]); vehicle.update(s.tram, 50, true, 0); const from = eye(vehicle); expect(from.dir.dot(other.dir)).toBeGreaterThan(0.9);
    s.tram.emergency = false; s.tram.setNotch(4); for (let t = 0; t < 5; t += DT) s.step(DT); expect(s.tram.v).toBeGreaterThan(1); vehicle.update(s.tram, 50, true, 0);
    expect(eye(vehicle).at.sub(from.at).dot(from.dir)).toBeGreaterThan(1);
  });

  for (const [name, kind, line] of TWO) for (const open of [0, 1]) it(`${name}: not a shape of it moves as it is turned about, also where the two halves differ, with the door to the cab ${open ? 'open' : 'shut'}`, () => {
    const { s, vehicle } = out(kind, line, 0); vehicle.furnish(true); vehicle.openGate(open, true); vehicle.update(s.tram, 50, false, 0); vehicle.update(s.tram, 50, false, 0);
    const shape = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); const { min, max } = g.boundingBox!; return [g.getAttribute('position').count, ...min, ...max].map((n) => n.toFixed(2)).join(' '); };
    /** Every shape and the place it is drawn in, but for the desks, whose screens are not the same. */
    const all = () => { vehicle.group.updateMatrixWorld(true); const found: { id: string; /** So much of it: an open door is left out of the wall. */ n: number; e: number[] }[] = []; vehicle.group.traverseVisible((o) => {
      const m = o as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean }; if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh) return;
      for (let up: THREE.Object3D | null = o; up; up = up.parent) if (up === vehicle.cab || up.userData.flesh) return;
      found.push({ id: shape(m.geometry), n: m.geometry.index?.count ?? 0, e: [...m.matrixWorld.elements] });
    }); return found; };
    const was = all(); const twin = ({ id, n, e }: (typeof was)[number], others: typeof was) => others.some((o) => o.id === id && o.n === n && o.e.every((v, i) => Math.abs(v - e[i]) < 0.03));
    expect(was.length).toBeGreaterThan(kind.plan.sections.length * 4);
    vehicle.turnAbout(); vehicle.update(s.tram, 50, false, 0); const now = all();
    const apart = new Set([shape(kind.model().trim)]); // the shell of the cab in front hangs in the cab
    for (const [from, to] of [[was, now], [now, was]]) expect(from.filter((o) => !apart.has(o.id) && !twin(o, to)).map((o) => [o.id, o.n, ...o.e.slice(12, 15)])).toEqual([]);
    expect(now.length).toBe(was.length);
  });

  it('SL79: from the desk at the back and from the front again', () => {
    const { s, vehicle } = out(OLD, '17', 0), first = eye(vehicle), lies = vehicle.lie;
    s.changeCab(); s.tram.rear = true; vehicle.settle(); vehicle.update(s.tram, 50, true, 0); const rear = eye(vehicle); expect(rear.dir.dot(first.dir)).toBeLessThan(-0.5); vehicle.lie.forEach((l, i) => expect(away(l, lies[i])).toBeLessThan(0.03));
    s.changeCab(); s.tram.rear = false; vehicle.update(s.tram, 50, true, 0); expect(away(eye(vehicle).at, first.at)).toBeLessThan(0.03);
  });

  it('coming to a stand while somebody walks at the far end, after R on the move, turns nothing round for them', () => {
    const { s, vehicle } = out(KINDS.sl18, '17', 4); s.changeCab(); vehicle.update(s.tram, 50, false, 0); vehicle.turnAbout(); vehicle.update(s.tram, 50, false, 0); let was = eye(vehicle).at;
    for (let t = 0; t < 6; t += DT) { s.step(DT); vehicle.update(s.tram, 50, false, DT); const { at } = eye(vehicle); expect(away(at, was)).toBeLessThan(0.1); was = at; }
    expect([s.tram.v, s.tram.backing, vehicle.about, vehicle.turned]).toEqual([0, false, true, true]);
  });
});

describe('what stays where it is when the other end is taken for the front', () => {
  it('doors that stand open, on their side of the street, and how they are counted', () => {
    for (const [name, kind, line] of TWO) {
      const { s, vehicle } = out(kind, line, 0), n = kind.plan.doors.length; vehicle.doorSide = 1; s.workDoors(1, 0); vehicle.update(s.tram, 50, false, 1);
      const open = Array.from({ length: n }, (_, i) => vehicle.open(i, vehicle.side)), { side } = vehicle; expect(open.some(Boolean), name).toBe(true);
      vehicle.turnAbout(); expect(vehicle.side).toBe(-side); const now = () => Array.from({ length: n }, (_, i) => vehicle.open(i, vehicle.side)).reverse(); expect(now(), name).toEqual(open);
      vehicle.update(s.tram, 50, false, 0); expect(now(), name).toEqual(open); vehicle.update(s.tram, 50, false, 0.1); now().forEach((g, i) => (open[i] ? expect(g).toBeGreaterThan(open[i]) : expect(g).toBe(0)));
      expect(vehicle.counted({ side: 1, index: 0 })).toEqual({ side: -1, index: n - 1 });
    }
  });
  it('hides the mirroring panes of the same doors, which are the open ones', () => {
    for (const [name, kind, line] of TWO) for (const side of [1, -1] as const) {
      const { s, vehicle } = out(kind, line, 0); vehicle.furnish(true); vehicle.doorSide = side; s.tram.doorsOpen = true; if (s.tram.doorSwitch) Object.assign(s.tram.doorSwitch, { mode: 'all', side }); for (let i = 0; i < 80; i++) { s.tram.moveDoors(0.1); vehicle.update(s.tram, 50, false, 0.1); }
      const panes = (on: boolean) => { vehicle.group.updateMatrixWorld(true); const all: string[] = []; vehicle.group.traverse((o) => { if (!o.userData.pane || o.visible !== on) return; const { x, z } = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()); all.push(`${Math.round(x * 5) / 5 + 0} ${Math.round(z * 5) / 5 + 0}`); }); return all.sort(); };
      const open = panes(false), shut = panes(true); expect(open.length, name).toBe(kind.plan.doors.filter((_, i) => vehicle.open(i, side) > 0.9).length); expect(open.length, name).toBeGreaterThan(2);
      vehicle.turnAbout(); vehicle.update(s.tram, 50, false, 0); expect(panes(false), name).toEqual(open); expect(panes(true), name).toEqual(shut);
      vehicle.turnAbout(); vehicle.update(s.tram, 50, false, 0); expect(panes(false), name).toEqual(open);
    }
  });
  it('the door to each cab, open or shut', () => {
    const { s, vehicle } = out(KINDS.sl18, '17', 0); vehicle.openGate(1, true); vehicle.turnAbout(); expect([vehicle.gate, vehicle.gateOpen]).toEqual([0, false]);
    vehicle.update(s.tram, 50, false, 0.1); expect(vehicle.gate).toBe(0); vehicle.turnAbout(); expect([vehicle.gate, vehicle.gateOpen]).toEqual([1, true]);
  });
  it('dents', () => {
    const { s, vehicle } = out(KINDS.sl95, '17', 0), spot = () => { const o = (vehicle as unknown as { dents: { list: { section: number; dent: { at: THREE.Vector3; way: THREE.Vector3 } }[] } }).dents.list[0], b = (vehicle as unknown as { sections: THREE.Object3D[] }).sections[o.section]; b.updateWorldMatrix(true, false); return { at: o.dent.at.clone().applyMatrix4(b.matrixWorld), way: o.dent.way.clone().transformDirection(b.matrixWorld) }; };
    vehicle.bend(6, 1.3, 1.2, -1, 0, 0.6, 0.15); vehicle.update(s.tram, 50, false, 0); const was = spot(); expect(vehicle.bent).toBe(1);
    vehicle.turnAbout(); vehicle.update(s.tram, 50, false, 0); const now = spot(); expect(vehicle.bent).toBe(1); expect(away(now.at, was.at)).toBeLessThan(0.05); expect(now.way.dot(was.way)).toBeGreaterThan(0.99);
  });
});

describe('the cab nobody drives from', () => {
  const camera = (at: THREE.Vector3) => { const c = new THREE.PerspectiveCamera(60, 1.3, 0.1, 500); c.position.copy(at); c.updateMatrixWorld(); return c; };
  /** The furniture and controls seen at an end: meshes that share a desk's shapes, by where they stand. */
  const desks = (v: Vehicle) => { v.group.updateMatrixWorld(true); const out: THREE.Vector3[] = []; v.group.traverse((o) => { if (!(o instanceof THREE.Mesh) || !(o.material as { map?: unknown }).map || !(o.material as { vertexColors?: boolean }).vertexColors) return; for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return; out.push(o.getWorldPosition(new THREE.Vector3())); }); return out; };
  for (const [name, kind, line] of TWO) it(`${name}: has its desk, from the first picture on, and it is the same one twice`, () => {
    const { s, vehicle } = out(kind, line, 0), first = eye(vehicle).at; vehicle.turnAbout(); vehicle.update(s.tram, 50, false, 0); const second = eye(vehicle).at; vehicle.turnAbout(); vehicle.update(s.tram, 50, false, 0);
    for (const at of [first, second]) { vehicle.ride(s, 0, camera(at.clone().add(new THREE.Vector3(3, 0, 3))), false); const near = desks(vehicle).filter((p) => Math.hypot(p.x - at.x, p.z - at.z) < 1); expect(near.length, name).toBe(1); }
    vehicle.ride(s, 0, camera(first.clone().add(new THREE.Vector3(200, 0, 0))), false); expect(desks(vehicle)).toEqual([]);
    const shapes = new Map<THREE.BufferGeometry, number>(); vehicle.group.traverse((o) => { if (o instanceof THREE.Mesh) shapes.set(o.geometry, (shapes.get(o.geometry) ?? 0) + 1); });
    const { driver } = vehicle as unknown as { driver: { controls: { shows: Record<string, THREE.Mesh[]> } } }; for (const m of Object.values(driver.controls.shows).flat()) expect(shapes.get(m.geometry), name).toBe(2);
  });
  it('SL79: the front desk stays in front while it is driven from the back, and the small one is always there', () => {
    const { s, vehicle } = out(OLD, '17', 0), first = eye(vehicle).at; s.changeCab(); s.tram.rear = true; vehicle.update(s.tram, 50, true, 0); const rear = eye(vehicle).at;
    vehicle.ride(s, 0, camera(rear), true); for (const at of [first, rear]) expect(desks(vehicle).filter((p) => Math.hypot(p.x - at.x, p.z - at.z) < 1).length).toBe(1);
  });
});
