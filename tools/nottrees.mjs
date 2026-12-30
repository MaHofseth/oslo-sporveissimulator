// What the laser saw and tools/greenery.mjs took for trees, though nothing grows there: containers, lorries and cranes in ports and yards, and the wires of
// power lines. Two signs tell them from trees: a top as flat as a lid, and a top with next to nothing beside it.
//   Heights: Kartverket, hoydedata.no (CC BY 4.0). Yards and power lines: OpenStreetMap contributors (ODbL).
// From the root, after greenery.mjs and `city.mjs yards`: node tools/nottrees.mjs wires                        fetches the power lines
//                                                         node tools/nottrees.mjs <folder with height pictures> writes data/raw/not-trees.json
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { save } from './files.mjs';
import { project, unproject } from './geo.mjs';

const WIRES = 'data/raw/city/wires.json', YARDS = 'data/raw/city/yards.json';
export const NOT_TREES = 'data/raw/not-trees.json';
/** How far to each side of a power line's middle its wires hang, metres, by its volts. Counted: so near stand five times as many "trees" as a little farther off, and four of five are as thin as a wire. */
export const hang = (volts) => (volts >= 200_000 ? 12 : 4);
/** The tallest that may grow under them, metres. A guess. */
const UNDER = 10;
/** What a place is used for: a port, where nothing grows; a yard with lorries and containers; or shops and offices, where people plant trees. */
export const PORT = 3, YARD = 2, SHOPS = 1;
export const useOf = (t) => (t.industrial === 'port' ? PORT : /^(industrial|railway|depot)$/.test(t.landuse ?? '') || t.amenity === 'parking' ? YARD : /^(commercial|retail)$/.test(t.landuse ?? '') ? SHOPS : 0);
/**
 * Whether a "tree" is none. `flat`: how many of the 25 square metres round its top are level with it, within 0.3 m; `thick`: how many of the nine are at
 * least half as high; `h` is its height; `use` one of those above, 0 elsewhere; `wired`: whether the wires of a power line hang there. Of the trees in Oslo's parks one in seven
 * has a top as flat as that and one in twenty is as thin, so neither counts but in yards and under wires.
 */
export const isThing = ({ flat, thick, h, use = 0, wired = false }) => use === PORT || (use > 0 && (flat >= 8 || thick <= 5)) || (use === YARD && h < 4.5) || (wired && (thick <= 6 || h > UNDER));

const inside = (x, z, p) => { let hit = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit; return hit; };
const off = (x, z, a, b) => { const ux = b[0] - a[0], uz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1))); return Math.hypot(a[0] + ux * t - x, a[1] + uz * t - z); };

/** The two signs, from a picture of heights that is `n` wide, at column a and row b. */
export function signs(top, n, a, b, h) {
  let y = -Infinity, flat = 0, thick = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) y = Math.max(y, top[(b + v) * n + a + u]);
  for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const d = y - top[(b + v) * n + a + u]; if (Math.abs(d) < 0.3) flat++; if (Math.abs(u) < 2 && Math.abs(v) < 2 && d < h / 2) thick++; }
  return { flat, thick };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) (async () => {
  const { EDGE, N, SQUARE, UA, picture } = await import('./greenery.mjs'), { CITY } = await import('./city.mjs'), { geometry } = await import('./osm.mjs'), what = process.argv[2];
  if (what === 'wires') {
    const xs = CITY.flatMap((r) => r.p.map((q) => q[0])), zs = CITY.flatMap((r) => r.p.map((q) => q[1])), a = unproject(Math.min(...xs), Math.max(...zs)), b = unproject(Math.max(...xs), Math.min(...zs));
    const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: UA, body: new URLSearchParams({ data: `[out:json][timeout:60];way[power=line](${[...a, ...b].map((v) => v.toFixed(4)).join(',')});out geom qt;` }), signal: AbortSignal.timeout(80_000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json(); if (j.remark) throw new Error(j.remark); save(WIRES, j.elements); console.log(`${j.elements.length} power lines`); return;
  }
  const list = JSON.parse(readFileSync(YARDS, 'utf8')), geo = geometry(new Map(list.map((e) => [`${e.type}/${e.id}`, e]))), cells = new Map(), at = (v) => Math.floor(v / 50);
  const put = (p, by, thing) => { const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]); for (let i = at(Math.min(...xs) - by); i <= at(Math.max(...xs) + by); i++) for (let j = at(Math.min(...zs) - by); j <= at(Math.max(...zs) + by); j++) { const k = `${i}_${j}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(thing); } };
  for (const e of list) { const use = e.tags && useOf(e.tags); if (use) for (const { outer: p } of geo.polygons(e)) put(p, 0, { use, p }); }
  for (const e of JSON.parse(readFileSync(WIRES, 'utf8'))) { const p = e.geometry.filter(Boolean).map((q) => project(q.lat, q.lon)); const by = hang(parseInt(e.tags.voltage ?? '0', 10)); for (let i = 1; i < p.length; i++) put([p[i - 1], p[i]], by, { a: p[i - 1], b: p[i], by }); }
  const by = new Map(), out = [], count = [0, 0, 0, 0]; let all = 0, blind = 0;
  for (const f of readdirSync('data/raw').filter((f) => /^greenery-.*\.json$/.test(f))) for (const t of JSON.parse(readFileSync(`data/raw/${f}`, 'utf8')).trees) {
    all++; const near = cells.get(`${at(t[0])}_${at(t[1])}`); if (!near) continue; let use = 0, wired = false;
    for (const q of near) if (q.p) { if (q.use > use && inside(t[0], t[1], q.p)) use = q.use; } else wired ||= off(t[0], t[1], q.a, q.b) < q.by;
    if (!use && !wired) continue; const k = `${Math.floor(t[0] / SQUARE)}_${Math.floor(t[1] / SQUARE)}`; if (!by.has(k)) by.set(k, new Map()); by.get(k).set(`${t[0]},${t[1]}`, { t, use, wired });
  }
  for (const [k, l] of by) {
    const [i, j] = k.split('_').map(Number); if (!existsSync(`${what}/${k}-dom.tif`)) { blind += l.size; continue; } const top = await picture('dom', i, j, what);
    for (const [key, { t: [x, z, h], use, wired }] of l) if (isThing({ ...signs(top, N, Math.floor(x - i * SQUARE + EDGE), Math.floor(z - j * SQUARE + EDGE), h), h, use, wired })) { out.push(key); count[use]++; }
  }
  save(NOT_TREES, out.sort()); console.log(`${out.length} of ${all} are no trees: ${count[3]} in ports, ${count[2]} in yards and car parks, ${count[1]} at shops and offices, ${count[0]} along wires elsewhere; ${blind} could not be looked at`);
})();
