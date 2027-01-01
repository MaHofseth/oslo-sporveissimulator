/** What grows and the garden fences of a whole map, made by the worker itself (chunk.worker.ts), and which of it stands in the room of the trains: for planting.test.ts, and for counting by hand. */
import { readFileSync } from 'node:fs';
import { vi } from 'vitest';
import type { NetworkData } from '../src/map';
import { withMetro } from '../src/sim/metrolines';
import { What } from '../src/world/knock/table';
import { ROW } from '../src/world/knock/things';
import { treeShapes } from '../src/world/materials';
import type { Forest, Part, Result } from '../src/world/mesh';
import { LOW, HIGH, meets, slices } from './inway';

/** One square of the map: its corner, its trees, bushes and tufts, and its hedges and garden fences with the notes of which triangles are whose. */
export interface Square { key: string; x0: number; z0: number; forests: Forest[]; edge?: Part; rows: readonly number[] }
export type Kind = 'tree' | 'bush' | 'tuft' | 'hedge' | 'fence';
export interface Hit { kind: Kind; x: number; y: number; z: number; edge: number; tunnel: boolean }

export const network = (dir: 'map' | 'old'): NetworkData => withMetro(JSON.parse(readFileSync(`public/${dir}/network.json`, 'utf8')));

/** The squares asked for, as the game gets them. What takes long and has nothing to do with this is left out: the painted ground, its triangles, the houses and the shade. `spent` takes the time that hedges, trees and grass took, ms. */
export async function* planted(net: NetworkData, keys: readonly string[], spent = { ms: 0 }): AsyncGenerator<Square> {
  const posted: Result[] = [], self = { postMessage: (m: Result) => { posted.push(m); }, onmessage: undefined as unknown as (e: { data: object }) => void };
  let edge: Part | undefined, rows: readonly number[] = [];
  const timed = <A extends unknown[], R>(f: (...a: A) => R) => (...a: A): R => { const t = performance.now(), r = f(...a); spent.ms += performance.now() - t; return r; };
  vi.resetModules(); vi.stubGlobal('self', self); vi.stubGlobal('fetch', async (url: string) => ({ ok: true, json: async () => JSON.parse(readFileSync(`public/${url}`, 'utf8')) }));
  vi.doMock('../src/world/gardens', async (real) => { const m = await real<typeof import('../src/world/gardens')>(), hedges = timed(m.hedges); return { ...m, hedges: (...a: Parameters<typeof m.hedges>) => { edge = hedges(...a); rows = a[5]?.rows ?? []; return edge; } }; });
  vi.doMock('../src/world/trees', async (real) => { const m = await real<typeof import('../src/world/trees')>(); return { ...m, trees: timed(m.trees) }; });
  vi.doMock('../src/world/verge', async (real) => { const m = await real<typeof import('../src/world/verge')>(); return { ...m, tufts: timed(m.tufts) }; });
  vi.doMock('../src/world/ground', async (real) => ({ ...(await real<object>()), patch: () => ({ pos: new Float32Array(9), nor: new Int8Array(12), uv: new Float32Array(6), idx: new Uint16Array(0), sphere: [0, 0, 0, 1] }), Painter: class { edges = []; paint(): object { return { close() {} }; } } }));
  vi.doMock('../src/world/buildings', async (real) => ({ ...(await real<object>()), buildings: () => [] }));
  vi.doMock('../src/shade/nooks', async (real) => ({ ...(await real<object>()), nooks: () => undefined }));
  try {
    await import('../src/world/chunk.worker');
    self.onmessage({ data: { type: 'init', net, base: '' } });
    for (const key of keys) {
      const n = posted.length; edge = undefined; rows = [];
      self.onmessage({ data: { type: 'chunk', id: 1, key, weather: 'clear', far: true } });
      while (posted.length === n) await new Promise((r) => setTimeout(r, 0));
      const r = posted[n]; posted.length = 0; if (r.kind !== 'chunk') throw new Error(`${key}: ${JSON.stringify(r)}`);
      const [i, j] = key.split('_').map(Number); yield { key, x0: i * net.chunkSize, z0: j * net.chunkSize, forests: r.forests, edge, rows };
    }
  } finally {
    for (const f of ['world/gardens', 'world/trees', 'world/verge', 'world/ground', 'world/buildings', 'shade/nooks']) vi.doUnmock(`../src/${f}`);
    vi.unstubAllGlobals(); vi.resetModules();
  }
}

/** Finds what reaches nearer the middle of a track than `half`, from the sleepers up to a train's roof. */
export function rooms(net: NetworkData, half: number): { look(s: Square): Hit[]; /** How many of each kind there were, and triangles of hedges and fences. */ count: Record<Kind | 'triangles', number>; /** Those right over a tunnel of the metro. */ over: Record<Kind, number> } {
  const C = 5, cells = new Map<number, ReturnType<typeof slices>>(), key = (i: number, j: number): number => (i + 5000) * 20000 + j + 5000, reach = half + 0.6, shapes = treeShapes();
  for (const s of slices(net)) for (let i = Math.floor((s.x - reach) / C); i <= Math.floor((s.x + reach) / C); i++) for (let j = Math.floor((s.z - reach) / C); j <= Math.floor((s.z + reach) / C); j++) { const k = key(i, j), c = cells.get(k); if (c) c.push(s); else cells.set(k, [s]); }
  const count = { tree: 0, bush: 0, tuft: 0, hedge: 0, fence: 0, triangles: 0 }, over = { tree: 0, bush: 0, tuft: 0, hedge: 0, fence: 0 }, loc = new Float64Array(9);
  /** The first piece of track in whose room a triangle is. */
  const inside = (t: ArrayLike<number>): ReturnType<typeof slices>[number] | undefined => {
    const lx = Math.min(t[0], t[3], t[6]), hx = Math.max(t[0], t[3], t[6]), ly = Math.min(t[1], t[4], t[7]), hy = Math.max(t[1], t[4], t[7]), lz = Math.min(t[2], t[5], t[8]), hz = Math.max(t[2], t[5], t[8]);
    for (let i = Math.floor(lx / C); i <= Math.floor(hx / C); i++) for (let j = Math.floor(lz / C); j <= Math.floor(hz / C); j++) for (const s of cells.get(key(i, j)) ?? []) {
      if (hx < s.x - reach || lx > s.x + reach || hz < s.z - reach || lz > s.z + reach || hy < s.y || ly > s.y + HIGH + 0.2) continue;
      for (let c = 0; c < 9; c += 3) { const x = t[c] - s.x, z = t[c + 2] - s.z, w = x * s.dx + z * s.dz; loc[c] = z * s.dx - x * s.dz; loc[c + 1] = t[c + 1] - s.y - w * s.climb; loc[c + 2] = w; }
      if (meets(loc, (LOW + HIGH) / 2, half, (HIGH - LOW) / 2, s.half)) return s;
    }
    return undefined;
  };
  const covers = (x: number, y: number, z: number): boolean => !!cells.get(key(Math.floor(x / C), Math.floor(z / C)))?.some((s) => s.metro && s.tunnel && y > s.y + 4 && Math.hypot(x - s.x, z - s.z) < 1.5);
  const tri = new Float64Array(9);
  const look = ({ x0, z0, forests, edge, rows }: Square): Hit[] => {
    const out: Hit[] = [], put = (kind: Kind, x: number, y: number, z: number, s: ReturnType<typeof slices>[number]): void => { out.push({ kind, x, y, z, edge: s.edge, tunnel: s.tunnel }); };
    for (const f of forests) {
      const g = shapes[f.kind], p = g.attributes.position.array, ix = g.index?.array, n = ix?.length ?? p.length / 3; g.boundingBox ?? g.computeBoundingBox(); const b = g.boundingBox!, wide = Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.z, b.max.z));
      for (let k = 0, i = 0; k < f.matrix.length; k += 16, i++) {
        const m = f.matrix, x = x0 + m[k + 12], y = m[k + 13], z = z0 + m[k + 14], kind: Kind = f.kind === 'tuft' ? 'tuft' : i < (f.tall ?? Infinity) ? 'tree' : 'bush', r = wide * Math.hypot(m[k], m[k + 2]); count[kind]++;
        if (covers(x, y, z)) over[kind]++;
        let close = false; for (let a = Math.floor((x - r) / C); a <= Math.floor((x + r) / C) && !close; a++) for (let c = Math.floor((z - r) / C); c <= Math.floor((z + r) / C) && !close; c++) close = !!cells.get(key(a, c))?.some((s) => y < s.y + HIGH + 1 && Math.hypot(x - s.x, z - s.z) < r + reach);
        if (!close) continue;
        for (let t = 0; t < n; t += 3) {
          for (let c = 0; c < 3; c++) { const v = (ix ? ix[t + c] : t + c) * 3; tri[c * 3] = x + p[v] * m[k] + p[v + 2] * m[k + 8]; tri[c * 3 + 1] = y + p[v + 1] * m[k + 5]; tri[c * 3 + 2] = z + p[v] * m[k + 2] + p[v + 2] * m[k + 10]; }
          const s = inside(tri); if (s) { put(kind, x, y, z, s); break; }
        }
      }
    }
    if (!edge) return out;
    // Walls, and fences that hold somebody back from a drop, have no notes: those are counted by where they are hit.
    const { pos, idx } = edge, hedge = new Uint8Array(idx!.length); count.triangles += idx!.length / 3;
    for (let i = 0; i < rows.length; i += ROW) { const kind = rows[i] === What.hedge ? 'hedge' : 'fence'; count[kind]++; if (covers(rows[i + 1], rows[i + 2], rows[i + 3])) over[kind]++; if (kind === 'hedge') hedge.fill(1, rows[i + 9], rows[i + 10]); }
    for (let t = 0; t < idx!.length; t += 3) {
      for (let c = 0; c < 3; c++) { const v = idx![t + c] * 3; tri[c * 3] = x0 + pos[v]; tri[c * 3 + 1] = pos[v + 1]; tri[c * 3 + 2] = z0 + pos[v + 2]; }
      const s = inside(tri), kind = hedge[t] ? 'hedge' : 'fence'; if (s && !out.some((h) => h.kind === kind && Math.hypot(h.x - tri[0], h.z - tri[2]) < 2)) put(kind, tri[0], tri[1], tri[2], s);
    }
    return out;
  };
  return { look, count, over };
}
