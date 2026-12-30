import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Walls } from '../src/car/walls';
import { CHILD, Fallen } from '../src/world/fallen';
import { Flung, MOST, throwBy, type Hull, type Town } from '../src/world/flung';
import { crowds, soothe } from '../src/world/stops/manners';
import { Crowd, LOOK, wardrobe } from '../src/world/stops/people';
import { Drivers } from '../src/world/traffic/drivers';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** A generator that always starts alike, so that every run of the tests is the same. */
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const flat = (o: Partial<Town> = {}): Town => ({ ground: () => 1, walls: new Walls(), ...o });
const who = (x = 0, z = 0, tall = 1) => ({ looks: new Float32Array(LOOK), tall, x, y: 1, z, yaw: 0.4, stride: 0 });
const van = (z: number, v: number, x = 0): Hull => ({ body: [{ x, y: 1, z: z - 1.6 }, { x, y: 1, z: z + 1.6 }], dx: 0, dz: -1, v, half: 0.95, high: 1.9 });
const settle = (f: Flung, town: Town, seconds = 12, hulls: () => Hull[] = () => [], each = () => {}) => { for (let t = 0; t < seconds; t += 1 / 60) { f.step(1 / 60, town, hulls(), () => true); each(); } };
const head = (f: Flung['list'][number], k: number) => V(0, 0.8 * k * f.tall, 0).applyQuaternion(f.q).add(f.p);
/** A square house, its walls from `low` to `high`. */
const house = (walls: Walls, x0: number, z0: number, x1: number, z1: number, low = 0, high = 12) => { for (const [a, b, c, d] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) walls.add('house', a, b, c, d, low, high); return walls; };

describe('somebody who is run over', () => {
  /** How far they lie from where they stood, on average over some throws from the front. */
  const far = (speed: number) => { let sum = 0; for (let n = 1; n <= 20; n++) { const f = new Flung(dice(n * 77)), one = f.add(who(), throwBy({ nx: 0.05, nz: -1, vx: 0, vz: -speed }, dice(n * 31)), { x: 0, z: 3 }); let first = 0; settle(f, flat(), 12, undefined, () => { if (!first && one.doing !== 'air') first = Math.hypot(one.p.x, one.p.z); }); sum += first; } return sum / 20; };
  it('flies the farther the faster it went, some 10 to 20 m at 50 km/h, and only falls over at a walk', () => {
    const [walk, slow, town, fast, wild] = [1.2, 5, 13.9, 22, 60].map(far); expect(walk).toBeLessThan(2.2); expect(slow).toBeGreaterThan(walk + 1); expect(town).toBeGreaterThan(10); expect(town).toBeLessThan(26); expect(fast).toBeGreaterThan(town + 4); expect(wild).toBeGreaterThan(fast); expect(wild).toBeLessThan(110);
  });
  it('is pushed aside by the side of a tram, and taken along by its front', () => {
    const side = throwBy({ nx: 1, nz: 0, vx: 0, vz: -10 }, dice(5)), front = throwBy({ nx: 0.1, nz: -0.99, vx: 0, vz: -10 }, dice(5)); expect(side.x).toBeGreaterThan(3); expect(-side.z).toBeLessThan(5); expect(-front.z).toBeGreaterThan(10); expect(front.x).toBeGreaterThan(0); expect(throwBy({ nx: -1, nz: 0, vx: 0, vz: -10 }, dice(5)).x).toBeLessThan(-3);
  });
  it('always comes to rest flat on the ground, on a slope too, and then gets up and stands on it', () => {
    for (let n = 1; n <= 30; n++) {
      const slope = n % 2 ? 0 : 0.08, h = (_x: number, z: number) => 1 + z * slope + 20 * slope, f = new Flung(dice(n)), one = f.add({ ...who(), y: h(0, 0) }, V(Math.cos(n) * n, 2 + (n % 6), Math.sin(n) * n), { x: 0, z: 0 }), seen = new Set<string>();
      settle(f, flat({ ground: h }), 25, undefined, () => { seen.add(one.doing); const g = h(one.p.x, one.p.z); expect(one.p.y).toBeGreaterThan(g + 0.05); if (one.doing === 'lie') { expect(one.p.y - g).toBeLessThan(0.35); expect(Math.abs(V(0, 1, 0).applyQuaternion(one.q).y)).toBeLessThan(0.1); } });
      expect(seen.has('lie') && seen.has('rise') && seen.has('dust') && seen.has('run')).toBe(true); expect(one.doing).toBe('stand'); expect(V(0, 1, 0).applyQuaternion(one.q).y).toBeGreaterThan(0.999); const feet = V(0, 0, 0).applyMatrix4(f.matrix(one, new THREE.Matrix4())); expect(Math.abs(feet.y - h(one.p.x, one.p.z))).toBeLessThan(0.03);
    }
  });
  it('never ends in a wall or on the other side of one, however fast', () => {
    for (let n = 1; n <= 60; n++) {
      const walls = house(new Walls(), -8, -16, 8, -6), f = new Flung(dice(n * 13)), one = f.add(who((n % 7) - 3, 0), V((n % 5) - 2, 1 + (n % 5), -4 - (n % 23)), { x: 0, z: 3 }), inside = (p: THREE.Vector3) => p.x > -8 && p.x < 8 && p.z > -16 && p.z < -6;
      settle(f, flat({ walls }), 14, undefined, () => { expect(inside(one.p), `throw ${n}`).toBe(false); if (one.doing === 'lie') for (const k of [-1, 1]) expect(inside(head(one, k)), `throw ${n}, lying`).toBe(false); });
    }
  });
  it('lands on a roof it flies over, on a car and on a tram, and falls again when that drives off', () => {
    const walls = house(new Walls(), -8, -40, 8, -5, 0, 4); let asked = 0; const roofed = flat({ walls, below: (x, y, z) => { asked++; return x > -8 && x < 8 && z > -40 && z < -5 && y > 4 ? 4 : 1; } }), f = new Flung(dice(3)), one = f.add(who(), V(0, 8.4, -14), { x: 0, z: 3 });
    settle(f, roofed, 5, undefined, () => { if (one.p.z < -5 && one.p.z > -40) expect(one.p.y).toBeGreaterThan(4); }); expect(one.p.y).toBeGreaterThan(4); expect(one.p.y).toBeLessThan(5.2); expect(asked).toBeLessThan(40); settle(f, roofed, 12); expect(one.p.y).toBeGreaterThan(4); // and no running about up there
    const g = new Flung(dice(4)), two = g.add({ ...who(0, 0), y: 5 }, V(0, 0, 0), { x: 0, z: 1 }); let z = 0; const tram = (): Hull => ({ body: [{ x: 0, y: 1, z: z - 8 }, { x: 0, y: 1, z }, { x: 0, y: 1, z: z + 8 }], dx: 0, dz: -1, v: 0, half: 1.33, high: 3.4 });
    settle(g, flat(), 1.6, () => [tram()]); expect(two.p.y).toBeGreaterThan(4.4); z = -60; settle(g, flat(), 3, () => [tram()]); expect(two.p.y).toBeLessThan(2.2);
  });
  it('is never inside the van or the tram that comes on, and is thrown again if that catches up', () => {
    for (const speed of [3, 9, 14, 30]) for (let n = 1; n <= 8; n++) {
      let z = 6; const f = new Flung(dice(n * 5 + speed)), one = f.add(who(0, 0), throwBy({ nx: 0, nz: -1, vx: 0, vz: -speed }, dice(n)), { x: 0, z: 3 }); let deep = 0;
      settle(f, flat(), 6, () => [van(z, speed)], () => { z -= speed / 60; if (one.p.y < 2.5 && Math.abs(one.p.x) < 0.8 && Math.abs(one.p.z - z) < 1.8) deep++; }); expect(deep, `${speed} m/s, ${n}`).toBe(0);
    }
  });
  it('keeps to a number, and those on top of it only fall over', () => {
    const f = new Flung(dice(9)); for (let n = 0; n < 50; n++) f.add(who(n * 3), V(0, 5, -15), { x: 0, z: 0 }); expect(f.list.length).toBe(MOST.all); settle(f, flat(), 6, undefined, () => { expect(f.list.length).toBeLessThanOrEqual(MOST.all); }); expect(f.moving).toBe(0); f.step(20, flat(), [], () => false); f.step(0.02, flat(), [], () => false); expect(f.list.length).toBe(0);
  });
});

describe('a crowd that something drives into', () => {
  function row(list: [tall: number, x: number, z: number][]) {
    crowds.clear(); const crowd = new Crowd(wardrobe(), list.length, V(0, 0, 0)), folk = { looks: new Float32Array(list.length * LOOK), tall: Float32Array.from(list, (p) => p[0]) }, gone: number[] = []; crowd.onFell = (_, __, i) => gone.push(i);
    const draw = () => { crowd.begin(); list.forEach(([, x, z], i) => { if (!gone.includes(i)) crowd.add(folk, i, x, 1, z, 0); }); crowd.end(); crowd.mesh.updateMatrixWorld(true); }; draw();
    const fallen = new Fallen(() => []), town = flat(); fallen.town = () => town; return { fallen, gone, draw, calm: () => { for (let t = 0; t < 7; t += 0.1) soothe(0.1); } };
  }
  it('throws grown-ups, once each, and never a child: that has jumped aside', () => {
    for (const speed of [2, 8, 14, 25]) {
      const { fallen, gone, draw, calm } = row([[1, 0, -10], [0.75, 0.3, -14], [0.7, -0.5, -20], [1, 5, -12], [0.95, -0.4, -24]]); let z = 4; const hit: boolean[] = []; fallen.onHit = (_, __, child) => hit.push(child);
      for (let t = 0; t < 40 / speed + 1; t += 1 / 60) { z -= speed / 60; draw(); fallen.hulls = [van(z, speed)]; fallen.update(1 / 60, () => true); for (const f of fallen.flung.list) if (f.child) { expect(f.tall).toBeLessThan(CHILD); expect(V(0, 1, 0).applyQuaternion(f.q).y).toBeGreaterThan(0.999); expect(f.p.y).toBeLessThan(2.4); expect(Math.abs(f.p.x) < 0.95 && Math.abs(f.p.z - z) < 2.2, `child at ${speed} m/s`).toBe(false); } }
      expect([...gone].sort()).toEqual([0, 1, 2, 4]); expect(hit.filter(Boolean).length).toBe(2); expect(hit.length).toBe(4); calm();
    }
  });
  it('leaves everybody alone while it stands, or as its side goes by slowly', () => {
    const { fallen, gone, draw, calm } = row([[1, 0, -3], [1, 1.02, 0]]); fallen.hulls = [van(0, 0)]; fallen.update(0.02, () => true); expect(gone).toEqual([]); draw(); fallen.hulls = [van(0, 1.5)]; fallen.update(0.02, () => true); expect(gone).toEqual([]); calm();
  });
  it('is thrown outwards by a bang, less further off, and not beyond its reach', () => {
    const { fallen, gone, calm } = row([[1, 2, 0], [1, -7, 0], [0.7, 0, 3], [1, 0, 14]]); expect(fallen.blast(0, 1, 0, 9, 10)).toBe(3); expect([...gone].sort()).toEqual([0, 1, 2]); const at = (x: number) => fallen.flung.list.find((f) => Math.abs(f.x - x) < 0.01)!; expect(at(2).v.x).toBeGreaterThan(-at(-7).v.x + 2); expect(at(-7).v.x).toBeLessThan(-2); expect(at(0).child).toBe(true); calm();
  });
  it('leaves those behind a house alone when there is a bang on its other side, or on its wall', () => {
    const { fallen, gone, calm } = row([[1, 3, 0], [1, -4, 0]]); const town = flat({ walls: house(new Walls(), 1, -5, 2, 5) }); fallen.town = () => town; expect(fallen.blast(0.95, 1.5, 0, 9, 13)).toBe(1); expect(gone).toEqual([1]); calm();
  });
});

describe('cyclists in the traffic', () => {
  it('fly when a vehicle hits them, and come down by parachute after a shot', () => {
    const env = { streets: () => [], height: () => 0, blocked: () => false, tracks: [] }, put = (d: Drivers) => { d.movers.push({ kind: 'bike', color: 0, x: 0, y: 0, z: -4, yaw: 0, pitch: 0, roll: 0, rolled: 0, steer: 0, street: { w: 6, p: [0, 0, 0, -50] }, seg: 0, t: 4, dir: 1, side: 0, ex: 0, ez: 0, rx: 0, rz: -4, hx: 0, hz: -1, lx: 0, lz: 0, v: 0, cruise: 4, careful: false, stuck: 0 } as Drivers['movers'][number]); };
    const tram = { body: [{ x: 0, y: 0, z: -3 }, { x: 0, y: 0, z: 3 }], ahead: [], dx: 0, dz: -1, v: 10 }, d = new Drivers(env, dice(3)); let thrown: { vz: number } | undefined; d.onThrown = (r) => { thrown = r; return true; };
    put(d); (d as unknown as { collide(t: typeof tram, own: boolean): void }).collide(tram, true); expect(thrown!.vz).toBeLessThan(-8); expect(d.riders.length).toBe(0); expect(d.wrecks.length).toBe(1);
    thrown = undefined; put(d); d.shoot({ x: 0, y: 0.6, z: 0 }, { x: 0, y: 0, z: -1 }, 20); expect(thrown).toBeUndefined(); expect(d.riders.length).toBe(1);
  });
});
