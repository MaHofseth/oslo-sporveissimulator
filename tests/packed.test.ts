import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ChunkData } from '../src/map';
import { opened, unpack, unpackShapes } from '../src/world/heights';
// @ts-expect-error a tool without types
import { opened as openedByTools, pack, packed, packShapes, readSquare, unpack as unpackByTools, unpackShapes as unpackShapesByTools } from '../tools/squares.mjs';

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
});

describe('outlines of the map as text', () => {
  const terrain = { n: 1, h: [0, 0, 0, 0] }, some = { terrain,
    areas: [{ t: 'g', p: [-4485, -9141.9, -4500.9, -9121.3, -4495.5, -9101.7], o: [[-4490, -9120.1, -4491, -9120, -4490.5, -9119], []] }, { t: 'w', p: [], o: [] }],
    streams: [{ w: 1.8, p: [0, 0, 0, 0, 3.4, -3.4, 101.2, -94.7, 14999.9, -14999.9] }], buildings: [{ p: [0.1, 0.2, 0.3, 0.7, -0.1, 0], o: [], h: 5.5, k: 0 }],
    roads: [{ t: 'r', w: 7, p: [5802.5, -2773.4, 5802.6, -2773.4], o: 1, h: [0, 242, 81, 244] }], hedges: [{ p: [1, 2.25, 3, 4], h: 1 }, { p: [1.1, 2.2, 3.3, 4.4], h: 1 }], trees: [1.5, 2.5] } as unknown as ChunkData;
  it('come back as they were, all of them', () => {
    const was = structuredClone(some), file = JSON.stringify(packed(some)); expect(some).toEqual(was); const text = JSON.parse(file.replace('"terrain"', '"land"')) as ChunkData;
    for (const p of [text.areas[0].p, text.areas[0].o[0], text.streams![0].p, text.buildings[0].p, text.roads[0].p, text.hedges![1].p] as unknown[]) expect(typeof p).toBe('string');
    expect(text.hedges![0].p).toEqual([1, 2.25, 3, 4]); expect(text.roads[0].o).toBe(1); // finer than a decimetre stays as it is, and so does "one way"
    expect(opened(JSON.parse(file) as ChunkData)).toEqual(was); expect(openedByTools(JSON.parse(file))).toEqual(was); expect(file).not.toContain('\\');
  });
  it('are read from an older file, where they are numbers', () => { const old = { ...structuredClone(some), terrain: { n: 1, h: pack(terrain.h, 1) as unknown as number[] } }; expect(opened(structuredClone(old))).toEqual(some); expect(openedByTools(structuredClone(old))).toEqual(some); });
  it('say no to a step of more than 36 km', () => expect(() => packShapes({ areas: [{ p: [40000, 0], o: [] }] })).toThrow());
});

describe.skipIf(!existsSync('public/map/chunks'))('every square of the map', () => {
  it('is the same for the game and the tools', () => {
    const D = 'public/map/chunks/'; let n = 0; for (const f of readdirSync(D)) { const c = readSquare(D + f) as ChunkData, h = c.terrain.h; expect(h, f).toHaveLength((c.terrain.n + 1) ** 2); if (!unpack(pack(h, c.terrain.n), c.terrain.n).every((v, i) => v === h[i])) throw new Error(f);
      const text = packShapes(c) as ChunkData, twice = structuredClone(text); unpackShapes(text); for (const [k, v] of Object.entries(text)) { const s = JSON.stringify(v); if (s !== JSON.stringify(c[k as keyof ChunkData]) || s !== JSON.stringify((unpackShapesByTools(twice) as ChunkData)[k as keyof ChunkData])) throw new Error(`${f}: ${k}`); } n++; } expect(n).toBeGreaterThan(800);
  });
});
