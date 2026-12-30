/** No house of the map is left standing inside a hand-made building of a district: the tests of the districts see only the houses that a building says it takes the place of. */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ChunkData, NetworkData } from '../src/map';
import type { Site } from '../src/world/areas/churches/plan';
import type { Models } from '../src/world/areas/district';
import { owned } from '../src/world/areas/own';
import { LAYERS, merged } from '../src/world/areas/stortorvet/kit';
import { inside } from '../src/world/index2d';
import { plainOf } from '../src/world/plain';

const FILES = import.meta.glob('../src/world/areas/districts/*/{plan,models}.ts', { eager: true }) as Record<string, { SITES?: readonly Site[]; MODELS?: Models }>;
const SITES = Object.values(FILES).flatMap((m) => m.SITES ?? []), MODELS = Object.assign({}, ...Object.values(FILES).map((m) => m.MODELS ?? {})) as Models;
type House = { p: number[]; h: number };
/** A house counts as left if more of it than this lies under the roofs of the model. A wing or a shed that only touches it is a house of its own. */
const MOST = 0.6;

/** The roofs of a model by the metre: the cells that something covers, 2.2 m or more over the ground. */
function roofs(site: Site): { cells: Set<string>; reach: number } {
  const cells = new Set<string>(), model = MODELS[site.id](site); let reach = 0;
  for (const layer of LAYERS) {
    const g = merged([{ model, x: 0, z: 0, turn: 0 }], layer); if (!g) continue; const at = g.attributes.position, index = g.index, n = index ? index.count : at.count;
    for (let i = 0; i < n; i += 3) {
      const [a, b, c] = [0, 1, 2].map((q) => { const k = index ? index.getX(i + q) : i + q; return [at.getX(k), -at.getZ(k), at.getY(k)]; });
      for (const q of [a, b, c]) reach = Math.max(reach, Math.hypot(q[0], q[1]));
      if (Math.max(a[2], b[2], c[2]) < site.ground + 2.2) continue; const steps = Math.min(400, Math.ceil(Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - a[0], c[1] - a[1])) / 0.8)) || 1;
      for (let s = 0; s <= steps; s++) for (let t = 0; s + t <= steps; t++) { const q = [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * s + (c[k] - a[k]) * t) / steps); if (q[2] > site.ground + 2.2) cells.add(`${Math.round(q[0])},${Math.round(q[1])}`); }
    }
  }
  return { cells, reach };
}

describe.skipIf(!existsSync('public/map/network.json'))('houses of the map inside the buildings of the districts', () => {
  it('are all taken away', () => {
    const size = (JSON.parse(readFileSync('public/map/network.json', 'utf8')) as NetworkData).chunkSize, squares = new Map<string, House[]>(), left: string[] = [];
    const square = (i: number, j: number): House[] => { const key = `${i}_${j}`, file = `public/map/chunks/${key}.json`; let all = squares.get(key); if (!all) { all = []; if (existsSync(file)) { const c = JSON.parse(readFileSync(file, 'utf8')) as ChunkData; all = ([...c.buildings, ...plainOf(c, i * size, j * size).buildings] as House[]).filter((h) => !owned(h.p)); } squares.set(key, all); } return all; };
    for (const site of SITES) {
      const { cells, reach } = roofs(site), near = new Set<House>(), I = (x: number) => Math.floor(x / size);
      for (let i = I(site.x - reach); i <= I(site.x + reach); i++) for (let j = I(site.z - reach); j <= I(site.z + reach); j++) for (const h of square(i, j)) near.add(h);
      for (const { p, h } of near) {
        const xs = p.filter((_, k) => k % 2 === 0), zs = p.filter((_, k) => k % 2 === 1), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); let all = 0, under = 0, spot = '';
        if (Math.hypot(Math.max(x0 - site.x, 0, site.x - x1), Math.max(z0 - site.z, 0, site.z - z1)) > reach) continue;
        for (let x = x0 + 0.5; x < x1; x++) for (let z = z0 + 0.5; z < z1; z++) { if (!inside(x, z, p)) continue; const dx = x - site.x, dz = z - site.z; all++; if (cells.has(`${Math.round(dx * site.ux + dz * site.uz)},${Math.round(dx * site.uz - dz * site.ux)}`)) { under++; spot ||= `[${x.toFixed(1)}, ${z.toFixed(1)}]`; } }
        if (under > all * MOST) left.push(`${site.id}: a house of ${all} m2, ${h} m high, at ${spot}`);
      }
    }
    expect(SITES.length).toBeGreaterThan(200); expect(left).toEqual([]);
  }, 120_000);
});
