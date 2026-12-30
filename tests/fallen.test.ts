import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Service } from '../src/sim/service';
import { Vehicle } from '../src/vehicle';
import { KINDS } from '../src/vehicle/kinds';
import { FALLS, STAYS } from '../src/vehicle/riders/plan';
import { tipped } from '../src/vehicle/riders';
import { Strollers } from '../src/world/areas/karljohansgate/crowd';
import { aimed, CHILD, Fallen } from '../src/world/fallen';
import { Shots } from '../src/world/shots';
import { Stops } from '../src/world/stops';
import { alarmed, crowds, fright, scare, soothe, watch } from '../src/world/stops/manners';
import { Crowd, LOOK, wardrobe } from '../src/world/stops/people';
import type { Struck } from '../src/world/struck';
import { hasMap, loadMap } from './sim-shared';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), AHEAD = V(0, 0, -1);
const ground = (from: THREE.Vector3, dir: THREE.Vector3): Struck[] => (dir.y < -0.5 ? [{ far: from.y, at: V(from.x, 0, from.z), out: V(0, 1, 0), on: new THREE.Mesh(), last: true } as unknown as Struck] : []);
const placeOf = (m: THREE.InstancedMesh, i: number) => { const o = new THREE.Matrix4(); m.getMatrixAt(i, o); return o; };
const calm = () => { for (let t = 0; t < 7; t += 0.1) soothe(0.1); };
/** People in a row, on their own: as tall as is asked for, at (x, z). */
function row(list: [tall: number, x: number, z: number][]) {
  crowds.clear(); const crowd = new Crowd(wardrobe(), list.length, V(0, 0, 0)), folk = { looks: new Float32Array(list.length * LOOK).map((_, i) => (i % LOOK < 3 ? i + 1 : 0)), tall: Float32Array.from(list, (p) => p[0]) }, gone: number[] = [];
  crowd.onFell = (_, __, i) => gone.push(i);
  const draw = () => { crowd.begin(); list.forEach(([, x, z], i) => { if (!gone.includes(i)) crowd.add(folk, i, x, 0, z, 0); }); crowd.end(); crowd.mesh.updateMatrixWorld(true); }; draw();
  return { crowd, folk, gone, draw };
}

describe('a shot at somebody', () => {
  it('hits the first grown-up in the way, goes past a child, and stops at a wall', () => {
    row([[0.75, 0, -4], [1, 0.1, -8], [1, 0, -12], [1, 3, -2]]); const eye = V(0, 0.8, 0);
    const hit = aimed(eye, AHEAD, 50)!; expect(hit.copy).toBe(1); expect(hit.far).toBeGreaterThan(7.6); expect(hit.far).toBeLessThan(8);
    expect(aimed(eye, AHEAD, 7)).toBeUndefined(); expect(aimed(eye, V(0, 0, 1), 50)).toBeUndefined(); expect(aimed(V(0, 2.4, 0), AHEAD, 50)).toBeUndefined(); expect(CHILD).toBeGreaterThan(0.8); expect(CHILD).toBeLessThan(0.9);
  });
  it('gets no further than whoever is hit: nothing behind them is marked', () => {
    const scene = new THREE.Scene(), wall = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 1), new THREE.MeshStandardMaterial()); wall.position.set(0, 1, -12); wall.updateMatrixWorld(true); scene.add(wall);
    const { draw } = row([[1, 0, -8]]), shots = new Shots(scene, { group: new THREE.Group(), marked: () => false, car: () => undefined }, () => []), eye = V(0, 1.3, 0);
    const first = shots.fire(eye, AHEAD); expect(first.who).toBe(true); expect(first.far).toBeLessThan(8); expect(shots.met).toEqual([]); expect(shots.marks.count).toBe(0); draw();
    const next = shots.fire(eye, AHEAD); expect(next.who).toBeUndefined(); expect(next.far).toBeCloseTo(11.5, 5); expect(shots.marks.count).toBe(1); shots.clear(); expect(shots.fallen.list.length + shots.marks.count).toBe(0); calm();
  });
  it('knocks them over the way it went, once, and they lie on the ground as themselves', () => {
    const { crowd, folk, gone, draw } = row([[1, 0, -8]]), fallen = new Fallen(ground); fallen.hit(aimed(V(0, 1.3, 0), AHEAD, 50)!, AHEAD); draw();
    expect(gone).toEqual([0]); expect(crowd.mesh.count).toBe(0); expect(aimed(V(0, 1.3, 0), AHEAD, 50)).toBeUndefined(); // and nobody can be hit twice
    fallen.update(0.001, () => true); expect(V(0, 1, 0).transformDirection(placeOf(fallen.mesh, 0)).y).toBeGreaterThan(0.99);
    for (let t = 0; t < 2; t += 0.02) fallen.update(0.02, () => true);
    const m = placeOf(fallen.mesh, 0), up = V(0, 1, 0).transformDirection(m), at = V(0, 0, 0).setFromMatrixPosition(m); expect(up.z).toBeLessThan(-0.99); expect(Math.abs(up.x)).toBeLessThan(0.01); expect(at.y).toBeLessThan(0.2); expect(at.z).toBeLessThan(-8);
    expect([...(fallen.mesh.geometry.attributes.iSkin.array as Float32Array).slice(0, 3)]).toEqual([...folk.looks.slice(0, 3)]); calm();
  });
  it('lets nobody fall through a wall', () => {
    row([[1, 0, -8]]); const wall = (from: THREE.Vector3, dir: THREE.Vector3) => (dir.z < -0.6 ? [{ far: 0.5, on: new THREE.Mesh(), last: true } as unknown as Struck] : ground(from, dir)), fallen = new Fallen(wall);
    fallen.hit(aimed(V(0, 1.3, 0), AHEAD, 50)!, AHEAD); for (let t = 0; t < 2; t += 0.02) fallen.update(0.02, () => true); const up = V(0, 1, 0).transformDirection(placeOf(fallen.mesh, 0)); expect(up.z).toBeGreaterThan(-0.62); expect(Math.abs(up.y)).toBeLessThan(0.05); calm();
  });
  it('leaves them there for a while, and until nobody looks', () => {
    row([[1, 0, -8]]); const fallen = new Fallen(ground); fallen.hit(aimed(V(0, 1.3, 0), AHEAD, 50)!, AHEAD);
    for (let t = 0; t < STAYS - 1; t++) fallen.update(1, () => false); expect(fallen.list.length).toBe(1); for (let t = 0; t < 20; t++) fallen.update(1, () => true); expect(fallen.list.length).toBe(1); fallen.update(1, () => false); expect(fallen.list.length).toBe(0); calm();
    expect(tipped(0)).toBe(0); expect(tipped(FALLS)).toBeCloseTo(1, 5); for (let t = 0; t + 0.05 <= FALLS; t += 0.05) expect(tipped(t + 0.05)).toBeGreaterThan(tipped(t));
  });
  it('frightens those close by for some seconds, and nobody further off', () => {
    const { draw, crowd, gone } = row([[1, 0, -8], [1, 3, -8], [1, 40, -8]]), fallen = new Fallen(ground), ducks = () => { draw(); const a = crowd.mesh.geometry.attributes.iLook.array; return Array.from({ length: crowd.mesh.count }, (_, i) => -a[i * 4 + 1]); };
    fallen.hit(aimed(V(0, 1.3, 0), AHEAD, 50)!, AHEAD); for (let t = 0; t < 1; t += 0.05) soothe(0.05); const [near, far] = ducks(); expect(near).toBeCloseTo(1, 5); expect(far).toBeCloseTo(0, 5); expect(fright(3, 0, -8).x).toBeCloseTo(1, 5);
    calm(); scare(3, 0, -8, 45); for (let t = 0; t < 2; t += 0.05) soothe(0.05); expect(ducks().every((d) => d > 0.99)).toBe(true); expect(gone).toEqual([0]); // a bang reaches further, and nobody falls
    calm(); expect(alarmed()).toBe(false); expect(ducks().every((d) => Math.abs(d) < 1e-6)).toBe(true);
  });
});

describe('in the streets', () => {
  it('has somebody else come for whoever was hit, but only later and where the player does not look; the others run or duck', () => {
    crowds.clear(); const s = new Strollers(() => 0, V(0, 0, 0), [[[-20, 0], [20, 0], [20, 6], [-20, 6]]], 20), eye = V(0, 1.65, 3), look = (dt: number) => { s.update(V(0, 50, 3), dt); s.mesh.updateMatrixWorld(true); }; s.dress('clear'); look(0.02);
    const all = s.mesh.count; expect(all).toBeGreaterThan(8); let hit: ReturnType<typeof aimed>; for (let a = 0; a < 6.3 && !hit; a += 0.02) hit = aimed(eye, V(Math.cos(a), 0, Math.sin(a)), 60);
    watch.sees = () => true; new Fallen(ground).hit(hit!, V(1, 0, 0)); look(0.02); expect(s.mesh.count).toBe(all - 1);
    const places = () => Array.from({ length: s.mesh.count }, (_, i) => V(0, 0, 0).setFromMatrixPosition(placeOf(s.mesh, i))); for (let t = 0; t < 1; t += 0.05) { soothe(0.05); look(0.05); }
    const was = places(); for (let t = 0; t < 1; t += 0.05) { soothe(0.05); look(0.05); } const went = places().map((p, i) => p.distanceTo(was[i])).filter((_, i) => was[i].distanceTo(V(hit!.x, 0, hit!.z)) < 8); expect(went.some((d) => d > 2 || d < 0.1)).toBe(true); expect(went.every((d) => d > 1.9 || d < 0.6)).toBe(true);
    calm(); for (let t = 0; t < 60; t++) look(1); expect(s.mesh.count).toBe(all - 1); watch.sees = () => false; look(1); expect(s.mesh.count).toBe(all); watch.sees = () => true;
  });
});

describe.skipIf(!hasMap)('at a stop, with the doors open', () => {
  beforeAll(() => { const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? (_x: number, _y: number, w = 1, h = 1) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => pen), set: () => true }); vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) }); });
  afterAll(() => vi.unstubAllGlobals());
  it('takes whoever is hit out of the count, keeps nobody waiting for them, and the rest get on', () => {
    crowds.clear(); const network = loadMap(), stops = new Stops(network.data), kind = KINDS.sl18, service = new Service(network, { kind: 'line', line: '12', dir: 0 }, 'clear', () => 0.6, kind.drive), { tram } = service, v = new Vehicle({ pose: (s) => service.path.pose(s) }, kind), camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 500), fallen = new Fallen(() => []);
    stops.onLost = (site, counted) => service.lose(site, counted); const site = service.current!.site, slots = (stops as unknown as { places: { p: { site: { id: number }; slots: { x: number; z: number }[] } }[] }).places.find((q) => q.p.site.id === site.id)!.p.slots, p = service.path.pose(tram.s - 10); camera.position.set(p.x + 6, p.y + 2, p.z + 6); camera.updateMatrixWorld(true);
    const run = (seconds: number, each = () => {}) => { for (let t = 0; t < seconds; t += 0.05) { service.step(0.05); each(); v.doorSide = site.side; v.update(tram, 50, false, 0.05); v.group.updateMatrixWorld(true); v.ride(service, 0.05, camera, false); const at = tram.doorsOpen ? service.current : undefined; stops.update(camera.position, (id) => service.waiting(id), at && { site: at.site.id, left: service.toBoard }, 0.05, v.riders); stops.group.updateMatrixWorld(true); fallen.update(0.05, () => true); } };
    run(1); const waiting = service.waiting(site.id); expect(waiting).toBeGreaterThan(6);
    const shoot = (from: THREE.InstancedMesh[]) => { for (const mesh of from) if (mesh.count) { for (let copy = 0; copy < mesh.count; copy++) { const m = placeOf(mesh, copy).premultiply(mesh.matrixWorld), at = V(0, 0, 0).setFromMatrixPosition(m); if (V(0, 0, 0).setFromMatrixScale(m).y < CHILD || (mesh !== v.riders.mesh && !slots.some((q) => Math.hypot(q.x - at.x, q.z - at.z) < 3))) continue; fallen.hit({ mesh, copy, far: 1, x: at.x, y: at.y, z: at.z }, V(1, 0, 0)); return true; } } return false; };
    const people = () => [...crowds].filter((m) => m !== v.riders.mesh);
    expect(shoot(people())).toBe(true); expect(service.waiting(site.id)).toBe(waiting - 1); expect(tram.passengers).toBe(0); run(0.5);
    service.toggleDoors(); expect(tram.passengers).toBe(waiting - 1); run(2.5);
    expect(shoot(people())).toBe(true); expect(shoot(people())).toBe(true); expect(tram.passengers).toBe(waiting - 3); run(0.2); const left = service.toBoard;
    run(4); expect(shoot([v.riders.mesh])).toBe(true); expect(tram.passengers).toBe(waiting - 4); expect(service.toBoard).toBeLessThanOrEqual(left);
    run(25); const { cabin } = v.riders; expect(service.toBoard).toBe(0); expect(cabin.due).toBe(0); expect(cabin.staying).toBe(tram.passengers); expect(cabin.riders.filter((r) => r.state === 'fallen').length + fallen.list.length).toBe(4);
    for (const r of cabin.riders) if (r.fell) expect(Math.abs(r.x)).toBeLessThan(0.3); // in the aisle, clear of the doors
    service.toggleDoors(); run(5); expect(tram.doors).toBe(0); expect(tram.passengers).toBe(waiting - 4); expect(cabin.staying).toBe(tram.passengers);
  }, 30000);
});
