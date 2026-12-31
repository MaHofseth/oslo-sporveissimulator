import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { NetworkData } from '../src/map';
import { rgb } from '../src/world/mesh';
import { Tracks } from '../src/world/tracks';
import { METRO_CROSSINGS } from '../src/world/metro/levelcrossings';
import { tracks as laid } from '../src/world/areas/majorstuen/station';
import { line } from '../src/world/metro/track';
import { SIDINGS } from '../src/world/areas/storo/rails';
import { HALF, OUT, ROOM, STUB, spur } from '../src/world/metro/thirdrail';

// The metro's third rail has a gap wherever another track comes near, as at points and crossings: once its yellow cover lay right across their rails.
const net = JSON.parse(readFileSync('public/map/network.json', 'utf8')) as NetworkData, tracks = new Tracks(net), size = net.chunkSize;
const metro = net.edges.flatMap((e, i) => (e.third ? [i] : [])), cell = (x: number, z: number) => `${Math.floor(x / 8)},${Math.floor(z / 8)}`;
const grid = new Map<string, [number, number][]>();
net.edges.forEach((e, i) => { if (e.metro) for (let k = 1; k < e.y.length; k++) { const c = cell(e.p[2 * k], e.p[2 * k + 1]); if (!grid.has(c)) grid.set(c, []); grid.get(c)!.push([i, k]); } });
/** How far it is to the middle of the nearest track on the same level, but for those `not` wanted. */
const nearest = (x: number, z: number, y: number, not: (edge: number) => boolean = () => false): number => {
  let best = Infinity;
  for (const a of [-8, 0, 8]) for (const b of [-8, 0, 8]) for (const [i, k] of grid.get(cell(x + a, z + b)) ?? []) {
    const { p, y: h } = net.edges[i]; if (Math.abs(h[k] - y) > 1 || not(i)) continue;
    const ax = p[2 * k - 2], az = p[2 * k - 1], ux = p[2 * k] - ax, uz = p[2 * k + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1)));
    best = Math.min(best, Math.hypot(ax + ux * t - x, az + uz * t - z));
  }
  return best;
};
/** What an edge runs on into within a few metres: the same track. */
const same = (edge: number): Set<number> => {
  const out = new Set([edge]), go = (i: number, end: 'a' | 'b', left: number): void => { for (const l of net.edges[i].next[end]) { out.add(l.edge); if (net.edges[l.edge].length < left) go(l.edge, l.dir > 0 ? 'b' : 'a', left - net.edges[l.edge].length); } };
  go(edge, 'a', 3); go(edge, 'b', 3); return out;
};

describe('the metro\'s third rail', () => {
  it('keeps out of the room of every other track, in the open and in tunnels', () => {
    const bad: string[] = [];
    for (const i of metro) {
      const own = same(i), side = tracks.third.side(i) * OUT;
      for (const c of tracks.third.pieces(i)) for (let s = c.from; s <= c.to; s += 0.7) {
        const p = tracks.pose(i, s), d = nearest(p.x - p.dz * side, p.z + p.dx * side, p.y, (f) => own.has(f)) - HALF;
        if (d < ROOM - 2 * HALF - 0.05) bad.push(`${i} ${p.x.toFixed(0)},${p.z.toFixed(0)}: ${d.toFixed(2)} m`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('leaves the roads and paths free that cross the metro on the level', () => {
    const bad: string[] = [];
    for (const c of METRO_CROSSINGS) {
      let met = 0;
      for (const i of metro) {
        const e = net.edges[i], side = tracks.third.side(i) * OUT; if (e.tunnel || !e.p.some((v, k) => !(k & 1) && Math.hypot(v - c.x, e.p[k + 1] - c.z) < 8)) continue;
        met++;
        for (const q of tracks.third.pieces(i)) for (let s = q.from; s <= q.to; s += 0.25) {
          const p = tracks.pose(i, s), u = p.x - p.dz * side - c.x, v = p.z + p.dx * side - c.z;
          if (Math.hypot(u, v) < 12 && Math.abs(v * c.dx - u * c.dz) < c.w / 2 + 0.3) bad.push(`${c.of[0]} ${p.x.toFixed(0)},${p.z.toFixed(0)}`);
        }
      }
      expect(met, c.of[0]).toBeGreaterThan(0);
    }
    expect(bad).toEqual([]);
  });

  it('is drawn so: no corner of a cover lies nearer to any track than to its own, and every end is closed', () => {
    const [r, g, b] = rgb('#bfae6c'), near = { road: () => false, building: () => false, height: () => -100 }, bad: string[] = []; let corners = 0, faces = 0;
    for (const key of tracks.runs.keys()) {
      if (!tracks.runs.get(key)!.some((q) => net.edges[q.edge].third)) continue;
      const [i, j] = key.split('_').map(Number), { props } = tracks.build(key, i * size, j * size, near); if (!props) continue;
      const at = props.pos, c = props.col!, n = props.nor!;
      for (let k = 0; k < at.length / 3; k++) if (c[4 * k] === r && c[4 * k + 1] === g && c[4 * k + 2] === b) {
        const x = at[3 * k] + i * size, z = at[3 * k + 2] + j * size, y = at[3 * k + 1]; corners++;
        const d = nearest(x, z, y); if (d < OUT - HALF - 0.05) bad.push(`${x.toFixed(0)},${z.toFixed(0)}: ${d.toFixed(2)} m`);
        // The face of an end looks along the track, and those of the sides across it.
        if (k % 4 === 0 && Math.abs(n[4 * k + 1]) < 5) { const u = Math.hypot(at[3 * k + 3] - at[3 * k], at[3 * k + 5] - at[3 * k + 2]); if (Math.abs(u - 2 * HALF) < 0.005) faces++; }
      }
    }
    expect(corners).toBeGreaterThan(100000);
    expect(bad).toEqual([]);
    let ends = 0; for (const i of metro) for (const c of tracks.third.pieces(i)) ends += Number(c.open[0]) + Number(c.open[1]);
    expect(faces).toBe(ends);
  });

  it('keeps clear at Storo too, between the sidings there and the metro\'s own tracks', () => {
    const bad: string[] = []; let laid = 0; const bend = ROOM - 2 * HALF - 0.05;
    const far = (l: readonly (readonly [number, number, number])[], x: number, z: number): number => { let m = Infinity; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], ux = l[i][0] - ax, uz = l[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))); m = Math.min(m, Math.hypot(ax + ux * t - x, az + uz * t - z)); } return m; };
    for (const [k, l] of Object.entries(SIDINGS)) {
      const d = line(k, l);
      for (const c of spur(k as keyof typeof SIDINGS, net, d, 1)) { laid += c.to - c.from; for (let s = c.from; s <= c.to; s += 0.5) { const p = d.at(s), x = p.x - p.dz * OUT, z = p.z + p.dx * OUT; if (Math.min(nearest(x, z, p.y), ...Object.entries(SIDINGS).flatMap(([o, q]) => (o === k ? [] : [far(q, x, z)]))) - HALF < bend) bad.push(`${k} ${x.toFixed(0)},${z.toFixed(0)}`); } }
      for (const i of metro) for (const c of tracks.third.pieces(i)) for (let s = c.from; s <= c.to; s += 0.7) { const p = tracks.pose(i, s); if (Math.abs(p.x - 2880) > 60 || Math.abs(p.z + 2640) > 160) continue; const o = tracks.third.side(i) * OUT; if (far(l, p.x - p.dz * o, p.z + p.dx * o) - HALF < bend) bad.push(`${i} by ${k} ${p.x.toFixed(0)},${p.z.toFixed(0)}`); }
    }
    expect(laid).toBeGreaterThan(100);
    expect(bad).toEqual([]);
  });

  it('has its rails beside it at Majorstuen, where the station lays them: on both ways of the points too', () => {
    const decks = laid(net, () => 0), off: string[] = []; let seen = 0;
    for (const i of metro) { const { p, own = [] } = net.edges[i]; for (let k = 0; k < own.length; k += 2) for (let q = own[k]; q <= own[k + 1]; q++) {
      const x = p[2 * q], z = p[2 * q + 1]; if (Math.hypot(x + 820, z + 1390) > 260) continue; seen++;
      if (!decks.some((d) => d.stations.some((a, j, l) => { const b = l[j + 1]; if (!b) return false; const ux = b.x - a.x, uz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz || 1))); return Math.hypot(a.x + ux * t - x, a.z + uz * t - z) < 0.05; }))) off.push(`${i} ${x.toFixed(0)},${z.toFixed(0)}`);
    } }
    expect(seen).toBeGreaterThan(400);
    expect(off).toEqual([]);
  });

  it('lies beside at least 85 % of plain track, in no short stubs', () => {
    let plain = 0, laid = 0, all = 0; const short: string[] = [], pieces = metro.map((i) => tracks.third.pieces(i));
    metro.forEach((i, q) => {
      const e = net.edges[i], own = same(i);
      for (const c of pieces[q]) if (c.open[0] && c.open[1] && c.to - c.from < STUB - 0.01) short.push(`${i}: ${(c.to - c.from).toFixed(1)} m`);
      for (let s = 0.5; s < e.length; s++) { const p = tracks.pose(i, s), on = pieces[q].some((c) => s >= c.from && s <= c.to); all++; if (nearest(p.x, p.z, p.y, (f) => own.has(f)) > 3.4) { plain++; if (on) laid++; } }
    });
    console.log(`third rail: ${plain} m of plain track of ${all}, ${laid} m with it`);
    expect(short).toEqual([]);
    expect(laid / plain).toBeGreaterThan(0.85);
  });
});
