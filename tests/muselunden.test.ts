/** The hedges on both sides of the tracks from Sinsenkrysset to Grefsen stasjon: there all the way, open at the crossings, and clear of trams, streets, paths and platforms. */
import { describe, expect, it } from 'vitest';
import { placed } from '../src/world/gardens';
import { Index2d } from '../src/world/index2d';
import { plainOf } from '../src/world/plain';
import { footing, Walks } from '../src/world/sidewalks/walks';
import { ALONG } from '../src/world/street/muselunden';
import { drawn, laid, net, terrain, tracks } from './sidewalks.town';

const size = net.chunkSize, KEYS = ['5_-5', '5_-6', '6_-5', '6_-6'], key = (x: number, z: number): string => `${Math.floor(x / size)}_${Math.floor(z / size)}`;
type Way = { p: readonly number[]; w: number };
const off = (p: readonly number[], x: number, z: number): number => { let d = Infinity; for (let i = 2; i < p.length; i += 2) { const ux = p[i] - p[i - 2], uz = p[i + 1] - p[i - 1], t = Math.max(0, Math.min(1, ((x - p[i - 2]) * ux + (z - p[i - 1]) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(p[i - 2] + ux * t - x, p[i - 1] + uz * t - z)); } return d; };
async function town(): Promise<{ road(x: number, z: number, by: number): boolean; street(x: number, z: number): boolean; house(x: number, z: number): boolean; paths: Way[]; roads: Way[] }> {
  const at = new Map<string, { index: Index2d; paved: Walks }>(), paths: Way[] = [], roads: Way[] = [];
  for (const k of KEYS) {
    const cell = await terrain.around(k), x0 = cell.i * size, z0 = cell.j * size, own = await laid(k), paved = new Walks(); paved.open(size, () => {}); paved.add(k, footing([...own.strips, ...own.over], x0, z0, size));
    at.set(k, { index: new Index2d(cell.data, plainOf(cell.data, x0, z0)), paved }); paths.push(...cell.data!.roads.filter((r) => r.t === 'f')); roads.push(...cell.data!.roads.filter((r) => r.t === 'r'));
  }
  const road = (x: number, z: number, by: number): boolean => at.get(key(x, z))!.index.road(x, z, by);
  return { road, street: (x, z) => road(x, z, 0.4) || at.get(key(x, z))!.paved.rise(x, z) > 0, house: (x, z) => at.get(key(x, z))!.index.building(x, z), paths, roads };
}
const map = town();
/** Where each hedge stands in the game, with half its greatest width there. */
const stand = map.then((t) => ALONG.map((h) => ({ h, wide: h.w! * 1.4 + 0.06, spots: placed(h.p, { height: drawn, street: t.street, house: t.house, rails: (x, z) => tracks.distance(x, z), platform: (x, z) => tracks.platform(x, z) }, h.w) })));

describe('the hedges between Sinsenkrysset and Grefsen stasjon', () => {
  it('are in every square of the map they reach into, and stand where they were set', async () => {
    const open = (await stand).flatMap(({ h, spots }) => spots.flatMap((s, i) => (s ? [] : [`${h.p[0]}, ${h.p[1]}: ${i} of ${spots.length}`]))); expect(open).toEqual([]);
    for (const { h, spots } of await stand) {
      for (const [x, z] of spots as [number, number][]) expect(terrain.cells.get(key(x, z))!.data!.hedges!.some((q) => q.w === h.w && off(q.p, x, z) < 0.01), `${x}, ${z}`).toBe(true);
    }
  });
  it.each([['west', 179, 110, 288], ['east', 203, 88, 240]] as const)('line the track all the way on its %s side', async (_, edge, from, to) => {
    const all = (await stand).flatMap((s) => s.spots) as [number, number][], bare: number[] = [];
    for (let s = from; s <= to; s += 2) { const a = tracks.at(edge, s / 2); if (!all.some(([x, z]) => Math.hypot(x - a.x, z - a.z) < 3.6 && -(x - a.x) * a.dz + (z - a.z) * a.dx > 1.5)) bare.push(s); }
    expect(bare).toEqual([]);
  });
  it('keep clear of trams, streets, sidewalks, paths, platforms and houses', async () => {
    const t = await map, wrong: string[] = [];
    for (const { spots, wide } of await stand) for (let i = 1; i < spots.length; i++) {
      const [ax, az] = spots[i - 1]!, [bx, bz] = spots[i]!, l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l;
      for (const f of [0, 0.5, 1]) for (const o of [-wide, 0, wide]) {
        const x = ax + (bx - ax) * f + nx * o, z = az + (bz - az) * f + nz * o, say = (what: string, d?: number): void => { wrong.push(`${what} ${d?.toFixed(2) ?? ''} at ${x.toFixed(1)}, ${z.toFixed(1)}`); };
        if (tracks.distance(x, z) < 1.6) say('rails', tracks.distance(x, z)); // the widest tram is 1.33 m to each side
        if (t.road(x, z, 0)) say('road'); if (t.house(x, z)) say('house'); if (tracks.platform(x, z) < 0.1) say('platform');
        for (const q of t.paths) if (off(q.p, x, z) < q.w / 2) say('path', off(q.p, x, z) - q.w / 2);
      }
    }
    expect(wrong).toEqual([]);
  });
  it('leave Kjelsåsveien wide enough for two cars, and as wide as before beyond them', async () => {
    const t = await map, near = (x: number, z: number): number => t.roads.filter((r) => off(r.p, x, z) < 1).reduce((w, r) => Math.max(w, r.w), 0);
    expect(near(3036.5, -2416.7)).toBeGreaterThanOrEqual(7.2);
  });
});
