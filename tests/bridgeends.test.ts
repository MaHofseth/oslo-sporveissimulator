import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { NetworkData } from '../src/map';
import { DECKS, out, streetHeight } from '../src/world/decks';
import { bottom, charting, digging, land, placeAt } from '../src/world/land';
import { Cutting } from '../src/world/metro/cutting';
import { bedAt, pave } from '../src/world/street/bed';
import { driven } from '../src/world/street/roads';
import { Terrain } from '../src/world/terrain';
import { streetsOf } from '../src/world/plain';

// Where roads run onto bridges and past cuttings: the ground there must be whole, without spikes or holes down to what lies below.
const map = (f: string): any => JSON.parse(readFileSync(new URL(`../public/map/${f}`, import.meta.url), 'utf8'));
const net: NetworkData = map('network.json'), size = net.chunkSize, terrain = new Terrain(net, '');
interface Spot { x: number; z: number; nx: number; nz: number; high: number | undefined }
/** Every car road with a height of its own, a spot for each metre, and the chunk it is in. */
const roads: { far: boolean; w: number; cx: number; cz: number; l: Spot[] }[] = [];
let cutting: Cutting;
const height = (x: number, z: number): number => land(x, z, terrain.drawn(x, z) ?? 0);
const dug = (x: number, z: number): boolean => bottom(x, z) !== undefined || cutting.floor(x, z) !== undefined;

beforeAll(async () => {
  vi.stubGlobal('fetch', async (u: string) => ({ ok: true, json: async () => map(u.slice(u.indexOf('chunks/'))) }));
  for (const k of net.chunks) await terrain.load(k);
  vi.unstubAllGlobals();
  cutting = new Cutting(net); digging((x, z) => cutting.floor(x, z)); charting((x, z) => terrain.drawn(x, z));
  const of = (k: string): any[] | undefined => streetsOf(terrain as any, k);
  pave(net, of as Parameters<typeof pave>[1]);
  for (const k of net.chunks) for (const r of of(k) ?? []) {
    if (!r.h || (r.t && !driven(r))) continue;
    const [cx, cz] = k.split('_').map(Number), l: Spot[] = [];
    for (let i = 2; i < r.p.length; i += 2) {
      const dx = r.p[i] - r.p[i - 2], dz = r.p[i + 1] - r.p[i - 1], d = Math.hypot(dx, dz) || 1;
      for (let u = 0; u < d; u++) { const x = r.p[i - 2] + (dx * u) / d, z = r.p[i - 1] + (dz * u) / d; l.push({ x, z, nx: -dz / d, nz: dx / d, high: streetHeight(x, z, dx, dz) }); }
    }
    roads.push({ far: !!r.far, w: r.w, cx, cz, l });
  }
}, 120_000);

describe('roads at bridges and cuttings', () => {
  /** Where the ends of the bridges are torn from the streets, by the lines or away from them, and how many ends there are. */
  const tears = (away: boolean): { torn: string[]; ends: number } => {
    const torn: string[] = []; let ends = 0;
    for (const { far, w, cx, cz, l } of roads) if (far === away) for (let i = 1; i < l.length; i++) {
      const on = l[i].high !== undefined; if (on === (l[i - 1].high !== undefined)) continue;
      const out = on ? -1 : 1, from = on ? i - 1 : i, deck = l[from - out], low = height(l[from].x, l[from].z) - deck.high!;
      const first = l[from]; if (dug(first.x, first.z)) continue;
      // A street under a viaduct that runs the same way is not on it.
      if (low < -4) { const n = l[Math.min(l.length - 1, Math.max(0, from + out * 10))]; if (height(n.x, n.z) - deck.high! < -4 && !placeAt(deck.x, deck.z)?.floor(deck.x, deck.z)) continue; }
      ends++;
      if (Math.abs(low) > 0.4) torn.push(`${deck.x.toFixed(0)}, ${deck.z.toFixed(0)}: ${low.toFixed(2)} m from the deck to the ground`);
      for (const side of [0, -0.45, 0.45]) {
        let last: number | undefined;
        for (let k = from, n = 0; k >= 0 && k < l.length && n < 25 && l[k].high === undefined; k += out, n++) {
          const x = l[k].x + l[k].nx * w * side, z = l[k].z + l[k].nz * w * side;
          if (Math.floor(x / size) !== cx || Math.floor(z / size) !== cz || dug(x, z)) { last = undefined; continue; }
          const h = height(x, z); if (last !== undefined && Math.abs(h - last) > 0.8) torn.push(`${x.toFixed(0)}, ${z.toFixed(0)}: a step of ${(h - last).toFixed(2)} m`); // the steepest that is no fault is 0.75, beside a road up Holmenkollen
          last = h;
        }
      }
    }
    return { torn, ends };
  };
  it('meet the ends of their bridges, and run on from them without a step', () => {
    const { torn, ends } = tears(false);
    expect(ends).toBeGreaterThan(80);
    expect(torn).toEqual([]);
  });

  it('do so away from the lines as well', () => {
    const { torn, ends } = tears(true);
    expect(ends).toBeGreaterThan(40);
    expect(torn).toEqual([]);
  });

  it('leave no earth over the end of a bridge that is wider than its street', () => {
    // At Sinsen the land beside a street of 3.6 m came up through both sides of a bridge of 10 m, in green scraps.
    const over: string[] = []; let seen = 0;
    for (const name of ['Roundabout over Ring 3, north', 'Roundabout over Ring 3, south']) { const d = DECKS.find((q) => q.plan.name === name)!;
      for (let s = 0.2; s < d.length; s += 0.5) { const q = d.at(s); for (let o = 0.2 - q.l; o < q.r; o += 0.4) { const [x, , z] = out(q, o), up = height(x, z) - q.y; seen++; if (up > 0.02) over.push(`${x.toFixed(1)}, ${z.toFixed(1)}: ${up.toFixed(2)}`); } } }
    expect(seen).toBeGreaterThan(1000); expect(over).toEqual([]);
  });

  it('bring a street that ends on another to the height of that one', () => {
    // At Jar the one was laid on land 1.2 m higher than the other where they meet, and a wall stood across the junction.
    const apart: string[] = []; let seen = 0;
    for (const [x, z] of [[-4018.5, -367.5]]) { const l = bedAt(x, z)!.near(x, z).filter((r) => r.d < 0.1); seen += l.length; if (Math.max(...l.map((r) => r.y)) - Math.min(...l.map((r) => r.y)) > 0.05) apart.push(`${x}, ${z}: ${l.map((r) => r.y.toFixed(2)).join(' and ')}`); }
    expect(seen).toBe(2); expect(apart).toEqual([]);
  });

  it('raise no ridge in a lane that lies on the land above another', () => {
    // At Teleplan the land stood up a metre over the upper lane along the wall down to the lower one.
    const ridges: string[] = [];
    for (let z = 1076; z <= 1084; z++) { const x = -5602.5 - (1080 - z) * 0.35, lane = height(x, z); for (let o = 0.5; o < 5; o += 0.25) { const up = height(x - o, z) - lane; if (up > 0.5) ridges.push(`${(x - o).toFixed(1)}, ${z}: ${up.toFixed(2)}`); } }
    expect(ridges).toEqual([]);
  });

  it('do not lift a street that passes slantwise far under a bridge up onto it', () => {
    // Ring 3 under Risbakken stood in a hump 5 m high, and the main road under Karihaugveien in one of 8 m.
    const wrong: string[] = []; let seen = 0;
    for (const k of net.chunks) for (const r of streetsOf(terrain as any, k) ?? []) { if (!r.h || !driven(r)) continue; let s = 0, run: { x: number; z: number; own: number }[] = [], on = false;
      const done = (): void => { if (run.length && !on) { seen++; for (const q of run) { const off = height(q.x, q.z) - q.own; if (off > 1.5) wrong.push(`${q.x.toFixed(0)}, ${q.z.toFixed(0)}: ${off.toFixed(1)} m over its own height`); } } run = []; on = false; };
      for (let i = 2; i < r.p.length; i += 2) { const dx = r.p[i] - r.p[i - 2], dz = r.p[i + 1] - r.p[i - 1], d = Math.hypot(dx, dz) || 1;
        for (let u = 0; u < d; u += 2) { const x = r.p[i - 2] + (dx * u) / d, z = r.p[i - 1] + (dz * u) / d, t = (s + u) * 10, up = streetHeight(x, z, dx, dz); let q = 0; while (q + 4 < r.h.length && r.h[q + 2] < t) q += 2;
          const own = (r.h[q + 1] + (r.h[q + 3] - r.h[q + 1]) * Math.max(0, Math.min(1, (t - r.h[q]) / (r.h[q + 2] - r.h[q] || 1)))) / 100;
          if (up === undefined) { done(); continue; } if (up - own < 4 || streetHeight(x, z, dx, dz, 0.95) !== undefined) on = true; run.push({ x, z, own }); }
        s += d; }
      done(); }
    expect(seen).toBeGreaterThan(5); expect(wrong).toEqual([]);
  });

  it('do not pull down the land above a cutting that they run in', () => {
    const wrong: string[] = [], down = (q: Spot | undefined): boolean => !!q && !!placeAt(q.x, q.z)?.floor(q.x, q.z); let seen = 0;
    for (const { l } of roads) for (let k = 0; k < l.length; k += 2) {
      const p = l[k], floor = placeAt(p.x, p.z)?.floor(p.x, p.z); if (!floor || p.high !== undefined) continue;
      if (!down(l[k - 16]) || !down(l[k + 16])) continue; // near the open end of a cutting the road beyond it digs into the bank, as it should
      for (const side of [-1, 1]) for (let o = 2; o < 16; o += 0.5) {
        const x = p.x + p.nx * o * side, z = p.z + p.nz * o * side; if (dug(x, z)) continue;
        const top = placeAt(x, z)?.surface(x, z, terrain.drawn(x, z) ?? 0); if (top === undefined || top < floor.y + 2) break;
        seen++;
        // No road that lies about as low as that floor has any say here.
        const low = bedAt(x, z)?.near(x, z).filter((r) => r.own > 0.01 && r.d < o + 1 && Math.abs(r.y - floor.y) < 0.3) ?? [];
        if (low.length) wrong.push(`${x.toFixed(0)}, ${z.toFixed(0)}: ${floor.cut.plan.name}`);
        break;
      }
    }
    expect(seen).toBeGreaterThan(300);
    expect([...new Set(wrong)]).toEqual([]);
  });
});
