/** Where a vehicle from the menu comes to stand: near the player, with room for it, level, and out of the way of trams. No graphics here. */
import { corner, streetsNear, type Spot } from '../sim/travel';
import type { Street } from '../world/traffic/drivers';
import { HALF_TRAM } from './around';
import type { Contact, Hull } from './physics';

type Streets = (x: number, z: number) => readonly Street[];
export interface Site {
  /** Every street, and the zebra crossings and driveways. */
  streets: Streets; mouths: Streets;
  /** Of the road there, for one that runs along (dx, dz): on a bridge, that of the bridge. */
  level(at: Spot): number | undefined;
  ground: { height(x: number, z: number, y: number): number | undefined; touch(x: number, z: number, r: number, low: number, high: number): Contact | undefined };
  /** 1 if nothing stands between two places at this height. */
  clear(ax: number, az: number, bx: number, bz: number, y: number): number;
  /** Metres to the middle of the nearest track, or more than 4. */
  rails(x: number, z: number): number;
  /** Somebody, a tram or another vehicle is within `r` metres. */
  taken(x: number, y: number, z: number, r: number): boolean;
}
/** The player: looking along (dx, dz), and without a height in a tunnel, where it is the street above that counts. */
export interface From extends Spot { y?: number }
export interface Stand { x: number; y: number; z: number; yaw: number; pitch?: number; /** Its nearest part to the player, metres. */ away: number }

const SHORE = 0.25, ARM = 0.15; // metres: over the fjord, and to anything beside it
/** The steepest it stands: along a street that may be one of Oslo's hills, and elsewhere. */
const HILL = 0.14, FLAT = 0.09;
/** What a place costs besides the way to it, metres. */
const COST = { rails: 120, behindWall: 12, open: 7, road: 14, corner: 12, back: 3, climb: 8 };
const FAR = 260; // no further off than this

/** What one can see of a vehicle's sides: middle line, both sides, both ends. */
function level({ ground }: Site, x: number, y: number, z: number, dx: number, dz: number, { r, at }: Hull, most: number): number | undefined {
  const f = at.at(-1)! + r * 0.6, w = r * 0.8, hs: number[] = [];
  for (const a of [f, 0, -f]) for (const s of [-w, 0, w]) { const h = ground.height(x + dx * a - dz * s, z + dz * a + dx * s, y); if (h === undefined || h < SHORE) return undefined; hs.push(h); }
  const mid = hs[4], along = ((hs[0] + hs[1] + hs[2] - hs[6] - hs[7] - hs[8]) / 3) / (2 * f || 1), over = ((hs[2] + hs[5] + hs[8] - hs[0] - hs[3] - hs[6]) / 3) / (2 * w);
  if (Math.abs(along) > most || Math.abs(over) > 0.13) return undefined;
  return hs.some((h, i) => Math.abs(h - mid - along * f * (1 - Math.floor(i / 3)) - over * w * ((i % 3) - 1)) > 0.17) ? undefined : mid;
}

interface Way { cost: number; x: number; z: number; dx: number; dz: number; street?: Street }
/** The street a place lies by, how far off its middle that is, and which way it runs. */
function along(near: Iterable<Street>, x: number, z: number, to: Spot): { off: number; w: number; dx: number; dz: number } | undefined {
  let best: { off: number; w: number; dx: number; dz: number } | undefined, least = Infinity;
  for (const { p, w, o } of near) for (let i = 0; i + 3 < p.length; i += 2) {
    const ux = p[i + 2] - p[i], uz = p[i + 3] - p[i + 1], l = Math.hypot(ux, uz) || 1, t = Math.max(0, Math.min(1, ((x - p[i]) * ux + (z - p[i + 1]) * uz) / (l * l))), ox = x - p[i] - ux * t, oz = z - p[i + 1] - uz * t, off = Math.hypot(ox, oz);
    if (off - w / 2 >= least) continue;
    least = off - w / 2; const k = !o && ux * to.dx + uz * to.dz < 0 ? -1 : 1; best = { off, w, dx: (ux / l) * k, dz: (uz / l) * k };
  }
  return best;
}

/**
 * The nearest good place: for a car by the right-hand kerb of a street, or else on open ground, facing along the street. `light` is for what
 * one rides, which stands right beside the player wherever that is. On the rails only when there is nothing else, and never in a wall, in
 * the water, or where somebody is.
 */
export function placeFor(site: Site, to: From, hull: Hull, light = false): Stand | undefined {
  const near = streetsNear(site.streets, to), others = [...near, ...streetsNear(site.mouths, to)], { r } = hull, half = hull.at.at(-1)! + r, ways: Way[] = [];
  const add = (x: number, z: number, dx: number, dz: number, more: number, street?: Street): void => { // what is before the player's eyes is best
    const ox = x - to.x, oz = z - to.z, off = Math.hypot(ox, oz); ways.push({ cost: off + more + COST.back * 0.5 * (1 - (ox * to.dx + oz * to.dz) / (off || 1)), x, z, dx, dz, street });
  };
  // Beside the player, nearer or further: a bicycle at arm's length, a car with some room to walk.
  for (const d of light ? [1.1, 1.5, 2, 2.8, 3.4, 4, 5, 6] : [r + 1, r + 2, r + 3.5, r + 5.5, r + 8, r + 12, r + 17]) for (let i = 0, n = light ? 12 : 16; i < n; i++) {
    const a = (i / n) * Math.PI * 2, x = to.x + Math.sin(a) * d, z = to.z + Math.cos(a) * d, by = along(near, x, z, to), dx = by?.dx ?? to.dx, dz = by?.dz ?? to.dz, inRoad = by && by.off < by.w / 2 + r * 0.5;
    add(x, z, dx, dz, inRoad ? (light ? 3 : COST.road) : light ? 0 : COST.open);
  }
  for (const street of near) for (let i = 0, { p, w, o } = street; i + 3 < p.length; i += 2) {
    const l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]), ux = (p[i + 2] - p[i]) / l, uz = (p[i + 3] - p[i + 1]) / l, side = light ? w / 2 + 0.5 : Math.max(w / 4, w / 2 - r - 0.3);
    if (l < half * 2 || Math.max(Math.min(Math.abs(p[i] - to.x), Math.abs(p[i + 2] - to.x)), Math.min(Math.abs(p[i + 1] - to.z), Math.abs(p[i + 3] - to.z))) > FAR + l) continue;
    // Close by there is a place for every step, so that it stands as near as it can.
    for (let t = half; t <= l - half;) { const x = p[i] + ux * t, z = p[i + 1] + uz * t, off = Math.hypot(x - to.x, z - to.z); if (off < FAR) for (const k of [1, -1]) if (!o || k === 1) add(x - uz * k * side, z + ux * k * side, ux * k, uz * k, 0, street); t += off < 40 ? 1.5 : 4; }
  }
  let best: Stand | undefined, least = Infinity;
  for (const s of ways.sort((a, b) => a.cost - b.cost)) {
    if (s.cost >= least) break;
    const guess = s.street ? site.level({ x: s.x, z: s.z, dx: s.dx, dz: s.dz }) : to.y ?? site.level({ x: s.x, z: s.z, dx: s.dx, dz: s.dz }); if (guess === undefined) continue;
    const y = level(site, s.x, guess, s.z, s.dx, s.dz, hull, s.street ? HILL : FLAT); if (y === undefined) continue;
    const ends = hull.at.map((a) => ({ x: s.x + s.dx * a, z: s.z + s.dz * a })), up = to.y === undefined ? 0 : Math.max(0, Math.abs(y - to.y) - 1.5);
    let { cost } = s; cost += up * COST.climb;
    if (cost < least && ends.some((p) => site.rails(p.x, p.z) < HALF_TRAM + r + 0.2)) cost += COST.rails;
    if (cost < least && s.street && !light && corner(others, s.street, s)) cost += COST.corner;
    if (cost < least && to.y !== undefined && site.clear(to.x, to.z, s.x, s.z, Math.max(y, to.y) + 1.2) < 1) cost += COST.behindWall;
    if (cost >= least || ends.some((p) => site.ground.touch(p.x, p.z, r + ARM, y + 0.3, y + 1.9) || site.taken(p.x, y, p.z, r))) continue;
    least = cost; best = { x: s.x, y, z: s.z, yaw: Math.atan2(-s.dx, -s.dz), away: Math.max(0, Math.hypot(s.x - to.x, s.z - to.z) - half) };
  }
  if (best && light) {
    // Park with both wheels on the hill, as when riding.
    const { x, y, z, yaw } = best, reach = hull.at.at(-1)!;
    const height = (d: number) => site.ground.height(x - Math.sin(yaw) * d, z - Math.cos(yaw) * d, y) ?? y;
    if (reach > 0) best.pitch = Math.atan2(height(reach) - height(-reach), 2 * reach);
  }
  return best;
}
