import { describe, expect, it } from 'vitest';
// @ts-expect-error a tool without types
import { apart, pieces } from '../tools/apart.mjs';
// @ts-expect-error a tool without types
import { together } from '../tools/metro.mjs';

type Q = { x: number; z: number; s: number; y: number; w: number; dx: number; dz: number; one?: boolean; narrow?: number; move?: number };
/** A straight road along x, `z` metres to the side, sampled every 2 m. */
const road = (z: number, y: number, w: number, one = false, length = 100): Q[] => Array.from({ length: length / 2 + 1 }, (_, i) => ({ x: 2 * i, z, s: 2 * i, y, w, dx: 1, dz: 0, ...(one && { one }) }));
const edge = (q: Q): number => (q.narrow ?? q.w) / 2;

describe('carriageways that lie over each other at different heights', () => {
  it('are both narrowed, in proportion, until a wall has room between them', () => {
    const a = road(0, 10, 10), b = road(8, 14, 8, true); apart([a, b]); const p = a[20], q = b[20]; expect(p.narrow).toBeLessThan(10); expect(q.narrow).toBeLessThan(8); expect(edge(p) + edge(q)).toBeLessThanOrEqual(7.5); expect(edge(p) + edge(q)).toBeGreaterThan(6.9); expect(p.move).toBeUndefined();
  });
  it('are left alone at one height, with room enough, on a bridge, or where they run into each other', () => {
    for (const [z, y] of [[8, 10.4], [12, 14], [1, 14]] as const) { const a = road(0, 10, 8), b = road(z, y, 8); apart([a, b]); expect(a.some((q) => q.narrow || q.move), `${z} ${y}`).toBe(false); }
    const a = road(0, 10, 8), b = road(6, 16, 8).map((q) => ({ ...q, bridge: true })); apart([a, b]); expect(a.some((q) => q.narrow)).toBe(false);
  });
  it('are moved apart, a metre at most, only where no width would do, and not at their ends', () => {
    const a = road(0, 10, 7), b = road(4.8, 13, 7); apart([a, b]); expect(a[25].narrow).toBe(5); expect(a[25].move! * b[25].move!).toBeLessThan(0); // each to its own side
    expect(-a[25].dz * a[25].move! + a[25].dx * a[25].move!).toBeLessThan(0); for (const q of [...a, ...b]) expect(Math.abs(q.move ?? 0)).toBeLessThanOrEqual(1); expect(a[0].move).toBeUndefined();
  });
  it('are cut into pieces that join', () => {
    const l = road(0, 10, 8).map((q) => ({ ...q, ...(q.x > 30 && q.x < 60 && { narrow: 6, move: 0.5 }) })), of = (x: number): Q => l[Math.round(x / 2)], out = pieces([[0, 0], [100, 0]], 8, of) as { p: [number, number][]; w: number }[];
    expect(out.map((o) => o.w)).toEqual([8, 6, 8]); expect(out[0].p[0]).toEqual([0, 0]); expect(out[2].p.at(-1)).toEqual([100, 0]); for (let i = 1; i < 3; i++) expect(Math.hypot(out[i].p[0][0] - out[i - 1].p.at(-1)![0], out[i].p[0][1] - out[i - 1].p.at(-1)![1])).toBeLessThan(0.6);
    expect(out[1].p[2][1]).toBeCloseTo(0.5); expect(pieces([[0, 0], [40, 0], [100, 0]], 8, () => undefined)).toEqual([{ p: [[0, 0], [40, 0], [100, 0]], w: 8 }]);
  });
});

describe('tracks that part at points', () => {
  const track = (dz: number, y: (x: number) => number, x0 = 0) => ({ a: 0, b: 1, length: 60, xz: Array.from({ length: 31 }, (_, i) => [x0 + 2 * i, dz * Math.max(0, i - 2) * 0.2]), y: Array.from({ length: 31 }, (_, i) => y(x0 + 2 * i)) });
  it('lie at one height while they share a bed, and keep their own farther out', () => { const a = track(0, () => 10), b = track(1, (x) => 10 + x * 0.01); together([a, b]); expect(Math.abs(a.y[8] - b.y[8])).toBeLessThan(0.05); expect(b.y[30]).toBeCloseTo(10.6); expect(a.y[0]).toBe(10); });
  it('do not pull at the track they go on as', () => { const a = track(0, (x) => 10 + x * 0.05), b = track(0, (x) => 10 + x * 0.05, 60), was = [...a.y, ...b.y]; together([a, b]); [...a.y, ...b.y].forEach((y, i) => expect(y).toBeCloseTo(was[i], 3)); });
});
