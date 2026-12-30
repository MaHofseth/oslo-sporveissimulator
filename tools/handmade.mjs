// Houses that the game draws or dresses by hand, asked of the game's own code: src/world/areas/own.ts, and the houses of Grünerløkka (areas/lokka/quarter.ts).
// They take their height from the map, or get their fronts and shops as they are loaded, so the map must not dress them (`beside` in city.mjs).
import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os';
import { inside } from './osm.mjs';

/** Whether a house beside the lines is one of them, by its outline: [x, z] for each corner. */
export async function handmade() {
  const { createServer } = await import('vite'), vite = await createServer({ configFile: false, root: process.cwd(), cacheDir: mkdtempSync(`${tmpdir()}/handmade-`), server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
  try {
    const { owned } = await vite.ssrLoadModule('/src/world/areas/own.ts'), { HOUSES_OF } = await vite.ssrLoadModule('/src/world/areas/lokka/quarter.ts'), rows = HOUSES_OF.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)).map(([, x, z]) => [x, z]);
    return (p) => { if (owned(p.flat())) return true; const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), [a, b, c, d] = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; return rows.some((q) => q[0] > a && q[0] < c && q[1] > b && q[1] < d && inside(q, p)); };
  } finally { await vite.close(); }
}
