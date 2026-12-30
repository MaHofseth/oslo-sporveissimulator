/** The high-voltage lines: wires that go from tower to tower without crossing, and hang clear of the ground (src/world/pylons.ts, tools/pylons.mjs). */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ChunkData, Pylon } from '../src/map';
import { opened } from '../src/world/heights';
import { hooksOf, hung, pylons } from '../src/world/pylons';
// @ts-expect-error: plain JavaScript
import { FORMS, formOf, power } from '../tools/pylons.mjs';

const at = (x: number, z: number, form: number, kv: number, way: number, h = 24): Pylon => [x, z, 100, h, form, kv, 0, way];
/** The pieces of wire of a span alone, as ends. */
const wires = (a: Pylon, b: Pylon, circuits: number, sag: number): number[][] => { const w = pylons({ t: [], s: [[a, b, circuits, sag]] }, 0, 0).wires; return Array.from({ length: w.length / 6 }, (_, i) => w.slice(i * 6, i * 6 + 6)); };

describe('high-voltage lines', () => {
  it('hang from every kind of tower, lower than its top', () => {
    for (let form = 0; form < FORMS.length; form++) for (const kv of [47, 132, 300]) { const { hooks } = hooksOf(at(0, 0, form, kv, 0)); expect(hooks).toHaveLength(form === 2 || form === 3 ? 6 : 3); for (const k of hooks) { expect(k.y).toBeLessThan(24); expect(k.y).toBeGreaterThan(5); expect(k.from).toBeGreaterThan(k.y); } }
  });
  it('sag between two towers, and do not cross though the one is turned about', () => {
    for (const way of [0, 180]) {
      const l = wires(at(0, 0, 0, 300, 0), at(300, 0, 0, 300, way), 1, 8), n = l.length / 5; expect(n).toBe(12); // three wires and two over them
      for (const p of l) expect(p[2]).toBeCloseTo(p[5], 5); // each stays on its own side
      expect(Math.min(...l.map((p) => p[1]))).toBeCloseTo(100 + 24 - 6.2 - 8, 0);
    }
  });
  it('carry one circuit or two, and share the buffer of the trams\' wire', () => {
    expect(wires(at(0, 0, 2, 47, 0), at(200, 0, 2, 47, 0), 2, 4)).toHaveLength(7 * 8); expect(wires(at(0, 0, 2, 47, 0), at(200, 0, 4, 47, 0), 1, 4)).toHaveLength(4 * 8);
    const track = { pos: new Float32Array(12), sphere: [0, 0, 0, 1] as [number, number, number, number] }; expect(hung(track, [])).toBe(track); expect(hung(track, new Array(6).fill(3))!.pos).toHaveLength(18); expect(hung(undefined, [])).toBeUndefined();
  });
  it('are built as the map says, or as is usual', () => {
    expect(formOf({ design: 'delta' }, { voltage: '300000' })).toBe('delta'); expect(formOf({}, { voltage: '47000;47000' })).toBe('three-level'); expect(formOf({}, { voltage: '420000' })).toBe('h-frame'); expect(formOf({}, { voltage: '47000', cables: '3' })).toBe('triangle'); expect(formOf({ power: 'terminal' }, { voltage: '47000' })).toBe('gantry');
    expect(power(new Map(), 500, 'none')).toContain('no none');
  });
  it('are on the map, and nowhere nearer to the ground than a lorry is high', () => {
    const files = readdirSync('public/map/chunks'), cells = new Map(files.map((f) => [f.slice(0, -5), opened(JSON.parse(readFileSync(`public/map/chunks/${f}`, 'utf8')) as ChunkData)])), low: string[] = []; let n = 0, spans = 0;
    const land = new Map<string, number[]>(), ground = (x: number, z: number): number | undefined => { const i = Math.floor(x / 500), j = Math.floor(z / 500), k = `${i}_${j}`, c = cells.get(k); if (!c) return undefined; let h = land.get(k); if (!h) land.set(k, h = c.terrain.h); const u = (x - i * 500) / 10, v = (z - j * 500) / 10, p = Math.min(49, Math.floor(u)), q = Math.min(49, Math.floor(v)), at = (e: number, f: number): number => h[(q + f) * 51 + p + e]; return ((at(0, 0) * (p + 1 - u) + at(1, 0) * (u - p)) * (q + 1 - v) + (at(0, 1) * (p + 1 - u) + at(1, 1) * (u - p)) * (v - q)) / 100; };
    for (const [k, c] of cells) if (c.power) {
      const [i, j] = k.split('_').map(Number); n += c.power.t.length; spans += c.power.s.length; const { towers } = pylons(c.power, i * 500, j * 500), w = pylons({ t: [], s: c.power.s }, i * 500, j * 500).wires; // without the thin steel of the towers
     
      if (towers) expect(towers.pos.length / 3).toBeLessThan(40000); expect(w.every(Number.isFinite)).toBe(true);
      for (const [x, z, y] of c.power.t) { const g = ground(x, z)!; if (Math.abs(g - y) > 4) low.push(`tower at ${x},${z}: foot ${y}, ground ${g}`); }
      for (let q = 0; q < w.length; q += 6) { const x = w[q] + i * 500, z = w[q + 2] + j * 500, g = ground(x, z); if (g !== undefined && w[q + 1] - g < 4) low.push(`wire at ${x.toFixed(0)},${z.toFixed(0)}: ${(w[q + 1] - g).toFixed(1)} m`); }
    }
    expect(n).toBeGreaterThan(400); expect(spans).toBeGreaterThan(400); expect(low).toEqual([]);
  });
});
