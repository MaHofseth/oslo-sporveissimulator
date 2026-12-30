import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error: plain JavaScript
import { RAISED, raise } from '../tools/raised.mjs';
// @ts-expect-error: plain JavaScript
import { opened } from '../tools/squares.mjs';

const square = (h: number) => ({ terrain: { n: 50, h: new Array<number>(51 * 51).fill(h) } });
const [{ ring, y }] = RAISED, mid = [-5540, 2110];

describe('squares on the roof of something', () => {
  it('raises the land inside the ring and nothing else, and lowers none', () => {
    const chunks = new Map([['-12_4', square(1300)], ['-11_4', square(1300)]]), t = chunks.get('-12_4')!.terrain, high = 13 * 51 + 44; t.h[high] = 2000; raise(chunks, 500);
    const at = (x: number, z: number): number => chunks.get(`${Math.floor(x / 500)}_4`)!.terrain.h[Math.round((z - 2000) / 10) * 51 + Math.round((x - Math.floor(x / 500) * 500) / 10)];
    expect(at(mid[0], mid[1])).toBe(y * 100); expect(at(-5450, 2090)).toBe(y * 100); expect(at(-5540, 2000)).toBe(1300); expect(at(-5700, 2110)).toBe(1300); expect(t.h[high]).toBe(2000);
    // The two squares agree along the edge they share.
    for (let b = 0; b <= 50; b++) expect(chunks.get('-12_4')!.terrain.h[b * 51 + 50]).toBe(chunks.get('-11_4')!.terrain.h[b * 51]);
  });
  it.skipIf(!existsSync('public/map/chunks/-12_4.json'))('is so on the map itself', () => {
    const { terrain: t } = opened(JSON.parse(readFileSync('public/map/chunks/-12_4.json', 'utf8'))); expect(t.h[11 * 51 + 46]).toBe(y * 100); expect(ring.length).toBeGreaterThan(3);
  });
});
