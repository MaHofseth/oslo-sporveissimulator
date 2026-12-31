/** Windows that the ground covers, found on the walls as they are drawn: for slopes.test.ts, and for looking at the whole map by hand. */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import type { ChunkData } from '../src/map';
import { buildings } from '../src/world/buildings';
import { BOARDED, layerOf } from '../src/world/houses/homes';
import { ENTRIES, SILLS } from '../src/world/houses/shape';
import { inside } from '../src/world/index2d';
import { land } from '../src/world/land';
import type { Part } from '../src/world/mesh';
import { Terrain } from '../src/world/terrain';

export type House = ChunkData['buildings'][number];
type Height = (x: number, z: number) => number;
export interface Covered { x: number; z: number; /** How far the ground reaches up over the lowest glass, in metres. */ by: number; layer: number }

/** The first corner of everything drawn with four (Mesher.quad): roofs have triangles of their own in between. */
export function quads({ idx }: Part): number[] { const out: number[] = []; for (let t = 0; t + 5 < idx!.length; ) { const a = idx![t]; if (idx![t + 1] === a + 1 && idx![t + 2] === a + 2 && idx![t + 3] === a && idx![t + 4] === a + 2 && idx![t + 5] === a + 3) { out.push(a); t += 6; } else t += 3; } return out; }

/** Every place on a wall with windows, three to a bay, where the ground before it reaches `least` metres up over the lowest glass that is drawn there. Not where a house stands before it. */
export function covered(parts: readonly Part[], x0: number, z0: number, height: Height, least = 0.35, house: (x: number, z: number) => boolean = () => false): { looked: number; bad: Covered[] } {
  const bad: Covered[] = []; let looked = 0;
  for (const part of parts) for (const i of quads(part)) {
    const { pos: p, uv, col, to } = part; if (to || !uv || !col) continue;
    const layer = layerOf(col[i * 4 + 3]), sill = SILLS[layer]; if (sill === undefined) continue;
    const at = (k: number): [number, number, number] => [p[(i + k) * 3], p[(i + k) * 3 + 1], p[(i + k) * 3 + 2]], [a, b, c] = [at(0), at(1), at(2)], v0 = uv[i * 2 + 1], v1 = uv[i * 2 + 5], u0 = uv[i * 2] * 4, u1 = uv[i * 2 + 2] * 4;
    if (Math.abs(a[1] - b[1]) > 0.01 || c[1] - a[1] < 0.05 || v1 <= v0 || Math.abs(b[0] - c[0]) + Math.abs(b[2] - c[2]) > 0.01) continue; // roofs and gables
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]), out = [(a[2] - b[2]) / l, (b[0] - a[0]) / l], glass = Math.max(0, Math.floor(v0 + 1e-4) + sill - v0), y = a[1] + ((c[1] - a[1]) * glass) / (v1 - v0); if (y > c[1]) continue;
    for (let k = Math.floor(u0 + 1e-3); k < u1 - 1e-3; k++) for (const s of [0.2, 0.5, 0.8]) {
      if (k + s < u0 || k + s > u1 || (BOARDED.includes(layer) && (k + 4) % 4 === 3) /* boards: the last bay of that picture has no window */) continue; const t = (k + s - u0) / (u1 - u0), x = x0 + a[0] + (b[0] - a[0]) * t + out[0] * 0.4, z = z0 + a[2] + (b[2] - a[2]) * t + out[1] * 0.4; looked++;
      const by = height(x, z) - y; if (by > least && !house(x, z)) bad.push({ x, z, by, layer });
    }
  }
  return { looked, bad };
}

/** Every painted door or gate, and those that hang more than `most` metres over the ground before them. */
export function doors(parts: readonly Part[], x0: number, z0: number, height: Height, most = 0.65, house: (x: number, z: number) => boolean = () => false): { looked: number; bad: Covered[] } {
  const bad: Covered[] = []; let looked = 0;
  for (const part of parts) for (const i of quads(part)) {
    const { pos: p, uv, col, to } = part; if (to || !uv || !col) continue; const layer = layerOf(col[i * 4 + 3]), entries = ENTRIES[layer]; if (!entries || uv[i * 2 + 1] > 0.01) continue;
    const u0 = uv[i * 2] * 4, u1 = uv[i * 2 + 2] * 4, a = i * 3, b = a + 3, l = Math.hypot(p[b] - p[a], p[b + 2] - p[a + 2]);
    for (let k = Math.floor(u0 + 1e-3); k < u1 - 1e-3; k++) { if (!entries.includes(k % 4) || k + 0.5 < u0 || k + 0.5 > u1) continue; looked++; const t = (k + 0.5 - u0) / (u1 - u0), x = x0 + p[a] + (p[b] - p[a]) * t + ((p[a + 2] - p[b + 2]) / l) * 0.4, z = z0 + p[a + 2] + (p[b + 2] - p[a + 2]) * t + ((p[b] - p[a]) / l) * 0.4, by = p[a + 1] - height(x, z); if (by > most && !house(x, z)) bad.push({ x, z, by, layer }); }
  }
  return { looked, bad };
}

const SIZE = 500, NONE = JSON.stringify({ chunkSize: SIZE, chunks: [], edges: [], stops: [] });
/** Squares of the map with those round them: their houses, drawn by `draw`, and the land. */
export async function squares(keys: readonly string[]): Promise<{ height: Height; list: (key: string) => House[]; around: (key: string) => House[]; house: (key: string) => (x: number, z: number) => boolean; draw: (key: string, by?: typeof buildings) => Part[] }> {
  const all = new Set(keys.flatMap((k) => { const [i, j] = k.split('_').map(Number); return [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => `${i + a}_${j + b}`)); }).filter((k) => existsSync(`public/map/chunks/${k}.json`)));
  const terrain = new Terrain({ ...JSON.parse(NONE), chunks: [...all] }, ''), real = globalThis.fetch;
  globalThis.fetch = (async (url: string) => ({ ok: true, json: async () => JSON.parse(readFileSync(`public/${url}`, 'utf8')) })) as unknown as typeof fetch;
  for (const k of all) await terrain.load(k); globalThis.fetch = real;
  const height: Height = (x, z) => land(x, z, terrain.height(x, z) ?? 0), list = (k: string): House[] => terrain.cells.get(k)?.data?.buildings ?? [];
  const around = (k: string): House[] => { const [i, j] = k.split('_').map(Number); return [-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((b) => list(`${i + a}_${j + b}`))); };
  const house = (k: string): ((x: number, z: number) => boolean) => {
    const cells = new Map<string, number[][]>(); for (const { p } of around(k)) { let [x0, z0, x1, z1] = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); } for (let a = Math.floor(x0 / 25); a <= x1 / 25; a++) for (let b = Math.floor(z0 / 25); b <= z1 / 25; b++) { const q = `${a},${b}`, l = cells.get(q); if (l) l.push(p); else cells.set(q, [p]); } }
    return (x, z) => !!cells.get(`${Math.floor(x / 25)},${Math.floor(z / 25)}`)?.some((p) => inside(x, z, p));
  };
  return { height, list, around, house, draw: (k, by = buildings) => { const [i, j] = k.split('_').map(Number); return by(list(k), i * SIZE, j * SIZE, SIZE, height, () => true, undefined, around(k)); } };
}

/** Houses of each kind whose walls are put together in a way of their own. */
export const box = { p: [0, 0, 24, 0, 24, 12, 0, 12], o: [] };
export const KINDS: [string, House][] = [
  ['a villa', { ...box, p: [0, 0, 12, 0, 12, 9, 0, 9], h: 7, k: 0 }], ['a block', { ...box, h: 14, k: 0, g: 1 }], ['one with shops', { ...box, h: 14, k: 0, g: 2 }], ['an office', { ...box, h: 14, k: 1, g: 1 }],
  ['one of the 1890s', { ...box, h: 17, k: 0, f: 9, g: 1, c: '#d8cfa0' }], ['one with a yard', { ...box, h: 17, k: 0, f: 10, g: 1, c: '#a9604a', w: [1, 2] }], ['one with a ground floor of its own colour', { ...box, h: 14, k: 0, f: 1, g: 1, gc: '#777777' }],
  ['one with balconies', { ...box, h: 14, k: 0, f: 6, g: 1, b: [2, '#ffffff'] }], ['a yard inside', { p: [0, 0, 40, 0, 40, 40, 0, 40], o: [[12, 12, 28, 12, 28, 28, 12, 28]], h: 14, k: 0, g: 1 }],
] as unknown as [string, House][];
/** A number for all that is drawn, to a millimetre. */
export const print = (parts: readonly Part[]): string => { const h = createHash('md5'); for (const { pos, uv, col, idx } of parts) for (const a of [pos, uv, col, idx]) if (a) h.update(Array.from(a, (v) => Math.round(v * 1000) + 0).join()); return h.digest('hex').slice(0, 12); };
