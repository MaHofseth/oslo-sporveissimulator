import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ChunkData } from '../src/map';
import { Liabakken } from '../src/world/areas/liabakken';
import { block, parts, type Level, type Set } from '../src/world/areas/liabakken/blocks';
import { grounds, type Way } from '../src/world/areas/liabakken/grounds';
import { BLOCKS, DEEP, DOORS, LANES, OWN, STOREY, onMap, ownerOf } from '../src/world/areas/liabakken/plan';
import { owned } from '../src/world/areas/own';
import { inside } from '../src/world/index2d';
import { geometry } from '../src/world/decks/model';
import { Mesher } from '../src/world/mesh';
import { plainOf } from '../src/world/plain';

const fresh = (at: [number, number]): Set => ({ wall: new Mesher(...at), glass: new Mesher(...at), brick: new Mesher(...at, true), board: new Mesher(...at, true), roof: new Mesher(...at) });
const flatOf = (b: (typeof BLOCKS)[number]): number[] => Array.from({ length: b.p.length / 2 }, (_, i) => onMap(b, b.p[2 * i], b.p[2 * i + 1])).flat();
/** Metres from a spot to a line. */
const from = (x: number, z: number, p: readonly number[]): number => { let d = Infinity; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], k = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - p[i] - dx * k, z - p[i + 1] - dz * k)); } return d; };

describe('the terrace blocks at Liabakken', () => {
  it('stand with their terraces to the valley in the west, on ground that falls that way', () => {
    expect(BLOCKS).toHaveLength(37);
    for (const b of BLOCKS) { expect(Math.hypot(...b.up)).toBeCloseTo(1, 3); expect(b.up[0], `${b.id}`).toBeGreaterThan(0.5); expect(b.high - b.low, `${b.id}`).toBeGreaterThan(3.5); }
  });
  it.each(BLOCKS.map((b) => [b.id, b] as const))('%s has its lowest terrace over the ground in the valley, and its doors above the hill', (_, b) => {
    const top = Math.max(...b.tops.map((t) => t[2])), lowest = top - 0.35 - STOREY * b.floors, v = b.p.filter((_, i) => i % 2);
    expect(lowest).toBeGreaterThan(b.low - 0.5); expect(lowest - b.low).toBeLessThan(9); expect(top - b.high).toBeGreaterThan(1.9); // the path to the doors comes in up to a metre over the floor
    expect((b.floors - 1) * b.back + DEEP).toBeLessThan(Math.max(...v) - Math.min(...v) - 6); // room for the flats behind the top terrace
    expect(parts(b)).toHaveLength(b.tops.length);
  });
  it('are drawn with sound corners, as high as they were measured', () => {
    for (const b of BLOCKS) {
      const at: [number, number] = [Math.round(b.at[0]), Math.round(b.at[1])], set = fresh(at), walls: number[] = []; for (const _ of block(set, b, walls));
      const position = [set.wall, set.brick, set.board, set.roof].flatMap((m) => { const part = m.part(); return part ? [...geometry(part).attributes.position.array] : []; }), corners = [set.wall, set.brick, set.board, set.roof].reduce((n, m) => n + m.idx.length, 0), ys = position.filter((_, i) => i % 3 === 1), top = Math.max(...b.tops.map((t) => t[2]));
      expect(position.every(Number.isFinite)).toBe(true); expect(ys.reduce((a, y) => Math.max(a, y), -1e9), `${b.id}`).toBeCloseTo(top + 0.7, 1);
      expect(geometry(set.glass.part()!).attributes.position.count).toBeGreaterThan(60); expect(walls.length).toBeGreaterThan(50); expect(corners / 3, `${b.id}`).toBeLessThan(16_000);
    }
  });
  it('are made in small pieces', () => { const a = new Liabakken(); a.finish(); expect(a.group.children).toHaveLength(6); expect(a.group.children.every((g) => g.children.length >= 4)).toBe(true); expect(a.took).toBeLessThan(120); });
  it('have a number for every door, on the side towards the hill, and an owner', () => {
    for (const b of BLOCKS) { const d = DOORS[b.id], U = b.p.filter((_, i) => i % 2 === 0); expect(d, `${b.id}`).toBeDefined(); for (const [u] of d) { expect(u).toBeGreaterThan(Math.min(...U)); expect(u).toBeLessThan(Math.max(...U)); } }
    const count = (o: string): number => BLOCKS.filter((b) => ownerOf(b) === o).length; expect(count('liabakken')).toBe(14); expect(count('aasly')).toBe(8);
  });
  it.skipIf(!existsSync('public/map/chunks/-10_-11.json'))('have lanes where the map has paths, and lamps, fences and bushes that stand on the ground and in nobody\'s way', () => {
    const cells = [-12, -11].map((j) => ({ j, c: JSON.parse(readFileSync(`public/map/chunks/-10_${j}.json`, 'utf8')) as ChunkData })), ways: Way[] = cells.flatMap(({ j, c }) => [...c.roads, ...plainOf(c, -5000, j * 500).roads]);
    const land = (x: number, z: number): number => { const { c, j } = cells.find((e) => Math.floor(z / 500) === e.j)!, n = c.terrain.n, u = Math.min(n - 1e-6, ((x + 5000) / 500) * n), v = Math.min(n - 1e-6, ((z - j * 500) / 500) * n), a = Math.floor(u), b = Math.floor(v), h = (p: number, q: number): number => c.terrain.h[q * (n + 1) + p] / 100, s = u - a, t = v - b; return (h(a, b) * (1 - s) + h(a + 1, b) * s) * (1 - t) + (h(a, b + 1) * (1 - s) + h(a + 1, b + 1) * s) * t; };
    for (const l of LANES) for (const [x, z] of l) { expect(Math.min(...ways.map((w) => from(x, z, w.p)))).toBeLessThan(0.6); for (const b of BLOCKS) { const o = flatOf(b); expect(inside(x, z, o)).toBe(false); expect(from(x, z, [...o, o[0], o[1]]), `${b.id} from the lane at ${x}, ${z}`).toBeGreaterThan(1.6); } }
    const set = fresh([-4700, -5450]), walls: number[] = [], levels: Level[] = []; for (const b of BLOCKS) for (const _ of block(fresh([0, 0]), b, [], levels, land)); expect(levels.length).toBeGreaterThan(70); const work = grounds(set, BLOCKS, levels, ways, land, walls); let last = work.next(); while (!last.done) last = work.next(); const { lamps, fences, bushes, hedges, paved } = last.value;
    console.log(`Liabakken: ${lamps.length} lamps, ${fences} lengths of fence, ${bushes} bushes, ${hedges} lengths of hedge, ${paved} doors with paving, ${set.wall.idx.length / 3} triangles`);
    expect(lamps.length).toBeGreaterThan(25); expect(fences).toBeGreaterThan(20); expect(bushes).toBeGreaterThan(80); expect(hedges).toBeGreaterThan(20); expect(paved).toBeGreaterThan(40); expect(set.wall.idx.length / 3).toBeLessThan(60_000);
    for (const [x, z] of lamps) { for (const b of BLOCKS) expect(inside(x, z, flatOf(b))).toBe(false); for (const w of ways) expect(from(x, z, w.p)).toBeGreaterThan(w.w / 2); }
    const p = set.wall.pos; for (let i = 0; i < p.length; i += 3) { expect(Number.isFinite(p.at(i + 1))).toBe(true); if (i % 30 === 0) { const y = p.at(i + 1) - land(p.at(i) - 4700, p.at(i + 2) - 5450); expect(y).toBeGreaterThan(-2.5); expect(y).toBeLessThan(5); } }
  });
  it.skipIf(!existsSync('public/map/chunks/-10_-11.json'))('take the place of the houses of the map, one each', () => {
    const near = [-10, -9].flatMap((i) => [-12, -11, -10].flatMap((j) => { const f = `public/map/chunks/${i}_${j}.json`; if (!existsSync(f)) return []; const c = JSON.parse(readFileSync(f, 'utf8')) as ChunkData; return [...c.buildings, ...plainOf(c, i * 500, j * 500).buildings]; }));
    OWN.forEach((o, k) => { const at = near.filter((h) => inside(...o, h.p)); expect(at, `${BLOCKS[k].id}`).toHaveLength(1); expect(owned(at[0].p)).toBe(true); const mine = flatOf(BLOCKS[k]); const p = at[0].p, n = p.length, x = (i: number): number => p[(i + n) % n];
      for (let i = 0; i < n; i += 2) { // a point halfway along a straight wall is no corner: there it is the wall that has to be near
        const [ax, az, bx, bz, cx, cz] = [x(i - 2), x(i - 1), x(i), x(i + 1), x(i + 2), x(i + 3)], straight = Math.abs((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / Math.hypot(cx - ax, cz - az) < 0.25 && (bx - ax) * (cx - bx) + (bz - az) * (cz - bz) > 0;
        expect(straight ? from(bx, bz, [...mine, mine[0], mine[1]]) : Math.min(...mine.flatMap((v, j) => (j % 2 ? [] : [Math.hypot(v - bx, mine[j + 1] - bz)]))), `${BLOCKS[k].id}`).toBeLessThan(straight ? 0.5 : 1.5);
      } });
    expect(near.filter((h) => owned(h.p) && !OWN.some((o) => inside(...o, h.p))).length).toBe(0);
  });
});
