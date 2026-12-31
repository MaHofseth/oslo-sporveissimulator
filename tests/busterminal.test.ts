/** Oslo bussterminal: lanes that a bus gets through, a roof high enough and dry below, platforms one can step up on, and nothing of it in the way of trams, streets or the old map. */
import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import type { NetworkData } from '../src/map';
// @ts-expect-error a tool without types
import { readSquare } from '../tools/squares.mjs';
import { CityGround } from '../src/car/ground';
import { Car, IDLE } from '../src/car/physics';
import { Walls } from '../src/car/walls';
import { DECKS, ceiling, out } from '../src/world/decks';
import { cover, roof } from '../src/world/land';
import { faceted } from '../src/world/terrain';
import { BUILDS, HALF, bus, type Kind } from '../src/world/areas/busterminal/busmodel';
import { Bus, STANDS, line, on, toBay, toStop } from '../src/world/areas/busterminal/buses';
import { BAYS, BLOCKS, DEPOT, FEET, HALL, KERB, LOOPS, MORE, PILLARS, PLATFORMS, ROUND, SOFFIT, STORE, TURN, at, bay, from, inRing, overhead, place, raised, settle, standing, taken, type Spot2 } from '../src/world/areas/busterminal/plan';
import { solids } from '../src/world/areas/busterminal/solid';

const net = JSON.parse(readFileSync(new URL('../public/map/network.json', import.meta.url), 'utf8')) as NetworkData, size = net.chunkSize, cells = new Map<string, { n: number; h: Float32Array }>();
const ground = (x: number, z: number): number => { const i = Math.floor(x / size), j = Math.floor(z / size), k = `${i}_${j}`; let c = cells.get(k); if (!c) { const { terrain } = readSquare(new URL(`../public/map/chunks/${k}.json`, import.meta.url)); const h = Float32Array.from(terrain.h as number[], (v) => v / 100); settle(h, terrain.n, i * size, j * size, size); cells.set(k, c = { n: terrain.n, h }); } return faceted(c.h, c.n, size, x - i * size, z - j * size); };
const land = (u: number, v: number): number => ground(...at(u, v));
const walls = new Walls(); walls.addShape('terminal', Float32Array.from(solids()), undefined, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], 0, solids().length / 3);
const LINES = [...LOOPS.map((l) => line(l, 6)), line([...ROUND, ...TURN.slice(1)]), ...MORE.map((l) => line(l, 6))];
afterEach(() => { place.there = true; });

/** The corners and sides of a bus with the middle of its front at (u, v). */
const outline = (kind: Kind, u: number, v: number, du: number, dv: number): Spot2[] => { const { long } = BUILDS[kind], out: Spot2[] = []; for (let d = 0; d <= long; d += 1) for (const s of [-HALF, HALF]) out.push([u - du * d - dv * s, v - dv * d + du * s]); return out; };

describe('the lanes of the bus terminal', () => {
  it('have room for a bus, between walls, pillars and platforms', () => {
    const wrong = new Set<string>();
    for (const [i, l] of LINES.entries()) for (let s = 8; s < l.length; s += 1) { const a = on(l, s - 5.9), b = on(l, s), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, [du, dv] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; for (const p of outline('town', b[0] + du * 2.7, b[1] + dv * 2.7, du, dv)) { const [x, z] = at(...p), y = ground(x, z); if (walls.touch(x, z, 0.1, y + 0.3, y + 3.3)) wrong.add(`wall at ${p.map((q) => q.toFixed(1))} on ${i}`); } for (const o of [-1, 0, 1]) if (raised(...at(b[0] - dv * o, b[1] + du * o)) > 0) wrong.add(`platform at ${b.map((q) => q.toFixed(1))} on ${i}`); }
    expect([...wrong]).toEqual([]);
  });
  it('pass between the pillars of the bridges over the yard', () => {
    const wrong = new Set<string>(); let n = 0;
    for (const d of DECKS) for (const p of d.plan.piers ?? []) for (const o of p.at) { const [x, , z] = out(d.at(p.s), o), [u, v] = from(x, z), r = typeof p.size === 'number' ? p.size : Math.max(...p.size) / 2; if (u < -110 || u > 180 || v < -40 || v > 70) continue; n++; for (const [i, l] of LINES.entries()) for (let s = 0; s < l.length; s += 0.5) { const q = on(l, s), e = Math.hypot(q[0] - u, q[1] - v); if (e < r + HALF + 0.25) wrong.add(`${d.plan.name} at ${u.toFixed(1)}, ${v.toFixed(1)}: ${e.toFixed(1)} m from lane ${i}`); } }
    expect(n).toBeGreaterThan(8); expect([...wrong]).toEqual([]);
  });
  it('are as high as the signs say, under the house, the store and the bridges', () => {
    let low = Infinity; for (const l of LINES) for (let s = 0; s < l.length; s += 1) { const [x, z] = at(...on(l, s)), y = ground(x, z), r = roof(x, z, y + 1); if (r !== undefined) low = Math.min(low, r - y); }
    expect(low).toBeGreaterThan(4.1); expect(low).toBeLessThan(5.6);
  });
  it('can be driven all the way round, and into a bay and out again', () => {
    const town = new CityGround(net, [], ground); town.walls.addShape('terminal', Float32Array.from(solids()), undefined, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], 0, solids().length / 3);
    const floor = { height: (x: number, z: number, y: number) => { const h = town.height(x, z, y); return h === undefined ? undefined : h + raised(x, z, true); }, touch: (...q: Parameters<CityGround['touch']>) => town.touch(...q), floor: town.floor.bind(town), water: town.water.bind(town), railed: town.railed.bind(town) } as unknown as CityGround;
    for (const [name, l] of [...LINES.map((l, i) => [`lane ${i}`, l] as const), ...[2, 9, 15, 19].map((n) => [`bay ${n}`, line([bay(n, -22), bay(n, 2)])] as const)]) {
      const car = new Car(floor), p = on(l, 1), q = on(l, 4), a = at(...p), b = at(...q); car.place(a[0], ground(...a), a[1], Math.atan2(a[0] - b[0], a[1] - b[1])); let s = 1;
      for (let t = 0; t < 400 && s < l.length - 4; t += 0.05) { for (const [u, v] = from(car.x, car.z); s < l.length - 4 && Math.hypot(on(l, s)[0] - u, on(l, s)[1] - v) < 4; s += 0.5); const [x, z] = at(...on(l, s)); let e = Math.atan2(car.x - x, car.z - z) - car.yaw; e -= Math.round(e / (2 * Math.PI)) * 2 * Math.PI; car.step(0.05, { ...IDLE, gas: car.speed < 6 ? 1 : 0, turn: Math.max(-1, Math.min(1, -e * 3)) }); expect(Math.abs(car.y - ground(car.x, car.z)), `${name} at ${s}`).toBeLessThan(0.45); }
      expect(s, name).toBeGreaterThanOrEqual(l.length - 4);
    }
  });
  it('lead into every bay, up to the platform and not onto it', () => { for (let n = 1; n < BAYS; n++) { for (let s = -9; s < 4; s += 0.5) expect(raised(...at(...bay(n, s))), `bay ${n} at ${s}`).toBe(0); const [x, z] = at(...bay(n, 7)); expect(raised(x, z), `bay ${n}`).toBe(KERB); } });
});

describe('the buses', () => {
  it('stand clear of walls, platforms and each other', () => {
    const all = STANDS.map(({ model, front, way }) => { const l = Math.hypot(...way); return outline(model as Kind, front[0], front[1], way[0] / l, way[1] / l); });
    all.forEach((o, i) => { for (const p of o) { const [x, z] = at(...p), y = ground(x, z); expect(walls.touch(x, z, 0.05, y + 0.3, y + 3.3), `wall by ${i} at ${p}`).toBeUndefined(); expect(raised(x, z), `platform under ${i} at ${p}`).toBe(0); } });
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) for (const p of all[i]) for (const q of all[j]) expect(Math.hypot(p[0] - q[0], p[1] - q[1]), `${i} and ${j}`).toBeGreaterThan(0.6);
  });
  it('drive their rounds without a jump, past those that stand, and come back to where they began', () => {
    const stood = STANDS.map(({ model, front, way }) => { const l = Math.hypot(...way), { long } = BUILDS[model as Kind]; return Array.from({ length: Math.ceil(long) }, (_, i): Spot2 => [front[0] - (way[0] / l) * (i + 0.5), front[1] - (way[1] / l) * (i + 0.5)]); });
    for (const [name, b] of [['bay 6', new Bus('long', 'green', toBay(6))], ['bay 11', new Bus('coach', 'dark', toBay(11))], ['C2', new Bus('bendy', 'red', toStop(2, -63.4))], ['C3', new Bus('town', 'green', toStop(3, -52))]] as const) {
      let last = b.sections(), legs = 0, leg = 0; const start = last[0], wrong = new Set<string>();
      for (let t = 0; t < 900 && legs < b.legs.length; t += 0.1) {
        b.step(0.1, () => false); const now = b.sections(); if (b.leg !== leg) { leg = b.leg; legs++; }
        now.forEach((s, i) => { const d = Math.hypot(s.u - last[i].u, s.v - last[i].v); if (d > 1.1) wrong.add(`${name}: ${d.toFixed(1)} m at once at ${s.u.toFixed(0)}, ${s.v.toFixed(0)}`); for (const p of outline(s.kind, s.u, s.v, s.du, s.dv)) { const [x, z] = at(...p), y = ground(x, z); if (walls.touch(x, z, 0.02, y + 0.3, y + 3.3)) wrong.add(`${name}: wall at ${p.map((q) => q.toFixed(0))}`); } stood.forEach((o, k) => { for (const q of o) for (let e = 1; e < BUILDS[s.kind].long; e += 1.5) if (Math.hypot(q[0] - (s.u - s.du * e), q[1] - (s.v - s.dv * e)) < 2 * HALF + 0.15) wrong.add(`${name}: meets the one that stands as ${k}, at ${s.u.toFixed(0)}, ${s.v.toFixed(0)}`); }); });
        last = now;
      }
      expect([...wrong].slice(0, 12), name).toEqual([]); expect(legs, name).toBe(b.legs.length); expect(Math.hypot(last[0].u - start.u, last[0].v - start.v), name).toBeLessThan(3);
    }
  });
  it('wait for whoever is in the way, and go on when they are gone', () => {
    const b = new Bus('town', 'green', toBay(6)), man: Spot2 = [60, 29.2]; let here = true; const blocked = (p: Spot2, r: number): boolean => here && Math.hypot(p[0] - man[0], p[1] - man[1]) < r;
    for (let t = 0; t < 120; t += 0.1) b.step(0.1, blocked); const [s] = b.sections(); expect(b.v).toBe(0); expect(s.u - man[0]).toBeGreaterThan(1.5); expect(s.u - man[0]).toBeLessThan(8);
    here = false; for (let t = 0; t < 20; t += 0.1) b.step(0.1, blocked); expect(b.sections()[0].u).toBeLessThan(40);
  });
  it('are cheap to draw', () => { for (const k of Object.keys(BUILDS) as Kind[]) { const g = bus(k), n = [g.paint, g.trim, g.lit].reduce((s, q) => s + (q.index ? q.index.count : q.getAttribute('position').count) / 3, 0); expect(n, k).toBeLessThan(1500); } });
});

describe('the house over it', () => {
  it('keeps the rain off the lanes and the platforms, and not off the yard', () => {
    for (const [u, v] of [[20, 5], [60, 27], [-70, 26], [-70, 5], [-106, 20], [150, 15]] as const) expect(cover(...at(u, v)), `${u}, ${v}`).toBe(SOFFIT);
    expect(cover(...at(100, -22))).toBe(STORE); for (const [u, v] of [[30, -10], [-70, -12], [60, 40]] as const) expect(overhead(...at(u, v)), `${u}, ${v}`).toBeUndefined();
    const [x, z] = at(-20, 10); expect(ceiling(x, z, land(-20, 10) + 1), 'under Nylandsbrua').toBeGreaterThan(7.5);
  });
  it('leaves the streets that go under it open', () => {
    // Vaterland, twice, and the two at the roundabout in the east, as OpenStreetMap has them.
    for (const l of [[[-114.3, 10.4], [-114.2, 25.8], [-114.6, 33.4]], [[-105.3, 33.1], [-106.6, 25.7], [-107.2, 15.8], [-107.6, 10.3]], [[154.5, 0], [155.2, 19], [155.1, 30], [153.7, 34]], [[163.5, 33.8], [162.4, 28.9], [161.9, 21.3], [161.6, 0]]] as Spot2[][]) { const w = line(l, 1); for (let s = 0; s < w.length; s += 0.5) { const [x, z] = at(...on(w, s)), y = ground(x, z); expect(walls.touch(x, z, 1.5, y + 0.3, y + 3), `street at ${on(w, s)}`).toBeUndefined(); } }
  });
  it('stands off the tracks of the trams, and carries nothing across Nylandsbrua but its trusses', () => {
    const rings = [HALL, DEPOT, ...FEET.map((f) => f.ring), ...BLOCKS.map((b) => b.ring), ...PLATFORMS.map((p) => p.ring)];
    for (const e of net.edges) if (!e.tunnel) for (let i = 0; i < e.p.length; i += 2) { const [u, v] = from(e.p[i], e.p[i + 1]); if (u < -200 || u > 220 || v < -60 || v > 80) continue; for (const r of rings) expect(inRing(r, u, v), `track at ${u}, ${v}`).toBe(false); for (const p of PILLARS) expect(Math.hypot(p.at[0] - u, p.at[1] - v)).toBeGreaterThan(2.2); }
    for (const b of BLOCKS) for (const [u] of b.ring) expect(u < -43 || u > -7).toBe(true);
  });
  it('is not there on the map with the old tracks, but the store is', () => {
    const old = JSON.parse(readFileSync(new URL('../public/old/network.json', import.meta.url), 'utf8')) as NetworkData, many = solids().length; standing(old); expect(place.there).toBe(false);
    expect(overhead(...at(20, 5))).toBeUndefined(); expect(raised(...at(20, 7))).toBe(0); expect(taken(...at(-150, 25))).toBe(false); expect(overhead(...at(100, -22))).toBe(STORE); expect(solids().length).toBeLessThan(many / 4); standing(net); expect(place.there).toBe(true);
  });
});
