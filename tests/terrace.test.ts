/** Streets on top of a wall, right beside another one: their footways lie as high as they do, and the wall below is one even face of stone. */
import { describe, expect, it } from 'vitest';
import { Mesher } from '../src/world/mesh';
import { Bed, bedAt } from '../src/world/street/bed';
import { footways } from '../src/world/street/ledge';
import { fencedBy, terraces } from '../src/world/street/terrace';
import { town } from './clearways';

const the = town();
/** The upper street of each, from one end of its wall to the other, how far out its footway goes at least, how far down the wall is there, and on which side (1 left). */
const PLACES: readonly { name: string; line: readonly (readonly [number, number])[]; out: number; down: number; side: 1 | -1 }[] = [
  { name: 'by Uranienborg kirke, over Briskebyveien', line: [[-404.5, -408.1], [-457.3, -348.7], [-463.3, -341.6], [-472.5, -330.9], [-497.1, -302.3], [-503.2, -295.2], [-541.8, -250.9]], out: 5.5, down: 2, side: 1 },
  { name: 'by Kontraskjæret, over Rådhusgata', line: [[487, 846.05], [526.4, 864], [532, 866.5]], out: 4.7, down: 2, side: 1 },
];
const S = 500, key = (x: number, z: number): string => `${Math.floor(x / S)}_${Math.floor(z / S)}`;

describe('a street on top of a wall beside another one', () => {
  for (const { name, line, out, down, side } of PLACES) it(`${name}, has its whole footway at its own height, and an even wall below it`, async () => {
    const t = await the, piles = new Map<string, ReturnType<typeof t.pile>>(), off: string[] = []; let looked = 0;
    const drawn = (x: number, z: number): number => { const k = key(x, z); let p = piles.get(k); if (!p) piles.set(k, p = t.pile(k)); return Math.max(...p.pile.through(x, z).filter((h) => h.what === 'the ground').map((h) => h.y)); };
    for (let i = 1; i < line.length; i++) {
      const [[ax, az], [bx, bz]] = [line[i - 1], line[i]], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
      for (let s = 0.5; s < l; s++) {
        const at = (o: number): [number, number] => [ax + ux * s - uz * o * side, az + uz * s + ux * o * side], y = t.height(...at(0)); looked++;
        for (let o = 3.6; o <= out; o += 0.25) for (const h of [t.height(...at(o)), drawn(...at(o))]) if (Math.abs(h - y) > 0.12) off.push(`${at(o).map(Math.round)}: ${(h - y).toFixed(2)} at ${o}`);
        if (!(y - drawn(...at(out + 2.2)) > down * 0.8)) off.push(`${at(out).map(Math.round)}: no wall`);
      }
    }
    expect(looked).toBeGreaterThan(40); expect(off).toEqual([]);
    // The wall itself, square by square: its upper edge follows the street, and its line has no corners.
    const from = line[0], to = line[line.length - 1], long = Math.hypot(to[0] - from[0], to[1] - from[1]); let metres = 0;
    for (const k of new Set(line.map(([x, z]) => key(x, z)))) {
      const [i, j] = k.split('_').map(Number);
      for (const w of bedAt((i + 0.5) * S, (j + 0.5) * S)!.terraces((x, z) => t.map(x, z) ?? 0)) {
        const mine = w.at.filter((q) => key(q.x, q.z) === k && line.slice(1).some(([bx, bz], n) => { const [ax, az] = line[n], l = Math.hypot(bx - ax, bz - az), a = ((q.x - ax) * (bx - ax) + (q.z - az) * (bz - az)) / l, d = Math.abs((q.x - ax) * (bz - az) - (q.z - az) * (bx - ax)) / l; return a > 0 && a < l && d < 8; }));
        for (let n = 2; n < mine.length; n++) {
          const [a, b, c] = mine.slice(n - 2, n + 1), l = Math.hypot(c.x - a.x, c.z - a.z), f = l ? Math.hypot(b.x - a.x, b.z - a.z) / l : 0; if (l > 6 || l < 0.2) continue;
          expect(Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) / l).toBeLessThan(0.15); expect(Math.abs(b.top - a.top - (c.top - a.top) * f)).toBeLessThan(0.08);
          metres += Math.hypot(c.x - b.x, c.z - b.z);
        }
      }
    }
    expect(metres).toBeGreaterThan(long * 0.85);
  }, 300_000);

  it('has a face of stone that looks out over the lower street, on from square to square, and stands before the ground', async () => {
    const t = await the, grid = (x: number, z: number): number => t.map(x, z) ?? 0; const ends: number[][] = [];
    for (const [i, j] of [[-1, -1], [-2, -1]]) {
      const x0 = i * S, z0 = j * S, m = new Mesher(x0, z0, true); terraces(m, bedAt(x0 + 250, z0 + 250)!.terraces(grid), x0, z0, S, () => false); const p = m.part()!; let seen = 0;
      for (let v = 0; v < p.pos.length / 3; v++) {
        const x = p.pos[v * 3] + x0, z = p.pos[v * 3 + 2] + z0; if (x < -545 || x > -410 || z < -400 || z > -250) continue;
        if (Math.abs(x + 500) < 0.4) ends.push([x, p.pos[v * 3 + 1], z]);
        const nx = p.nor![v * 4] / 127, nz = p.nor![v * 4 + 2] / 127, out = -nx * 0.755 - nz * 0.656; if (out < 0.9) continue; seen++; // Briskebyveien lies that way
        expect(t.height(x - 0.755 * 0.1, z - 0.656 * 0.1)).toBeLessThan(47);
      }
      expect(seen).toBeGreaterThan(100);
    }
    expect(ends.filter((e) => ends.some((f) => f !== e && Math.hypot(e[0] - f[0], e[1] - f[1], e[2] - f[2]) < 0.05)).length).toBeGreaterThan(ends.length * 0.9);
  }, 300_000);

  // Its very ends run into the bank beside them (0.5 m at (-588, 273)); along it the ground before it is as level as the street below.
  it('has no heap of earth at its foot by Kontraskjæret, nor round the corner by Observatoriegata', async () => {
    const t = await the, grid = (x: number, z: number): number => t.map(x, z) ?? 0, at: number[] = [], up: string[] = [];
    for (const [x0, z0, x1, z1] of [[522, 865, 548, 884], [-600, 265, -585, 285]]) for (const w of bedAt((x0 + x1) / 2, (z0 + z1) / 2)!.terraces(grid)) for (const q of w.at.slice(1, -1)) if (q.x > x0 && q.x < x1 && q.z > z0 && q.z < z1) { at.push(q.x); const by = q.foot - t.height(q.x + q.ux * 1.4, q.z + q.uz * 1.4); if (by > 0.15) up.push(`${Math.round(q.x)}, ${Math.round(q.z)}: ${by.toFixed(2)}`); }
    expect(at.length).toBeGreaterThan(15); expect(up).toEqual([]);
  }, 300_000);

  it('stands clear of every track, street and footway, all over the map', async () => {
    const t = await the, grid = (x: number, z: number): number => t.map(x, z) ?? 0, bad: string[] = [], C = 10; let looked = 0;
    // Tracks in the open by squares of 10 m, each point with its height.
    const rails = new Map<string, number[]>(); for (const e of t.net.edges) if (!e.tunnel) for (let i = 1; i < e.y.length; i++) for (const f of [0, 0.5]) { const x = e.p[i * 2 - 2] + (e.p[i * 2] - e.p[i * 2 - 2]) * f, z = e.p[i * 2 - 1] + (e.p[i * 2 + 1] - e.p[i * 2 - 1]) * f, k = `${Math.floor(x / C)},${Math.floor(z / C)}`, l = rails.get(k), q = [x, z, e.y[i - 1], e.p[i * 2] - e.p[i * 2 - 2], e.p[i * 2 + 1] - e.p[i * 2 - 1]]; if (l) l.push(...q); else rails.set(k, q); }
    for (const k of t.net.chunks) {
      const [i, j] = k.split('_').map(Number), x0 = i * S, z0 = j * S, bed = bedAt(x0 + 250, z0 + 250); if (!bed) continue;
      const m = new Mesher(x0, z0, true); terraces(m, bed.terraces(grid), x0, z0, S, () => false); const p = m.part(); if (!p) continue;
      for (let v = 0; v + 1 < p.pos.length / 3; v++) for (const f of v % 4 === 3 ? [0] : [0, 0.5]) { // the corners of each stone, and halfway along its sides
        const at = (n: number): number => p.pos[v * 3 + n] + (p.pos[v * 3 + 3 + n] - p.pos[v * 3 + n]) * f, x = at(0) + x0, y = at(1), z = at(2) + z0; looked++;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = rails.get(`${Math.floor(x / C) + a},${Math.floor(z / C) + b}`) ?? []; for (let q = 0; q < l.length; q += 5) { const n = Math.hypot(l[q + 3], l[q + 4]) || 1, along = ((x - l[q]) * l[q + 3] + (z - l[q + 1]) * l[q + 4]) / n, off = Math.abs((x - l[q]) * l[q + 4] - (z - l[q + 1]) * l[q + 3]) / n; if (Math.abs(along) < 1.5 && off < 1.75 && y > l[q + 2] + 0.1 && y < l[q + 2] + 4) bad.push(`${Math.round(x)}, ${Math.round(z)}: ${off.toFixed(1)} m from a track`); } }
        for (const r of bed.near(x, z)) if (r.d < r.w / 2 - 0.1 && r.own > 0.99 && y > r.y + 0.2 && y < r.y + 4) bad.push(`${Math.round(x)}, ${Math.round(z)}: ${(r.w / 2 - r.d).toFixed(1)} m into a street`);
      }
    }
    expect(looked).toBeGreaterThan(5000); expect([...new Set(bad)]).toEqual([]);
  }, 600_000);
});

describe('the footways of a street', () => {
  const street = { t: 'r' as const, w: 7, p: [0, 0, 60, 0], h: [0, 1000, 600, 1000] }, other = { t: 'r' as const, w: 7, p: [0, 11, 60, 11], h: [0, 500, 600, 500] }, path = (z: number, x0 = 0, x1 = 60) => ({ t: 'f' as const, w: 2.4, p: [x0, z, x1, z] });
  it('are those that run along it close by, on the right side', () => {
    const f = footways([street, path(5)]).get(street)!; expect(f[1]).toBeUndefined(); expect(f[0]![30]).toBe(270);
    expect(footways([street, path(-5)]).get(street)![1]![30]).toBe(270);
  });
  it('are not those further off, those that cross it, and short bits', () => {
    expect(footways([street, path(8.2)]).size).toBe(0); expect(footways([street, path(5, 20, 25)]).size).toBe(0);
    expect(footways([street, { ...path(0), p: [30, -20, 30, 20] }]).size).toBe(0);
  });
  it('belong to the upper one of two streets, where they lie between them', () => {
    const f = footways([other, street, path(5.6)]); expect(f.has(street)).toBe(true); expect(f.has(other)).toBe(false);
    const low = { ...street, h: [0, 0, 600, 0] }; expect(footways([low, other, path(5.4)]).has(other)).toBe(true);
  });
});

describe('the heights on the page', () => {
  it('are those of the worker, though the page is only sent the streets, with the widths of their footways', () => {
    const upper = { w: 7, t: 'r' as const, p: [0, 0, 60, 0], h: [0, 1000, 600, 1000] }, lower = { w: 7, t: 'r' as const, p: [0, 11, 60, 11], h: [0, 500, 600, 500] }, all = [upper, lower, { t: 'f' as const, w: 2.4, p: [0, 5, 60, 5] }];
    const f = footways(all), there = new Bed(all), page = new Bed([upper, lower].map((r) => ({ w: r.w, p: r.p, h: r.h, ...(f.has(r) && { f: f.get(r) }) }))), bare = new Bed([upper, lower]); let moved = 0;
    for (let x = 1; x < 60; x += 2.3) for (let z = -8; z < 18; z += 0.17) { const h = there.height(x, z, 5); expect(page.height(x, z, 5)).toBe(h); if (Math.abs(bare.height(x, z, 5) - h) > 1) moved++; }
    expect(moved).toBeGreaterThan(20);
    for (const [z, y] of [[0, 10], [5, 10], [6.1, 10], [6.9, 5], [11, 5]]) expect(there.height(30, z, 5)).toBeCloseTo(y, 1);
  });
});

describe('a low wall on top', () => {
  it('is left out where the map has a wall or a fence of its own that can stand there', () => {
    const list = [{ p: [0, 0, 10, 0] }]; expect(fencedBy(list, () => true)(5, 1)).toBe(true); expect(fencedBy(list, () => true)(5, 2)).toBe(false); expect(fencedBy(list, () => false)(5, 1)).toBe(false);
  });
});
