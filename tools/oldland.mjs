// The last touch on the historical map (node tools/build-map.mjs --old): land and streets are tried in the game's own code, as the game will show
// them, and moved a little where they come up through a platform or a bridge by the old tracks, or do not meet the end of a bridge there.
import { settle } from './oldtracks.mjs';

/** Loads the game's own code without a browser and hands it to `use`. */
async function game(use) {
  const [{ createServer }, { mkdtempSync }, { tmpdir }] = await Promise.all([import('vite'), import('node:fs'), import('node:os')]);
  const vite = await createServer({ configFile: false, root: process.cwd(), cacheDir: mkdtempSync(`${tmpdir()}/oldland-`), server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
  try { return await use(Object.assign({}, ...(await Promise.all(['decks', 'land', 'street/bed', 'terrain', 'stops/layout', 'structures/town/plan'].map((f) => vite.ssrLoadModule(`/src/world/${f}.ts`)))))); } finally { await vite.close(); }
}

/** Metres round a fault where a street goes wholly along with it, and where it no longer does. */
const WHOLE = 7, GONE = 27;
/** Metres between the heights of a street where it is moved. */
const STEP = 3;

/** `network` as it will be saved, `edges` as the builder has them, `chunks` by key. Moves heights of land and streets in the chunks, and tells how many. */
export function fitLand(network, edges, stops, chunks) {
  return game(async ({ DECKS, Terrain, deckHeight, land, layout, pave, placeAt, TOWN }) => {
    const size = network.chunkSize, decks = DECKS.filter((d) => !d.plan.foot && !d.closed), said = [settle(chunks, size, edges, stops, decks, new Set(decks.filter((d) => TOWN.includes(d.plan))), (x, z) => !!placeAt(x, z))];
    const cells = new Set(), R = 20, WIDE = 8, cell = (x, z) => `${Math.floor(x / R)},${Math.floor(z / R)}`, rails = new Map();
    for (const e of network.edges) if (!e.tunnel) e.y.forEach((y, k) => {
      const x = e.p[2 * k], z = e.p[2 * k + 1], c = cell(x, z);
      if (e.old) for (let a = -WIDE; a <= WIDE; a++) for (let b = -WIDE; b <= WIDE; b++) cells.add(cell(x + a * R, z + b * R));
      if (!e.bridge && !e.own) (rails.get(c) ?? rails.set(c, []).get(c)).push([x, z, y]);
    });
    // The streets have heights of their own a good way off the old tracks too, and must meet the surveyed bridges there.
    const town = decks.filter((d) => TOWN.includes(d.plan)), near = (x, z) => cells.has(cell(x, z)), about = (x, z) => [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => cells.has(cell(x + a * 180, z + b * 180)))), by = decks.filter((d) => d.stations.some((q) => (town.includes(d) ? about : near)(q.x, q.z)));
    for (const d of by) for (const q of d.stations) cells.add(cell(q.x, q.z));
    const keys = [...new Set([...cells].map((c) => { const [i, j] = c.split(',').map((v) => (+v + 0.5) * R); return `${Math.floor(i / size)}_${Math.floor(j / size)}`; }))].filter((k) => chunks.has(k));
    const railBy = (x, z) => { let d = 2.5, y; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of rails.get(cell(x + a * 3, z + b * 3)) ?? []) { const e = Math.hypot(q[0] - x, q[1] - z); if (e < d) { d = e; y = q[2]; } } return y; };
    const platforms = layout(network).filter((p) => !p.deep && !p.site.own && !network.edges[p.site.edge].cut).flatMap((p) => p.runs.flat()).filter((s) => near(s.x, s.z));
    let first, faults = [];
    for (let round = 0; round < 8; round++) {
      const terrain = new Terrain({ ...network, changed: undefined }, ''), real = globalThis.fetch, had = new Map();
      globalThis.fetch = async (url) => ({ ok: true, json: async () => { const k = /([-\d]+_[-\d]+)\.json$/.exec(url)[1], c = JSON.parse(JSON.stringify(chunks.get(k))); had.set(k, c.roads); return c; } });
      try { for (const k of keys) await terrain.load(k); } finally { globalThis.fetch = real; }
      pave(network, (k) => had.get(k));
      faults = []; const ground = (x, z) => { const h = terrain.drawn(x, z); return h === undefined ? undefined : land(x, z, h); };
      const fault = (x, z, y, over, under = Infinity) => { const h = ground(x, z); if (h === undefined || Math.abs(h - y) > 1.2) return; const d = h > y + over ? y + over - 0.02 - h : h < y - under ? y - under + 0.02 - h : 0; if (d) faults.push({ x, z, y, d }); };
      for (const s of platforms) for (const u of [0.05, 0.35, 0.65, 0.95]) { const r = s.e + (s.w - s.e) * u; fault(s.x + s.nx * r, s.z + s.nz * r, s.y + s.h, 0.14); }
      for (const d of by) for (let s = 0; s <= d.length; s += 1) {
        const q = d.at(s); if (!near(q.x, q.z) || placeAt(q.x, q.z)) continue;
        if (TOWN.includes(d.plan) && s >= 1.5 && s <= d.length - 1.5) for (const f of [-0.95, -0.5, 0, 0.5, 0.95]) { const o = f * (f < 0 ? q.l : q.r); fault(q.x - q.dz * o, q.z + q.dx * o, q.y, Math.min(s, d.length - s) < 4 ? 0.13 : 0.03); }
      }
      for (const d of by) for (const [q, past] of [[d.at(0), -0.5], [d.at(d.length), 0.5]]) { const x = q.x + q.dx * past, z = q.z + q.dz * past; if (near(x, z) && !placeAt(x, z) && deckHeight(x, z, q.y) === undefined) fault(x, z, q.y, 0.08, 0.08); }
      first ??= faults.length; if (!faults.length) break;
      for (const k of keys) for (const r of chunks.get(k).roads) if (r.h) shift(r, faults, railBy);
    }
    return [...said, `the streets by the old rails: ${first} places too high or low on platforms and at bridges, ${faults.length} left${faults.length ? `: ${faults.slice(0, 12).map((f) => `${f.x.toFixed(0)},${f.z.toFixed(0)} ${(-f.d).toFixed(2)}`).join('; ')}` : ''}`].join('\n         ');
  });
}

/** Moves the heights of one street, `h` as pairs of decimetres along and centimetres up, by what the faults near it want, but not away from the rails in it. */
function shift(r, faults, railBy) {
  const p = r.p, x0 = Math.min(...p.filter((_, i) => !(i % 2))) - GONE, x1 = Math.max(...p.filter((_, i) => !(i % 2))) + GONE, z0 = Math.min(...p.filter((_, i) => i % 2)) - GONE, z1 = Math.max(...p.filter((_, i) => i % 2)) + GONE;
  const by = faults.filter((f) => f.x > x0 && f.x < x1 && f.z > z0 && f.z < z1); if (!by.length) return;
  const at = [0]; for (let i = 2; i < p.length; i += 2) at.push(at.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
  const spot = (s) => { let i = 1; while (i < at.length - 1 && at[i] < s) i++; const f = Math.max(0, Math.min(1, (s - at[i - 1]) / (at[i] - at[i - 1] || 1))); return [p[2 * i - 2] + (p[2 * i] - p[2 * i - 2]) * f, p[2 * i - 1] + (p[2 * i + 1] - p[2 * i - 1]) * f]; };
  const height = (t) => { let q = 0; while (q + 4 < r.h.length && r.h[q + 2] < t) q += 2; const a = r.h[q], b = r.h[q + 2] ?? a, f = b > a ? Math.max(0, Math.min(1, (t - a) / (b - a))) : 0; return r.h[q + 1] + ((r.h[q + 3] ?? r.h[q + 1]) - r.h[q + 1]) * f; };
  const want = (s, y) => {
    const [x, z] = spot(s); let up = 0, down = 0;
    for (const f of by) { const d = Math.hypot(f.x - x, f.z - z); if (d >= GONE || Math.abs(f.y - y) > 1.2) continue; const w = d <= WHOLE ? 1 : 0.5 + 0.5 * Math.cos((Math.PI * (d - WHOLE)) / (GONE - WHOLE)); up = Math.max(up, f.d * w); down = Math.min(down, f.d * w); }
    let to = y + up + down; const rail = to === y ? undefined : railBy(x, z);
    if (rail !== undefined) { const most = Math.max(Math.abs(y - rail), 0.1); to = Math.max(rail - most, Math.min(rail + most, to)); }
    return to;
  };
  const length = at.at(-1), all = new Set(r.h.filter((_, i) => !(i % 2))); for (let s = STEP; s < length - 1; s += STEP) { const y = height(s * 10) / 100; if (Math.abs(want(s, y) - y) > 0.004) for (const t of [s - STEP, s, s + STEP]) if (t > 0 && t < length) all.add(Math.round(t * 10)); }
  const out = []; for (const t of [...all].sort((a, b) => a - b)) { const y = height(t) / 100; out.push(t, Math.round(want(t / 10, y) * 100)); }
  if (out.some((v, i) => i % 2 && Math.abs(v - height(out[i - 1])) >= 0.5)) r.h = out;
}
