/**
 * Along every track of the metro and the trams, in the open and in tunnels, on today's map and on the historical one: no tree, bush, tuft of grass, hedge or garden fence stands in the
 * room of a train. The measure is in planting.ts. What the special places draw is inway.test.ts's.
 */
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { NetworkData } from '../src/map';
import { Mesher, type Forest } from '../src/world/mesh';
import { CLEAR, planting } from '../src/world/planting';
import { Brush } from '../src/world/west/brush';
import { ALONG } from '../src/world/street/muselunden';
import { standing } from '../src/world/west/models';
import { slices } from './inway';
import { network, planted, rooms, type Hit } from './planting';

/** The squares with a track in them or just outside. */
const beside = (net: NetworkData): string[] => {
  const S = net.chunkSize, near = new Set<string>(); for (const e of net.edges) for (let i = 0; i < e.p.length; i += 2) for (const a of [-4, 4]) for (const b of [-4, 4]) near.add(`${Math.floor((e.p[i] + a) / S)}_${Math.floor((e.p[i + 1] + b) / S)}`);
  return net.chunks.filter((k) => near.has(k));
};
/** Whether it is one of the hedges set by hand between the rails and the kerb past Muselunden: there is no room for them further off. muselunden.test.ts holds them 1.6 m from the track. */
const set = (h: Hit): boolean => h.kind === 'hedge' && ALONG.some(({ p }) => p.some((x, i) => i % 2 === 0 && Math.hypot(x - h.x, p[i + 1] - h.z) < 8));
const told = (l: readonly Hit[]): string[] => l.map((h) => `${h.kind} at ${h.x.toFixed(1)}, ${h.z.toFixed(1)}, track ${h.edge}${h.tunnel ? ', in the tunnel' : ''}`);
const one = (kind: Forest['kind'], x: number, y: number, z: number): Forest => ({ kind, matrix: Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]), color: new Float32Array(3), sphere: [0, 0, 0, 1] });

describe('how far it is from the tracks', () => {
  const tube = { q: [{ x: 0, z: -3 }, { x: 0, z: 3 }, { x: 20, z: 3 }, { x: 20, z: -3 }], low: 0, high: 6 };
  const far = (land: number, open = Infinity) => planting({ distance: () => open }, [tube], () => land);
  it('is nothing in a tunnel that the land lies lower than, and room enough beside its wall', () => {
    expect(far(1)(10, 0)).toBe(0); expect(far(5.6)(10, 2.9)).toBe(0); expect(far(1)(10, 4)).toBeCloseTo(CLEAR + 1); expect(far(1)(10, -8)).toBeCloseTo(CLEAR + 5); expect(far(1, 2)(10, 4)).toBe(2);
  });
  it('is as far as to the open tracks on top of one, and away from it', () => { expect(far(5.8)(10, 0)).toBe(Infinity); expect(far(12, 7)(10, 0)).toBe(7); expect(far(1, 40)(10, 60)).toBe(40); });
  it('leaves room beside the wall of a hall, too, however high the land is', () => {
    const at = planting({ distance: () => 50 }, [], () => 100, [[0, -3, 0, 3, 20, 3, 20, -3]]); expect(at(10, 0)).toBe(0); expect(at(10, 5)).toBeCloseTo(CLEAR + 1.7); expect(at(10, 60)).toBe(50);
  });
});

describe.skipIf(!existsSync('public/map/network.json'))('the room of the trains', () => {
  it.each(['map', 'old'] as const)('has nothing in it that grows, and no garden fence, on the map in public/%s', async (dir) => {
    const net = network(dir), all = beside(net), changed = new Set(net.changed), keys = dir === 'old' ? all.filter((k) => changed.has(k)) : all, { look, count, over } = rooms(net, CLEAR), closer = rooms(net, 1.6), hits: Hit[] = [];
    for await (const s of planted(net, keys)) { const l = look(s); hits.push(...l.filter((h) => !set(h)), ...(l.some(set) ? closer.look(s) : [])); }
    console.log(dir, keys.length, 'squares', JSON.stringify({ count, over }));
    expect(told(hits)).toEqual([]);
    for (const kind of ['tree', 'bush', 'tuft', 'hedge', 'fence'] as const) expect(count[kind], kind).toBeGreaterThan(1000);
    // Something put in a tunnel, on an open track and beside one must be found, or not.
    const [deep, open] = [true, false].map((t) => slices(net).find((s) => s.metro && s.tunnel === t)!), put = (s: typeof deep, off: number): Hit[] => look({ key: '', x0: 0, z0: 0, rows: [], forests: [one('wild', s.x - s.dz * off, s.y, s.z + s.dx * off)] });
    expect(put(deep, 0)).toHaveLength(1); expect(put(open, 2)).toHaveLength(1); expect(put(open, 200)).toHaveLength(0);
  }, 600_000);
  it('has no posts of the roofs over the platforms of the railway at Skøyen in it, on the historical map', () => {
    const net = network('old'), { look } = rooms(net, 1.2), bank = standing(net).filter((s) => Math.hypot(s.x + 2820, s.z + 470) < 1); expect(bank).toHaveLength(1);
    const [{ model, p, x, z }] = bank, out = new Mesher(x, z, true); model.make(new Brush(out, () => 3), p, []);
    expect(told(look({ key: '', x0: x, z0: z, rows: [], forests: [], edge: out.part() }))).toEqual([]);
  });
});
