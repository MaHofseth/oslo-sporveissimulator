// Puts the historical map (node tools/build-map.mjs --old --out <folder>) into public/old: its network, and only the squares of land that are not
// the same as in public/map. The game takes the rest from there. Build both maps from the same data/raw.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { opened, packed } from './squares.mjs';

const from = process.argv[2], today = 'public/map', to = 'public/old';
if (!from || !existsSync(`${from}/network.json`)) { console.error('usage: node tools/oldmap.mjs <folder with the historical map>'); process.exit(2); }
// Far from old track the land is today's: the builder smooths the whole town at once, so that it comes out a little different everywhere. It passes from
// one to the other between 100 and 160 m off. What stands on it stays as built, or streets would not meet from square to square.
const text = JSON.parse(readFileSync(`${from}/network.json`, 'utf8')), S = text.chunkSize, cells = new Map(), R = 400, cell = (x, z) => `${Math.floor(x / R)},${Math.floor(z / R)}`;
for (const e of text.edges) if (e.old) for (let k = 0; k < e.p.length; k += 6) { const c = cell(e.p[k], e.p[k + 1]); (cells.get(c) ?? cells.set(c, []).get(c)).push([e.p[k], e.p[k + 1]]); }
// So does today's track where joining the old has moved its rails up or down: they lie on the builder's land.
const rails = new Map(), at = (x, z) => `${Math.floor(x / 4)},${Math.floor(z / 4)}`;
for (const e of JSON.parse(readFileSync(`${today}/network.json`, 'utf8')).edges) if (!e.tunnel && !e.third) e.y.forEach((y, k) => { const c = at(e.p[2 * k], e.p[2 * k + 1]); (rails.get(c) ?? rails.set(c, []).get(c)).push([e.p[2 * k], e.p[2 * k + 1], y]); });
for (const e of text.edges) if (!e.old && !e.tunnel && !e.third) e.y.forEach((y, k) => {
  const x = e.p[2 * k], z = e.p[2 * k + 1]; let best = [1.5, y]; for (let a = -4; a <= 4; a += 4) for (let b = -4; b <= 4; b += 4) for (const q of rails.get(at(x + a, z + b)) ?? []) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < best[0]) best = [d, q[2]]; }
  if (Math.abs(best[1] - y) > 0.06) { const c = cell(x, z); (cells.get(c) ?? cells.set(c, []).get(c)).push([x, z]); }
});
const off = (x, z) => { let d = R; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of cells.get(cell(x + a * R, z + b * R)) ?? []) d = Math.min(d, Math.hypot(p[0] - x, p[1] - z)); return d; };
const made = new Map(), files = readdirSync(`${from}/chunks`).filter((f) => f.endsWith('.json')).sort();
for (const f of files) {
  const text = readFileSync(`${from}/chunks/${f}`, 'utf8'); if (!existsSync(`${today}/chunks/${f}`)) { made.set(f, text); continue; }
  const now = readFileSync(`${today}/chunks/${f}`, 'utf8'); if (now === text) continue;
  const c = opened(JSON.parse(text)), had = opened(JSON.parse(now)), t = had.terrain.h, w = c.terrain.n + 1, [i, j] = f.slice(0, -5).split('_').map(Number);
  c.terrain.h = c.terrain.h.map((h, q) => { const d = off((i + (q % w) / (w - 1)) * S, (j + Math.floor(q / w) / (w - 1)) * S), k = Math.max(0, Math.min(1, (d - 100) / 60)); return Math.round(h + (t[q] - h) * k); });
  // The heights of today's streets out there go with the land.
  const streets = new Map(had.roads.map((r) => [r.p.join(), r])), apart = (p) => { let d = R; for (let q = 0; q < p.length; q += 2) d = Math.min(d, off(p[q], p[q + 1])); return d; };
  c.roads = c.roads.map((r) => { const was = streets.get(r.p.join()); return was?.h && r.h && apart(r.p) > 130 ? { ...r, h: was.h } : r; });
  // Today's power lines stay, as the rest of today's town does: they run on from square to square.
  if (had.power) c.power = had.power;
  const out = JSON.stringify(packed(c)); if (out !== now) made.set(f, out);
}
const changed = [...made.keys()];
const lost = readdirSync(`${today}/chunks`).filter((f) => f.endsWith('.json') && !files.includes(f));
if (lost.length) { console.error(`squares of today's map that the historical one lacks: ${lost.join(', ')}`); process.exit(1); }
rmSync(`${to}/chunks`, { recursive: true, force: true }); mkdirSync(`${to}/chunks`, { recursive: true });
let size = 0;
for (const [f, data] of made) { writeFileSync(`${to}/chunks/${f}`, data); size += data.length; }
const net = JSON.stringify({ ...text, changed: changed.map((f) => f.replace('.json', '')) });
writeFileSync(`${to}/network.json`, net);
console.log(`${changed.length} of ${files.length} squares differ: ${(size / 1e6).toFixed(1)} MB, and ${(net.length / 1e6).toFixed(1)} MB of network`);
