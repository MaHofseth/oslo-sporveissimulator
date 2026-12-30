/** Grefsen stasjon: the rails lie in paving, and what stands round them is clear of the trams, the streets and the paths, and neither in the air nor in the ground. */
import { describe, expect, it } from 'vitest';
import { PLACES, draft } from '../src/world/areas/north';
import { yard } from '../src/world/areas/north/yard';
import { placed } from '../src/world/gardens';
import { split } from '../src/world/ground';
import { inside } from '../src/world/index2d';
import type { Layer } from '../src/world/landmarks/builder';
import { plainOf } from '../src/world/plain';
import { HEDGES, setts, YARD } from '../src/world/street/grefsen';
import { drawn, net, terrain, tracks } from './sidewalks.town';

const size = net.chunkSize, KEYS = ['5_-5', '5_-6', '6_-5', '6_-6'], LAYERS: Layer[] = ['brick', 'yellow', 'stone', 'glass', 'decal', 'top'];
const off = (p: readonly number[], x: number, z: number): number => { let d = Infinity; for (let i = 2; i < p.length; i += 2) { const ux = p[i] - p[i - 2], uz = p[i + 1] - p[i - 1], t = Math.max(0, Math.min(1, ((x - p[i - 2]) * ux + (z - p[i - 1]) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(p[i - 2] + ux * t - x, p[i - 1] + uz * t - z)); } return d; };
const loaded = Promise.all(KEYS.map((k) => terrain.around(k))).then((cells) => cells.flatMap((c) => c.data!.roads));
const land = (x: number, z: number): number => terrain.height(x, z) ?? 0;
/** Built three times, and the best time of each step kept: a slow step is slow every time, while a busy computer can stop any of them for a moment. */
const model = loaded.then(() => {
  const best: number[] = [], once = () => { const made = draft(net, land, yard); for (let i = 0; ; i++) { const t = performance.now(), { done } = made.steps.next(); best[i] = Math.min(best[i] ?? Infinity, performance.now() - t); if (done) return made; } };
  once(); once(); const { b, floors } = once(); return { b, floors, most: Math.max(...best) };
});
const corners = model.then(({ b }) => LAYERS.flatMap((l) => { if (!b.has(l)) return []; const q = b.geometry(l).attributes.position; return Array.from({ length: q.count }, (_, i) => [q.getX(i), q.getY(i), q.getZ(i)] as const); }));

describe('the ground at Grefsen stasjon', () => {
  it('has the rails in paving, from the depot to Sinsenkrysset', async () => {
    await loaded; const loose: string[] = []; let stones = 0;
    for (const key of KEYS) for (const run of tracks.touching.get(key) ?? []) {
      if (net.edges[run.edge].metro) continue;
      for (const { kind, p } of split(run, tracks, () => false)) for (let i = 0; i < p.length; i += 2) {
        if (p[i + 1] < -2785 || p[i + 1] > -2285 || p[i] < 2935 || p[i] > 3115) continue;
        if (kind !== 'street') loose.push(`${kind} at ${p[i].toFixed(0)}, ${p[i + 1].toFixed(0)}`); if (setts(p[i], p[i + 1])) stones++;
      }
    }
    expect(loose).toEqual([]); expect(stones).toBeGreaterThan(150);
  });
  it('has asphalt before the station, in the square of the map it lies in', async () => {
    await loaded; const { data, i, j } = terrain.cells.get('5_-6')!, found = plainOf(data, i * size, j * size).asphalt;
    expect(found.some((p) => p.length === YARD.length && p.every((v, k) => Math.abs(v - YARD[k]) < 0.06))).toBe(true); expect(found.some((p) => inside(2942, -2598, p))).toBe(true);
  });
  it('has hedges that stand where they were set, clear of trams and paths', async () => {
    const roads = await loaded, wrong: string[] = [];
    for (const { p, w = 0 } of HEDGES) for (const s of placed(p, { height: drawn, street: (x, z) => roads.some((r) => r.t === 'r' && off(r.p, x, z) < r.w / 2 + 0.4), house: () => false, rails: (x, z) => tracks.distance(x, z), platform: (x, z) => tracks.platform(x, z) }, w)) {
      if (!s) { wrong.push(`open in the hedge from ${p[0]}, ${p[1]}`); continue; }
      const wide = w * 1.4 + 0.06; if (tracks.distance(...s) - wide < 1.6) wrong.push(`rails at ${s}`); for (const r of roads) if (r.t === 'f' && off(r.p, ...s) < r.w / 2 + wide) wrong.push(`path at ${s}`);
    }
    expect(wrong).toEqual([]);
  });
});

describe('what stands round Grefsen stasjon', () => {
  it('is light, and made in short pieces', async () => {
    const { b, most } = await model; let n = 0; for (const l of LAYERS) if (b.has(l)) n += b.geometry(l).index!.count / 3;
    expect(n).toBeGreaterThan(2000); expect(n).toBeLessThan(9000); expect(most).toBeLessThan(30); expect(PLACES.some((p) => p.build.includes(yard))).toBe(true);
  });
  it('leaves the trams, the streets and the paths free', async () => {
    const roads = (await loaded).filter((r) => r.t !== 'x' && r.p.some((x, i) => i % 2 === 0 && x > 2890 && x < 3020 && r.p[i + 1] > -2720 && r.p[i + 1] < -2420)), wrong = new Set<string>();
    for (const [x, h, z] of await corners) {
      const y = land(x, z); if (h > y + 3.8) continue; const at = `${x.toFixed(1)}, ${z.toFixed(1)}`;
      if (tracks.distance(x, z) < 2) wrong.add(`rails at ${at}`);
      for (const r of roads) { const d = off(r.p, x, z) - r.w / 2; if (d < (r.t === 'r' ? 0.1 : 0)) { if (r.t === 'f' && h < y + 0.75 && h > y - 1 && x < 2965) continue; wrong.add(`${r.t === 'r' ? 'road' : 'path'} at ${at}: ${d.toFixed(2)}`); } } // the paths of the railway station go over its platform
    }
    expect([...wrong]).toEqual([]);
  });
  it('stands on the ground', async () => { // paving may lie two centimetres over it
    const all = await corners, foot = new Map<string, number>(), k = (x: number, z: number): string => `${Math.floor(x / 2)}_${Math.floor(z / 2)}`, loose = new Set<string>();
    for (const [x, h, z] of all) { const d = h - land(x, z); for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const q = k(x + a * 2, z + c * 2); foot.set(q, Math.min(foot.get(q) ?? Infinity, d)); } expect(d, `${x}, ${z}`).toBeGreaterThan(-3); }
    for (const [x, , z] of all) if (foot.get(k(x, z))! > 0.03) loose.add(`${x.toFixed(1)}, ${z.toFixed(1)}`);
    expect([...loose]).toEqual([]);
  });
  it('has platforms one can walk along, a step above the ground', async () => {
    const { floors } = await model; expect(floors.length).toBeGreaterThan(50);
    for (const { p, y } of floors) for (let i = 0; i < p.length; i += 2) { const d = y - land(p[i], p[i + 1]); expect(d, `${p[i]}, ${p[i + 1]}`).toBeGreaterThan(-0.05); expect(d, `${p[i]}, ${p[i + 1]}`).toBeLessThan(1.1); }
    for (let i = 1; i < floors.length; i++) { const [a, b] = [floors[i - 1], floors[i]], met = Array.from({ length: a.p.length / 2 }, (_, n) => n * 2).some((n) => Array.from({ length: b.p.length / 2 }, (_, m) => m * 2).some((m) => Math.hypot(a.p[n] - b.p[m], a.p[n + 1] - b.p[m + 1]) < 0.1)); if (met) expect(Math.abs(a.y - b.y)).toBeLessThan(0.3); }
  });
});
