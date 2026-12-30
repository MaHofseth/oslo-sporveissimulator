import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { NetworkData } from '../src/map';
import { withMetro } from '../src/sim/metrolines';
import { Index2d } from '../src/world/index2d';
import { Scenery } from '../src/world/scenery';
import { Terrain } from '../src/world/terrain';

const holds = (x: number, z: number, p: readonly number[]): boolean => { let on = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) on = !on; return on; };

it('makes up no trees in tilled fields', async () => {
  const net: NetworkData = withMetro(JSON.parse(readFileSync('public/map/network.json', 'utf8'))), terrain = new Terrain(net, ''), real = globalThis.fetch, keys = ['-13_-8', '-13_-15', '-12_-8'];
  globalThis.fetch = (async (url: string) => ({ ok: true, json: async () => JSON.parse(readFileSync(`public/${url}`, 'utf8')) })) as unknown as typeof fetch;
  try { for (const k of keys) await terrain.load(k); } finally { globalThis.fetch = real; }
  const scenery = new Scenery(net, terrain); let fields = 0, trees = 0;
  for (const k of keys) {
    const c = terrain.cells.get(k)!, { trees: t } = scenery.extras(c, new Index2d(c.data), (x, z) => terrain.height(x, z) ?? 0), tilled = c.data!.areas.filter((a) => a.t === 'a'); fields += tilled.length; trees += t.length / 2;
    for (let i = 0; i < t.length; i += 2) expect(tilled.some((a) => holds(t[i], t[i + 1], a.p) && !a.o.some((o) => holds(t[i], t[i + 1], o))), `a tree at ${t[i].toFixed()},${t[i + 1].toFixed()}`).toBe(false);
  }
  expect(fields).toBeGreaterThan(3); expect(trees).toBeGreaterThan(20);
});
