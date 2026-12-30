import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { NetworkData } from '../src/map';
import { Tram } from '../src/sim/tram';
import type { Pose, RailView } from '../src/sim/types';
import { Vehicle } from '../src/vehicle';
import { drawnAs, KINDS } from '../src/vehicle/kinds';
import { Marks, MOST, on } from '../src/world/marks';
import { Shots } from '../src/world/shots';
import { isButton, strike } from '../src/world/struck';
import { Traffic } from '../src/world/traffic';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.updateMatrixWorld(true); return o; };
const wall = () => new THREE.MeshStandardMaterial({ roughness: 0.9 }), pane = () => new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.2, roughness: 0.05 });
/** Where the marks are drawn, and which way they face. */
const drawn = (marks: Marks) => { marks.update(V(0, 0, 0)); return Array.from({ length: marks.mesh.count }, (_, i) => { const m = new THREE.Matrix4(); marks.mesh.getMatrixAt(i, m); return { at: V(0, 0, 0).setFromMatrixPosition(m), out: V(0, 0, 1).transformDirection(m) }; }); };

describe('what a shot meets', () => {
  it('goes through a pane, and stops at the first solid thing, exactly on its surface', () => {
    const scene = new THREE.Scene(); scene.add(box(4, 4, 0.02, pane(), 0, 0, -3), box(4, 4, 1, wall(), 0, 0, -6), box(4, 4, 1, wall(), 0, 0, -9));
    const met = strike(scene, V(0, 0, 0), V(0, 0, -1), 50);
    expect(met.map((h) => h.stuff)).toEqual(['glass', 'stone']); expect(met[1].far).toBeCloseTo(5.5, 5); expect(met[1].out.distanceTo(V(0, 0, 1))).toBeLessThan(1e-9); expect(met[0].far).toBeCloseTo(2.99, 5);
    expect(strike(scene, V(0, 0, 0), V(0, 0, -1), 5).map((h) => h.stuff)).toEqual(['glass']); expect(strike(scene, V(0, 0, 0), V(0, 0, 1), 50)).toEqual([]);
  });
  it('takes no notice of what is hidden or left out, and finds the right one of many copies', () => {
    const scene = new THREE.Scene(), hidden = box(1, 1, 1, wall(), 0, 0, -2), mine = box(1, 1, 1, wall(), 0, 0, -4), many = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wall(), 3);
    hidden.visible = false; [20, 0, -20].forEach((x, i) => many.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, -8))); scene.add(hidden, mine, many);
    const [hit] = strike(scene, V(0, 0, 0), V(0, 0, -1), 50, (o) => o === mine); expect([hit.on, hit.copy]).toEqual([many, 1]); expect(hit.far).toBeCloseTo(7.5, 5);
  });
  it('makes a smaller mark where there is less room', () => {
    const scene = new THREE.Scene(); scene.add(box(4, 4, 1, wall(), 0, 0, -6), box(0.07, 4, 0.07, wall(), 0, 0, -3)); const [pole] = strike(scene, V(0, 0, 0), V(0, 0, -1), 50), [big] = strike(scene, V(1, 0, 0), V(0, 0, -1), 50);
    expect(pole.room).toBeLessThan(0.04); expect(big.room).toBeGreaterThan(0.1);
  });
});

describe('the marks', () => {
  it('stay where the shot went in, go along with what they are on, and are gone when that is', () => {
    const scene = new THREE.Scene(), tram = new THREE.Group(), side = box(4, 4, 1, wall(), 0, 0, -6), marks = new Marks(); tram.add(side); scene.add(tram);
    const [hit] = strike(scene, V(0.5, 0.2, 0), V(0, 0, -1), 50); marks.add(hit, on(hit, scene)); let [m] = drawn(marks);
    expect(m.at.distanceTo(V(0.5, 0.2, -5.5))).toBeLessThan(0.004); expect(m.out.distanceTo(V(0, 0, 1))).toBeLessThan(1e-6);
    tram.position.set(1, 0, 0); tram.rotation.y = Math.PI / 2; [m] = drawn(marks); expect(m.at.distanceTo(V(1 - 5.5, 0.2, -0.5))).toBeLessThan(0.004); expect(m.out.distanceTo(V(1, 0, 0))).toBeLessThan(1e-6);
    tram.visible = false; expect(drawn(marks).length).toBe(0); tram.visible = true; expect(drawn(marks).length).toBe(1);
    scene.remove(tram); expect(drawn(marks).length).toBe(0); expect(marks.count).toBe(0);
  });
  it('do not follow a model that is handed on to another tram', () => {
    const scene = new THREE.Scene(), tram = new THREE.Group(), marks = new Marks(); tram.add(box(4, 4, 1, wall(), 0, 0, -6)); scene.add(tram); tram.userData.who = 'one';
    const [hit] = strike(scene, V(0, 0, 0), V(0, 0, -1), 50); marks.add(hit, on(hit, scene)); expect(drawn(marks).length).toBe(1); tram.userData.who = 'other'; drawn(marks); expect(marks.count).toBe(0);
  });
  it('are never more than their number, and the oldest goes first', () => {
    const scene = new THREE.Scene(), marks = new Marks(); scene.add(box(400, 4, 1, wall(), 0, 0, -6));
    for (let i = 0; i < MOST + 5; i++) { const [hit] = strike(scene, V(i * 0.2, 0, 0), V(0, 0, -1), 50); marks.add(hit, on(hit, scene)); }
    const xs = drawn(marks).map((m) => m.at.x); expect(xs.length).toBe(MOST); expect(Math.min(...xs)).toBeCloseTo(1, 4); expect(Math.max(...xs)).toBeCloseTo((MOST + 4) * 0.2, 4);
  });
});

describe('a shot at a car', () => {
  it('marks its own paint, follows it, and stays on what is left of it until that is gone', () => {
    const net: NetworkData = JSON.parse(readFileSync('public/map/network.json', 'utf8')), scene = new THREE.Scene(), traffic = new Traffic(net, { height: () => 0, streets: () => [] }), { drivers } = traffic; scene.add(traffic.group);
    const spot = { x: 5000, y: 0, z: 5000 }, tram = { body: [spot], ahead: [], dx: 1, dz: 0, v: 0 }, eye = V(5000, 0.6, 5000), way = V(0, 0, -1);
    drivers.parked.push({ kind: 'car', color: 0.5, x: 5000, y: 0, z: 4990, yaw: Math.PI / 2, pitch: 0, roll: 0, group: 0 } as never); traffic.update(eye, tram, 0);
    const shots = new Shots(scene, traffic, () => []), first = shots.fire(eye, way); scene.updateMatrixWorld(true);
    expect(first.car).toBe(drivers.parked[0]); expect(shots.met.at(-1)!.stuff).toBe('metal'); expect(first.far).toBeGreaterThan(9); expect(first.far).toBeLessThan(9.3);
    expect(shots.fire(V(5000, 1.2, 5000), way).car).toBeDefined(); expect(shots.met.at(-1)!.stuff).toBe('glass');
    const place = () => { shots.marks.update(eye); const m = new THREE.Matrix4(); shots.marks.mesh.getMatrixAt(0, m); return V(0, 0, 0).setFromMatrixPosition(m); }, was = place();
    drivers.parked[0].x += 3; traffic.update(eye, tram, 0); expect(place().sub(was).distanceTo(V(3, 0, 0))).toBeLessThan(1e-3);
    for (let i = 0; i < 3; i++) expect(drivers.shoot(eye, way, 9.1, { car: drivers.parked[0] })).toEqual({ far: 9.1, hit: true }); expect(drivers.wrecks.length).toBe(1);
    traffic.update(eye, tram, 0); place(); expect(shots.marks.count).toBe(2); drivers.wrecks.length = 0; traffic.update(eye, tram, 0); place(); expect(shots.marks.count).toBe(0);
  });
});

describe('a shot in and at the trams', () => {
  beforeAll(() => { const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => pen), set: () => true }); vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) }); });
  afterAll(() => vi.unstubAllGlobals());
  const P = (s: number): Pose => ({ x: 0, y: 0, z: -s, dx: 0, dz: -1 }), flat: RailView = { pose: P, height: () => 0, grade: () => 0, curvature: () => 0, limit: () => 99, limitOver: () => 99, nextLimit: () => undefined, end: 1e9 };
  const stand = (id: Parameters<typeof drawnAs>[0], inside: boolean, cab: boolean) => { const kind = drawnAs(id), v = new Vehicle({ pose: P }, kind), tram = new Tram(flat, 'clear', kind.drive), scene = new THREE.Scene(); tram.s = 100; scene.add(v.group); v.furnish(inside); v.update(tram, 50, cab, 0.02); scene.updateMatrixWorld(true); return { kind, v, scene }; };
  const LIVERIES = ['standard', 'sl79', 'original79', 'sl95', 'mx3000'] as const;

  it('leaves the cab by the windscreen, with a star in it, and stops at the desk and the wall behind', () => {
    for (const id of LIVERIES) {
      const { v, scene } = stand(id, false, true), house = box(60, 60, 1, wall(), 0, 0, -160); scene.add(house); v.cab.updateMatrixWorld(true);
      const eye = v.cab.localToWorld(V(0, 2.2, 0)), shot = (dir: THREE.Vector3) => strike(scene, eye, dir.normalize(), 150);
      const ahead = shot(V(0, -0.02, -1)); expect(ahead.at(-1)!.on, id).toBe(house); expect(ahead.filter((h) => h.stuff === 'glass').length, id).toBeGreaterThan(0); expect(ahead[0].far, id).toBeLessThan(4);
      const desk = shot(V(0, -1.1, -1)); expect(desk.at(-1)!.last, id).toBe(true); expect(desk.at(-1)!.far, id).toBeLessThan(2.4);
    }
  });
  it('goes in through a window from outside, but not through the side of the tram', () => {
    for (const id of LIVERIES) {
      const { kind, scene } = stand(id, true, false), house = box(1, 60, 400, wall(), -30, 0, 0); scene.add(house); let windows = 0, sides = 0;
      for (let d = 2; d < kind.plan.sections.at(-1)!.centre; d += 0.37) if (!kind.plan.couplings?.some((c) => Math.abs(c - d) < 0.7)) for (const low of [true, false]) {
        const y = kind.plan.floor(1, d) + (low ? 0.35 : 1.25);
        const met = strike(scene, V(12, y, -(100 - d)), V(-1, 0, 0), 150), end = met.at(-1)!; expect(end.on === house && !met.some((h) => h.stuff === 'glass'), `${id} ${d} ${y}`).toBe(false);
        if (low) sides += Number(end.on !== house && end.far < 12); else windows += Number(met[0].stuff === 'glass');
      }
      expect(windows, id).toBeGreaterThan(10); expect(sides, id).toBeGreaterThan(30);
    }
  });
  it('goes out through the windows of the saloon, and leaves a star in each', () => {
    for (const id of LIVERIES) {
      const { kind, scene } = stand(id, true, false), house = box(1, 60, 400, wall(), -30, 0, 0); scene.add(house); let out = 0;
      for (let d = 6; d < kind.plan.sections.at(-1)!.to - 4; d += 0.4) { const met = strike(scene, V(0, kind.plan.floor(0, d) + 1.45, -(100 - d)), V(-1, 0, 0), 150); if (met.at(-1)!.on !== house) continue; out++; expect(met.some((h) => h.stuff === 'glass'), `${id} ${d}`).toBe(true); }
      expect(out, id).toBeGreaterThan(3);
    }
  });
  // The SL95 and the metro train have none outside, and the SL79's inside is on a pole.
  it.each([['standard', true, true], ['sl79', false, true], ['sl95', true, false], ['mx3000', true, false]] as const)('knows the round buttons beside a door of the %s from all else there: inside %s, outside %s', (id, ...there) => {
    const { kind: { plan }, scene } = stand(id, true, false), i = plan.doors.findIndex((o) => o.d > 5), door = plan.doors[i], side = door.side || 1, found = [0, 0];
    // Every 40 mm on a wall beside the door and on its leaves, straight on: the smallest is 32 mm across, and a hit within 15 mm of one counts.
    [plan.half - 0.55, plan.half + 1].forEach((from, k) => { for (let d = door.d - 1.3; d < door.d + 1.3; d += 0.04) for (let y = 0.7; y < 1.7; y += 0.04) {
      const hit = strike(scene, V(from * side, plan.floor(0, door.d) + y - (k ? 0.2 : 0), -(100 - d)), V(k ? -side : side, 0, 0), 1.2).at(-1); if (hit?.last && isButton(hit)) found[k]++;
    } });
    expect(found.map((n) => n > 0)).toEqual(there); expect(Math.max(...found)).toBeLessThan(25); // some square centimetres, and no more
  }, 40000);
  it('knows every kind of tram', () => { for (const kind of Object.values(KINDS)) expect(LIVERIES.some((id) => drawnAs(id) === kind)).toBe(true); });
});
