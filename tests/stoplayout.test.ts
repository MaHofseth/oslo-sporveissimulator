import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { NetworkData } from '../src/map';
import { owned } from '../src/world/areas/own';
import { deckHeight } from '../src/world/decks';
import { patch } from '../src/world/ground';
import { bottom, charting, digging, land, roadbed } from '../src/world/land';
import { Cutting } from '../src/world/metro/cutting';
import { layout, type Platform, type Section } from '../src/world/stops/layout';
import { flights } from '../src/world/stops/station';
import { pave } from '../src/world/street/bed';
import { Terrain } from '../src/world/terrain';
import { streetsOf } from '../src/world/plain';

// Every stop and station in the open as it lies in the town: no earth, road or house on its platforms, no rails buried beside it, and a way up.
const map = (f: string): any => JSON.parse(readFileSync(new URL(`../public/map/${f}`, import.meta.url), 'utf8'));
const net: NetworkData = map('network.json'), size = net.chunkSize, terrain = new Terrain(net, ''), open = layout(net).filter((p) => !p.deep);
const data = (x: number, z: number): any => (terrain as any).cells.get(`${Math.floor(x / size)}_${Math.floor(z / size)}`)?.data;
let cutting: Cutting;
const name = (p: Platform): string => `${p.site.name} #${p.site.id}`;
const at = (s: Section, r: number): [number, number] => [s.x + s.nx * r, s.z + s.nz * r];
const across = [0.05, 0.35, 0.65, 0.95];
/** Where the waiting houses in the map do stand on the platform. */
const HUTS = ['Høyenhall', 'Sæter', 'Kastellet'];
/** Counts what is found by platform, for a list that says where. */
const list = (found: Map<string, number>): string[] => [...found].map(([n, c]) => `${n}: ${c}`);

beforeAll(async () => {
  vi.stubGlobal('fetch', async (u: string) => ({ ok: true, json: async () => map(u.slice(u.indexOf('chunks/'))) }));
  const near = new Set<string>(), known = new Set<string>(net.chunks);
  for (const p of open) for (const s of p.runs.flat()) for (const a of [-60, 0, 60]) for (const b of [-60, 0, 60]) near.add(`${Math.floor((s.x + a) / size)}_${Math.floor((s.z + b) / size)}`);
  for (const k of near) if (known.has(k)) await terrain.load(k);
  vi.unstubAllGlobals();
  cutting = new Cutting(net); digging((x, z) => cutting.floor(x, z)); charting((x, z) => terrain.drawn(x, z));
  pave(net, (k) => streetsOf(terrain as any, k));
}, 120_000);

describe('the stops in the open', () => {
  it('have no earth on their platforms', () => {
    const found = new Map<string, number>();
    for (const p of open) if (!p.site.own && !net.edges[p.site.edge].cut) for (const s of p.runs.flat()) for (const u of across) { // the others lie in cuttings that are drawn by hand
      const [x, z] = at(s, s.e + (s.w - s.e) * u), y = land(x, z, terrain.drawn(x, z) ?? 0) - s.y - s.h;
      if (y > 0.2 && y < 3.5) found.set(name(p), (found.get(name(p)) ?? 0) + 1); // higher than that it is a lid, or a bridge
    }
    expect(list(found)).toEqual([]);
  });

  it('have no house of the map on their platforms', () => {
    const found = new Map<string, number>();
    const inside = (x: number, z: number, o: number[]): boolean => { let c = false; for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2) if (o[i + 1] > z !== o[j + 1] > z && x < ((o[j] - o[i]) * (z - o[i + 1])) / (o[j + 1] - o[i + 1]) + o[i]) c = !c; return c; };
    for (const p of open) if (!HUTS.includes(p.site.name)) for (const s of p.runs.flat()) for (const u of [0.05, 0.35, 0.65, 0.85]) {
      const [x, z] = at(s, s.e + (s.w - s.e) * u);
      for (const b of data(x, z)?.buildings ?? []) if (inside(x, z, b.p) && !owned(b.p)) found.set(name(p), (found.get(name(p)) ?? 0) + 1);
    }
    expect(list(found)).toEqual([]);
  });

  it('have rails beside them that no road buries under its bank', () => {
    const found = new Map<string, number>(), ends = open.flatMap((p) => p.runs.flatMap((r) => [r[0], r[r.length - 1]].map((s) => ({ p, s }))));
    for (const e of net.edges) {
      if (e.tunnel || e.bridge || e.cut) continue;
      for (let k = 0; k < e.y.length; k++) {
        const x = e.p[k * 2], z = e.p[k * 2 + 1], end = ends.find(({ s }) => Math.hypot(s.x - x, s.z - z) < 50); if (!end) continue;
        if (roadbed(x, z, e.y[k]) > e.y[k] + 0.15 && deckHeight(x, z, e.y[k]) === undefined && bottom(x, z) === undefined) found.set(name(end.p), (found.get(name(end.p)) ?? 0) + 1);
      }
    }
    expect(list(found)).toEqual([]);
  });

  it('have a way up from the street at every station', () => {
    expect(open.filter((p) => p.metro && !p.site.own && !p.twin && !p.ways?.length).map(name)).toEqual([]);
  });

  it('have no way up where trains pass, beside a track or hanging over one', () => {
    const low: string[] = [], pieces = new Map<string, number[][]>(), square = (v: number): number => Math.floor(v / 20); let seen = 0;
    for (const e of net.edges) for (let i = 2; !e.old && i < e.p.length; i += 2) {
      const g = [e.p[i - 2], e.p[i - 1], e.p[i], e.p[i + 1], e.y[i / 2]], n = Math.ceil(Math.hypot(g[2] - g[0], g[3] - g[1]) / 10) + 1, of = new Set<string>();
      for (let t = 0; t <= n; t++) for (const a of [-2, 0, 2]) for (const b of [-2, 0, 2]) of.add(`${square(g[0] + ((g[2] - g[0]) * t) / n + a)}_${square(g[1] + ((g[3] - g[1]) * t) / n + b)}`);
      for (const k of of) { const l = pieces.get(k); if (l) l.push(g); else pieces.set(k, [g]); }
    }
    for (const p of open) for (const f of flights(p)) for (let k = 0; k <= 10; k++) for (const side of [0, 1]) {
      const t = k / 10, [x, z] = [0, 1].map((c) => f.foot[side][c] + (f.head[side][c] - f.foot[side][c]) * t), y = f.y0 + (f.y1 - f.y0) * t; seen++;
      for (const [ax, az, bx, bz, rail] of pieces.get(`${square(x)}_${square(z)}`) ?? []) {
        const ux = bx - ax, uz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1)));
        if (Math.hypot(ax + ux * u - x, az + uz * u - z) < 1.5 && y > rail - 0.15 && y < rail + 4) low.push(`${name(p)} at ${x.toFixed(0)},${z.toFixed(0)}, ${(y - rail).toFixed(1)} m over the rails`);
      }
    }
    expect(seen).toBeGreaterThan(1000);
    expect(low).toEqual([]);
  });

  it('have ground without cracks where a platform lies on a place\'s own land', () => {
    // Sinsenkrysset: pieces on either side of a cut must have the same points there.
    const all = open.filter((q) => q.site.name === 'Sinsenkrysset'), tris: number[][] = [];
    for (const k of new Set(all.flatMap((q) => q.runs.flat().map((s) => `${Math.floor(s.x / size)}_${Math.floor(s.z / size)}`)))) {
      const cell = (terrain as any).cells.get(k), cx = cell.i * size, cz = cell.j * size, m = patch(terrain, cell, cx, cz, size);
      const idx = m.idx!;
      for (let i = 0; i < idx.length; i += 3) tris.push([0, 1, 2].flatMap((q) => { const o = idx[i + q] * 3; return [m.pos[o] + cx, m.pos[o + 1], m.pos[o + 2] + cz]; }));
    }
    const secs = all.flatMap((q) => q.runs.flat()), close = tris.filter((t) => secs.some((s) => Math.hypot(s.x - t[0], s.z - t[2]) < 14));
    const cells = new Map<string, number[][]>(), cell = (v: number): number => Math.floor(v / 5);
    for (const t of close) for (let a = cell(Math.min(t[0], t[3], t[6])); a <= cell(Math.max(t[0], t[3], t[6])); a++) for (let b = cell(Math.min(t[2], t[5], t[8])); b <= cell(Math.max(t[2], t[5], t[8])); b++) { const l = cells.get(`${a}_${b}`); if (l) l.push(t); else cells.set(`${a}_${b}`, [t]); }
    let worst = 0;
    for (const t of close) for (const [i, j] of [[0, 3], [3, 6], [6, 0]]) {
      const x = (t[i] + t[j]) / 2, y = (t[i + 1] + t[j + 1]) / 2, z = (t[i + 2] + t[j + 2]) / 2; if (bottom(x, z) !== undefined || cutting.floor(x, z) !== undefined) continue;
      for (const o of cells.get(`${cell(x)}_${cell(z)}`) ?? []) {
        const d = (o[3] - o[0]) * (o[8] - o[2]) - (o[6] - o[0]) * (o[5] - o[2]); if (d > -0.05) continue;
        const u = ((x - o[0]) * (o[8] - o[2]) - (o[6] - o[0]) * (z - o[2])) / d, v = ((o[3] - o[0]) * (z - o[2]) - (x - o[0]) * (o[5] - o[2])) / d;
        if (u >= -1e-4 && v >= -1e-4 && u + v <= 1 + 1e-4) worst = Math.max(worst, Math.abs(o[1] + (o[4] - o[1]) * u + (o[7] - o[1]) * v - y));
      }
    }
    expect(close.length).toBeGreaterThan(100);
    expect(worst).toBeLessThan(0.25);
  });
});
