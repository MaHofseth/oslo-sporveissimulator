/** Houses on slopes: no window may lie in the ground, and a house on level ground is as it always was. */
import { describe, expect, it } from 'vitest';
import { buildings } from '../src/world/buildings';
import { PICTURES } from '../src/world/houses/fronts';
import { HALLS, HALLWAYS } from '../src/world/houses/halls';
import { HOMES, HOUSES } from '../src/world/houses/homes';
import { begins, SILLS } from '../src/world/houses/shape';
import type { Part } from '../src/world/mesh';
import { box, covered, doors, KINDS, print, quads, squares, type House } from './slopes';

const SLOPES: [string, (x: number, z: number) => number][] = [['along', (x) => 20 + x * 0.3], ['across', (_, z) => 20 + z * 0.4], ['both ways', (x, z) => 30 - x * 0.25 + z * 0.3], ['a steep bank', (_, z) => 20 + Math.max(0, z - 6) * 1.2]];
const draw = (b: House, height: (x: number, z: number) => number, shop?: Parameters<typeof buildings>[6]): Part[] => buildings([b], 0, 0, 500, height, () => false, shop);

/** The homes of homes.ts, with window frames of each colour. */
const HOMELIKE = [19, 20, 21, 22, 23, 24, 25].map((f, i): [string, House] => [`front ${f}`, { ...box, h: f < 23 ? 6 : 12, k: 0, f, g: 1, fr: (i % 3) as 0 | 1 | 2, c: '#d8cfa0' } as unknown as House]);

describe('houses on slopes', () => {
  for (const [name, b] of [...KINDS, ...HOMELIKE]) for (const [way, height] of SLOPES) it(`${name}, ${way}: every window is clear of the ground`, () => {
    const parts = draw(b, height), { looked, bad } = covered(parts, 0, 0, height, 0.02); expect(looked).toBeGreaterThan(5); expect(bad).toEqual([]);
  });
  it('the walls have no holes: what is no window is bare wall down to the ground', () => {
    for (const [, b] of KINDS) for (const [, height] of SLOPES) {
      // As many square metres of wall as if it all were one piece from under the lowest ground to the eaves.
      const area = (h: typeof height): number => { let sum = 0; for (const part of draw({ ...b, b: undefined, r: 0 } as House, h)) if (!part.to) for (const i of quads(part)) { const { pos: p, col } = part; if (col![i * 4 + 3] === 4 || Math.abs(p[i * 3 + 1] - p[i * 3 + 4]) > 1e-3 || Math.abs(p[i * 3 + 3] - p[i * 3 + 6]) + Math.abs(p[i * 3 + 5] - p[i * 3 + 8]) > 1e-3) continue; sum += Math.hypot(p[i * 3 + 3] - p[i * 3], p[i * 3 + 5] - p[i * 3 + 2]) * (p[i * 3 + 7] - p[i * 3 + 4]); } return sum; };
      const corners = [b.p, ...b.o].flatMap((r) => r.flatMap((x, i) => (i % 2 ? [] : [[x, r[i + 1]]]))), low = Math.min(...corners.slice(0, b.p.length / 2).map(([x, z]) => height(x, z))), street = corners.slice(0, b.p.length / 2).reduce((n, [x, z]) => n + height(x, z), 0) / (b.p.length / 2);
      const round = [b.p, ...b.o].reduce((n, r) => { for (let i = 0; i < r.length; i += 2) n += Math.hypot(r[(i + 2) % r.length] - r[i], r[(i + 3) % r.length] - r[i + 1]); return n; }, 0);
      expect(area(height)).toBeCloseTo(area(() => street) + round * (street - low), 0);
    }
  });
  it('the other storeys stay where they are, and the lower side keeps its windows', () => {
    const b = KINDS[1][1], height = SLOPES[1][1], rows = (parts: Part[], z: number): number[] => parts.flatMap((part) => { const { pos: p, col, uv, to } = part, out: number[] = []; if (!to) for (const i of quads(part)) if (col![i * 4 + 3] === 0 && Math.abs(p[i * 3 + 2] - z) < 0.01 && Math.abs(p[i * 3 + 5] - z) < 0.01) for (let v = uv![i * 2 + 1]; v < uv![i * 2 + 5] - 0.01; v++) out.push(p[i * 3 + 1] + ((p[i * 3 + 7] - p[i * 3 + 1]) * (v - uv![i * 2 + 1])) / (uv![i * 2 + 5] - uv![i * 2 + 1])); return out; });
    const lower = rows(draw(b, height), 0), upper = rows(draw(b, height), 12); expect(lower).toHaveLength(4); expect(upper.length).toBeLessThan(4); expect(upper.length).toBeGreaterThan(1);
    upper.forEach((y, i) => expect(y).toBeCloseTo(lower[lower.length - upper.length + i], 3));
  });
  it('a shop window has a higher foot where the ground is a little higher, and there is none where it is a metre higher; its light goes with it', () => {
    const list = [{ y0: 10, y1: 14, rows: 1, c: [0, 0, 0], layer: 2 }, { y0: 14, y1: 24, rows: 3, c: [0, 0, 0], layer: 0 }] as Parameters<typeof begins>[0];
    expect([10, 10.5, 10.8, 11, 11.1, 14.5, 15].map((g) => begins(list, g))).toEqual([10, 10, 11.2, 11.2, 14, 14, 14 + 10 / 3]);
    const lit = (h: (x: number, z: number) => number): number => { let sum = 0; draw(KINDS[2][1], h, (w) => (sum += Math.hypot(w.bx - w.ax, w.bz - w.az))); return sum; }; expect(lit(() => 20)).toBeCloseTo(72, 3); expect(lit(SLOPES[0][1])).toBeLessThan(60); expect(lit(SLOPES[0][1])).toBeGreaterThan(30);
  });
  it('no painted door or gate hangs over the ground on the lower side, and they are still there elsewhere', () => {
    const hall = { ...box, p: [0, 0, 60, 0, 60, 30, 0, 30], h: 12, k: 0, f: 16, g: 1, c: '#8f9599' } as unknown as House;
    for (const b of [KINDS[2][1], hall]) { for (const [, height] of SLOPES) expect(doors(draw(b, height), 0, 0, height).bad).toEqual([]); expect(doors(draw(b, () => 20), 0, 0, () => 20).looked).toBeGreaterThan(3); }
    const some = doors(draw(KINDS[2][1], SLOPES[0][1]), 0, 0, SLOPES[0][1]); expect(some.looked).toBeGreaterThan(0);
  });
  it('on level ground they are just as before', () => expect(Object.fromEntries(KINDS.map(([n, b]) => [n, print(draw(b, () => 20))]))).toEqual({ 'a villa': '038d2591be9b', 'a block': '8811fc00c94b', 'one with shops': 'dbcbdc82a484', 'an office': '927c78782748', 'one of the 1890s': '51b1c8997a9f', 'one with a yard': '90d96386154b', 'one with a ground floor of its own colour': 'd26196e70f4a', 'one with balconies': '0ad60ec3ecfa', 'a yard inside': 'a4247ab44608' }));
  it('where the glass begins is as the pictures have it', () => {
    const glass = (paint: (c: CanvasRenderingContext2D, i: number) => void): number => { let low = 0; for (let i = 0; i < 4; i++) { const sheen = {}, c = new Proxy({ fillStyle: undefined as unknown } as Record<string, unknown>, { get: (t, k) => (k === 'createLinearGradient' ? () => Object.assign(sheen, { addColorStop: () => {} }) : k === 'fillRect' ? (_x: number, y: number, _w: number, h: number) => { if (t.fillStyle === sheen) low = Math.max(low, y + h); } : k in t ? t[k as string] : () => {}), set: (t, k, v) => { t[k as string] = v; return true; } }); paint(c as unknown as CanvasRenderingContext2D, i); } return low ? 1 - low / 256 : NaN; };
    PICTURES.forEach((p, i) => expect(Math.abs(SILLS[5 + i] - glass(p)), `picture ${5 + i}`).toBeLessThan(0.02)); HOUSES.forEach((p, i) => expect(Math.abs(SILLS[HOMES + i] - glass(p)), `picture ${HOMES + i}`).toBeLessThan(0.02)); HALLWAYS.forEach((p, i) => { if (i === 3) expect(SILLS[HALLS + i]).toBeCloseTo(glass(p), 1); });
  });
});

/** Hilly squares by the lines: Sandaker, Kjelsås, Manglerud, Haslum, Rødtvet, Ullernåsen, Hellerud, Frognerseteren. */
const HILLS = ['4_-5', '4_3', '-24_2', '13_7', '-10_-1', '12_4', '-4_-10', '-9_-13'];
it('on real hills hardly a window lies in the ground', async () => {
  const S = await squares(HILLS); let looked = 0; const bad: unknown[] = [];
  for (const k of HILLS) { const [i, j] = k.split('_').map(Number), r = covered(S.draw(k), i * 500, j * 500, S.height, 0.35, S.house(k)); looked += r.looked; bad.push(...r.bad.map((b) => [k, +b.by.toFixed(2), Math.round(b.x), Math.round(b.z), b.layer])); }
  for (const k of HILLS) { const [i, j] = k.split('_').map(Number); expect(doors(S.draw(k), i * 500, j * 500, S.height, 0.65, S.house(k)).bad, `doors in ${k}`).toEqual([]); }
  expect(looked).toBeGreaterThan(5000); expect(bad.length, JSON.stringify(bad.slice(0, 20))).toBeLessThanOrEqual(5);
}, 120000);
