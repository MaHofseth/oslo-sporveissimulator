/** The kinds of front for ordinary homes: their window frames, their doors, and that a house looks the same each time. */
import { describe, expect, it } from 'vitest';
import type { ChunkData } from '../src/map';
import { buildings } from '../src/world/buildings';
import { FRONTS, PICTURES } from '../src/world/houses/fronts';
import { HALLS, HALLWAYS } from '../src/world/houses/halls';
import { BOARDED, FRAME, HOMES, HOUSES, layerOf } from '../src/world/houses/homes';
import { ROOFING } from '../src/world/houses/roofing';
import type { Part } from '../src/world/mesh';
import { print } from './slopes';

type House = ChunkData['buildings'][number];
const villa = (more: Partial<House> = {}): House => ({ p: [10, 10, 20, 10, 20, 18, 10, 18], o: [], h: 5.6, k: 0, f: 20, g: 1, c: '#e6e2d8', y: 21, r: 2, rs: 1, rc: '#3b3b3d', ...more });
const draw = (list: House[], height: (x: number, z: number) => number = () => 0, drive?: (x: number, z: number) => boolean): Part[] => buildings(list, 0, 0, 500, height, () => false, undefined, list, [], drive);
const alphas = (parts: Part[]): number[] => parts.flatMap((p) => [...p.col!].filter((_, i) => i % 4 === 3));
/** What is small and drawn only near by, with and without the houses' doors: the first has them. */
const extra = (h: House, height?: (x: number, z: number) => number, drive?: (x: number, z: number) => boolean): number[][] => {
  const of = (b: House): number[][] => draw([b], height, drive).filter((p) => p.to).flatMap((p) => Array.from({ length: p.pos.length / 3 }, (_, i) => [...p.pos.slice(i * 3, i * 3 + 3)])), all = of(h); return all.slice(0, all.length - of({ ...h, g: 2 }).length);
};

describe('fronts of ordinary homes', () => {
  it('are the last layers of the picture, and each kind has one', () => {
    expect(PICTURES.length).toBe(ROOFING - 5); expect(HALLS + HALLWAYS.length).toBe(HOMES); expect(HOMES + HOUSES.length).toBeLessThan(FRAME); // room for the frames above them
    for (const f of [19, 20, 21, 22, 23, 24]) expect(FRONTS[f].layer).toBe(HOMES + f - 19);
  });
  it('have window frames as the map says, or by the house, always the same', () => {
    for (const fr of [0, 1, 2] as const) { const l = alphas(draw([villa({ fr })])).filter((a) => layerOf(a) === FRONTS[20].layer && a >= FRAME); expect(new Set(l.map((a) => Math.floor(a / FRAME)))).toEqual(new Set(fr ? [fr] : [])); }
    const many = Array.from({ length: 400 }, (_, i) => villa({ p: [i * 3.7, 10, i * 3.7 + 10, 10, i * 3.7 + 10, 18, i * 3.7, 18] })), kinds = [0, 0, 0]; for (const b of many) kinds[Math.floor(Math.max(...alphas(draw([b])).filter((a) => layerOf(a) === FRONTS[20].layer)) / FRAME)]++;
    expect(kinds[1] / 400).toBeGreaterThan(0.06); expect(kinds[1] / 400).toBeLessThan(0.18); expect(kinds[2] / 400).toBeGreaterThan(0.05); expect(kinds[2] / 400).toBeLessThan(0.16);
    expect(print(draw([many[7]]))).toBe(print(draw([many[7]])));
  });
  it('have no doorstep in the way of trains where a track runs close by the wall', () => {
    const points = (rails?: (x: number, z: number) => number): number[][] => buildings([villa()], 0, 0, 500, () => 7, () => false, undefined, [villa()], [], (_x, z) => z < 6, rails).filter((p) => p.to).flatMap((p) => Array.from({ length: p.pos.length / 3 }, (_, i) => [...p.pos.slice(i * 3, i * 3 + 3)]));
    const before = (l: number[][]): number => Math.min(...l.map((v) => v[2]));
    expect(before(points())).toBeLessThan(9.2); // on the wall at z = 10, a metre out
    expect(before(points((_x, z) => Math.abs(z - 8)))).toBeGreaterThan(9.6); // on another one
  });

  it('have one door each, on a wall towards the street, with its step on the ground', () => {
    const height = (): number => 7, door = extra(villa(), height, (_x, z) => z < 6); expect(door.length).toBeGreaterThan(20); expect(door.length).toBeLessThan(70);
    for (const [x, , z] of door) { expect(z).toBeLessThan(10.001); expect(z).toBeGreaterThan(8.9); expect(x).toBeGreaterThan(10); expect(x).toBeLessThan(20); }
    expect(Math.min(...door.map((v) => v[1]))).toBeCloseTo(6.7, 1); expect(Math.max(...door.map((v) => v[1]))).toBeLessThan(7 + 3.2);
  });
  it('have none where a list has one, where a neighbour stands, nor on sheds, tall houses and the kinds of old; on a slope it stands on the ground', () => {
    expect(extra(villa({ y: 24, k: 2 }))).toHaveLength(0); expect(extra(villa({ h: 14, y: 23 }))).toHaveLength(0); expect(extra(villa({ s: [[2, 14, 10, 12, 10, '#7a4a32']] }))).toHaveLength(0);
    expect(extra(villa({ f: 5 }))).toHaveLength(0);
    for (const height of [(_x: number, z: number) => 20 + z * 0.4, (x: number) => 20 + x * 0.3, (_: number, z: number) => 20 + z * 1.3]) { const door = extra(villa(), height); for (const [x, y, z] of door) expect(y - height(x, z), `${x} ${z}`).toBeLessThan(3.6); if (door.length) expect(Math.min(...door.map(([x, y, z]) => y - height(x, z)))).toBeLessThan(0); }
    // A house in the middle of a row: only the two walls that are free.
    const row = [villa({ p: [0, 10, 10, 10, 10, 18, 0, 18] }), villa(), villa({ p: [20, 10, 30, 10, 30, 18, 20, 18] })], parts = draw(row).filter((p) => p.to);
    for (const p of parts) for (let i = 0; i < p.pos.length; i += 3) { const [x, y, z] = [p.pos[i], p.pos[i + 1], p.pos[i + 2]]; if (y < 2.5 && x > 0.5 && x < 29.5) expect(z < 10.01 || z > 17.99, `${x} ${y} ${z}`).toBe(true); }
  });
  it('those of boards have a last bay without a window', () => {
    for (const layer of BOARDED) { const paint = layer < HOMES ? PICTURES[layer - 5] : HOUSES[layer - HOMES], sheen = {}; let glass = 0; paint(new Proxy({ fillStyle: undefined as unknown } as Record<string, unknown>, { get: (t, k) => (k === 'createLinearGradient' ? () => Object.assign(sheen, { addColorStop: () => {} }) : k === 'fillRect' ? () => { if (t.fillStyle === sheen) glass++; } : k in t ? t[k as string] : () => {}), set: (t, k, v) => { t[k as string] = v; return true; } }) as unknown as CanvasRenderingContext2D, 3); expect(glass).toBe(0); }
  });
});
