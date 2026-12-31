/** The fences along the open tracks on the ground of the real map: that they are there where the lines have ground of their own, and open where one crosses the rails or gets on. */
import { describe, expect, it } from 'vitest';
import type { ChunkData } from '../src/map';
import { hedges, placed } from '../src/world/gardens';
import { inside, Index2d } from '../src/world/index2d';
import { CENTRE, split } from '../src/world/ground';
import { fences, tramside } from '../src/world/lineside';
import { plainOf } from '../src/world/plain';
import { Walks } from '../src/world/sidewalks/walks';
import { footing } from '../src/world/sidewalks/walks';
import { drawn, laid, net, terrain, tracks } from './sidewalks.town';

const size = net.chunkSize;
interface Chunk { key: string; tram: number[][]; metro: number[][]; roads: { p: number[]; w: number }[]; had: NonNullable<ChunkData['hedges']>; street(x: number, z: number): boolean; house(x: number, z: number): boolean }
const made = new Map<string, Promise<Chunk>>();
/** One chunk as chunk.worker.ts makes it. */
const chunk = (key: string): Promise<Chunk> => { let c = made.get(key); if (!c) made.set(key, c = make(key)); return c; };
async function make(key: string): Promise<Chunk> {
  const cell = await terrain.around(key), { data } = cell, x0 = cell.i * size, z0 = cell.j * size, index = new Index2d(data, plainOf(data, x0, z0)), own = await laid(key), paved = new Walks();
  paved.open(size, () => {}); paved.add(key, footing([...own.strips, ...own.over], x0, z0, size));
  const stones = new Set((tracks.touching.get(key) ?? []).filter((r) => !net.edges[r.edge].metro).flatMap((r) => split(r, tracks, (x, z) => index.street(x, z))).flatMap(({ kind, p }) => (kind === 'ballast' ? p.flatMap((x, i) => (i % 2 ? [] : [`${x}_${p[i + 1]}`])) : [])));
  const street = (x: number, z: number): boolean => index.road(x, z, 0.4) || paved.rise(x, z) > 0, house = (x: number, z: number): boolean => index.building(x, z);
  const at = { height: drawn, street, house, stones: (x: number, z: number) => stones.has(`${x}_${z}`) };
  return { key, tram: tramside(tracks, key, data, at).map((f) => f.p), metro: fences(tracks, key, data, at).map((f) => f.p), roads: data?.roads ?? [], had: data?.hedges ?? [], street, house };
}
const near = (p: readonly number[], x: number, z: number): number => { let best = Infinity; for (let i = 2; i < p.length; i += 2) { const ux = p[i] - p[i - 2], uz = p[i + 1] - p[i - 1], t = Math.max(0, Math.min(1, ((x - p[i - 2]) * ux + (z - p[i - 1]) * uz) / (ux * ux + uz * uz || 1))); best = Math.min(best, Math.hypot(p[i - 2] + ux * t - x, p[i - 1] + uz * t - z)); } return best; };
const keyOf = (x: number, z: number): string => `${Math.floor(x / size)}_${Math.floor(z / size)}`;

/** The stretches the fences were missed on, as pieces of track: its edge, from and to so many metres. */
const STRETCHES: readonly [name: string, edge: number, from: number, to: number][] = [
  ['Forskningsparken to Blindern', 538, 960, 1290], ['Blindern to Forskningsparken', 576, 930, 1260],
  ['Holtet to Jomfrubråten', 104, 60, 837], ['Jomfrubråten to Holtet', 152, 0, 839],
  ['Sørli to Sæter', 93, 0, 1445], ['Sæter to Bråten', 80, 110, 705], ['Sæter to Ljabru', 66, 130, 700],
];
/** Of the places every 4 m along a stretch with room beside them (no street, path, house, platform or other track), how many have a fence or wall within 15 m on that side, or a hedge that leaves no room for one before it. */
async function fenced([, edge, from, to]: (typeof STRETCHES)[number]): Promise<{ left: [number, number]; right: [number, number]; bare: string[] }> {
  const e = net.edges[edge], out = { left: [0, 0] as [number, number], right: [0, 0] as [number, number], bare: [] as string[] }; let s = 0;
  for (let i = 1; i < e.y.length; i++) {
    s += Math.hypot(e.p[2 * i] - e.p[2 * i - 2], e.p[2 * i + 1] - e.p[2 * i - 1]); if (s < from || s > to || i % 2) continue;
    const a = tracks.at(edge, i), c = await chunk(keyOf(a.x, a.z));
    for (const [side, name] of [[1, 'right'], [-1, 'left']] as const) {
      const spot = (r: number): [number, number] => [a.x - a.dz * r * side, a.z + a.dx * r * side], [x, z] = spot(3.6);
      if ([3.1, 3.6, 4.3, 5].some((r) => c.street(...spot(r)) || c.house(...spot(r))) || tracks.platform(x, z) < 8 || tracks.distance(...spot(6)) < 5 || c.roads.some((q) => near(q.p, ...spot(3.1)) < q.w / 2 + 0.35)) continue;
      const all = [...c.tram, ...c.metro, ...c.had.filter((h) => h.k).map((h) => h.p)]; let found = c.had.some((h) => !h.k && [3.1, 3.6].every((r) => near(h.p, ...spot(r)) < 0.75));
      for (let r = 2.8; r < 15 && !found; r += 0.5) found = all.some((p) => near(p, ...spot(r)) < 0.6);
      out[name][1]++; if (found) out[name][0]++; else out.bare.push(`${name} ${s.toFixed(0)} m (${x.toFixed(0)},${z.toFixed(0)})`);
    }
  }
  return out;
}
/** The middle of the turning loop at Ljabru. */
const LOOP = [4058, 7248] as const;

describe('the fences along the tracks', () => {
  it.each(STRETCHES)('stand on both sides, %s', async (...stretch) => {
    const { left, right, bare } = await fenced(stretch), [on, of] = [left[0] + right[0], left[1] + right[1]];
    console.log(stretch[0], 'left', left.join('/'), 'right', right.join('/'), bare.join('; ').slice(0, 700));
    expect(of).toBeGreaterThan(20); expect(on / of, bare.slice(0, 12).join('; ')).toBeGreaterThan(0.9);
  });
  it('leave the grass inside the loop at Ljabru open', async () => {
    const [x, z] = LOOP, all = (await Promise.all([[x - 40, z - 40], [x + 40, z - 40], [x - 40, z + 40], [x + 40, z + 40]].map(([u, v]) => chunk(keyOf(u, v))))).flatMap((c) => c.tram); let least = Infinity;
    for (const p of all) least = Math.min(least, near(p, x, z)); expect(least).toBeGreaterThan(near(net.edges[66].p, x, z) + 2.8);
  });
  it('leave the ways over the rails and to the platforms open, and stand clear of the trams', async () => {
    const wrong: string[] = [], keys = new Set(net.edges.filter((e) => !e.metro && !e.tunnel && e.lines?.some((l) => l === '13' || l === '19')).flatMap((e) => e.p.flatMap((x, i) => (i % 2 ? [] : [keyOf(x, e.p[i + 1])])))); let metres = 0;
    for (const key of keys) { const c = await chunk(key); for (const p of c.tram) for (let i = 0; i < p.length; i += 2) {
      const [x, z] = [p[i], p[i + 1]], at = `${x.toFixed(0)},${z.toFixed(0)}`;
      if (tracks.distance(x, z) < 2.84) wrong.push(`${tracks.distance(x, z).toFixed(2)} m from the rails at ${at}`);
      if (tracks.platform(x, z) < 5) wrong.push(`by a platform at ${at}`);
      if (inside(x, z, CENTRE)) wrong.push(`in town at ${at}`);
      if (c.house(x, z)) wrong.push(`in a house at ${at}`);
      if (!i) continue;
      // Not a piece of it across a road or a path either.
      const l = Math.hypot(x - p[i - 2], z - p[i - 1]), n = Math.ceil(l / 0.5); metres += l;
      for (let k = 0; k <= n; k++) { const u = p[i - 2] + ((x - p[i - 2]) * k) / n, v = p[i - 1] + ((z - p[i - 1]) * k) / n; if (c.street(u, v)) { wrong.push(`in a street at ${at}`); break; } if (c.roads.some((r) => near(r.p, u, v) < r.w / 2 + 0.3)) { wrong.push(`in a road at ${at}`); break; } }
    } }
    console.log('tram fences', metres.toFixed(0), 'm;', wrong.length, 'wrong');
    expect(metres).toBeGreaterThan(5000); expect(wrong.slice(0, 12)).toEqual([]);
  });
});

it('puts a post at each end of every wire run, including openings but excluding square seams', async () => {
  let runs = 0, panels = 0, triangles = 0;
  for (const key of ['7_12', '-3_1', '6_-7', '-2_-1', '8_13']) {
    const { street, house, tram, metro, had } = await chunk(key), [x0, z0] = key.split('_').map(Number).map((v) => v * size);
    const at = { street, house, height: drawn, rails: (x: number, z: number) => tracks.distance(x, z), platform: (x: number, z: number) => tracks.platform(x, z) };
    const wire: Chunk['had'] = [...tram, ...metro].map((p) => ({ p, k: 4, h: 1.5 }));
    for (const fence of [...wire, ...had.filter((f) => f.k === 4)]) {
      const spots = placed(fence.p, at, fence.w), part = hedges([fence], x0, z0, size, at);
      const posts: number[][] = [];
      if (part) {
        const { pos } = part;
        triangles += part.idx!.length / 3;
        // Each strip has two faces. Only uprights span the full height.
        for (let j = 0; j < pos.length; j += 24) if (pos[j + 10] - pos[j + 1] >= fence.h - 0.01)
          posts.push([x0 + (pos[j] + pos[j + 3]) / 2, z0 + (pos[j + 2] + pos[j + 5]) / 2]);
      }
      let count = 0;
      for (let i = 1; i < spots.length; i++) {
        const a = spots[i - 1], b = spots[i];
        if (!a || !b || keyOf(...b) !== key) continue;
        panels++; count++;
        if (!spots[i + 1]) { runs++; count++; }
        for (const [x, z] of [...(!spots[i - 2] ? [a] : []), ...(!spots[i + 1] ? [b] : [])])
          expect(posts.some(([u, v]) => Math.hypot(x - u, z - v) < 0.1), `post at ${x}, ${z}`).toBe(true);
      }
      expect(posts).toHaveLength(count);
    }
  }
  console.log({ runs, panels, triangles });
  expect(runs).toBeGreaterThan(0);
  expect(triangles).toBe(20 * panels + 4 * runs);
});
