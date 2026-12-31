import { readdirSync } from 'node:fs';
import { Notes } from '../src/world/knock/things';
import { Vector3 } from 'three';
import { HEDGE, hedges } from '../src/world/gardens';
// @ts-expect-error a tool without types
import { readSquare } from '../tools/squares.mjs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error a tool without types
import { along, fromUtm, toUtm } from '../tools/hedges.mjs';

type Hedge = { p: number[]; h: number };
/** A row 1 m wide along z = 0.8 from x = 5 to 25, `h` high, with a gate at 14 to 16 and a tree over 18 to 22. */
const land = (h: number, wide = 1) => (x: number, z: number): number | undefined => (x > 18 && x < 22 && Math.abs(z) < 4 ? 8 : x > 5 && x < 25 && Math.abs(z - 0.8) < wide / 2 && !(x > 14 && x < 16) ? h : 0.1);

describe('hedges between gardens', () => {
  it('are found beside the line, as high as they are, on through a small opening and under a tree', () => {
    const found: Hedge[] = along([[0, 0], [30, 0]], land(1.6)); expect(found).toHaveLength(1);
    const [{ p, h }] = found; expect(h).toBeCloseTo(1.6, 1);
    expect(p[0]).toBeGreaterThan(4); expect(p[0]).toBeLessThan(7); expect(p[p.length - 2]).toBeGreaterThan(23); expect(p[p.length - 2]).toBeLessThan(26);
    for (let i = 1; i < p.length; i += 2) expect(Math.abs(p[i] - 0.8)).toBeLessThan(0.6);
  });
  it('are not lawns, sheds, trees, houses or cars', () => {
    const line = [[0, 0], [30, 0]];
    expect(along(line, () => 0.2)).toEqual([]); expect(along(line, land(1.6, 8))).toEqual([]); expect(along(line, () => 7)).toEqual([]); expect(along(line, () => undefined)).toEqual([]);
    expect(along(line, (x: number, z: number) => (x > 5 && x < 9.5 && Math.abs(z) < 0.9 ? 1.5 : 0))).toEqual([]);
  });
  it('are not bushes, each of its own height and place', () => {
    expect(along([[0, 0], [30, 0]], (x: number, z: number) => (Math.floor(x) % 3 === 0 && Math.abs(z - (Math.floor(x / 3) % 2 ? 1.4 : -1.4)) < 0.6 ? 0.9 + (Math.floor(x / 3) % 3) * 0.9 : 0))).toEqual([]);
  });
  it('are asked for at the right place: UTM and back', () => {
    const [e, n] = toUtm(59.9185, 10.728); expect(e).toBeCloseTo(596613.5, 0); expect(n).toBeCloseTo(6643595.6, 0);
    const [lat, lon] = fromUtm(e, n); expect(lat).toBeCloseTo(59.9185, 7); expect(lon).toBeCloseTo(10.728, 7);
  });
  it('stand in the gardens of Frogner', () => {
    const dir = 'public/map/chunks/', length = (p: number[]) => { let m = 0; for (let i = 2; i < p.length; i += 2) m += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return m; };
    const metres = readdirSync(dir).filter((f) => /^-[23]_(-1|0)\.json$/.test(f)).map((f) => (readSquare(dir + f) as { hedges?: (Hedge & { k?: number })[] }).hedges?.filter((g) => !g.k).reduce((s, g) => s + length(g.p), 0) ?? 0);
    expect(metres).toHaveLength(4); for (const m of metres) expect(m).toBeGreaterThan(700);
  });
});

describe('garden faces seen from outside', () => {
  const flat = { height: () => 0, street: () => false, house: () => false, rails: () => 99, platform: () => 99 };
  it('keeps the last post with its panel and adds none at a square seam', () => {
    const wire = [{ p: [6, 2, 8.5, 2, 11, 2], h: 1.5, k: 4 as const }];
    for (const [x, triangles] of [[0, 20], [10, 24]]) {
      const notes = new Notes(), part = hedges(wire, x, 0, 10, flat, notes)!;
      expect(part.idx).toHaveLength(triangles * 3);
      expect(notes.rows.slice(7, 11)).toEqual([0, part.pos.length / 3, 0, part.idx!.length]);
    }
  });
  it('leaves out a fence that a wall hides, with a post where it ends, and keeps one that stands well over it', () => {
    const wall = { p: [2, 5, 7, 5], h: 1.5, k: 1 as const }, fence = (h: number) => ({ p: [2, 1, 4.5, 3.2, 5, 5.5, 7, 5.5], h, k: 4 as const }), alone = hedges([wall], 0, 0, 10, flat)!.idx!.length;
    const low = hedges([wall, fence(1.6)], 0, 0, 10, flat)!, high = hedges([wall, fence(2.2)], 0, 0, 10, flat)!, whole = hedges([fence(2.2)], 0, 0, 10, flat)!;
    expect(high.idx!.length - alone).toBe(whole.idx!.length);
    const left = low.idx!.length - alone; expect(left).toBeGreaterThan(0); expect(left).toBeLessThan(whole.idx!.length); expect(left % 60).toBe(12); // pieces of a post and four rails, and one post more
  });
  it('puts a wall right behind the sidewalk, before the land behind it goes up', () => {
    const at = { height: (_: number, z: number) => Math.max(0, z - 2.4), street: (_: number, z: number) => z < 2, house: () => false, rails: (_: number, z: number) => z + 3, platform: () => 99 };
    const { pos } = hedges([{ p: [1, 1.8, 8, 1.8], h: 1.5, k: 1 }], 0, 0, 10, at)!, z = Array.from(pos).filter((_, i) => i % 3 === 2);
    expect(Math.min(...z)).toBeGreaterThan(2); expect(Math.max(...z)).toBeLessThan(2.6); expect(Math.max(...Array.from(pos).filter((_, i) => i % 3 === 1))).toBeCloseTo(1.5, 1);
  });
  it('lays a coping on a wall as high as a yard needs', () => {
    const part = (h: number) => hedges([{ p: [2, 2, 4.5, 2], h, k: 1 }], 0, 0, 10, flat)!; expect(part(2.6).idx!.length - part(1.5).idx!.length).toBe(6 * 2 * 3); expect(Math.max(...Array.from(part(2.6).pos).filter((_, i) => i % 3 === 1))).toBeCloseTo(2.74, 2);
  });
  const straight = [2, 2, 4.5, 2];
  it.each([
    { name: 'straight hedge', p: straight, k: undefined, triangles: 18 },
    { name: 'bent hedge', p: [...straight, 4.5, 4.5], k: undefined, triangles: 28 },
    { name: 'wall', p: straight, k: 1 as const, triangles: 10 },
    { name: 'board fence', p: straight, k: 3 as const, triangles: 10 },
  ])('$name', ({ p, k, triangles }) => {
    const { pos, idx, nor, col, uv } = hedges([{ p, h: 1.5, k }], 0, 0, 10, flat)!;
    expect(idx).toHaveLength(triangles * 3);
    // Each leg is one piece. The two legs of the bend have one exposed end each.
    const perPiece = triangles / (p.length / 2 - 1);
    for (let i = 0; i < triangles; i++) {
      const j = 2 * Math.floor(i / perPiece);
      const middle = new Vector3((p[j] + p[j + 2]) / 2, 0.5, (p[j + 1] + p[j + 3]) / 2);
      const corners = idx!.subarray(3 * i, 3 * i + 3);
      const [a, b, c] = Array.from(corners, (v) => new Vector3().fromArray(pos, 3 * v));
      const outward = a.clone().add(b).add(c).divideScalar(3).sub(middle);
      const winding = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      const top = Math.min(a.y, b.y, c.y) > 1.35;
      for (const v of corners) {
        const normal = new Vector3().fromArray(nor!, 4 * v).normalize();
        expect(normal.dot(outward)).toBeGreaterThan(0);
        expect(normal.dot(winding)).toBeGreaterThan(0.9);
        if (top) expect(normal.y).toBeGreaterThan(0.95);
        expect(col![4 * v + 3]).toBe(k && !top ? 3 : 4);
        expect(uv![2 * v + 1]).toBe(k ? 0 : HEDGE);
      }
    }
  });
});
