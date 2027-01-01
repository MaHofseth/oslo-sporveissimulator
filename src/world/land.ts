/**
 * Where the land is not as the map has it. The map knows one height every 10 m; parts of town that need more than that, with cuttings,
 * tunnels and banks, answer here, for the main thread (world.ts) and for the worker that makes the ground (chunk.worker.ts) alike. No graphics.
 */
import { SITES as AKERSELVA } from './areas/akerselva/land';
import { SITES as FROGNERPARKEN } from './areas/frognerparken/land';
import { paved as terraced } from './areas/frognerparken/plan';
import { overhead, taken } from './areas/busterminal/plan';
import { SITE as FILIPSTAD } from './areas/filipstad/land';
import { PLACE as FORSKNINGSPARKEN, SMALL_PLACE as TYRIHANSVEIEN } from './areas/forskningsparken/land';
import { swept } from './areas/forskningsparken/plan';
import { bank } from './areas/gaustad/plan';
import { ground as majorstuen, kept } from './areas/majorstuen/plan';
import { floor as platform, yard } from './areas/oslos/plan';
import { SITE as ROA } from './areas/roa/land';
import { SITE as SAETER } from './areas/saeter/land';
import { SITE as SINSEN } from './areas/sinsen/land';
import { besideRails } from './areas/sinsen/rails';
import { SITE as MOUTH } from './structures/mouth/land';
import { SITES as WEST } from './structures/west/land';
import { SITES as METRO_BRIDGES } from './metro/bridges/land';
import { SITE as SKOYEN } from './areas/skoyen/land';
import { SITE as STORO, clear } from './areas/storo/land';
import { walled } from './areas/stwest/cutting';
import { BRIDGE, SITE as EIKSMARKA } from './areas/stwest/land';
import { FINE_STEP, slanted, type Site } from './cuts/site';
import { ceiling, deckHeight } from './decks';

/** Places with finer land and cuttings in it. A new one is added here. */
export const SITES: readonly Site[] = [SINSEN, STORO, FORSKNINGSPARKEN, TYRIHANSVEIEN, SAETER, SKOYEN, FILIPSTAD, ...AKERSELVA, ...FROGNERPARKEN, ROA, EIKSMARKA, MOUTH, ...WEST, ...METRO_BRIDGES.filter((s) => s !== BRIDGE)]; // EIKSMARKA is drawn in place of the one of its bridge
/** The places in each square of 100 m, in the order above, so that finding one is quick though there are many. */
const NONE: readonly Site[] = [], CELL = 100, cells = new Map<number, Site[]>(), key = (i: number, j: number): number => (i + 2000) * 4096 + j + 2000;
for (const s of SITES) for (let i = Math.floor(s.box[0] / CELL); i <= Math.floor(s.box[2] / CELL); i++) for (let j = Math.floor(s.box[1] / CELL); j <= Math.floor(s.box[3] / CELL); j++) { const k = key(i, j), l = cells.get(k); if (l) l.push(s); else cells.set(k, [s]); }
const site = (x: number, z: number): Site | undefined => { for (const s of cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? NONE) if (s.has(x, z)) return s; return undefined; };
const inBox = (x: number, z: number): boolean => site(x, z) !== undefined, floor = (x: number, z: number, covered = false): ReturnType<Site['floor']> => site(x, z)?.floor(x, z, covered);

// ---------- the land of the places, one over another ----------
let charted: ((x: number, z: number) => number | undefined) | undefined;
/** The corners asked for so far, by the same squares of 100 m: 1.6 kB for each that a place reaches into, and less than a megabyte for all of them. */
const SIDE = CELL / FINE_STEP, corners = new Map<number, Float32Array>();
/** The map's own land, undefined where it is not loaded: whoever has it says so here, or the places only know its height where they are asked. */
export function charting(map?: (x: number, z: number) => number | undefined): void { charted = map; corners.clear(); }
/** The same from those who have a square of the map before the world has it, for the walls they build there (metro/structures.ts). */
const sooner: ((x: number, z: number) => number | undefined)[] = [];
export function chartingToo(map: (x: number, z: number) => number | undefined): void { sooner.unshift(map); }
/** The land of the places at a spot. Where two overlap it is the first one's, which goes over into the next one's along its edges, and the last one's into the map's, `h`. */
export function layered(x: number, z: number, h: number): number {
  const l = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? NONE;
  for (let i = l.length - 1; i >= 0; i--) if (l[i].has(x, z)) h = l[i].surface(x, z, h);
  return h;
}
/** Corners of those squares that are lower than the survey has them, x, z and height, or a bank would lie on what comes down there: the ramp to the platform at Bøler. */
const LOW: readonly (readonly [number, number, number])[] = [/* The path beside the pier at Ostadalsveien. */ [-4475, -3075, 134.5], [6565, 3830, 152.9], /* the bank past the platform into town at Røa, which stood up in dark wedges by the track; the path from the platform goes over it at 144.6 */ [-4615, -3110, 144.5], [-4610, -3110, 144.62], [-4605, -3110, 144.66], [-4600, -3110, 143.6], [-4615, -3105, 145.3], [-4610, -3105, 145.1], [-4605, -3105, 145], [-4600, -3105, 144.6], [-4595, -3105, 144]];
/** The same at a corner of the squares they are drawn in, kept. */
function corner(i: number, j: number): number | undefined {
  const a = Math.floor(i / SIDE), b = Math.floor(j / SIDE), at = (j - b * SIDE) * SIDE + i - a * SIDE, k = key(a, b); let sheet = corners.get(k); if (!sheet) corners.set(k, sheet = new Float32Array(SIDE * SIDE).fill(NaN));
  const had = sheet[at]; if (had === had) return had;
  const x = i * FINE_STEP, z = j * FINE_STEP; let h = charted!(x, z); for (let n = 0; h === undefined && n < sooner.length; n++) h = sooner[n](x, z); if (h === undefined) return undefined;
  // On the edge of them all it is the map's, whose own squares begin there.
  const rim = [0, -1].some((a) => [0, -1].some((b) => !site(x + (a + 0.5) * FINE_STEP, z + (b + 0.5) * FINE_STEP)));
  let y = rim ? h : layered(x, z, h); for (const [lx, lz, low] of LOW) if (lx === x && lz === z) y = Math.min(y, low);
  // The narrow bank at Åsjordet follows the street. The survey picked up
  // a ridge between the sidewalk and the track that breaks into teeth.
  if ((z === -1145 || z === -1140) && x >= -4560 && x <= -4505) y = Math.min(y, 88.36 + (x + 4540) * 0.017);
  return sheet[at] = y;
}
/** The same of the square of a place that somewhere is in. */
export function aslant(x: number, z: number): boolean {
  if (!charted) return false; const i = Math.floor(x / FINE_STEP), j = Math.floor(z / FINE_STEP), a = corner(i, j), b = corner(i + 1, j), c = corner(i, j + 1), d = corner(i + 1, j + 1);
  return a !== undefined && b !== undefined && c !== undefined && d !== undefined && slanted(i * FINE_STEP, j * FINE_STEP, a, b, c, d);
}
/** The land there as it is drawn, without the car roads: on the two flat triangles of each square of 5 m, as terrain.ts has it for the map's of 10 m. `h` is the map's. */
export function bare(x: number, z: number, h: number): number {
  if (!charted || !site(x, z)) return layered(x, z, h);
  const u = x / FINE_STEP, v = z / FINE_STEP, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  if (!a && !b) return corner(i, j) ?? layered(x, z, h);
  const p = corner(i + 1, j), q = corner(i, j + 1), r = corner(i, j), s = corner(i + 1, j + 1); if (p === undefined || q === undefined || r === undefined || s === undefined) return layered(x, z, h);
  if (slanted(i * FINE_STEP, j * FINE_STEP, r, p, q, s)) return a > b ? r + (p - r) * a + (s - p) * b : r + (q - r) * b + (s - q) * a;
  return a + b < 1 ? r + (p - r) * a + (q - r) * b : s + (q - s) * (1 - a) + (p - s) * (1 - b);
}
// ----------
let dug: ((x: number, z: number) => number | undefined) | undefined, spanned: ((x: number, z: number) => { y: number; high: number } | undefined) | undefined;
/** The floor of the metro's cuttings (metro/cutting.ts), and under the bridges over them, known once the network is: whoever has that says so here. */
export function digging(floor: (x: number, z: number) => number | undefined, under?: typeof spanned): void { dug = floor; spanned = under; }

// ---------- the car roads at their own heights (ROAD2: street/bed.ts) ----------
let paved: ((x: number, z: number, h: number) => number) | undefined;
/** The car roads at their own heights (street/bed.ts), known once the chunks are: whoever has them says so here. */
export function paving(f: (x: number, z: number, h: number) => number): void { paved = f; }
/** The map's land `h` with the car roads laid into it. */
export const roadbed = (x: number, z: number, h: number): number => (paved ? paved(x, z, h) : h);
/** The place with finer land of its own that a place is in, if any (for street/bed.ts, which lays the roads on its land). */
export const placeAt = (x: number, z: number): Site | undefined => site(x, z);
// ----------

/** The land without anything dug into it, with the car roads in it. `h` is the map's. */
export const surface = (x: number, z: number, h: number): number => (inBox(x, z) ? roadbed(x, z, bare(x, z, h)) : h);

/** The height of the land at a place open to the sky: of the floor in a cutting, and of what is on top over a tunnel. `h` is the map's. */
export function land(x: number, z: number, h: number): number {
  const d = dug?.(x, z); if (d !== undefined) return d;
  if (inBox(x, z)) return floor(x, z)?.y ?? surface(x, z, h);
  const m = majorstuen(x, z, h); if (m !== undefined) return m;
  const b = bank(x, z), r = roadbed(x, z, h); return b !== undefined && b > r ? b : r;
}
/** The floor of a tunnel under the land, for somebody at about height y. The tram's own tunnels are in car/ground.ts. */
export function below(x: number, z: number, y: number, reach = 1.3): number | undefined { const f = floor(x, z, true) ?? spanned?.(x, z); return f && Math.abs(f.y - y) < reach ? f.y : undefined; }
/** The floor of a cutting or a tunnel, whatever lies over it. */
export const bottom = (x: number, z: number): number | undefined => floor(x, z, true)?.y ?? floor(x, z)?.y;
/** Whether a place is on a road in an open cutting, whose white lines are drawn with it (cuts/model.ts). */
export const sunk = (x: number, z: number): boolean => floor(x, z)?.cut.plan.kind === 'road';
/** The lowest thing overhead above y, of a bridge or a tunnel. */
export function roof(x: number, z: number, y: number): number | undefined {
  const c = ceiling(x, z, y), o = overhead(x, z), a = o !== undefined && o > y && (c === undefined || o < c) ? o : c, f = floor(x, z, true), b = f && f.y < y + 1 && f.y + f.cut.plan.clear > y ? f.y + f.cut.plan.clear : undefined;
  return a === undefined ? b : b === undefined ? a : Math.min(a, b);
}
/** The tunnel a point is in, between its floor and its roof. */
const within = (x: number, y: number, z: number): { low: number; high: number } | undefined => { const f = floor(x, z, true), s = f ? undefined : spanned?.(x, z), low = f?.y ?? s?.y, high = f ? f.y + f.cut.plan.clear : s?.high; return low !== undefined && high !== undefined && y > low - 1 && y < high + 0.3 ? { low, high } : undefined; };
/** What somebody or something at height y stands on or falls towards. `h` is the height of the land there. */
export const support = (x: number, y: number, z: number, h: number): number => within(x, y, z)?.low ?? deckHeight(x, z, y) ?? h;
/** Where a camera that would be at height y may be: `up` over the land, or between the floor and the roof of a tunnel, and not in the slab of a bridge. If what it looks at is at `from`, it stays below whatever that is below. */
export function lens(x: number, y: number, z: number, h: number, up: number, from?: number): number {
  const t = within(x, y, z); if (t) return Math.max(t.low + 0.4, Math.min(t.high - 0.3, y));
  y = Math.max(y, h + up);
  const o = overhead(x, z); if (o !== undefined && (from ?? y) < o) y = Math.min(y, o - 0.3);
  const a = ceiling(x, z, Math.max(h, from ?? -Infinity)); if (a === undefined || y < a - 0.3) return y;
  if (from !== undefined) return Math.max(h + 0.3, a - 0.3);
  return y < a + 2 ? a + 2 : y; // an underside and the road on top of it are at most 1.5 m apart
}
/** The same for a camera out in the open, for which bridges are no hindrance, as they give way in the picture (shade/aside.ts). */
export function aloft(x: number, y: number, z: number, h: number, up: number): number { const t = within(x, y, z); return t ? Math.max(t.low + 0.4, Math.min(t.high - 0.3, y)) : h + up; }
/** Whether a tunnel, a bridge or the edge of a cutting hides one place from another. `height` is the map's. */
export function hidden(ax: number, ay: number, az: number, bx: number, by: number, bz: number, height: (x: number, z: number) => number | undefined): boolean {
  if (within(ax, ay, az)) return true;
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2);
  for (let i = 1; i < n; i++) {
    const t = i / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t, c = ceiling(x, z, ay);
    if ((c !== undefined && y > c && y < c + 2.2 + (by - ay) / n) || (inBox(x, z) && y < (height(x, z) ?? -1e3) - 0.3)) return true;
  }
  return false;
}
/** Below this it neither rains nor snows: the underside of a bridge, or the land over a tunnel. */
export function cover(x: number, z: number): number | undefined { const f = floor(x, z, true); if (f) return f.y + f.cut.plan.clear; const c = ceiling(x, z, -1e3), o = overhead(x, z); return c === undefined ? o : o === undefined ? c : Math.min(c, o); }
/** Whether a post that stands at height y would be in the earth, in a tunnel or under a low bridge. */
export function buried(x: number, z: number, y: number, up = 3.4): boolean {
  if (inBox(x, z) && land(x, z, y) > y + 0.7) return true;
  const r = roof(x, z, y + 1); return r !== undefined && r < y + up;
}
/** No trees and no houses made up here: they would stand in a cutting or grow through a bridge. */
export function built(x: number, z: number): boolean { return dug?.(x, z) !== undefined || swept(x, z) || ceiling(x, z, -1e3) !== undefined || yard(x, z) || taken(x, z) || clear(x, z) || platform(x, z) !== undefined || besideRails(x, z) || kept(x, z) || terraced(x, z) || walled(x, z) || (inBox(x, z) && [0, 2, -2].some((a) => [0, 2, -2].some((b) => floor(x + a, z + b)))); }

/** Squares of the map's grid that are drawn finer, and cut open: see cuts/site.ts. */
export const FINE = SITES.map((s) => s.box);
