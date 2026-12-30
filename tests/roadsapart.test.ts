/** Two car roads side by side at different heights each keep their own ground, with one wall or slope between them; and a street that comes onto a bridge from the side finds no railing there. */
import { describe, expect, it } from 'vitest';
import { DECKS } from '../src/world/decks';
import { JOINS } from '../src/world/decks/joins';
import { Bed } from '../src/world/street/bed';

const LAND = 100, road = (z: number, w: number, up: number) => ({ w, p: [100, z, 160, z, 220, z, 300, z], h: [0, LAND * 100 + up * 100, 2000, LAND * 100 + up * 100] });
/** Heights straight across two roads along x at z = 100 and z = 100 + apart, from the middle of the one to that of the other. */
const across = (apart: number, up: number, w = 7): { o: number; y: number }[] => {
  const bed = new Bed([road(100, w, 0), road(100 + apart, w, up)]); return Array.from({ length: Math.round(apart * 10) + 1 }, (_, i) => ({ o: i / 10, y: bed.height(200, 100 + i / 10, LAND) }));
};

describe('roads side by side at different heights', () => {
  it('each keep their own height up to a wall midway between them where they overlap', () => {
    for (const [apart, up] of [[6, 3], [6, -2], [5, 5]]) for (const { o, y } of across(apart, up)) {
      if (o < apart / 2 - 0.2) expect(y, `${o} of ${apart}`).toBeCloseTo(LAND, 2); else if (o > apart / 2 + 0.2) expect(y, `${o} of ${apart}`).toBeCloseTo(LAND + up, 2);
    }
  });
  it('have a slope between them where there is room for one', () => {
    const l = across(11, 1.3); // 4 m from edge to edge
    for (const { o, y } of l) { if (o <= 3.5) expect(y).toBeCloseTo(LAND, 2); if (o >= 7.5) expect(y).toBeCloseTo(LAND + 1.3, 2); }
    for (let i = 1; i < l.length; i++) expect(l[i].y - l[i - 1].y).toBeLessThan(0.08);
  });
  it('share the ground as before where they are as good as level', () => {
    const l = across(6, 0.4); for (let i = 1; i < l.length; i++) expect(Math.abs(l[i].y - l[i - 1].y)).toBeLessThan(0.1);
  });
  it('have the ground cut along both sides of the wall', () => {
    const bed = new Bed([road(100, 7, 0), road(106, 7, 3)]), l = bed.creases(195, 95, 205, 111, () => LAND, 0.04), at = new Set<string>();
    for (let i = 0; i < l.length; i += 4) if (Math.abs(l[i + 1] - l[i + 3]) < 0.01) at.add(l[i + 1].toFixed(2));
    expect([...at]).toEqual(expect.arrayContaining(['102.85', '103.15']));
  });
});

describe('streets that come onto a bridge from the side', () => {
  it('find its railing open there, on the side they come from', () => {
    const known = new Set(Object.keys(JOINS)); let n = 0;
    for (const d of DECKS) for (const [side, from, to] of JOINS[`${Math.round(d.plan.line[0][0])},${Math.round(d.plan.line[0][1])}`] ?? []) { known.delete(`${Math.round(d.plan.line[0][0])},${Math.round(d.plan.line[0][1])}`); n++; expect(to).toBeGreaterThan(from); expect(d.gaps[side].some(([a, b]) => a <= from && b >= to), d.plan.name).toBe(true); }
    expect(n).toBeGreaterThan(50);
  });
});
