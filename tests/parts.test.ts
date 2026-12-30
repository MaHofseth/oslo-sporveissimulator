import { describe, expect, it } from 'vitest';
// @ts-expect-error the tools are plain JavaScript
import { BY_HAND, byHand, cut, parts, pinched, tidy } from '../tools/parts.mjs';

type Ring = [number, number][];
const size = (p: Ring): number => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
const U: Ring = [[0, 0], [30, 0], [30, 20], [20, 20], [20, 8], [10, 8], [10, 20], [0, 20]];

describe('houses in steps', () => {
  it('lose the spikes that rounding makes, and only those', () => {
    const sound: Ring = [[0, 0], [300, 0], [300, 4], [310, 4], [310, 200], [0, 200]]; expect(tidy(sound)).toEqual(sound); expect(pinched(sound)).toBe(false);
    expect(tidy([[0, 0], [300, 0], [300, 200], [300, 200], [0, 200], [0, 201], [0, 200]])).toEqual([[0, 0], [300, 0], [300, 200], [0, 200]]);
    expect(tidy([[-47145, -32243], [-47151, -32199], [-46980, -32177], [-46981, -32177], [-46975, -32222]])).toHaveLength(4);
    expect(pinched([[0, 0], [300, 200], [300, 0], [0, 200]])).toBe(true); expect(pinched([[0, 0], [300, 0], [0, 20]])).toBe(true);
  });
  it('are cut without losing any of the ground they stand on', () => {
    for (const ring of [U, [...U].reverse() as Ring]) for (const [axis, at, n] of [[0, 15, 2], [1, 12, 3], [1, 8.02, 3], [0, 10, 2]] as const) { const p = (cut(ring, axis, at) as Ring[][]).flat(); expect(p, `${axis} ${at}`).toHaveLength(n); expect(p.reduce((s, r) => s + size(r), 0)).toBeCloseTo(480, 0); }
  });
  it('get a part for a tower over shops, turned as the house is', () => {
    const c = Math.cos(0.5), s = Math.sin(0.5), turn = ([u, v]: [number, number]): [number, number] => [100 + u * c - v * s, 50 + u * s + v * c], ring = ([[0, 0], [60, 0], [60, 40], [0, 40]] as Ring).map(turn);
    const dom = (x: number, z: number): number => { const u = (x - 100) * c + (z - 50) * s, v = -(x - 100) * s + (z - 50) * c; return u > 40 && v > 15 ? 40 : 7; }, l = parts(ring, dom) as Ring[];
    expect(l).toHaveLength(3); expect(l.reduce((t, r) => t + size(r), 0)).toBeCloseTo(2400, -1); expect(l.some((r) => Math.abs(size(r) - 500) < 30)).toBe(true);
  });
  it('come apart into rings without a yard when they have some, and lose no ground either', () => {
    const ring: Ring = [[0, 0], [60, 0], [60, 40], [0, 40]], yards: Ring[] = [[[10, 10], [25, 10], [25, 30], [10, 30]], [[35, 10], [35, 30], [50, 30], [50, 10]]], dom = (x: number, z: number): number => (yards.some((h) => x > h[0][0] && x < Math.max(...h.map((q) => q[0])) && z > 10 && z < 30) ? 0 : z > 30 ? 20 : 9);
    for (const p of [ring, [...ring].reverse() as Ring]) { const l = parts(p, dom, yards) as Ring[]; expect(l.length).toBeGreaterThan(2); expect(l.reduce((t, r) => t + size(r), 0)).toBeCloseTo(1800, -1); for (const r of l) expect(pinched(tidy(r.map((q) => q.map((v) => Math.round(v * 10)))))).toBe(false); }
    expect(parts(ring, (x: number, z: number) => (dom(x, z) ? 9 : 0), yards)).toBeUndefined();
  });
  it('stay whole under a roof that only slopes, or with a mast on it', () => {
    const ring: Ring = [[0, 0], [40, 0], [40, 20], [0, 20]]; expect(parts(ring, (_x: number, z: number) => 8 + z * 0.3)).toBeUndefined(); expect(parts(ring, (x: number, z: number) => (Math.hypot(x - 20, z - 10) < 1 ? 25 : 9))).toBeUndefined();
  });
  it('are cut by hand without a gap and without two parts in one place', () => {
    for (const h of BY_HAND) { const l = (h.parts as number[][]).map(([a, b, c, d]) => [a, b, c, d]); for (const [i, a] of l.entries()) for (const b of l.slice(i + 1)) expect(Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.01 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.01, `${h.name}: ${a} over ${b}`).toBe(false); }
    const maria = BY_HAND.find((h: { name: string }) => h.name === 'Mariakvartalet'), ring = ([[45.6, 36.4], [-45.6, 36.4], [-41.4, -36.4], [45.2, -36.4]] as Ring).map(([u, v]): [number, number] => [maria.x + u * maria.ux + v * maria.uz, maria.z + u * maria.uz - v * maria.ux]);
    const l: { ring: Ring; m: number[] }[] = byHand(maria, ring); expect(l).toHaveLength(13); expect(l.every((q) => q.ring.length > 3 && !pinched(q.ring.map(([x, z]) => [x * 10, z * 10])))).toBe(true); const all = l.reduce((n, q) => n + size(q.ring), 0); expect(all).toBeGreaterThan(size(ring) * 0.55); expect(all).toBeLessThan(size(ring) * 0.75); // the rest is the yard
  });
});
