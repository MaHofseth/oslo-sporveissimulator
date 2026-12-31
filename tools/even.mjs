// Evens the ground under the small streets. Streets with heights of their own (`h`, tools/roadbed.mjs) lie level whatever the ground does. All others lie on its points, ten
// metres apart, and where those jump up and down (at walls, banks and under bridges the survey sees both levels) the street had ridges and hollows right across it, or leaned like a
// roof. Here the points under them are moved, as little as they can be, until each street runs evenly along and leans no more than LEAN. A steep street stays as steep.
// Runs last in the build, when all streets are there (tools/build-map.mjs). By itself, on a finished map: node tools/even.mjs <map> [folder for the squares it changes]
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { PLACES } from './places.mjs';
import { KEEP } from './roadbed.mjs';
import { opened, packed } from './squares.mjs';

/** Metres: between the places looked at along a street, how far before and behind it is compared with, and how far it may lie off the line between those two. */
const STEP = 2, REACH = 6, BUMP = 0.15;
/** How much a street may lean to a side, metres for each metre, and the least half width at which that is looked at. */
const LEAN = 0.2, HALF = 2;
/** The most a point is moved, metres, as in tools/bridges.mjs, and how often all streets are gone through. */
const MOST = 1.5, ROUNDS = 60;
/** A house's walls go down this far below its lowest corner, and the ground may lie this far over its floor, before that counts (src/world/buildings.ts); worse than before by more than SLACK, under its walls and over its floor, it does not get. */
const DOWN = 1, UP = 1, SLACK = [0, 0.2], /** How often houses are looked at again. */ TRIES = 8;
/** Metres round what the ground is made for: open track of trams and of the metro (as in tools/bridges.mjs), ends of bridges of the town and of others, mouths of tunnels, water, and houses with a height of their own. */
const STAYS = { tram: 45, metro: 16, town: 60, deck: 25, mouth: 25, water: 12, house: 25 }, SEA = 0.5;
/** The ground over the rails of a tunnel that is left if it was there, metres: more than the tube's lid needs (COVER in tools/world.mjs), as the tube is wide; and how far to each side. */
const COVER = 8.2, OVER = 15;
const G = 10;
/** Points where the survey has the wrong one of two levels, further off than MOST: the place in the ground's grid (tens of metres), the height there, and why. They hold though they lie by a bridge. */
export const AMISS = [
  // Two small streets climb out of the way under the E 18 and its slip road by Lysaker, from 12 m. The points at their foot were the top of the walls beside them, 4 m up: a ridge right across.
  [-431, 35, 12.2], [-430, 34, 12.4], [-430, 35, 12.8], [-429, 35, 14.1], [-428, 35, 15],
];

/** The points of the ground of all squares in one row; those on the edge of two or four squares are one. Heights in metres. */
class Ground {
  constructor(chunks, size) {
    this.n = size / G; this.at = new Map(); this.squares = [];
    const h = [];
    for (const [k, c] of chunks) {
      const [i, j] = k.split('_').map(Number), w = this.n + 1, own = new Int32Array(w * w);
      for (let b = 0, q = 0; b < w; b++) for (let a = 0; a < w; a++, q++) { const key = this.key(i * this.n + a, j * this.n + b); let p = this.at.get(key); if (p === undefined) { this.at.set(key, p = h.length); h.push(c.terrain.h[q] / 100); } own[q] = p; }
      this.squares.push([c, own]);
    }
    this.was = Float64Array.from(h); /** What it is evened from: as it was, but for AMISS. */ this.start = Float64Array.from(h); this.h = Float64Array.from(h); this.stays = new Uint8Array(h.length); /** The most that each may move. */ this.most = new Float32Array(h.length).fill(MOST); /** The least height of each. */ this.low = new Float64Array(h.length).fill(SEA);
  }
  key(a, b) { return (a + 1e4) * 1e5 + b + 1e4; }
  /** The three points that carry a place, and how much each does, as the game draws it (faceted() in src/world/terrain.ts). */
  spot(x, z) {
    const a = Math.floor(x / G), b = Math.floor(z / G), u = x / G - a, v = z / G - b, p = (i, j) => this.at.get(this.key(a + i, b + j)), l = u + v < 1 ? [p(0, 0), 1 - u - v, p(1, 0), u, p(0, 1), v] : [p(1, 1), u + v - 1, p(0, 1), 1 - u, p(1, 0), 1 - v];
    return l[0] === undefined || l[2] === undefined || l[4] === undefined ? undefined : l;
  }
  height(x, z, h = this.h) { const l = this.spot(x, z); return l && h[l[0]] * l[1] + h[l[2]] * l[3] + h[l[4]] * l[5]; }
  each(x0, z0, x1, z1, f) { for (let a = Math.ceil(x0 / G); a <= x1 / G; a++) for (let b = Math.ceil(z0 / G); b <= z1 / G; b++) { const p = this.at.get(this.key(a, b)); if (p !== undefined && !this.stays[p] && f(a * G, b * G)) this.stays[p] = 1; } }
  /** Leaves the ground as it is within r metres of a line, of a place, inside an outline, and in a box. */
  keepLine(p, r) { for (let i = 0; i < p.length; i += 2) { const ax = p[Math.max(0, i - 2)], az = p[Math.max(1, i - 1)], dx = p[i] - ax, dz = p[i + 1] - az, l = dx * dx + dz * dz || 1; this.each(Math.min(ax, p[i]) - r, Math.min(az, p[i + 1]) - r, Math.max(ax, p[i]) + r, Math.max(az, p[i + 1]) + r, (x, z) => { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)); return Math.hypot(ax + dx * t - x, az + dz * t - z) < r; }); } }
  keepArea(p) { const xs = p.filter((_, i) => !(i % 2)), zs = p.filter((_, i) => i % 2); this.each(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), (x, z) => within(p, x, z)); }
  /** Leaves so much ground over the rails of a tunnel, at p and as high as y: there it may rise, but not go down any further. */
  cover(p, y) { for (let i = 0; i < y.length; i++) for (let a = Math.ceil((p[2 * i] - OVER) / G); a <= (p[2 * i] + OVER) / G; a++) for (let b = Math.ceil((p[2 * i + 1] - OVER) / G); b <= (p[2 * i + 1] + OVER) / G; b++) { const q = this.at.get(this.key(a, b)); if (q !== undefined && Math.hypot(a * G - p[2 * i], b * G - p[2 * i + 1]) < OVER) this.low[q] = Math.max(this.low[q], Math.min(this.start[q], y[i] + COVER)); } }
  /** Halves how far the points round an outline may move. */
  ease(p, by) { const xs = p.filter((_, i) => !(i % 2)), zs = p.filter((_, i) => i % 2); for (let a = Math.ceil((Math.min(...xs) - by) / G); a <= (Math.max(...xs) + by) / G; a++) for (let b = Math.ceil((Math.min(...zs) - by) / G); b <= (Math.max(...zs) + by) / G; b++) { const q = this.at.get(this.key(a, b)); if (q !== undefined && !this.eased.has(q)) { this.most[q] /= 2; this.eased.add(q); } } }
  eased = new Set();
  keepBox([x0, z0, x1, z1], by = 0) { this.each(x0 - by, z0 - by, x1 + by, z1 + by, () => true); }
}
const within = (p, x, z) => { let on = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) on = !on; return on; };

/** What is asked of the streets: rows of points and shares whose sum may be `most` at the most, either way. As numbers in one row, for there are millions. */
class Rules {
  points = new Int32Array(1 << 22); shares = new Float32Array(1 << 22); used = 0; from = [0]; most = []; lean = []; /** What the rest of the sum is: the levels of big roads, which are given. */ fixed = [];
  add(spots, most, lean) {
    const sum = new Map(); let given = 0; for (const [l, f] of spots) if (typeof l === 'number') given += l * f; else for (let i = 0; i < 6; i += 2) sum.set(l[i], (sum.get(l[i]) ?? 0) + l[i + 1] * f);
    if (this.used + sum.size > this.points.length) { const p = new Int32Array(this.points.length * 2), s = new Float32Array(p.length); p.set(this.points); s.set(this.shares); this.points = p; this.shares = s; }
    for (const [p, s] of sum) if (Math.abs(s) > 1e-6) { this.points[this.used] = p; this.shares[this.used++] = s; }
    this.from.push(this.used); this.most.push(most); this.lean.push(lean); this.fixed.push(given);
  }
  sum(h, r) { let s = this.fixed[r]; for (let i = this.from[r]; i < this.from[r + 1]; i++) s += h[this.points[i]] * this.shares[i]; return s; }
  /** Moves the points, each time by the least that keeps the rule, and none down to the water. */
  settle(g) {
    const { h, start: was, stays, most, low } = g, n = this.most.length, free = new Float32Array(n);
    for (let r = 0; r < n; r++) for (let i = this.from[r]; i < this.from[r + 1]; i++) if (!stays[this.points[i]]) free[r] += this.shares[i] ** 2;
    h.set(was);
    for (let round = 0; round < ROUNDS; round++) for (let r = 0; r < n; r++) {
      if (free[r] < 0.02) continue; const s = this.sum(h, r), over = Math.abs(s) - this.most[r]; if (over <= 0) continue;
      const by = (Math.sign(s) * over) / free[r];
      for (let i = this.from[r]; i < this.from[r + 1]; i++) { const p = this.points[i]; if (!stays[p]) h[p] = Math.max(low[p], was[p] - most[p], Math.min(was[p] + most[p], h[p] - by * this.shares[i])); }
    }
  }
  /** How many places are more than so many metres off, and lean more than so much. */
  count(h, bumps, leans) { const b = bumps.map(() => 0), l = leans.map(() => 0); for (let r = 0; r < this.most.length; r++) { const s = Math.abs(this.sum(h, r)); if (this.lean[r]) { const k = s / this.lean[r]; leans.forEach((v, i) => { if (k > v) l[i]++; }); } else bumps.forEach((v, i) => { if (s > v) b[i]++; }); } return [b, l]; }
}

/** `level(x, z)` is the height of a road with heights of its own, where the ground is all that road's. */
function rules(g, streets, level) {
  const to = new Rules();
  for (const { p, w } of streets) {
    const line = []; let t = 0;
    for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], l = Math.hypot(dx, dz); if (!l) continue; for (; t < l; t += STEP) line.push([p[i - 2] + (dx * t) / l, p[i - 1] + (dz * t) / l, -dz / l, dx / l]); t -= l; }
    const at = (x, z) => level(x, z) ?? g.spot(x, z), on = line.map(([x, z]) => at(x, z)), far = REACH / STEP, half = Math.max(HALF, (w ?? 3) / 2);
    line.forEach(([x, z, u, v], i) => {
      if (on[i] && on[i - far] && on[i + far] && [on[i], on[i - far], on[i + far]].some((l) => typeof l !== 'number')) to.add([[on[i], 1], [on[i - far], -0.5], [on[i + far], -0.5]], BUMP, 0);
      const a = at(x + u * half, z + v * half), b = at(x - u * half, z - v * half); if (a && b && !(typeof a === 'number' && typeof b === 'number')) to.add([[a, 1], [b, -1]], LEAN * 2 * half, 2 * half);
    });
  }
  return to;
}

/** How far the ground lies under the foot of a house's walls, and over its floor, at worst; 0 where it does neither. */
export function stands(g, p, h) {
  const at = []; for (let i = 0; i < p.length; i += 2) at.push(g.height(p[i], p[i + 1], h)); if (at.some((y) => y === undefined)) return [0, 0];
  const low = Math.min(...at) - DOWN, floor = at.reduce((a, y) => a + y, 0) / at.length + UP; let under = 0, over = 0;
  for (let i = 0; i < p.length; i += 2) { const x = p[(i + 2) % p.length], z = p[(i + 3) % p.length], l = Math.hypot(x - p[i], z - p[i + 1]), n = Math.ceil(l / 2); for (let k = 0; k < n; k++) { const y = g.height(p[i] + ((x - p[i]) * k) / n, p[i + 1] + ((z - p[i + 1]) * k) / n, h); if (y === undefined) continue; under = Math.max(under, low - y); over = Math.max(over, y - floor); } }
  return [under, over];
}

/**
 * Evens the ground of the squares, whose heights are whole centimetres. `streets` and `houses` are all of them, `keep` marks in the ground what must stay.
 * `level(x, z, ground)` tells the height of a big road where one lies.
 * `amiss` are points to put right first, as AMISS.
 * Neighbouring squares agree on their edge, as each point there is one.
 */
export function even(chunks, size, streets, houses, keep = () => {}, level = () => undefined, amiss = []) {
  const g = new Ground(chunks, size); g.h.forEach((h, i) => { if (h < SEA) g.stays[i] = 1; }); keep(g);
  for (const [a, b, h] of amiss) { const p = g.at.get(g.key(a, b)); if (p !== undefined) { g.start[p] = h; g.stays[p] = 1; } }
  const to = rules(g, streets, (x, z) => level(x, z, g)), before = to.count(g.was, [0.3, 0.6, 1.2], [0.2, 0.4]), had = houses.map((p) => stands(g, p, g.was)); let worse = [], held = 0;
  for (let k = 0; k <= TRIES; k++) {
    to.settle(g); g.h.forEach((h, i) => { g.h[i] = Math.round(h * 100) / 100; });
    worse = houses.filter((p, i) => stands(g, p, g.h).some((d, q) => d > had[i][q] + (had[i][q] > 0 ? SLACK[q] : 0))); if (!worse.length || k === TRIES) break;
    held += worse.length; g.eased.clear(); for (const p of worse) g.ease(p, G); // each point once in a round
  }
  let moved = 0; for (const [c, own] of g.squares) { let any = false; own.forEach((p, q) => { if (g.h[p] !== g.was[p]) { c.terrain.h[q] = Math.round(g.h[p] * 100); any = true; } }); if (any) moved++; }
  const off = [...g.h].map((h, i) => Math.abs(h - g.was[i])), more = (d) => off.reduce((a, v) => a + (v > d), 0);
  return { ground: g, rules: to, squares: moved, points: off.length, moved: [0.001, 0.25, 1].map(more), most: off.reduce((a, v) => Math.max(a, v), 0), before, after: to.count(g.h, [0.3, 0.6, 1.2], [0.2, 0.4]), held, worse: worse.length,
    houses: [had, houses.map((p) => stands(g, p, g.h))].map((l) => [0, 1].map((q) => l.reduce((a, v) => a + (v[q] > 0), 0))) };
}

/** Marks all that the ground is made for. `game` has what the game's own code knows. */
function keeps(g, chunks, network, game) {
  const ends = (d) => [d.at(0), d.at(d.length)];
  for (const e of network.edges) if (!e.tunnel) g.keepLine(e.p, e.metro || e.third ? STAYS.metro : STAYS.tram); else g.cover(e.p, e.y);
  for (const { p } of PLACES) g.keepLine(p.flat(), G); // these were laid by themselves (tools/places.mjs), and climb no steeper than they should
  for (const b of network.over) g.keepLine([b.x, b.z], b.w / 2 + STAYS.deck);
  for (const m of [...game.PORTALS, ...Array.from({ length: network.mouths.length / 6 }, (_, i) => ({ x: network.mouths[i * 6], z: network.mouths[i * 6 + 1] }))]) g.keepLine([m.x, m.z], STAYS.mouth);
  for (const l of network.landmarks) { g.keepArea(l.p); g.keepLine([...l.p, l.p[0], l.p[1]], G); }
  for (const [x0, z0, x1, z1, by = 12] of KEEP) g.keepBox([x0, z0, x1, z1], by);
  for (const b of game.FINE) g.keepBox(b, 2 * G);
  for (const d of game.DECKS) for (const q of ends(d)) g.keepLine([q.x, q.z], Math.max(q.l, q.r) + (game.TOWN.includes(d.plan) ? STAYS.town : STAYS.deck));
  for (const s of game.houses) g.keepLine([s.x, s.z], STAYS.house);
  // The fortress has ground of its own, which meets the map's at heights copied from it (SEAM in src/world/areas/akershus/ground.ts).
  for (const [x, z] of game.SEAM) g.keepLine([x, z], 2.5 * G);
  for (const { p } of game.ZONES) { const l = p.flat(); g.keepArea(l); g.keepLine([...l, l[0], l[1]], 1.5 * G); }
  const file = 'data/raw/city/bridges.json';
  if (existsSync(file)) for (const k of Object.keys(JSON.parse(readFileSync(file, 'utf8')).land)) { const p = g.at.get(g.key(...k.split(',').map(Number))); if (p !== undefined) g.stays[p] = 1; }
  for (const c of chunks.values()) {
    for (const p of [...(c.sea ?? []), ...(c.areas ?? []).filter((a) => a.t === 'w').map((a) => a.p)]) { g.keepArea(p); g.keepLine([...p, p[0], p[1]], STAYS.water); }
    for (const s of c.streams ?? []) g.keepLine(s.p, s.w / 2 + STAYS.water);
  }
}

/** The small streets of the squares, but for what a bridge carries, and the houses. The larger ones away from the lines are among them though they have heights of their own: the nearer the land is to those, the less has to be cut and filled. `plainOf` and `grounded` are the game's own (src/world/plain.ts, decks.ts). */
export function stand(chunks, size, { plainOf, grounded }) {
  const streets = [], houses = [];
  for (const [k, c] of chunks) {
    const [i, j] = k.split('_').map(Number), plain = plainOf(c, i * size, j * size);
    for (const { t, h, p, w } of [...c.roads, ...plain.roads.map((r) => ({ ...r, h: undefined }))]) if (t === 'r' && !h) for (const q of grounded(p)) streets.push({ p: q, w });
    for (const b of [...c.buildings, ...plain.buildings]) houses.push(b.p);
  }
  return { streets, houses };
}
/** The height of a big road where the ground is all that road's: there it is the same whatever the land is. The game's own code lays them (src/world/land.ts, street/bed.ts). */
export const roadsOf = ({ roadbed, bedAt }) => (x, z, g) => { const h = g.height(x, z); if (h === undefined) return undefined; const y = roadbed(x, z, h); return bedAt(x, z)?.inside && Math.abs(roadbed(x, z, h + 5) - y) < 0.01 ? y : undefined; }; // `inside` is told of the place last asked for the height of
/** How many places of the streets are off by more than 0.3, 0.6 and 1.2 m, how many lean more than 20 and 40 %, and how many were looked at. */
export function rough(chunks, size, streets, level = () => undefined) { const g = new Ground(chunks, size), r = rules(g, streets, (x, z) => level(x, z, g)); return [...r.count(g.h, [0.3, 0.6, 1.2], [0.2, 0.4]), r.most.length]; }

/** The step of the build: evens the ground of `chunks` in place, and says what it did. */
export async function evenLand(chunks, size, network) {
  const [{ createServer }, { mkdtempSync }, { tmpdir }] = await Promise.all([import('vite'), import('node:fs'), import('node:os')]), DISTRICTS = 'src/world/areas/districts';
  const vite = await createServer({ configFile: false, root: process.cwd(), cacheDir: mkdtempSync(`${tmpdir()}/even-`), server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
  try {
    const load = (f) => vite.ssrLoadModule(`/src/world/${f}.ts`), [{ DECKS, grounded }, { FINE, roadbed }, { TOWN }, { PORTALS }, { plainOf }, { bedAt, pave }, { SEAM, ZONES }] = await Promise.all(['decks', 'land', 'structures/town/plan', 'structures/town/portals', 'plain', 'street/bed', 'areas/akershus/ground'].map(load));
    pave(network, (k) => chunks.get(k)?.roads); // the big roads, as the game lays them
    const known = await Promise.all(readdirSync(DISTRICTS).filter((d) => existsSync(`${DISTRICTS}/${d}/plan.ts`)).map((d) => load(`areas/districts/${d}/plan`))), { streets, houses } = stand(chunks, size, { plainOf, grounded });
    const said = even(chunks, size, streets, houses, (g) => keeps(g, chunks, network, { DECKS, FINE, TOWN, PORTALS, SEAM, ZONES, houses: known.flatMap((m) => m.SITES ?? []) }), roadsOf({ roadbed, bedAt }), AMISS);
    said.streets = streets.length; const [b, a] = [said.before, said.after].map(([bumps, leans]) => `${bumps.join(', ')} places off by more than 0.3, 0.6 and 1.2 m, and ${leans.join(' and ')} leaning more than 20 and 40 %`);
    said.note = `the ground under ${streets.length} small streets: ${said.moved[0]} of ${said.points} points moved, ${said.moved[1]} by more than 0.25 m, ${said.most.toFixed(2)} m at the most; ${b}; now ${a}. Of ${houses.length} houses ${said.houses[0].join(' and ')} stood over or in the ground, now ${said.houses[1].join(' and ')}`;
    return said;
  } finally { await vite.close(); }
}

if (process.argv[1]?.endsWith('even.mjs')) {
  const [from, to] = process.argv.slice(2); if (!from) { console.error('usage: node tools/even.mjs <map> [folder for the squares it changes]'); process.exit(2); }
  const network = JSON.parse(readFileSync(`${from}/network.json`, 'utf8')), text = new Map(network.chunks.map((k) => [k, readFileSync(`${from}/chunks/${k}.json`, 'utf8')])), chunks = new Map([...text].map(([k, t]) => [k, opened(JSON.parse(t))]));
  console.log((await evenLand(chunks, network.chunkSize, network)).note);
  if (to) { mkdirSync(to, { recursive: true }); let bytes = 0, had = 0; for (const [k, c] of chunks) { const t = JSON.stringify(packed(c)); if (t === text.get(k)) continue; writeFileSync(`${to}/${k}.json`, t); bytes += t.length; had += text.get(k).length; } console.log(`${(had / 1e6).toFixed(2)} MB of squares are now ${(bytes / 1e6).toFixed(2)} MB`); }
}
