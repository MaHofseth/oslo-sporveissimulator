// The high-voltage lines: where each tower stands, how it is built and how high it is, and which are joined by wires.
//   Where and how built: OpenStreetMap contributors (ODbL). Heights: Kartverket, hoydedata.no (CC BY 4.0).
// From the root: node tools/pylons.mjs fetch                 the lines and their towers, into data/raw/city/power.json
//                node tools/pylons.mjs <folder with height pictures>   measures the towers, into data/raw/pylons.json. The map build puts them into the squares.
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { save } from './files.mjs';
import { project, unproject } from './geo.mjs';

const RAW = 'data/raw/city/power.json';
export const PYLONS = 'data/raw/pylons.json';
/** How a tower is built: two legs under one long arm; a waist and a wide window above it; arms at three levels on both sides, or the middle ones longer; one arm to the one side and two to the other; and the frame where a line goes into the ground or into a station. */
export const FORMS = ['h-frame', 'delta', 'three-level', 'barrel', 'triangle', 'gantry'];
/** How far under the top of a tower its lowest wires hang, as src/world/pylons.ts builds them; how high over the ground wires must be, and how high they are at a tower at the least, metres. */
const lowest = ([, , , , form, kv]) => { const f = FORMS[form]; return f === 'gantry' ? 1.3 : f === 'h-frame' || f === 'delta' ? (kv >= 200 ? 6.2 : 2.5) : kv >= 200 ? 18 : (kv >= 100 ? 3.4 : 2.8) * (f === 'triangle' ? 1.2 : 2) + 3; }, FREE = 6.5, AT = 9;
/** So far out from a tower the wires still hang about as high as at it, metres. */
const WIRE = 16;
const FEWEST = 40_000; // volts: those with less hang on wooden poles, and few of them are on the map

/** How a tower is built, from its own tags and its line's. What neither says is a guess: two circuits hang at three levels, one of 300 kV or more in a long row, and one of less in a triangle. */
export function formOf(tower, line) {
  if (tower.power === 'terminal' || tower.power === 'portal') return 'gantry';
  if (tower.design === 'h-frame' || tower.design === 'delta' || tower.design === 'three-level' || tower.design === 'barrel') return tower.design;
  if (tower.design) return 'triangle';
  const two = /;/.test(line.voltage ?? '') || Number(line.cables) >= 6; return two ? 'three-level' : parseInt(line.voltage, 10) >= 200_000 ? 'h-frame' : 'triangle';
}

/**
 * Puts the towers and the wires into the squares: `power` in src/map.ts. Wires belong to the square of the tower they start from, or of the other if that one is off the map.
 * The towers stand on the land as the map has it, and where the laser saw no more than their lower arms they are made high enough for their wires.
 */
export function power(chunks, size, file = PYLONS) {
  if (!existsSync(file)) return `no ${file}: node tools/pylons.mjs`; const { towers, spans } = JSON.parse(readFileSync(file, 'utf8')), of = (x, z) => chunks.get(`${Math.floor(x / size)}_${Math.floor(z / size)}`), put = (c) => (c.power ??= { t: [], s: [] }), r1 = (v) => Math.round(v * 10) / 10; let n = 0, m = 0;
  const ground = (x, z) => { const c = of(x, z); if (!c) return undefined; const { n, h } = c.terrain, s = size / n, u = Math.min(n - 1e-6, (x / s) % n + (x < 0 ? n : 0)) % n, v = Math.min(n - 1e-6, (z / s) % n + (z < 0 ? n : 0)) % n, a = Math.floor(u), b = Math.floor(v), at = (i, j) => h[j * (n + 1) + i]; return ((at(a, b) * (a + 1 - u) + at(a + 1, b) * (u - a)) * (b + 1 - v) + (at(a, b + 1) * (a + 1 - u) + at(a + 1, b + 1) * (u - a)) * (v - b)) / 100; };
  for (const t of towers) { const y = ground(t[0], t[1]), top = t[2] + t[3], low = FORMS[t[4]] === 'gantry' ? 5 : AT; t[2] = r1(y ?? t[2]); t[3] = r1(Math.max(top - t[2], lowest(t) + low)); }
  // Every place between two towers: how far along it is, and how high the ground lies at the most under any of the wires.
  const along = (a, b) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, N = Math.max(4, Math.round(L / 5)), side = Math.max(a[5], b[5]) >= 200 ? 10 : 4, out = [];
    for (let k = 1; k < N; k++) { const w = k / N, l = [-1, -0.5, 0, 0.5, 1].map((o) => ground(a[0] + dx * w - (dz / L) * o * side, a[1] + dz * w + (dx / L) * o * side)).filter((y) => y !== undefined); if (l.length) out.push([w, Math.max(...l)]); } return out;
  };
  const usual = (a, b) => (Math.hypot(b[0] - a[0], b[1] - a[1]) ** 2) / 8 / (Math.max(a[5], b[5]) >= 200 ? 1300 : 1000), over = (a, b, w) => (a[2] + a[3] - lowest(a)) * (1 - w) + (b[2] + b[3] - lowest(b)) * w;
  // Wires that hung half as far down as usual and still met the ground say that the towers are higher than the laser saw: the nearer one the more.
  for (const [i, j] of spans) { const a = towers[i], b = towers[j]; for (const [w, y] of along(a, b)) { const lack = y + FREE + 2 * usual(a, b) * w * (1 - w) - over(a, b, w); if (lack > 0) { const q = w * w + (1 - w) * (1 - w); a[3] = r1(a[3] + (lack * (1 - w)) / q); b[3] = r1(b[3] + (lack * w) / q); } } }
  for (const t of towers) { const c = of(t[0], t[1]); if (c) { put(c).t.push(t); n++; } }
  for (const [i, j, by] of spans) {
    const a = towers[i], b = towers[j], c = of(a[0], a[1]) ?? of(b[0], b[1]); if (!c) continue;
    // How far the wires hang down: as wires of their kind do, or less where they would come nearer to the ground than they may.
    let sag = usual(a, b); for (const [w, y] of along(a, b)) sag = Math.min(sag, Math.max(0.2, (over(a, b, w) - y - FREE) / (4 * w * (1 - w))));
    put(c).s.push([a, b, by, r1(sag)]); m++;
  }
  return `${n} towers of high-voltage lines, and wires over ${m} spans`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) (async () => {
  const { EDGE, N, SQUARE, COARSE, UA, picture } = await import('./greenery.mjs'), { CITY, cityChunks } = await import('./city.mjs'), what = process.argv[2];
  if (what === 'fetch') {
    const xs = CITY.flatMap((r) => r.p.map((q) => q[0])), zs = CITY.flatMap((r) => r.p.map((q) => q[1])), a = unproject(Math.min(...xs), Math.max(...zs)), b = unproject(Math.max(...xs), Math.min(...zs));
    const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: UA, body: new URLSearchParams({ data: `[out:json][timeout:60];way[power=line](${[...a, ...b].map((v) => v.toFixed(4)).join(',')});out body qt;node(w);out qt;` }), signal: AbortSignal.timeout(80_000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json(); if (j.remark) throw new Error(j.remark); save(RAW, j.elements); console.log(`${j.elements.length} lines and towers`); return;
  }
  const list = JSON.parse(readFileSync(RAW, 'utf8')), nodes = new Map(list.filter((e) => e.type === 'node').map((e) => [e.id, e])), squares = cityChunks(CITY), towers = new Map(), spans = [], none = [];
  for (const w of list) {
    if (w.type !== 'way' || w.tags.line || !(parseInt(w.tags.voltage, 10) >= FEWEST)) continue; // `line`: the bars inside a station
    const on = w.nodes.filter((n) => /^(tower|terminal|portal)$/.test(nodes.get(n)?.tags?.power ?? '')); let last; // corners without a tower are the wires' way into a station
    for (const id of on) {
      if (!towers.has(id)) { const n = nodes.get(id), [x, z] = project(n.lat, n.lon); towers.set(id, { x, z, form: FORMS.indexOf(formOf(n.tags, w.tags)), kv: parseInt(w.tags.voltage, 10) / 1000, steel: !/concrete|wood/.test(n.tags.material ?? '') && n.tags.structure !== 'solid', wood: n.tags.material === 'wood' }); }
      if (last !== undefined) spans.push([last, id, Math.max(1, Math.min(2, Math.round((Number(w.tags.cables) || (/;/.test(w.tags.voltage) ? 6 : 3)) / 3)))]); last = id;
    }
  }
  const here = ({ x, z }) => squares.has(`${Math.floor(x / 500)}_${Math.floor(z / 500)}`), used = new Set(), ends = new Map(), kept = spans.filter(([a, b]) => { const yes = here(towers.get(a)) || here(towers.get(b)); if (yes) { used.add(a).add(b); for (const [p, q] of [[a, b], [b, a]]) { if (!ends.has(p)) ends.set(p, []); ends.get(p).push(q); } } return yes; });
  for (const id of used) {
    const t = towers.get(id), i = Math.floor(t.x / SQUARE), j = Math.floor(t.z / SQUARE), cx = t.x - i * SQUARE + EDGE, cz = t.z - j * SQUARE + EDGE;
    const [dom, dtm] = await Promise.all(['dom', 'dtm'].map((k) => picture(k, i, j, what))), s = SQUARE / COARSE, ground = dtm[Math.min(COARSE - 1, Math.floor((t.z - j * SQUARE) / s)) * COARSE + Math.min(COARSE - 1, Math.floor((t.x - i * SQUARE) / s))];
    // The tower is mostly air, and the laser often went through it, but not through all the wires beside it: the highest that it saw there counts too.
    let top = 0; const R = t.kv >= 200 ? 5 : 3, along = (ends.get(id) ?? []).map((o) => { const q = towers.get(o), l = Math.hypot(q.x - t.x, q.z - t.z) || 1; return [(q.x - t.x) / l, (q.z - t.z) / l]; });
    for (let v = -WIRE; v <= WIRE; v++) for (let u = -WIRE; u <= WIRE; u++) {
      const a = Math.floor(cx) + u, b = Math.floor(cz) + v; if (a < 0 || b < 0 || a >= N || b >= N) continue;
      if (Math.hypot(u, v) <= R || along.some(([p, q]) => u * p + v * q > 0 && u * p + v * q <= WIRE && Math.abs(u * q - v * p) <= R)) top = Math.max(top, dom[b * N + a]);
    }
    const h = top - ground, form = FORMS[t.form]; t.y = ground; t.kind = `${form} ${t.kv >= 200 ? 300 : 47}`; if (form === 'gantry' ? h > 5 && h < 25 : h > (t.kv >= 200 ? 15 : 11) && h < 75) t.h = h; else none.push(`${t.x.toFixed(0)},${t.z.toFixed(0)} ${form} ${h.toFixed(1)}`);
  }
  // Those that were not seen are as high as most others of their kind.
  const seen = {}; for (const id of used) { const t = towers.get(id); if (t.h) (seen[t.kind] ??= []).push(t.h); } for (const l of Object.values(seen)) l.sort((a, b) => a - b);
  for (const id of used) { const t = towers.get(id), l = seen[t.kind]; t.h ??= l ? l[Math.floor(l.length / 2)] : 20; }
  // Its arms stand across the way the wires go, and in a bend between the two ways.
  for (const id of used) { const t = towers.get(id); let u = 0, v = 0; for (const o of ends.get(id)) { const q = towers.get(o), l = Math.hypot(q.x - t.x, q.z - t.z) || 1, a = (q.x - t.x) / l, b = (q.z - t.z) / l, s = a * u + b * v < 0 ? -1 : 1; u += a * s; v += b * s; } t.way = Math.round((Math.atan2(v, u) * 180) / Math.PI); }
  const ids = [...used], at = new Map(ids.map((id, k) => [id, k])), r1 = (v) => Math.round(v * 10) / 10;
  save(PYLONS, { source: 'OpenStreetMap (ODbL); Kartverket hoydedata.no (CC BY 4.0), December 2026', towers: ids.map((id) => { const t = towers.get(id); return [r1(t.x), r1(t.z), r1(t.y), r1(t.h), t.form, t.kv, t.wood ? 2 : t.steel ? 0 : 1, t.way]; }), spans: kept.map(([a, b, n]) => [at.get(a), at.get(b), n]) });
  const by = {}; for (const id of ids) { const t = towers.get(id), k = `${FORMS[t.form]} ${t.kv}`; (by[k] ??= []).push(t.h); } for (const [k, l] of Object.entries(by)) { l.sort((a, b) => a - b); console.log(k.padEnd(18), String(l.length).padStart(4), 'heights', [0, 0.25, 0.5, 0.75, 1].map((q) => l[Math.floor(q * (l.length - 1))].toFixed(1)).join(' ')); }
  console.log(`${ids.length} towers, ${kept.length} spans; ${none.length} as high as others, as the laser missed them: ${none.slice(0, 40).join(', ')}`);
})();
