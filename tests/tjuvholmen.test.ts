/** Aker brygge's houses and Tjuvholmen: every house of the map drawn, the museum under its roof, and quays, canals and bridges one can walk. */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ChunkData, NetworkData } from '../src/map';
import { build, houses } from '../src/world/areas/tjuvholmen';
import { LOOKS } from '../src/world/areas/tjuvholmen/houses';
import { kit } from '../src/world/areas/tjuvholmen/kit';
import { BANK, BEACH, BRIDGES, EDGE, HOLMEN, JETTIES, ODDEN, SKJAERET, bridgeY, off, tjuvholmen, within, type Spot } from '../src/world/areas/tjuvholmen/land';
import { LEVELS } from '../src/world/areas/tjuvholmen/levels';
import { ROOFS, glass, roofY } from '../src/world/areas/tjuvholmen/museum';
import { harbour, settle } from '../src/world/areas/vestbanen/plan';
import { bilinear } from '../src/world/terrain';

const read = <T>(f: string): T => JSON.parse(readFileSync(`public/map/${f}`, 'utf8')) as T, net = read<NetworkData>('network.json'), SIZE = net.chunkSize, cells = new Map<string, { h: Float32Array; n: number; data: ChunkData } | undefined>();
const cell = (i: number, j: number) => { const k = `${i}_${j}`; if (!cells.has(k)) { if (!existsSync(`public/map/chunks/${k}.json`)) cells.set(k, undefined); else { const data = read<ChunkData>(`chunks/${k}.json`), h = Float32Array.from(data.terrain.h, (v) => v / 100); settle(h, data.terrain.n, i * SIZE, j * SIZE, SIZE); cells.set(k, { h, n: data.terrain.n, data }); } } return cells.get(k); };
/** The ground as the game has it under feet and wheels. */
const ground = (x: number, z: number): number => { const i = Math.floor(x / SIZE), j = Math.floor(z / SIZE), c = cell(i, j), y = c ? bilinear(c.h, c.n, SIZE, x - i * SIZE, z - j * SIZE) : 2.4; return harbour(x, z, y); };

const all = houses(net), kits = [kit(), kit(), kit()] as const; let longest = 0;
{ const work = build(all, ground, kits); for (;;) { const t = performance.now(), r = work.next(); longest = Math.max(longest, performance.now() - t); if (r.done) break; } }
const parts = kits.map((k) => (['wall', 'top', 'clear', 'sign'] as const).filter((p) => k.has(p)).map((p) => ({ p, g: k.geometry(p) })));

describe('Aker brygge and Tjuvholmen', () => {
  it('draw every house that is taken out of the map, and no other', () => {
    const special = ['1039892466', '156850509', '218345909', '156850508'], ways = all.map((h) => h.way);
    expect(ways.length).toBe(51); for (const w of ways) if (!special.includes(w)) { expect(LOOKS[w], w).toBeDefined(); expect(LEVELS[w], w).toBeDefined(); }
    for (const w of Object.keys(LOOKS)) expect(ways, w).toContain(w);
    // Nothing of the plain town is left inside them.
    for (const { data } of [...cells.values()].filter((c) => !!c)) for (const b of data.buildings) { let x = 0, z = 0; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i]; z += b.p[i + 1]; } x /= b.p.length / 2; z /= b.p.length / 2; expect(all.some((h) => within(h.p as Spot[], x, z)), `${x}, ${z}`).toBe(false); }
  });
  it('have sound geometry, as much as a quarter of the town may have', () => {
    let n = 0; for (const list of parts) for (const { p, g } of list) { n += g.index!.count / 3; for (const a of ['position', 'normal', 'uv', 'color']) expect(g.getAttribute(a).array.every(Number.isFinite), `${p} ${a}`).toBe(true); }
    console.log(`Tjuvholmen: ${n} triangles, longest piece of work ${longest.toFixed(1)} ms`);
    expect(n).toBeGreaterThan(40000); expect(n).toBeLessThan(260000);
  });
  it('stand on the ground, and are as high as the laser has them', () => {
    for (const h of all) { const v = LEVELS[h.way]; if (!v || !LOOKS[h.way]) continue; const g = h.p.map(([x, z]) => ground(x, z)).sort((a, b) => a - b); expect(g.at(-1), h.way).toBeLessThan(v.eave - 3); expect(g[g.length >> 1], h.way).toBeGreaterThan(1.5); for (const [, , , , top] of v.parts) expect(top, h.way).toBeGreaterThan(v.eave); }
  });
});

describe('Astrup Fearnley Museet', () => {
  it('lies under a roof that comes down from 25 m to just over the lawn', () => {
    const y = glass().getAttribute('position').array, hs = Array.from({ length: y.length / 3 }, (_, i) => y[i * 3 + 1]);
    expect(hs.every(Number.isFinite)).toBe(true); expect(Math.max(...hs)).toBeGreaterThan(24); expect(Math.max(...hs)).toBeLessThan(29); expect(Math.min(...hs)).toBeGreaterThan(3); expect(Math.min(...hs)).toBeLessThan(4);
    for (const r of Object.values(ROOFS)) for (const [x, z] of r.p) expect(roofY(r, x, z) - Math.max(2, ground(x, z)), `${x}, ${z}`).toBeGreaterThan(0.7);
  });
});

describe('the ground of Tjuvholmen', () => {
  it('has water in its canals right up to the quays, and quays at their height', () => {
    for (const p of [HOLMEN, SKJAERET, ODDEN]) for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1], [bx, bz] = p[i], l = Math.hypot(bx - ax, bz - az); if (l < 3) continue;
      const x = (ax + bx) / 2, z = (az + bz) / 2, nx = -(bz - az) / l, nz = (bx - ax) / l, dry = [0.4, -0.4].map((d) => ground(x + nx * d, z + nz * d));
      if (BRIDGES.some((b) => within(b.p, x, z)) || off(BEACH, x, z) < BANK + 1) continue;
      if ([...JETTIES].some((j) => within(j.p, x + nx * 0.4, z + nz * 0.4) || within(j.p, x - nx * 0.4, z - nz * 0.4))) continue;
      expect(Math.max(...dry), `${x}, ${z}`).toBeGreaterThanOrEqual(EDGE - 1e-6); expect(Math.min(...dry), `${x}, ${z}`).toBeLessThan(-2);
    }
  });
  it('is walked from Aker brygge to the museum over the bridges without a step', () => {
    for (const b of BRIDGES) { let before = NaN; for (let t = -0.12; t <= 1.12; t += 0.005) { const x = b.a[0] + (b.b[0] - b.a[0]) * t, z = b.a[1] + (b.b[1] - b.a[1]) * t, y = ground(x, z); if (!Number.isNaN(before)) expect(Math.abs(y - before), `${b.make} ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeLessThan(0.35); before = y; if (t > 0.01 && t < 0.99) expect(y).toBeGreaterThanOrEqual(bridgeY(b, x, z) - 1e-6); } }
  });
  it('leaves the rest of the town alone', () => { for (const [x, z] of [[-100, 900], [0, 800], [-560, 1200], [-150, 1200], [300, 900]]) expect(tjuvholmen(x, z, 5)).toBeUndefined(); });
});
