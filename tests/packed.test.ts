import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ChunkData } from '../src/map';
import { opened, unpack } from '../src/world/heights';
// @ts-expect-error a tool without types
import { opened as openedByTools, pack, packed, readSquare, unpack as unpackByTools } from '../tools/squares.mjs';

describe('heights of the map as text', () => {
  const some = (n: number, f: (x: number, y: number) => number): number[] => Array.from({ length: (n + 1) ** 2 }, (_, i) => Math.round(f(i % (n + 1), Math.floor(i / (n + 1)))));
  const LANDS = { flat: some(50, () => 0), hill: some(50, (x, y) => 20000 + 300 * Math.sin(x / 7) * y - x * 41), wild: some(20, (x, y) => ((x * 7919 + y * 104729) % 48611) - 900), step: some(3, (x) => (x > 1 ? 62900 : -120)), small: some(1, (x, y) => x - y) };
  it.each(Object.entries(LANDS))('come back as they were: %s', (_, h) => {
    const n = Math.sqrt(h.length) - 1, s = pack(h, n) as string; expect(unpack(s, n)).toEqual(h); expect(unpackByTools(s, n)).toEqual(h); expect(JSON.stringify(s)).toHaveLength(s.length + 2); // no sign that JSON writes in another way
  });
  it('take a sign or two each on real land, and are left alone where they are numbers already', () => {
    expect((pack(LANDS.hill, 50) as string).length).toBeLessThan(51 * 51 * 2.1); const c = { terrain: { n: 50, h: LANDS.hill } } as unknown as ChunkData;
    expect(opened(c).terrain.h).toBe(LANDS.hill); const text = packed(c); expect(typeof text.terrain.h).toBe('string'); expect(c.terrain.h).toBe(LANDS.hill); expect(packed(text)).toBe(text); expect(opened(structuredClone(text)).terrain.h).toEqual(LANDS.hill); expect(openedByTools(structuredClone(text)).terrain.h).toEqual(LANDS.hill);
  });
  it('say no to what is no whole centimetre', () => { expect(() => pack([0, 1.5, 0, 0], 1)).toThrow(); expect(() => pack([0, 0, 0], 1)).toThrow(); });
  it.skipIf(!existsSync('public/map/chunks'))('are the same for the game and the tools in every square of the map', () => {
    const D = 'public/map/chunks/'; let n = 0; for (const f of readdirSync(D)) { const c = readSquare(D + f) as ChunkData, h = c.terrain.h; expect(h, f).toHaveLength((c.terrain.n + 1) ** 2); if (!unpack(pack(h, c.terrain.n), c.terrain.n).every((v, i) => v === h[i])) throw new Error(f); n++; } expect(n).toBeGreaterThan(800);
  });
});
