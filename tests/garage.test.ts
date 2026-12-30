/** Vehicles from the menu: where they come to stand, how many there are, getting in and out, and what becomes of them. */
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Around, HALF_TRAM } from '../src/car/around';
import { Fagleder } from '../src/car/fagleder';
import { Garage, LIMIT, type Motor } from '../src/car/garage';
import { coachwork, placed } from '../src/car/coach';
import { makeOf, MAKES } from '../src/car/makes';
import type { Looks } from '../src/car/model';
import { CAR, Car, HULL, IDLE, type Ground, type Hull } from '../src/car/physics';
import { placeFor, type From, type Site } from '../src/car/spawn';
import { Walker } from '../src/car/walker';
import { Walls } from '../src/car/walls';
import { Rails } from '../src/ride/physics';
import { Rider } from '../src/ride/rider';
import { crosses, driven } from '../src/world/street/roads';
import { Drivers, type Street, type Thing, type TramView } from '../src/world/traffic/drivers';
import { known } from '../src/words';
import { hasMap } from './sim-shared';

const RIDE: Hull = { r: 0.32, at: [-0.6, 0, 0.6] };
const dice = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Where the hull of something that stands at a place is. */
const ends = (s: { x: number; z: number; yaw: number }, { at }: Hull) => at.map((f) => ({ x: s.x - Math.sin(s.yaw) * f, z: s.z - Math.cos(s.yaw) * f }));

describe('a place beside the player', () => {
  const street = (p: number[], w = 8): Street => ({ p, w }), me: From = { x: 0, y: 0, z: 0, dx: 1, dz: 0 };
  function site(o: { streets?: Street[]; mouths?: Street[]; walls?: Walls; height?: (x: number, z: number) => number; rails?: (x: number, z: number) => number; taken?: Site['taken'] } = {}): Site {
    const walls = o.walls ?? new Walls(), height = o.height ?? (() => 1);
    return { streets: () => o.streets ?? [], mouths: () => o.mouths ?? [], level: ({ x, z }) => height(x, z), ground: { height, touch: (...a) => walls.touch(...a) }, clear: (ax, az, bx, bz, y) => walls.clear(ax, az, bx, bz, y), rails: o.rails ?? (() => Infinity), taken: o.taken ?? (() => false) };
  }
  it('is by the kerb of the street, along it, on the right for the way it faces', () => {
    const s = placeFor(site({ streets: [street([-80, 8, 80, 8])] }), { ...me, y: 1 }, HULL)!;
    expect(Math.abs(Math.sin(s.yaw))).toBeCloseTo(1); expect(s.away).toBeLessThan(8);
    expect(Math.abs(s.z - 8)).toBeCloseTo(4 - HULL.r - 0.3, 1); expect(Math.sign(s.z - 8)).toBe(-Math.sin(s.yaw)); // the right of somebody who drives along +x is +z
  });
  it('is on open ground where no street comes near, and right beside the player for a bicycle', () => {
    expect(placeFor(site(), { ...me, y: 1 }, HULL)!.away).toBeLessThan(3); expect(placeFor(site({ streets: [street([-80, 8, 80, 8])] }), { ...me, y: 1 }, RIDE, true)!.away).toBeLessThan(1);
  });
  it('parks a bicycle along the slope with both wheels down', () => {
    const height = (x: number) => 10 + x * 0.08;
    const s = placeFor(site({ height }), { ...me, y: 10 }, RIDE, true)!;
    for (const d of [-0.5, 0.58]) expect(s.y + d * Math.tan(s.pitch!)).toBeCloseTo(height(s.x - Math.sin(s.yaw) * d), 5);
  });
  it('is before the eyes rather than behind them', () => { const s = placeFor(site(), { ...me, y: 1 }, RIDE, true)!; expect(s.x).toBeGreaterThan(0.5); });
  it('is off the rails while there is anywhere else, and on them if not', () => {
    const streets = [street([-80, 6, 80, 6]), street([-80, 40, 80, 40])], rails = (_x: number, z: number) => Math.abs(z - 6);
    const s = placeFor(site({ streets, rails, height: (_x, z) => (z < 1 ? -5 : 1) }), { ...me, y: 1, z: 2 }, HULL)!; for (const p of ends(s, HULL)) expect(Math.abs(p.z - 6)).toBeGreaterThan(HALF_TRAM + HULL.r);
    expect(placeFor(site({ streets: [streets[0]], rails: () => 0 }), { ...me, y: 1 }, HULL)).toBeDefined();
  });
  it('is not through a wall, on a slope, in the fjord or where somebody is', () => {
    const walls = new Walls(); walls.add('house', -40, 3, 40, 3, -5, 9);
    expect(placeFor(site({ walls }), { ...me, y: 1 }, HULL)!.z).toBeLessThan(3 - HULL.r);
    expect(placeFor(site({ height: (x) => x * 0.4 + 60 }), { ...me, y: 60 }, HULL)).toBeUndefined();
    expect(placeFor(site({ height: () => 0 }), { ...me, y: 0 }, HULL)).toBeUndefined();
    expect(placeFor(site({ taken: () => true }), { ...me, y: 1 }, HULL)).toBeUndefined();
    const s = placeFor(site({ taken: (x, _y, _z, r) => x > -r }), { ...me, y: 1 }, HULL)!; for (const p of ends(s, HULL)) expect(p.x).toBeLessThan(-HULL.r);
  });
  it('for somebody in a tunnel is by the street over it', () => { const s = placeFor(site({ streets: [street([-80, 8, 80, 8])], height: () => 30 }), { ...me, y: undefined }, HULL)!; expect(s.y).toBe(30); });
  it('is not by a zebra crossing when there is room a little further on', () => {
    const s = placeFor(site({ streets: [street([-80, 8, 80, 8])], mouths: [street([0, 4, 0, 12], 3)], height: (_x, z) => (z < 3.9 ? -9 : 1) }), { ...me, y: 1, z: 5 }, HULL)!; expect(Math.abs(s.x)).toBeGreaterThan(8.9);
  });
});

describe.skipIf(!hasMap)('some hundred places in town', () => {
  let site: Site, spots: From[] = [], walls: Walls;
  beforeAll(async () => {
    const { net, place } = await import('./grounds'), town = await place([-1100, -1100, 1100, 1100]), rails = new Rails(net), cells = new Map<string, Street[]>(), across = new Map<string, Street[]>(), key = (x: number, z: number) => `${Math.floor(x / 200)}_${Math.floor(z / 200)}`, roll = dice(5);
    walls = new Walls(); for (const b of town.buildings) for (let i = 0; i < b.p.length; i += 2) { const j = (i + 2) % b.p.length; walls.add('house', b.p[i], b.p[i + 1], b.p[j], b.p[j + 1], -50, 400); }
    for (const [x, z] of town.trees) walls.addPost('tree', x, z, -50, 400);
    for (const r of town.roads) for (const [to, on] of [[cells, driven(r)], [across, crosses(r)]] as const) if (on) for (const k of new Set(Array.from({ length: r.p.length / 2 }, (_, i) => key(r.p[i * 2], r.p[i * 2 + 1])))) to.set(k, [...(to.get(k) ?? []), r as Street]);
    site = { streets: (x, z) => cells.get(key(x, z)) ?? [], mouths: (x, z) => across.get(key(x, z)) ?? [], level: ({ x, z }) => town.g(x, z), ground: { height: (x, z) => town.g(x, z), touch: (...a) => walls.touch(...a) }, clear: (ax, az, bx, bz, y) => walls.clear(ax, az, bx, bz, y), rails: (x, z) => rails.away(x, z), taken: () => false };
    const roads = town.roads.filter((r) => driven(r) && r.p.every((v) => Math.abs(v) < 950));
    while (spots.length < 160) { const { p, w } = roads[Math.floor(roll() * roads.length)], i = Math.floor(roll() * (p.length / 2 - 1)) * 2, l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) || 1, t = roll(), dx = (p[i + 2] - p[i]) / l, dz = (p[i + 3] - p[i + 1]) / l, k = w / 2 + 1.5, x = p[i] + dx * l * t - dz * k, z = p[i + 1] + dz * l * t + dx * k, y = town.g(x, z); if (y > 1 && !walls.touch(x, z, 0.3, y + 0.3, y + 1.8)) spots.push({ x, y, z, dx, dz }); }
  }, 120_000);
  for (const [name, hull, light, near] of [['the van', HULL, false, 30], ['the longest car', makeOf('delivery')!.build!.hull, false, 30], ['a bicycle', RIDE, true, 3]] as const) it(`have room for ${name}: level, off the rails, clear of walls, and near`, () => {
    const off: number[] = [], bad: string[] = [];
    for (const to of spots) {
      const s = placeFor(site, to, hull, light), at = `${Math.round(to.x)} ${Math.round(to.z)}`; if (!s) { bad.push(`${at}: none`); continue; }
      off.push(s.away);
      for (const p of ends(s, hull)) {
        const y = site.ground.height(p.x, p.z, s.y)!;
        if (walls.touch(p.x, p.z, hull.r, y + 0.4, y + 1.9)) bad.push(`${at}: in a wall`); if (site.rails(p.x, p.z) < HALF_TRAM + hull.r) bad.push(`${at}: on the rails`); if (y < 0.25) bad.push(`${at}: in the water`); if (Math.abs(y - s.y) > 0.45) bad.push(`${at}: on a slope`);
      }
    }
    off.sort((a, b) => a - b); expect(bad).toEqual([]); expect(off[Math.floor(off.length * 0.5)]).toBeLessThan(near / 3); expect(off[Math.floor(off.length * 0.95)]).toBeLessThan(near);
  }, 60_000);
});

/** Flat ground, cars without looks, and nobody about. */
function lot(seen: (x: number) => boolean = () => false) {
  const height = (x: number) => (x > 400 ? 0 : 1), walls = new Walls(), ground: Ground = { height, touch: (...a) => walls.touch(...a) };
  const drivers = new Drivers({ streets: () => [], height, blocked: () => false, tracks: [] }, dice(3)), looks = () => ({ group: new THREE.Group(), renderMirrors() {}, arm: () => undefined, rests() {}, seat() {}, update() {} }) as unknown as Looks;
  const around = { ground: Object.assign(ground, { walls }), gather: () => true, alight: Around.prototype.alight, near: () => ({ name: '', away: 0 }) } as unknown as Around, made: Motor[] = [], back: Motor[] = [];
  const w = new Walker(ground), rider = new Rider({ ground, walls, drivers, rails: { cross: () => undefined, away: () => Infinity }, people: (_x, _z, _f, out) => { out.length = 0; return out; }, room: () => false }, { notice() {}, bump() {}, kerb() {}, rail() {}, crash() {}, changed() {} });
  let next = 0; w.place(0, 1, 0, 0);
  const garage = new Garage({ drivers, place: () => ({ x: next++ * 8, y: 1, z: 3, yaw: 0, away: 1 }), car: (make) => { const car = new Fagleder({ edges: [], stops: [] } as never, { height } as never, around, looks(), make.build); made.push(car); return car; }, back: (car) => { back.push(car); }, riding: () => rider.thing, sees: seen });
  const far: TramView = { body: [{ x: 4000, y: 1, z: 4000 }], ahead: [], dx: 0, dz: -1, v: 0 };
  const run = (seconds: number, c = IDLE, tram = far) => { for (let t = 0; t < seconds; t += 1 / 30) { garage.step(1 / 30, c, [tram], []); if (garage.on) { w.x = garage.on.x; w.y = garage.on.y; w.z = garage.on.z; } drivers.step(1 / 30, w, tram, undefined, [], garage.moving); garage.look(); } };
  const get = (id = 'fagleder') => garage.spawn(makeOf(id)!, { x: 0, y: 1, z: 0, dx: 0, dz: -1 }, 0.5);
  return { garage, drivers, w, rider, run, get, made, back, walls };
}

describe('the garage', () => {
  it('puts each where there is room, as one of the traffic’s parked things', () => { const { garage, drivers, get } = lot(); for (const { id } of MAKES.slice(0, LIMIT)) expect(get(id)).toBeDefined(); expect(drivers.parked.length).toBe(LIMIT); expect(garage.slots.map((s) => s.thing)).toEqual(drivers.parked); expect(garage.moving).toEqual([]); });
  it(`has ${LIMIT} at the most: the one left alone the longest goes, those in sight last`, () => {
    const { garage, get, w } = lot(); for (let i = 0; i < LIMIT; i++) get(i % 2 ? 'bike' : 'fagleder'); const [first, second] = garage.slots;
    w.x = first.car!.x + 1.8; w.z = 3; garage.enter(garage.near(w)!.slot); garage.end(); get(); // the first was used just now
    expect(garage.slots.length).toBe(LIMIT); expect(garage.slots).toContain(first); expect(garage.slots).not.toContain(second);
    const watched = lot((x) => x < 20); for (let i = 0; i < LIMIT + 1; i++) watched.get(); expect(watched.garage.slots.map((s) => s.car!.x)).toEqual([0, 8, 16, 32, 40, 48]);
  });
  it('never takes the one that is driven or ridden', () => {
    const { garage, get, w, rider, drivers } = lot(); get('bike'); get(); const [bike, van] = garage.slots; w.x = 0; w.z = 3; rider.mount(w, drivers.parked[0], 'clear'); garage.look(); garage.enter(van); for (let i = 0; i < 12; i++) get('scooter');
    expect(garage.slots.length).toBe(LIMIT); expect(garage.slots).toContain(van); expect(garage.slots).toContain(bike);
  });
  it('leaves nothing behind when it is cleared, and gives the cars back to be used again', () => {
    const { garage, drivers, get, made, back, w } = lot(); get(); get('bike'); get(); garage.enter(garage.slots[0]); garage.clear();
    expect(drivers.parked).toEqual([]); expect(garage.slots).toEqual([]); expect(garage.on).toBeUndefined(); expect(garage.moving).toEqual([]); expect(back).toEqual(made); expect(garage.near(w)).toBeUndefined();
  });
  it('lets one in and out: it drives, brakes by itself when it is left, and stands there to be taken again', () => {
    const { garage, drivers, get, w, run } = lot(); get(); w.place(-1.6, 1, 3, 0); const { slot } = garage.near(w)!;
    const car = garage.enter(slot); expect(garage.on).toBe(car); expect(drivers.parked).toEqual([]); run(3, { ...IDLE, gas: 1 }); expect(car.car.kmh).toBeGreaterThan(35);
    expect(garage.leave(w)).toBe(true); expect(garage.on).toBeUndefined(); expect(garage.moving).toEqual([car]); run(6);
    expect(garage.moving).toEqual([]); expect(drivers.parked.length).toBe(1); expect(drivers.parked[0].z).toBeCloseTo(car.z); expect(garage.standing).toEqual([car]);
    w.place(car.x - 1.6, 1, car.z, 0); expect(garage.near(w)!.slot).toBe(slot); w.place(car.x - 6, 1, car.z, 0); expect(garage.near(w)).toBeUndefined();
  });
  it('gets out on the side with room, and stays in where there is none', () => {
    const { garage, get, w, walls, run } = lot(); get(); garage.enter(garage.slots[0]); walls.add('a', -1.3, -5, -1.3, 11, -5, 9); run(0.1); expect(garage.leave(w)).toBe(true); expect(w.x).toBeGreaterThan(CAR.width / 2);
    garage.enter(garage.slots[0]); walls.add('b', 1.3, -5, 1.3, 11, -5, 9); walls.add('c', -2, -0.2, 2, -0.2, -5, 9); walls.add('d', -2, 6.2, 2, 6.2, -5, 9); expect(garage.leave(w)).toBe(false); expect(garage.on).toBeDefined();
  });
  it('loses one that a tram has hit, and it is no way in meanwhile', () => {
    const { garage, get, w, run, drivers } = lot(); get(); w.place(-1.6, 1, 3, 0); run(0.1); const tram: TramView = { body: Array.from({ length: 20 }, (_, i) => ({ x: 0, y: 1, z: 4 + i * 1.5 })), ahead: [], dx: 0, dz: -1, v: 14 };
    run(0.1, IDLE, tram); expect(drivers.wrecks.length).toBe(1); expect(garage.near(w)).toBeUndefined(); expect(garage.standing).toEqual([]); run(5); expect(garage.slots).toEqual([]);
  });
  it('keeps count of a bicycle that is ridden away and thrown about', () => {
    const { garage, get, w, rider, drivers } = lot(); get('bike'); w.place(0.6, 1, 3, 0); const [slot] = garage.slots; rider.mount(w, rider.near(w)!, 'clear'); garage.look(); expect(garage.slots).toEqual([slot]);
    rider.crash(w, { nx: 1, nz: 0 }, 8, 0, 0); garage.look(); expect(garage.slots).toEqual([slot]); expect((drivers.wrecks[0] as Thing).made).toBe(slot.made);
  });
  it('is minded by the traffic: a car stops behind one that stands in its way', () => {
    const { garage, drivers, get, run } = lot(); get(); const x = garage.slots[0].car!.x, street: Street = { p: [x, 80, x, -80], w: 8 };
    drivers.movers.push({ kind: 'car', color: 0.5, x, y: 1, z: 30, yaw: 0, pitch: 0, roll: 0, street, seg: 0, t: 50, dir: 1, side: 0, ex: 0, ez: 0, rx: x, rz: 32.6, hx: 0, hz: -1, lx: x, lz: 30, v: 8, cruise: 8, careful: true, stuck: 0, rolled: 0, steer: 0 });
    run(4); expect(drivers.wrecks).toEqual([]); expect(drivers.movers[0].v).toBeLessThan(0.3); expect(drivers.movers[0].z).toBeGreaterThan(garage.slots[0].car!.z + 4);
  });
});

it('every vehicle on the list has its name in both languages', () => expect(MAKES.map((m) => m.name).filter((n) => !known(n))).toEqual([]));

describe('the cars', () => {
  const cars = MAKES.filter((m) => m.form), flat: Ground = { height: () => 0, touch: () => undefined };
  /** Seconds to 80 km/h, the top speed, metres from 50 km/h to a stop, and the hardest turn at 50 km/h. */
  const tried = (id: string) => {
    const { build } = makeOf(id)!, fresh = () => new Car(flat, undefined, build), run = (car: Car, s: number, c: typeof IDLE, until = () => false) => { let t = 0; while (t < s && !until()) { car.step(1 / 60, c); t += 1 / 60; } return t; };
    const a = fresh(), to80 = run(a, 60, { ...IDLE, gas: 1 }, () => a.kmh >= 80); run(a, 90, { ...IDLE, gas: 1 });
    const b = fresh(); run(b, 60, { ...IDLE, gas: 1 }, () => b.kmh >= 50); const from = { x: b.x, z: b.z }; run(b, 20, { ...IDLE, gas: -1 }, () => b.kmh < 1); const stop = Math.hypot(b.x - from.x, b.z - from.z);
    const c = fresh(); run(c, 60, { ...IDLE, gas: 1 }, () => c.kmh >= 50); let hard = 0; for (let i = 0; i < 90; i++) { c.step(1 / 60, { ...IDLE, turn: 1 }); hard = Math.max(hard, Math.abs(c.ay)); }
    return { to80, top: a.kmh, stop, hard };
  };
  it('each drives as its numbers say: the saloon fastest, the delivery van last, all of them within reason', () => {
    const all = Object.fromEntries(cars.map(({ id }) => [id, tried(id)]));
    for (const [id, t] of Object.entries(all)) { const { top } = makeOf(id)!.build!; expect(t.top, id).toBeGreaterThan(top * 3.6 * 0.85); expect(t.top, id).toBeLessThan(top * 3.6 * 1.03); expect(t.to80, id).toBeGreaterThan(2.5); expect(t.to80, id).toBeLessThan(14); expect(t.stop, id).toBeGreaterThan(6); expect(t.stop, id).toBeLessThan(30); }
    for (const id of ['small', 'estate', 'suv', 'taxi', 'delivery']) { expect(all[id].to80, id).toBeGreaterThan(all.saloon.to80); expect(all[id].hard, id).toBeLessThanOrEqual(all.saloon.hard + 0.01); }
    for (const id of ['small', 'saloon', 'estate', 'suv', 'taxi']) expect(all[id].to80, id).toBeLessThan(all.delivery.to80);
  });
  it.each(cars.map((m) => [m.id, m] as const))('the %s is of the size it says, on its wheels, with its driver under the roof', (_id, { form, build }) => {
    const f = form!, w = coachwork(f), box = new THREE.Box3(); for (const g of Object.values(w)) if (g.getAttribute('position')) { for (const v of g.getAttribute('position').array) if (!Number.isFinite(v)) throw new Error('a hole in it'); g.computeBoundingBox(); box.union(g.boundingBox!); }
    expect(box.max.z - box.min.z).toBeGreaterThan(f.long - 0.05); expect(box.max.z - box.min.z).toBeLessThan(f.long + 0.08); expect(box.max.y).toBeGreaterThan(f.high - 0.06); expect(box.max.y).toBeLessThan(f.high + 0.06); expect(box.min.y).toBeGreaterThan(0.1);
    expect(box.max.x).toBeLessThan(f.wide / 2 + 0.25); expect(w.paint.boundingBox!.max.x).toBeGreaterThan(f.wide / 2 - 0.02); // with its mirrors
    const { hull } = build!; expect(Math.max(...hull.at) + hull.r).toBeCloseTo(f.long / 2, 1); expect(hull.r).toBeCloseTo(f.wide / 2, 1); expect(hull.at.every((a, i) => !i || a - hull.at[i - 1] < 2 * hull.r)).toBe(true); // nothing slips in between
    expect(1.5 + placed(f).y + 0.12).toBeLessThan(f.high); expect(f.wheel).toBeGreaterThan(f.sill);
  });
  it('one from the menu is bent where it is hit, and only then', () => {
    const { garage, get, walls, run, made } = lot(), dents: number[][] = []; get('saloon'); made[0].model.dent = (...a) => { dents.push(a); };
    garage.enter(garage.slots[0]); run(1, { ...IDLE, gas: 1 }); expect(dents).toEqual([]); walls.add('a', -8, garage.on!.z - 12, 8, garage.on!.z - 12, -5, 9); run(3, { ...IDLE, gas: 1 });
    expect(dents.length).toBeGreaterThan(0); const [, z, , dz, deep] = dents[0]; expect(z).toBeLessThan(-1.5); expect(dz).toBeGreaterThan(0.9); expect(deep).toBeGreaterThan(0.03); // the nose, pushed back
  });
});
