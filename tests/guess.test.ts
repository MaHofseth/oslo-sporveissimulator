/** The looks of houses that nobody has seen a picture of: tools/guess.mjs. */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FRONTS } from '../src/world/houses/fronts';
// @ts-expect-error plain JavaScript
import { ageOf, apart, colourLike, facing, front, guess, told, useOf } from '../tools/guess.mjs';
// @ts-expect-error plain JavaScript
import { dress } from '../tools/city.mjs';

interface Way { type: string; id: number; tags: Record<string, string>; ring: number[][] }
const box = (x: number, z: number, w: number, d: number): number[][] => [[x, z], [x + w, z], [x + w, z + d], [x, z + d], [x, z]];
const way = (id: number, ring: number[][], tags: Record<string, string>): [string, Way] => [`way/${id}`, { type: 'way', id, ring, tags }];
const geo = { polygons: (e: Way) => [{ outer: e.ring, holes: [] }] }, area = (r: number[][]): number => Math.abs(r.slice(1).reduce((n, [x, z], i) => n + r[i][0] * z - x * r[i][1], 0)) / 2;
const track = [Array.from({ length: 60 }, (_, i) => [3000 + i * 5, 5000])], run = (houses: [string, Way][], more = {}): Map<string, Way> => { const m = new Map(houses); guess(m, geo, area, track, { rows: {}, ...more }); return m; };
const look = (e: Way): { f?: number; c?: string; fr?: number; b?: unknown[] } => JSON.parse(e.tags['x:look'] ?? '{}');
const old = { 'x:f': '5', 'x:g': '1', height: '5.6', 'x:r': '2', 'building:colour': '#e6e2d8' };

it('every row of tools/fronts.json can be read', () => {
  const rows = existsSync('tools/fronts.json') ? (JSON.parse(readFileSync('tools/fronts.json', 'utf8')) as Record<string, Record<string, unknown>>) : {};
  for (const [k, { f, c, gc, rc, fr, b, ...rest }] of Object.entries(rows)) {
    expect(k).toMatch(/^(way|relation)\/\d+$/); expect(Object.keys(rest), k).toEqual([]); if (f !== undefined) expect(FRONTS[f as number], `${k}: front ${f}`).toBeDefined();
    for (const css of [c, gc, rc]) if (css !== undefined) expect(css, k).toMatch(/^#[0-9a-f]{6}$/); if (fr !== undefined) expect([0, 1, 2], k).toContain(fr); if (b !== undefined) expect(b, k).toMatch(/^\d,#[0-9a-f]{6}$/);
  }
});

describe('houses nobody has seen', () => {
  const villas = Array.from({ length: 40 }, (_, i) => way(1000 + i * 37, box(3000 + (i % 20) * 14, 5012 + Math.floor(i / 20) * 20, 10, 8), { building: 'house', ...old }));
  const seen = [['#d9b968', 0], ['#8c3f33', 60], ['#eceae4', 120]].map(([c, x], i) => way(10 + i, box(3000 + +x, 4970, 10, 8), { building: 'house', ...old, 'building:colour': `${c}`, ...told(c, 5) }));
  it('look the same each time, and not all alike', () => {
    const a = run([...villas, ...seen].map(([k, e]) => [k, { ...e }])), b = run([...villas, ...seen].map(([k, e]) => [k, { ...e }])); for (const [k, e] of a) expect(e.tags).toEqual(b.get(k)!.tags);
    const of = villas.map(([k]) => a.get(k)!.tags); expect(new Set(of.map((t) => t['x:f'])).size).toBeGreaterThan(2); for (const t of of) { expect([1, 6, 19, 20, 21, 22]).toContain(+t['x:f']); expect(t['building:colour']).toMatch(/^#[0-9a-f]{6}$/); }
  });
  it('leave what is seen, what is far off, and sheds as they are', () => {
    const shed = way(5, box(3050, 5030, 6, 5), { building: 'garage', ...old }), far = way(6, box(3050, 5400, 10, 8), { building: 'house', ...old }), a = run([...seen, shed, far].map(([k, e]) => [k, { ...e }]));
    for (const [k, e] of [...seen, shed, far]) expect(a.get(k)!.tags).toEqual(e.tags);
  });
  it('leave those that the game dresses by hand as they are, though a list has their height', () => {
    const one = villas[3], a = run([...villas, ...seen].map(([k, e]) => [k, { ...e }]), { made: (p: number[][]) => p[0][0] === one[1].ring[0][0] && p[0][1] === one[1].ring[0][1] });
    expect(a.get(one[0])!.tags).toEqual(one[1].tags); expect(a.get(villas[4][0])!.tags).not.toEqual(villas[4][1].tags);
  });
  it('twins and rows are alike, and take after the one that is seen', () => {
    const row = Array.from({ length: 5 }, (_, i) => way(500 + i, box(3000 + i * 7, 5015, 7, 10), { building: 'terrace', ...old })), a = run([...row, ...seen].map(([k, e]) => [k, { ...e }]));
    expect(new Set(row.map(([k]) => { const t = a.get(k)!.tags; return `${t['x:f']} ${t['building:colour']} ${t['x:fr']}`; })).size).toBe(1);
    row[2][1].tags = { ...row[2][1].tags, 'building:colour': '#7a5a42', 'x:f': '22', ...told('#7a5a42', 22) }; const b = run([...row, ...seen].map(([k, e]) => [k, { ...e }])); for (const [k] of row) { expect(b.get(k)!.tags['x:f']).toBe('22'); expect(b.get(k)!.tags['building:colour']).toBe('#7a5a42'); }
  });
  it('a row written after a photograph wins, and a house without a list keeps what the laser saw', () => {
    const bare = way(77, box(3020, 5015, 12, 9), { building: 'house' }), rows = { 'way/77': { f: 19, c: '#d9b968', fr: 2, rc: '#8a4a3a', b: '3,#d9d4c8' }, 'way/1000': { f: 21 } }, a = run([bare, villas[0], ...seen].map(([k, e]) => [k, { ...e }]), { rows }), t = a.get('way/77')!.tags;
    expect(t['x:f']).toBeUndefined(); expect(look(a.get('way/77')!)).toMatchObject({ f: 19, fr: 2, rc: '#8a4a3a' }); expect(look(a.get('way/77')!).b).toEqual([3, '#d9d4c8', 0]); expect(a.get('way/1000')!.tags['x:f']).toBe('21');
    const d = dress(77, t, 108, box(3020, 5015, 12, 9).slice(0, 4), 7, [52, 31, 2]); expect(d.front).toBe(19); expect(d.eaves).toBeCloseTo(5.2); expect(d.wall).toBe(look(a.get('way/77')!).c);
  });
  it('a guess does not make a block with a roof that the laser saw into a modern one with a flat roof', () => {
    const h = { id: 3, x: 3400, z: 5000, size: 700, eaves: 12.5, rise: 3.9, levels: 4, use: 'flats', age: 0 }, modern = Array.from({ length: 4 }, (_, i) => ({ ...h, id: 10 + i, x: 3420 + i * 20, f: 6 }));
    expect(front({ ...h, roof: 0 }, modern, 1)).toBe(6); expect([2, 6, 13]).not.toContain(front({ ...h, roof: 3.9 }, modern, 1)); expect(front({ ...h, roof: 3.9, age: 2 }, modern, 1)).toBe(6); expect(front({ ...h, roof: 3.9 }, modern, 6)).toBe(6);
  });
  it('knows what they are for, how old they are, and which wall looks to the track', () => {
    expect(useOf({ building: 'semidetached_house' }, 90, 6)).toBe('home'); expect(useOf({ building: 'apartments' }, 700, 12)).toBe('flats'); expect(useOf({ building: 'garage' }, 90, 3)).toBe('shed');
    expect([ageOf({ 'ref:bygningsnr': '300123456' }), ageOf({ 'ref:bygningsnr': '81123456' }), ageOf({ 'ref:bygningsnr': '80123456' }), ageOf({ start_date: '1932' })]).toEqual([2, 1, 0, 0]);
    expect(facing(box(0, 0, 20, 8), [10, 40])).toBe(180); expect(facing(box(0, 0, 20, 8).reverse(), [10, -40])).toBe(0); expect(apart('#ffffff', '#ffffff')).toBe(0);
    const h = { id: 3, x: 3400, z: 5000, size: 90, eaves: 5.6, rise: 2, levels: 2, use: 'home', age: 0 }; expect(front({ ...h, use: 'church' }, [], 8)).toBe(8); expect(front({ ...h, use: 'work' }, [{ ...h, f: 2 }], 17)).toBe(17); expect(colourLike(h, [])).toBeUndefined();
  });
});
