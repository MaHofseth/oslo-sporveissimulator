// Tracks and roads that lie beside each other on the map lie at heights that agree: what is one bed in the street is one bed here (tools/metro.mjs, tools/patches.mjs, tools/apart.mjs).
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ChunkData, NetworkData } from '../src/map';

const net = JSON.parse(readFileSync('public/map/network.json', 'utf8')) as NetworkData;
type Seg = { i: number; a: number; b: number; c: number; d: number; y0: number; y1: number };
const C = 6, cells = new Map<string, Seg[]>(), key = (x: number, z: number): string => `${Math.floor(x / C)},${Math.floor(z / C)}`;
net.edges.forEach((e, i) => { for (let k = 0; k + 1 < e.y.length; k++) { const s: Seg = { i, a: e.p[2 * k], b: e.p[2 * k + 1], c: e.p[2 * k + 2], d: e.p[2 * k + 3], y0: e.y[k], y1: e.y[k + 1] }; for (const q of new Set([key(s.a, s.b), key(s.c, s.d)])) (cells.get(q) ?? cells.set(q, []).get(q)!).push(s); } });
/** Each other track within `far` metres of a place: how far, and its height there. */
const beside = (x: number, z: number, not: number, far: number): Map<number, { d: number; y: number }> => {
  const out = new Map<number, { d: number; y: number }>();
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const s of cells.get(`${Math.floor(x / C) + a},${Math.floor(z / C) + b}`) ?? []) { if (s.i === not) continue; const ux = s.c - s.a, uz = s.d - s.b, t = Math.max(0, Math.min(1, ((x - s.a) * ux + (z - s.b) * uz) / (ux * ux + uz * uz || 1))), d = Math.hypot(s.a + ux * t - x, s.b + uz * t - z); if (d < (out.get(s.i)?.d ?? far)) out.set(s.i, { d, y: s.y0 + (s.y1 - s.y0) * t }); }
  return out;
};

describe('tracks that lie in one bed', () => {
  it('lie at one height, at every point and crossing of trams and metro', () => {
    const off: string[] = []; let seen = 0;
    net.edges.forEach((e, i) => e.y.forEach((y, k) => { const x = e.p[2 * k], z = e.p[2 * k + 1]; for (const [j, o] of beside(x, z, i, 1.5)) { const by = Math.abs(o.y - y); if (by > 2.5) continue; seen++; if (by > 0.1) off.push(`${i}/${j} at ${x.toFixed(0)},${z.toFixed(0)}: ${by.toFixed(2)} m, ${o.d.toFixed(1)} m apart`); } })); // 2.5: a bridge or a tunnel over the other
    expect(seen).toBeGreaterThan(8000); expect(off).toEqual([]);
  });
  it('meet at the height of the points between them', () => { net.edges.forEach((e, i) => { expect(Math.abs(net.nodes[e.a].y - e.y[0]), `${i}`).toBeLessThan(0.03); expect(Math.abs(net.nodes[e.b].y - e.y.at(-1)!), `${i}`).toBeLessThan(0.03); }); });
  it('lie level with each other where two change places over crossing ones', () => {
    const at = new Map<number, number[]>(); net.edges.forEach((e, i) => { for (const n of [e.a, e.b]) (at.get(n) ?? at.set(n, []).get(n)!).push(i); }); let seen = 0; const off: string[] = [];
    const spot = (n: number): [number, number] => { const e = net.edges[at.get(n)![0]]; return e.a === n ? [e.p[0], e.p[1]] : [e.p.at(-2)!, e.p.at(-1)!]; };
    for (const [n, l] of at) if (l.length === 4 && l.every((i) => net.edges[i].third && net.edges[i].length < 80)) { const far = l.map((i) => (net.edges[i].a === n ? net.edges[i].b : net.edges[i].a)); for (const a of far) for (const b of far) if (a < b && Math.hypot(spot(a)[0] - spot(b)[0], spot(a)[1] - spot(b)[1]) < 5) { seen++; const by = Math.abs(net.nodes[a].y - net.nodes[b].y); if (by > 0.05) off.push(`${a}/${b}: ${by.toFixed(2)} m`); } }
    expect(seen).toBeGreaterThan(6); expect(off).toEqual([]);
  });
  it('run level from Majorstuen to Frøen, as the real ones do', () => {
    // Kartverket's ground along the rails (dtm1): x, z, metres over the sea.
    for (const [x, z, y] of [[-893, -1487, 49.18], [-913, -1511, 49.65], [-938, -1550, 49.61], [-962, -1571, 49.62], [-986, -1592, 49.56], [-1000, -1594, 49.61]]) { const near = [...beside(x, z, -1, 3).values()].sort((a, b) => a.d - b.d)[0]; expect(Math.abs(near.y - y), `${x},${z}: ${near.y}`).toBeLessThan(0.35); }
  });
});

describe('carriageways side by side', () => {
  it('do not lie over each other at different heights', () => {
    const roads = new Map<string, ChunkData['roads'][number]>(); for (const f of readdirSync('public/map/chunks')) for (const r of (JSON.parse(readFileSync(`public/map/chunks/${f}`, 'utf8')) as ChunkData).roads) if (r.t === 'r' && r.h) roads.set(r.p.join(), r);
    // The places where the survey has a wall between two roads that the map had laid over each other: x, z.
    const at = (r: ChunkData['roads'][number], x: number, z: number): { d: number; y: number } | undefined => {
      let s = 0, best: { d: number; s: number } | undefined; for (let i = 2; i < r.p.length; i += 2) { const [a, b, c, d] = r.p.slice(i - 2, i + 2), l = Math.hypot(c - a, d - b) || 1e-9, t = ((x - a) * (c - a) + (z - b) * (d - b)) / l / l; if (t >= 0 && t <= 1) { const e = Math.hypot(a + (c - a) * t - x, b + (d - b) * t - z); if (e < (best?.d ?? 12)) best = { d: e, s: s + l * t }; } s += l; }
      if (!best) return undefined; const h = r.h!; let y = h[1]; for (let n = 2; n < h.length; n += 2) if (h[n] / 10 >= best.s || n === h.length - 2) { const t = Math.max(0, Math.min(1, (best.s * 10 - h[n - 2]) / (h[n] - h[n - 2] || 1))); y = h[n - 1] + (h[n + 1] - h[n - 1]) * t; break; } return { d: best.d, y: y / 100 };
    };
    const over: string[] = [];
    for (const [x, z] of SPOTS) { const near = [...roads.values()].map((r) => ({ r, q: at(r, x, z) })).filter((o) => o.q); let worst = 0; for (const a of near) for (const b of near) if (a !== b && Math.abs(a.q!.y - b.q!.y) > 0.5 && a.q!.d < a.r.w / 2 - 0.1 && b.q!.d < b.r.w / 2 - 0.1) worst = Math.max(worst, Math.abs(a.q!.y - b.q!.y)); if (worst) over.push(`${x},${z}: ${worst.toFixed(2)} m`); }
    expect(over).toEqual([]);
  });
});
const SPOTS = [[5190, 1428], [5204, 1449], [3206, -2085], [3226, -2069], [3130, -2196], [3101, -2202], [2381, 433], [2397, 3849], [2356, 3878], [-4021, -363], [-10335, 969], [-7641, 14], [3195, 5522], [-2719, -443], [-11492, 1374], [-2550, -4776], [3076, 5352], [3128, 5287], [3268, 5345], [3279, 5616], [-956, -3106]] as const;

/** The map's land. */
const ground = (x: number, z: number): number => { const i = Math.floor(x / 500), j = Math.floor(z / 500), { n, h } = (JSON.parse(readFileSync(`public/map/chunks/${i}_${j}.json`, 'utf8')) as ChunkData).terrain, fx = ((x - i * 500) / 500) * n, fz = ((z - j * 500) / 500) * n, a = Math.floor(fx), b = Math.floor(fz), u = fx - a, v = fz - b, k = b * (n + 1) + a; return ((h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + n + 1] * (1 - u) + h[k + n + 2] * u) * v) / 100; };

describe('the yard of the mosque at Mortensrud', () => {
  it('lies level before the doors', () => {
    const S = { x: 5538.34, z: 7660.55, ux: 0.6291, uz: 0.7774, ground: 153.6 }
    for (const [u, v] of [[-7, 1], [-6.5, -1], [-9, 1.5], [-3, -8.5], [-5, -6.5], [-14, -4], [-10, -14]]) expect(Math.abs(ground(S.x + S.ux * u + S.uz * v, S.z + S.uz * u - S.ux * v) - S.ground), `${u},${v}`).toBeLessThan(0.3);
  });
});

describe('Slemdalsveien beside the tracks past Majorstuen', () => {
  it('has no waves in its sidewalk, though the tracks beside it lie in a cutting', () => {
    // Along the street, and across from it towards the tracks: three places 8 m apart lie all but on a line.
    const at = (s: number, o: number): number => ground(-809.34 - 0.633 * s + 0.774 * o, -1404.9 - 0.774 * s - 0.633 * o), waves: string[] = [];
    for (const o of [6, 9, 14]) for (let s = -20; s <= 230; s += 2) { const bend = Math.abs(at(s + 8, o) - 2 * at(s, o) + at(s - 8, o)); if (bend > 0.6) waves.push(`${s},${o}: ${bend.toFixed(2)} m`); }
    expect(waves).toEqual([]);
  });
});
