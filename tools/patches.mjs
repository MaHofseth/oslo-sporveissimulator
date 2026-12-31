// Places where the map's own land, known only every 50 m, is wrong by a metre or more beside something that is made by hand: there it is Kartverket's, every 10 m, as the game's grid
// has it. Kept in tools/patches.json. Heights: Kartverket, hoydedata.no (dtm1, CC BY 4.0). Fetch from the root: node tools/patches.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { inside } from './osm.mjs';

const FILE = new URL('./patches.json', import.meta.url), STEP = 10;
/** `box`: x0, z0, x1, z1. Over the last `fade` metres it goes over into the map's. `level`: within a ring, the walls of a house, the land lies no higher than its floor. */
export const PATCHES = [
  // The tracks run out level at 49 to 49.6 m, between houses and sheds; the map had a rise of a metre there.
  { name: 'Majorstuen, past the cutting of the station', box: [-1020, -1610, -780, -1360], fade: 30,
    street: { from: [-809.34, -1404.9], along: [-0.633, -0.774], off: [-9, -3], firm: 2 } }, // `off` metres across from `from` it ends, on the side of Slemdalsveien: the sidewalk lies on top of a steep bank there, which a point every 10 m would lay right across it. From `firm` metres the land is not moved to fit the rails either
  // The yard before the doors is level, and the hill begins at its edge: the map had one long slope up across it.
  { name: 'Mortensrud, the yard of the mosque', box: [5480, 7610, 5570, 7710], fade: 10,
    level: { y: 153.55, ring: [[5537.9, 7647.9], [5529.2, 7645.3], [5536.9, 7654.8], [5532.6, 7658.4], [5531.5, 7658.3], [5528.6, 7671.0], [5531.2, 7675.3], [5536.6, 7676.8], [5545.3, 7675.1], [5549.9, 7673.9], [5550.2, 7670.1], [5554.8, 7666.0], [5553.2, 7659.0], [5550.6, 7654.1], [5546.1, 7650.7], [5540.9, 7648.9]] } }, // the hill stands against the house, and must not go on through it
];
const grid = ({ box: [x0, z0, x1, z1] }) => { const out = []; for (let z = z0; z <= z1; z += STEP) for (let x = x0; x <= x1; x += STEP) out.push([x, z]); return out; };
/** Metres across from a street's line, to the right when looking along it. */
const across = (t, x, z) => (z - t.from[1]) * t.along[0] - (x - t.from[0]) * t.along[1];
/** How much a patch counts at a place, by how far it lies from a street that is to keep its land. */
const beside = ({ street: t }, x, z) => (t ? 1 - Math.max(0, Math.min(1, (across(t, x, z) - t.off[0]) / (t.off[1] - t.off[0]))) : 1);
/** Metres from the rails where banks begin, and where the land beside them is all its own. */
const RAIL = [3, 9];

/** `heights` with that land in it. */
export function patched(heights) {
  if (!existsSync(FILE)) return heights;
  const known = JSON.parse(readFileSync(FILE, 'utf8')).places;
  const all = PATCHES.flatMap((p) => (known[p.name] ? [{ ...p, h: grid(p).map((q, k) => (p.level && inside(q, p.level.ring) ? Math.min(known[p.name][k], p.level.y * 100) : known[p.name][k])), n: (p.box[2] - p.box[0]) / STEP + 1 }] : []));
  const mine = (x, z) => {
    for (const p of all) {
      const { box: [x0, z0, x1, z1], fade, h, n } = p;
      if (x <= x0 || x >= x1 || z <= z0 || z >= z1) continue;
      const fx = (x - x0) / STEP, fz = (z - z0) / STEP, i = Math.min(n - 2, Math.floor(fx)), j = Math.min(h.length / n - 2, Math.floor(fz)), u = fx - i, v = fz - j, k = j * n + i;
      return { h: ((h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + n] * (1 - u) + h[k + n + 1] * u) * v) / 100, w: Math.min(1, Math.min(x - x0, x1 - x, z - z0, z1 - z) / fade) * beside(p, x, z), rail: RAIL };
    }
  };
  const firm = (x, z) => all.some(({ box: [x0, z0, x1, z1], street: t }) => t && x > x0 && x < x1 && z > z0 && z < z1 && across(t, x, z) > t.firm);
  return { ...heights, firm, near: (x, z) => mine(x, z) ?? heights.near?.(x, z), at(x, z) { const h = heights.at(x, z), q = mine(x, z); return q ? h + (q.h - h) * q.w : h; } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { measure } = await import('./heights1m.mjs'), places = {};
  for (const p of PATCHES) { places[p.name] = (await measure('dtm1', grid(p))).map((v) => Math.round(v * 100)); console.log(p.name, places[p.name].length, 'heights'); }
  writeFileSync(FILE, `${JSON.stringify({ source: 'Kartverket, hoydedata.no, dtm1 (CC BY 4.0), December 2026; centimetres, row by row, every 10 m', places })}\n`);
}
