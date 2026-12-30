/** The ground under the small streets, which lie on its points: tools/even.mjs takes ridges, hollows and slants out of it when the map is built. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ChunkData, NetworkData } from '../src/map';
import { bedAt, pave } from '../src/world/street/bed';
import { grounded } from '../src/world/decks';
import { roadbed } from '../src/world/land';
import { plainOf } from '../src/world/plain';
// @ts-expect-error a tool without types
import { even, rough, roadsOf, stand, stands } from '../tools/even.mjs';
// @ts-expect-error a tool without types
import { opened } from '../tools/squares.mjs';

type Squares = Map<string, { terrain: { h: number[] } }>;
/** Two squares side by side, with ground as `y` tells it, metres. */
const squares = (y: (x: number, z: number) => number): Squares => new Map([0, 1].map((i) => [`${i}_0`, { terrain: { h: Array.from({ length: 51 * 51 }, (_, q) => Math.round(y(i * 500 + (q % 51) * 10, Math.floor(q / 51) * 10) * 100)) } }]));
const at = (s: Squares, x: number, z: number): number => { const i = x > 500 ? 1 : 0; return s.get(`${i}_0`)!.terrain.h[(z / 10) * 51 + x / 10 - i * 50] / 100; };
/** A street from one square into the other. */
const STREET = [{ p: [300, 253, 700, 253], w: 5 }];

describe('the ground under small streets', () => {
  it('has no ridge or hollow right across them, and the same edge on both sides', () => {
    const s = squares((x) => (x === 400 ? 11.4 : x === 500 ? 8.8 : 10)), had = rough(s, 500, STREET), said = even(s, 500, STREET, []);
    expect(had[0][0]).toBeGreaterThan(4); expect(rough(s, 500, STREET)[0]).toEqual([0, 0, 0]); expect(said.most).toBeLessThan(1.5);
    for (let q = 0; q <= 50; q++) expect(s.get('0_0')!.terrain.h[q * 51 + 50]).toBe(s.get('1_0')!.terrain.h[q * 51]);
    expect(at(s, 400, 0)).toBe(11.4); expect(at(s, 500, 500)).toBe(8.8); // away from the street all is as it was
  });
  it('leans no more than a street may', () => {
    const s = squares((_, z) => 10 + Math.max(-2, Math.min(2, (z - 253) * 0.3))); expect(rough(s, 500, STREET)[1][0]).toBeGreaterThan(100);
    even(s, 500, STREET, []); expect(rough(s, 500, STREET)[1]).toEqual([0, 0]);
  });
  it('is as steep as it was, where a street climbs evenly', () => {
    const s = squares((x) => 10 + x * 0.18), said = even(s, 500, STREET, []); expect(said.moved[0]).toBe(0); expect(at(s, 700, 250)).toBe(136);
  });
  it('stays where it is kept and under water, and moves 1.5 m at the most', () => {
    const y = (x: number): number => (x === 400 ? 18 : x === 600 ? 0 : 10), s = squares(y), said = even(s, 500, STREET, [], (g: { keepBox(b: number[]): void }) => g.keepBox([340, 0, 460, 500]));
    for (let x = 340; x <= 460; x += 10) expect(at(s, x, 250)).toBe(y(x));
    expect(at(s, 600, 250)).toBe(0); expect(said.moved[0]).toBeGreaterThan(0); expect(said.most).toBeLessThanOrEqual(1.5 + 1e-9);
  });
  it('is not moved down to the water', () => {
    const s = squares((x) => (x === 400 ? -1 : 0.6)), said = even(s, 500, STREET, []); expect(said.moved[0]).toBeGreaterThan(0); // the street goes down beside a hole full of water
    for (const c of s.values()) for (const h of c.terrain.h) expect(h === -100 || h >= 50).toBe(true);
  });
  it('leaves the ground over a tunnel as high as its tube needs', () => {
    const y = (x: number): number => (x === 400 ? 11.4 : 10), s = squares(y), rail = 2.6; // 8.8 m over the rails on the ridge, and 7.4 m beside it: less than is asked for
    even(s, 500, STREET, [], (g: { cover(p: number[], y: number[]): void }) => g.cover([390, 253, 400, 253, 410, 253], [rail, rail, rail]));
    expect(at(s, 400, 250)).toBeGreaterThanOrEqual(rail + 8.2 - 1e-9); expect(at(s, 400, 250)).toBeLessThan(11.4); for (const x of [390, 410]) expect(at(s, x, 250)).toBeGreaterThanOrEqual(10);
  });
  it('is put right first where the survey had the wrong level, also where it is kept', () => {
    const s = squares((x) => (x === 400 ? 18 : 10)); even(s, 500, STREET, [], (g: { keepBox(b: number[]): void }) => g.keepBox([0, 0, 1000, 500]), undefined, [[40, 25, 10], [40, 26, 10]]);
    expect(at(s, 400, 250)).toBe(10); expect(at(s, 400, 240)).toBe(18); expect(rough(s, 500, STREET)[0]).toEqual([0, 0, 0]);
  });
  it('meets a road that has heights of its own', () => {
    const s = squares(() => 10), level = (x: number): number | undefined => (x > 600 ? 11 : undefined); expect(rough(s, 500, STREET, level)[0][0]).toBeGreaterThan(0);
    even(s, 500, STREET, [], undefined, level); expect(rough(s, 500, STREET, level)[0][0]).toBe(0); expect(at(s, 600, 250)).toBeGreaterThan(10.4);
  });
  it('knows where a big road lies from that very place, and not from the one asked before', () => {
    let inside = false; const road = roadsOf({ roadbed: (x: number, _: number, h: number) => ((inside = x > 100) ? 7 : h), bedAt: () => ({ inside }) }), g = { height: () => 5 };
    expect([50, 150, 150, 50, 150].map((x) => road(x, 0, g))).toEqual([undefined, 7, 7, undefined, 7]);
  });
  it('leaves no house over the ground, or in it, that was not', () => {
    const house = [396, 258, 412, 258, 412, 270, 396, 270], s = squares((x, z) => (x === 400 && z < 260 ? 12.4 : 10)), said = even(s, 500, STREET, [house]);
    expect(said.worse).toBe(0); expect(said.houses[1]).toEqual([0, 0]); expect(stands(said.ground, house, said.ground.h)).toEqual([0, 0]);
  });
  it('is even on the map itself', () => {
    const net = JSON.parse(readFileSync('public/map/network.json', 'utf8')) as NetworkData, chunks = new Map<string, ChunkData>(net.chunks.map((k) => [k, opened(JSON.parse(readFileSync(`public/map/chunks/${k}.json`, 'utf8')))]));
    pave(net, (k) => chunks.get(k)?.roads);
    const [bumps, leans, looked] = rough(chunks, net.chunkSize, stand(chunks, net.chunkSize, { plainOf, grounded }).streets, roadsOf({ roadbed, bedAt }));
    // Shares of the places looked at. Without the tool they were 0.0144, 0.00073, 0.049 and 0.0051: what is left lies by rails, bridges and water, or would take more than 1.5 m.
    expect(looked).toBeGreaterThan(3e6);
    expect(bumps[0] / looked, 'off by more than 0.3 m').toBeLessThan(0.0065); expect(bumps[2] / looked, 'off by more than 1.2 m').toBeLessThan(0.00046);
    expect(leans[0] / looked, 'leaning more than 20 %').toBeLessThan(0.0175); expect(leans[1] / looked, 'leaning more than 40 %').toBeLessThan(0.002);
  }, 120_000);
});
