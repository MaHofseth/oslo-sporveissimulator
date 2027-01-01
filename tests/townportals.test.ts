import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ChunkData, NetworkData } from '../src/map';
import { Walls } from '../src/car/walls';
import { deckHeight } from '../src/world/decks';
import { land } from '../src/world/land';
import { mouthWalls } from '../src/world/structures/town/mouths';
import { PORTALS, TOP } from '../src/world/structures/town/portals';
import { plainOf, streetsOf } from '../src/world/plain';
import { pave } from '../src/world/street/bed';
import { faceted, Terrain } from '../src/world/terrain';

// The mouths of the road tunnels in the town away from the lines, which tools/portals.mjs lays: where a street ends, with the ground over them behind.
describe.skipIf(!existsSync('public/map/network.json'))('mouths of road tunnels in the town away from the lines', async () => {
  const net: NetworkData = JSON.parse(readFileSync('public/map/network.json', 'utf8')), size = net.chunkSize, chunks = new Map<string, ChunkData>();
  const chunk = (x: number, z: number): ChunkData => { const k = `${Math.floor(x / size)}_${Math.floor(z / size)}`; if (!chunks.has(k)) chunks.set(k, JSON.parse(readFileSync(`public/map/chunks/${k}.json`, 'utf8'))); return chunks.get(k)!; };
  const ground = (x: number, z: number): number => { const c = chunk(x, z); return faceted(Float32Array.from(c.terrain.h, (v) => v / 100), c.terrain.n, size, x - Math.floor(x / size) * size, z - Math.floor(z / size) * size); };

  // And as the game draws it, with the streets at their own heights.
  const terrain = new Terrain(net, ''), real = globalThis.fetch; globalThis.fetch = (async (u: string) => ({ ok: true, json: async () => JSON.parse(readFileSync(`public/${u}`, 'utf8')) })) as unknown as typeof fetch;
  try { for (const k of net.chunks) await terrain.load(k); } finally { globalThis.fetch = real; }
  pave(net, (k) => streetsOf(terrain, k)); const drawn = (x: number, z: number): number => land(x, z, terrain.drawn(x, z) ?? NaN);

  it('stand where a street ends, at its height, and go into the slope', () => {
    expect(PORTALS.length).toBeGreaterThan(10); const wrong: string[] = [];
    for (const p of PORTALS) {
      const i = Math.floor(p.x / size) * size, j = Math.floor(p.z / size) * size;
      if (!plainOf(chunk(p.x, p.z), i, j).roads.some((r) => [0, r.p.length - 2].some((k) => { const a = (r.p[k] - p.x) * p.dx + (r.p[k + 1] - p.z) * p.dz, b = (r.p[k + 1] - p.z) * p.dx - (r.p[k] - p.x) * p.dz; return Math.abs(a) < 3.5 && Math.abs(b) < p.half; }))) wrong.push(`${p.name}: no street ends there`);
      if (Math.abs(drawn(p.x, p.z) - p.y) > 0.1) wrong.push(`${p.name}: ${(drawn(p.x, p.z) - p.y).toFixed(2)} m off its street`);
      if (ground(p.x + p.dx * p.deep, p.z + p.dz * p.deep) < p.y + TOP - 1.5) wrong.push(`${p.name}: stands free of the slope`);
      if (deckHeight(p.x, p.z, p.y) !== undefined && Math.abs(deckHeight(p.x, p.z, p.y)! - p.y) > 0.3) wrong.push(`${p.name}: on a bridge`);
    }
    expect(wrong).toEqual([]);
  });
  it('lie in the ground, and not as slabs over the streets on top of them', () => {
    const over: string[] = [];
    for (const p of PORTALS) for (const k of net.chunks) { const [i, j] = k.split('_').map(Number); if (Math.hypot((i + 0.5) * size - p.x, (j + 0.5) * size - p.z) > size) continue;
      for (const r of streetsOf(terrain, k) ?? []) if (r.t === 'r') for (let n = 2; n < r.p.length; n += 2) { const ux = r.p[n] - r.p[n - 2], uz = r.p[n + 1] - r.p[n - 1], l = Math.hypot(ux, uz);
        for (let s = 0; s <= l; s++) { const x = r.p[n - 2] + (ux * s) / l, z = r.p[n - 1] + (uz * s) / l, f = (x - p.x) * p.dx + (z - p.z) * p.dz, side = (z - p.z) * p.dx - (x - p.x) * p.dz; if (f < 2 || f > p.deep || Math.abs(side) > p.half + 0.9 || drawn(x, z) < p.y + 2 || deckHeight(x, z, p.y + TOP) !== undefined) continue; const by = p.y + TOP - drawn(x, z); if (by > 0.1) over.push(`${p.name}: ${by.toFixed(1)} m over the street at ${x.toFixed(0)}, ${z.toFixed(0)}`); } } }
    expect([...new Set(over)]).toEqual([]);
  });
  it('stop whoever drives in', () => {
    const walls = new Walls(), owner = {}, wrong: string[] = []; for (const p of PORTALS) mouthWalls(walls, owner, p);
    const lines: { ax: number; az: number; bx: number; bz: number; low: number; high: number }[] = []; const to = { add: (_: unknown, ax: number, az: number, bx: number, bz: number, low: number, high: number) => { lines.push({ ax, az, bx, bz, low, high }); } } as unknown as Walls;
    for (const p of PORTALS) { lines.length = 0; mouthWalls(to, owner, p); const l = lines[0]; if (Math.hypot(l.bx - l.ax, l.bz - l.az) < p.half * 2 || l.low > p.y || l.high < p.y + 2) wrong.push(p.name); }
    expect(walls.has(owner)).toBe(true); expect(wrong).toEqual([]);
  });
  it('are none of the tram lines\' business', () => {
    const near: string[] = [];
    for (const p of PORTALS) for (const e of net.edges) if (!e.tunnel && !e.third) for (let i = 0; i < e.p.length; i += 2) if (Math.hypot(e.p[i] - p.x, e.p[i + 1] - p.z) < 45) { near.push(p.name); break; }
    expect(near).toEqual([]);
  });
});
