import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { Vector2 } from 'three';
import { describe, expect, it } from 'vitest';
import type { ChunkData, NetworkData } from '../src/map';
import { gates, orient } from '../src/world/buildings';
import { FRONTS } from '../src/world/houses/fronts';
import { Index2d } from '../src/world/index2d';
import { allRoads, plainOf } from '../src/world/plain';
import { Scenery } from '../src/world/scenery';
import { Terrain } from '../src/world/terrain';
// @ts-expect-error tools are plain JavaScript
import { bankless, lids } from '../tools/bankless.mjs';
// @ts-expect-error tools are plain JavaScript
import { believable, cityChunks, dress, fill, groundOf, hallOf, looks, measure, paved } from '../tools/city.mjs';
// @ts-expect-error tools are plain JavaScript
import { unproject } from '../tools/geo.mjs';

const chunk = (more: Partial<ChunkData> = {}): ChunkData => ({ terrain: { n: 1, h: [0, 0, 0, 0] }, buildings: [], roads: [], areas: [], sea: [], trees: [], ...more });
const square = (x: number, z: number, w: number, d = w): [number, number][] => [[x, z], [x + w, z], [x + w, z + d], [x, z + d], [x, z]];
const area = (p: readonly number[]): number => { let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return Math.abs(a / 2); };

describe('a large hall', () => {
  it('gets a front of its own, unless it is old, tall or small', () => {
    expect(hallOf({ building: 'warehouse' }, 4000, 9)).toBe(16); expect(hallOf({ building: 'retail' }, 4000, 9)).toBe(17); expect(hallOf({ building: 'sports_centre' }, 1800, 9)).toBe(18);
    expect(hallOf({ building: 'warehouse', start_date: '1910' }, 4000, 9)).toBeUndefined(); expect(hallOf({ building: 'retail' }, 4000, 20)).toBeUndefined(); expect(hallOf({ building: 'warehouse' }, 300, 9)).toBeUndefined(); expect(hallOf({ building: 'apartments' }, 4000, 9)).toBeUndefined();
  });
});
describe('a house as the laser saw it', () => {
  const ring: [number, number][] = [[5000, 5000], [5012, 5000], [5012, 5009], [5000, 5009]];
  it('has the eaves and the roof that were measured', () => { const d = dress(7, { building: 'house' }, 108, ring, 7, [52, 31, 2]); expect(d.eaves).toBeCloseTo(5.2); expect(d.rise).toBeCloseTo(3.1); expect(d.form).toBe(2); expect(Math.floor(d.y / 10)).toBe(2); expect(FRONTS[d.front]).toBeDefined(); });
  it('and those the map guesses where nothing was measured', () => { const d = dress(7, { building: 'house' }, 108, ring, 7); expect(d.eaves).toBe(7); expect(d.rise).toBe(0); expect(d.y).toBeLessThan(10); });
});
describe('the town away from the lines, packed and read again', () => {
  const house = { e: { id: 7, tags: { building: 'house' } }, outer: square(-480.3, 520.4, 9.5, 12), holes: [], size: 114, h: 6 };
  const block = { e: { id: 8, tags: { building: 'apartments' } }, outer: square(-300, 600, 60), holes: [square(-285, 615, 30)], size: 2700, h: 15 };
  const road = { e: { id: 9, tags: { highway: 'residential' } }, t: 'r', w: 6.5, p: [[-515, 700], [-300.2, 710.1], [-120, 640]] };
  const c = { ...chunk(), far: { houses: [house, block], roads: [road] } } as ChunkData & { far?: unknown };
  fill(new Map([['-1_1', c]]), 500);
  const { buildings, roads } = plainOf(c, -500, 500);

  it('puts houses where they stand, to the decimetre', () => {
    expect(c.far).toBeUndefined();
    expect(buildings[0].p).toEqual([-480.3, 520.4, -470.8, 520.4, -470.8, 532.4, -480.3, 532.4]);
    expect(buildings[1].o).toHaveLength(1); expect(area(buildings[1].o[0])).toBeCloseTo(900, 0);
    for (const b of buildings) { expect(b.c).toMatch(/^#[0-9a-f]{6}$/); expect(FRONTS[b.f!]).toBeDefined(); }
  });
  it('and streets', () => { expect(roads).toEqual([{ t: 'r', w: 6.5, p: [-515, 700, -300.2, 710.1, -120, 640], far: 1 }]); });
  it('with their heights, crossings, one way, narrow ones with kerbs and those without a pavement', () => {
    const e = { id: 10, tags: { highway: 'residential' } }, d = { ...chunk({ terrain: { n: 1, h: [1250, 1250, 1250, 1250] } }), far: { houses: [], roads: [
      { e, t: 'r', w: 7, p: [[-400, 700], [-300, 700]], lift: () => [0, 1250, 400, 1290, 1000, 1301] }, { e, t: 'r', w: 4, k: 1, o: 1, p: [[-400, 800], [-300, 800]] },
      { e, t: 'r', w: 7, n: 1, p: [[-400, 900], [-300, 900]] }, { e, t: 'x', w: 3, p: [[-350, 695], [-350, 705]] }, { e, t: 'f', w: 2.5, p: [[-350, 705], [-350, 790]] }] } } as unknown as ChunkData;
    fill(new Map([['-1_1', d]]), 500); const all = allRoads(d, -500, 500);
    expect(all[0]).toMatchObject({ t: 'r', w: 7, h: [0, 1250, 400, 1290, 1000, 1301] }); expect(all[0].n).toBeUndefined(); expect(all[0].o).toBeUndefined();
    expect(all[1]).toMatchObject({ t: 'r', w: 4, k: 1, o: 1 }); expect(all[2]).toMatchObject({ t: 'r', n: 1 }); expect(all[2].h).toBeUndefined(); expect(all.slice(3).map((r) => r.t)).toEqual(['x', 'f']);
    expect(allRoads(d, -500, 500)).toBe(all); // the beds are kept by the list
  });
  it('knows them when somebody asks what is there', () => {
    const at = new Index2d(c, plainOf(c, -500, 500));
    expect(at.building(-475, 525)).toBe(true); expect(at.building(-490, 525)).toBe(false); expect(at.road(-300, 712)).toBe(true); expect(at.road(-300, 730)).toBe(false);
  });
});

describe('a house nobody has looked at', () => {
  it('is dressed by what it is', () => {
    expect(looks(1, { building: 'garage' }, 30, 3)).toMatchObject({ small: true, use: 4 });
    expect(looks(1, { building: 'garages' }, 900, 2.6)).toMatchObject({ small: true, use: 4 }); // a row of doors
    expect(looks(1, { building: 'garages' }, 900, 7)).toMatchObject({ small: false, use: 5, front: 2 }); // a house of them
    expect(looks(1, { building: 'greenhouse' }, 900, 3)).toMatchObject({ use: 9, front: 15 });
    expect(looks(1, { building: 'church' }, 500, 9)).toMatchObject({ front: 8, use: 8 });
    expect(looks(1, { building: 'detached' }, 120, 6).use).toBe(1);
    expect(looks(1, { building: 'apartments', start_date: '2015' }, 600, 18)).toMatchObject({ front: 6, use: 3 });
    expect(looks(1, { building: 'yes' }, 20, 3).small).toBe(true);
    expect(looks(5, { building: 'yes' }, 600, 15)).toEqual(looks(5, { building: 'yes' }, 600, 15));
  });
  it('gets no spire for a roof where a tree hangs over it', () => {
    const shed = square(0, 0, 6, 3).slice(0, 4), villa = square(0, 0, 12, 9).slice(0, 4);
    expect(believable(10.6, 1, shed, true)).toBeCloseTo(0.675, 2); // a tree
    expect(believable(11, 2, villa, false)).toBeCloseTo(3.375, 2);
    expect(believable(4.4, 2, villa, false)).toBe(4.4); // steep, but a roof
    expect(believable(6.5, 4, villa, false)).toBe(6.5); // the ridge runs across the house: there is more to rise over
    expect(believable(0, 0, villa, false)).toBe(0);
  });
  it('is measured from the surface and the ground', () => {
    const p = square(0, 0, 20, 10).slice(0, 4), flat = (h: number) => () => h;
    expect(measure(p, flat(19), flat(10))).toEqual([90, 0, 0]);
    // A ridge along the house, 6 metres to the eaves, 3 up.
    const [eaves, rise, form] = measure(p, (_: number, z: number) => 16 + 3 * (1 - Math.abs(z - 5) / 5), flat(10));
    expect(form).toBe(2); expect(eaves / 10).toBeCloseTo(6, 0); expect(Math.abs(rise / 10 - 3)).toBeLessThan(0.7);
    expect(measure(p, (x: number) => 16 + 3 * (1 - Math.abs(x - 10) / 10), flat(10))[2]).toBe(4); // across it
  });
});

describe('garages', () => {
  // As buildings.ts turns every outline: the outside is to the side that the shoelace says.
  const ring = (w: number, d: number) => orient([[0, 0], [w, 0], [w, d], [0, d]].map(([x, z]) => new Vector2(x, z)), true), road = (at: number) => (_: number, z: number, by: number) => Math.abs(z - at) < 2 + by;
  const middle = (r: ReturnType<typeof ring>, i: number) => [(r[i].x + r[(i + 1) % r.length].x) / 2, (r[i].y + r[(i + 1) % r.length].y) / 2];
  it('are marked in the map, but for houses of several floors', () => { expect(looks(1, { building: 'garages' }, 200, 2.5).doors).toBe(true); expect(looks(1, { building: 'garage' }, 24, 2.5).doors).toBe(true); expect(looks(1, { building: 'garages' }, 900, 7).doors).toBe(false); expect(looks(1, { building: 'shed' }, 24, 2.5).doors).toBe(false); });
  it('have their doors towards the street', () => {
    const row = ring(30, 6); for (const [at, z] of [[-6, 0], [12, 6]]) expect([...gates(row, road(at))].map((i) => middle(row, i)[1])).toEqual([z]);
    const one = ring(4, 6); for (const [at, z] of [[-6, 0], [12, 6]]) expect([...gates(one, road(at))].map((i) => middle(one, i))).toEqual([[2, z]]);
  });
  it('have them on both sides if the row is deep, and somewhere if no street is near', () => { expect(gates(ring(30, 11), road(-6)).size).toBe(2); expect(gates(ring(30, 6)).size).toBe(1); const one = ring(4, 6), [i] = gates(one); expect(middle(one, i)[0]).toBe(2); });
});

describe('the ground between the halls', () => {
  it('is what the map says is there', () => {
    expect([{ landuse: 'industrial' }, { amenity: 'parking' }, { landuse: 'railway' }, { railway: 'rail' }].map(groundOf)).toEqual([0, 0, 1, 2]);
    expect([{ amenity: 'parking', parking: 'underground' }, { amenity: 'parking', surface: 'gravel' }, { railway: 'rail', tunnel: 'yes' }, { railway: 'rail', bridge: 'yes' }, { railway: 'subway' }, { landuse: 'grass' }].map(groundOf)).toEqual(Array(6).fill(undefined));
  });
  it('comes back where it was laid, in the chunks of the rows that ask for it alone', () => {
    // Alnabru, in the chunk from 7000, -2000.
    const node = (id: number, x: number, z: number) => { const [lat, lon] = unproject(x, z); return { type: 'node', id, lat, lon }; }, own = chunk(), town = chunk();
    const list = [node(1, 7100, -1900), node(2, 7200, -1900), node(3, 7200, -1800), node(4, 7100, -1800), { type: 'way', id: 9, nodes: [1, 2, 3, 4, 1], tags: { landuse: 'industrial' } }, { type: 'way', id: 10, nodes: [1, 3], tags: { railway: 'rail' } }];
    paved(new Map([['14_-4', own], ['0_0', town]]), 500, list); const p = plainOf(own, 7000, -2000);
    expect(p.asphalt).toHaveLength(1); expect(area(p.asphalt[0])).toBeCloseTo(10000, -2); expect(p.stones).toEqual([]); expect(p.tracks).toHaveLength(1);
    for (const [i, v] of [7100, -1900, 7200, -1800].entries()) expect(p.tracks[0][i]).toBeCloseTo(v, 0); expect(town.plain).toBeUndefined();
  });
});

const hasMap = existsSync('public/map/network.json');
describe.skipIf(!hasMap)('on the map', () => {
  const net: NetworkData = JSON.parse(readFileSync('public/map/network.json', 'utf8')), size = net.chunkSize, filled: string[] = [...cityChunks()].filter((k) => net.chunks.includes(k));
  const read = (k: string): ChunkData => JSON.parse(readFileSync(`public/map/chunks/${k}.json`, 'utf8')), corner = (k: string): [number, number] => k.split('_').map((v) => +v * size) as [number, number];
  const all = filled.map((k) => { const data = read(k); return { k, data, ...plainOf(data, ...corner(k)) }; });

  it('is only where it is asked for', () => { const asked = new Set(filled); for (const f of readdirSync('public/map/chunks')) { const k = f.replace('.json', ''); if (net.chunks.includes(k) && !asked.has(k)) expect(read(k).plain, k).toBeUndefined(); } });
  it('has thousands of houses, whole and of a size a house may have', () => {
    let n = 0;
    for (const { k, buildings } of all) for (const b of buildings) {
      n++; expect(b.p.length, k).toBeGreaterThanOrEqual(6); expect(b.p.every(Number.isFinite), k).toBe(true); expect(area(b.p), `${k} ${b.p.slice(0, 2)}`).toBeGreaterThan(8);
      expect(b.h).toBeGreaterThanOrEqual(2); expect(b.h).toBeLessThan(121); expect(FRONTS[b.f!], k).toBeDefined(); expect(b.c, k).toMatch(/^#[0-9a-f]{6}$/);
      expect([Math.floor(b.p[0] / size), Math.floor(b.p[1] / size)].join('_')).toBe(k);
    }
    expect(n).toBeGreaterThan(9000);
  });
  it('has no house twice, there and along the lines', () => {
    for (const { k, data, buildings } of all) { const had = new Set(data.buildings.map((b) => `${b.p[0]},${b.p[1]},${b.h}`)); for (const b of buildings) expect(had.has(`${b.p[0]},${b.p[1]},${b.h}`), `${k} ${b.p.slice(0, 2)}`).toBe(false); }
  });
  it('stands off the tracks in the open', () => {
    const cells = new Map<string, [number, number, number][]>(); for (const e of net.edges) if (!e.tunnel) for (let i = 0; i < e.p.length; i += 2) { const c = `${Math.floor(e.p[i] / 50)}_${Math.floor(e.p[i + 1] / 50)}`; if (!cells.has(c)) cells.set(c, []); cells.get(c)!.push([e.p[i], e.p[i + 1], e.third ? 4 : 45]); }
    for (const { k, buildings } of all) for (const { p } of buildings) for (let i = 0; i < p.length; i += 2) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [x, z, off] of cells.get(`${Math.floor(p[i] / 50) + a}_${Math.floor(p[i + 1] / 50) + b}`) ?? []) expect(Math.hypot(x - p[i], z - p[i + 1]), `${k} ${p.slice(0, 2)}`).toBeGreaterThan(off);
  });
  it('changes nothing of the ground by the tracks, and has no made-up houses of its own', async () => {
    const real = globalThis.fetch, k = filled.map((q) => all.find((a) => a.k === q)!).sort((a, b) => b.buildings.length - a.buildings.length)[0].k;
    globalThis.fetch = (async (u: string) => { const f = `public/${u.replace(/^\//, '')}`; return existsSync(f) ? { ok: true, json: async () => JSON.parse(readFileSync(f, 'utf8')) } : { ok: false, status: 404 }; }) as never;
    try {
      const terrain = new Terrain(net, ''), scenery = new Scenery(net, terrain), cell = await terrain.around(k), { data } = cell;
      expect(scenery.extras(cell, new Index2d(data, plainOf(data, ...corner(k))), () => 10).buildings).toEqual([]);
      expect(Math.max(...scenery.density(cell))).toBeGreaterThan(0.5);
    } finally { globalThis.fetch = real; }
  });
});

describe('a street away from the lines, measured higher than its land', () => {
  const p = [60, 0, 260, 0], way = (h: number[], q: number[]): number[] => bankless([{ h, p: q }], [], (x: number) => (x < 100 ? 5 : 14.5))(h, q);
  it('lies on the land where that is far below, and keeps its height where they are close', () => {
    const h = way([0, 1550, 2000, 1550], p), at = (s: number): number => { let i = 2; while (i < h.length - 2 && h[i] < s * 10) i += 2; return h[i + 1]; };
    expect(at(0)).toBe(500); expect(at(8)).toBe(500); expect(at(120)).toBe(1550); expect(h.at(-2)).toBe(2000);
  });
  it('stays as it is where the two are nearly level', () => { expect(way([0, 1490, 300, 1500], [200, 0, 230, 0])).toEqual([0, 1490, 300, 1500]); });
  it('lies over a shallow tunnel of the metro, and not over one that is deep', () => {
    const edge = (y: number) => ({ tunnel: true, third: true, p: Array.from({ length: 41 }, (_, k) => [100, k * 2 - 40]).flat(), y: Array(41).fill(y) }), h0 = [0, 1000, 2000, 1000], p0 = [0, 0, 200, 0], over = (y: number): number[] => bankless([{ h: h0, p: p0 }], [], () => 10, lids([edge(y)]))(h0, p0);
    const h = over(4); expect(Math.max(...h.filter((_, i) => i % 2))).toBe(1170); expect(h[1]).toBe(1000); expect(h.at(-1)).toBe(1000); expect(over(-20)).toEqual([0, 1000, 2000, 1000]);
  });
  it('still meets the others where it did', () => {
    const a = { h: [0, 1550, 500, 1550, 1000, 1550], p: [0, 0, 100, 0] }, b = { h: [0, 1550, 1000, 1650], p: [50, 0, 50, 100] }, down = bankless([a, b], [], (_: number, z: number) => (z > 10 ? 3 : 14)), one = down(a.h, a.p) as number[], two = down(b.h, b.p) as number[];
    expect(two[1]).toBeLessThan(1500); const k = one.indexOf(500); expect(k % 2).toBe(0); expect(one[k + 1]).toBe(two[1]);
  });
});
