import { describe, expect, it } from 'vitest';
import { Kind, LAMP } from '../src/shade/lamps';
import { ceiling, DECKS } from '../src/world/decks';
import { Index2d, inside, Near } from '../src/world/index2d';
import { allRoads, plainOf } from '../src/world/plain';
import { APART, shopLight, streetLamps, type Around } from '../src/world/streetlamps';
import { net, scenery, terrain, tracks } from './sidewalks.town';

const halls = [...net.depots.flatMap((d) => d.buildings.map((b) => b.p)), ...(net.landmarks ?? []).map((l) => l.p)];
async function made(key: string) {
  const cell = await terrain.around(key), size = net.chunkSize, x = cell.i * size, z = cell.j * size, index = new Map<string, Index2d>();
  const local = (a: number, b: number): Index2d => { const k = `${Math.floor(a / size)}_${Math.floor(b / size)}`; let i = index.get(k); if (!i) { const c = terrain.cells.get(k); index.set(k, i = new Index2d(c?.data, c && plainOf(c.data, c.i * size, c.j * size))); } return i; };
  const close = new Near(halls, x - 40, z - 40, size + 80);
  const at: Around = { road: (a, b, by) => local(a, b).road(a, b, by), building: (a, b, least = 0) => local(a, b).building(a, b, least) || close.has(a, b), height: (a, b) => terrain.height(a, b) ?? 0, rails: (a, b) => tracks.distance(a, b), platform: (a, b) => tracks.platform(a, b), town: scenery.town(cell), water: (a, b) => !!cell.data && (cell.data.areas.some((q) => q.t === 'w' && inside(a, b, q.p) && !q.o.some((h) => inside(a, b, h))) || cell.data.sea.some((q) => inside(a, b, q))) };
  const from = performance.now(), rows = streetLamps(allRoads(cell.data, x, z), { x, z, size }, at), took = performance.now() - from, near = streetLamps(cell.data?.roads ?? [], { x, z, size }, at);
  return { at, near: near.length / LAMP, took, lamps: Array.from({ length: rows.length / LAMP }, (_, i) => [...rows.subarray(i * LAMP, (i + 1) * LAMP)]), x, z, size };
}

describe('Street lamps', () => {
  it.each(['2_1', '3_-1', '0_1', '6_-5', '3_4', /* away from the lines */ '22_-8', '6_3', '-12_3', '7_-3', '5_1'])('light the streets of %s and stand in nobody\'s way', async (key) => {
    const { lamps, at, took, x, z, size } = await made(key);
    console.log(key, lamps.length, lamps.filter((l) => l[5] === Kind.hung).length, took.toFixed(0));
    expect(lamps.length).toBeGreaterThan(20); expect(lamps.length).toBeLessThan(420);
    for (const [i, [lx, ly, lz, dx, dz, kind, a, b]] of lamps.entries()) {
      for (let k = 0; k < i; k++) expect(Math.hypot(lamps[k][0] - lx, lamps[k][2] - lz)).toBeGreaterThanOrEqual(APART - 0.01);
      expect(Math.hypot(dx, dz)).toBeCloseTo(1, 4); expect(ly - at.height(lx, lz)).toBeGreaterThan(3); expect(ly - at.height(lx, lz)).toBeLessThan(12);
      if (kind !== Kind.post) { expect(a).toBeGreaterThan(2); expect(a).toBeLessThan(11); continue; }
      const px = lx - dx * b, pz = lz - dz * b; // its foot
      expect(px >= x && pz >= z && px < x + size && pz < z + size).toBe(true);
      expect(at.rails(px, pz)).toBeGreaterThan(2.3); expect(at.rails(lx, lz)).toBeGreaterThan(1.7); expect(at.platform(px, pz)).toBeGreaterThan(1.5);
      expect(at.building(px, pz)).toBe(false); expect(at.road(px, pz, 0.1)).toBe(false);
    }
  }, 60_000);
  it('come after those by the lines, which stand where they stood, and stand level with their street and never in water', async () => {
    let far = 0;
    for (const key of ['5_1', '7_-3', '3_-6', '-10_0', '2_3']) {
      const { lamps, near, at } = await made(key); far += lamps.length - near;
      for (const [x, , z, dx, dz, kind, , arm] of lamps.slice(near)) if (kind === Kind.post) { expect(at.water!(x - dx * arm, z - dz * arm)).toBe(false); expect(Math.abs(at.height(x - dx * arm, z - dz * arm) - at.height(x + dx * 3, z + dz * 3))).toBeLessThan(1.6); }
    }
    expect(far).toBeGreaterThan(200);
  }, 60_000);
  it('go on evenly from one square to the next away from the lines, and leave roads in the country dark', () => {
    const at: Around = { road: () => false, building: () => false, height: () => 10, rails: () => 99, platform: () => 99, town: () => false }, p = [-337, 250, 720, 262], far = 1 as const;
    const lay = (r: object, x: number): number[] => { const rows = streetLamps([{ t: 'r', w: 7, p, far, ...r }], { x, z: 0, size: 500 }, at); return Array.from({ length: rows.length / LAMP }, (_, i) => rows[i * LAMP]); };
    const all = [-500, 0, 500].flatMap((x) => lay({}, x)).sort((a, b) => a - b), gaps = all.slice(1).map((x, i) => x - all[i]);
    expect(all.length).toBeGreaterThan(35); expect(Math.min(...gaps)).toBeGreaterThan(24); expect(Math.max(...gaps)).toBeLessThan(32);
    expect(lay({ n: 1 }, 0)).toEqual([]); expect(lay({ n: 1, w: 4 }, 0)).toEqual([]); expect(lay({ t: 'f', w: 2.5 }, 0)).toEqual([]); // a country road, a drive, a path
    expect(lay({ n: 1, o: 1, w: 10 }, 0).length).toBeGreaterThan(15); // one half of a motorway
  });
  it('stays below every bridge', async () => {
    const keys = new Set(DECKS.flatMap((d) => Array.from({ length: Math.ceil(d.length / 10) + 1 }, (_, i) => { const q = d.at(Math.min(d.length, i * 10)); return `${Math.floor(q.x / net.chunkSize)}_${Math.floor(q.z / net.chunkSize)}`; }))), through: string[] = [];
    for (const key of keys) {
      const { lamps, at } = await made(key);
      for (const [x, y, z, dx, dz, kind, , arm] of lamps) for (const k of kind === Kind.post ? [0, arm] : [0]) { const ground = at.height(x - dx * k, z - dz * k), under = ceiling(x - dx * k, z - dz * k, ground); if (under !== undefined && under < y + 0.2) through.push(`${key}: ${x.toFixed(0)},${z.toFixed(0)}`); }
    }
    expect([...new Set(through)]).toEqual([]);
  }, 120_000);
  it('shines out of the shops on to the side the wall is seen from', () => {
    const rows = shopLight([{ ax: 0, az: 0, bx: 28, bz: 0, y: 5 }, { ax: 0, az: 0, bx: 2, bz: 0, y: 5 }]);
    expect(rows.length).toBe(2 * LAMP); expect(rows[0]).toBeCloseTo(7); expect(rows[1]).toBeCloseTo(6.9); expect(rows[2]).toBeLessThan(0); expect(rows[5]).toBe(Kind.shop); expect(rows[6]).toBeCloseTo(7);
  });
});
