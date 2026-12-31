/**
 * Where the metro's third rail lies: beside every one of its tracks, but with a gap wherever another track comes near, as at points and
 * crossings, and where a road or a path crosses on the level. A train has shoes at both ends of each car, so it bridges them. Worked out edge by
 * edge the first time one is asked for, and kept. The sidings at Storo are not in network.json: `spur` does the same for one of those.
 */
import type { EdgeData, NetworkData } from '../../map';
import type { Pose } from '../wire';
import { SIDINGS } from '../areas/storo/rails';
import { rgb, type Mesher, type Vec } from '../mesh';
import { METRO_CROSSINGS } from './levelcrossings';

/** From the middle of its track to the middle of its cover, half the cover's width, and how high its top is over the rails. */
export const OUT = 1.42, HALF = 0.11, TOP = 0.24;
/** What a train on another track needs on either side of its middle, for its wheels, motors and shoes. */
export const ROOM = 1.9;
/** At an end the cover goes down to LOW over so many metres. None is shorter than STUB. */
export const RAMP = 1.5, LOW = 0.06, STUB = 6;
/** So far past the edge of a road it stays, and so near its track lies to where that crosses. */
const VERGE = 0.6, OVER = 8;
/** Tracks so much higher or lower are on another level. */
const LEVEL = 1.5, NONE: number[] = [];
/** Boards over the third rail, once yellow. */
const COVER = rgb('#bfae6c');

/** One length of cover, metres along the edge from node a. An end where nothing carries on at the next edge is `open`: it has a ramp and a face. */
export interface Piece { from: number; to: number; open: readonly [boolean, boolean] }
/** What it asks of the tracks: their places, and the segments round one, as edge and sample pairs in lists (tracks.ts). */
interface Ways { pose(edge: number, s: number): Pose; close(x: number, z: number): Iterable<number[]> }

/** A piece of track as x, z and height at both ends. */
type Bit = readonly [ax: number, az: number, ay: number, bx: number, bz: number, by: number];
const bits = (l: readonly (readonly [number, number, number])[]): Bit[] => l.slice(1).map((b, i) => [...l[i], ...b]);
const YARD: readonly Bit[] = Object.values(SIDINGS).flatMap(bits);

export class ThirdRail {
  private readonly clear = new Map<number, number[]>();
  private readonly laid = new Map<number, Piece[]>();
  /** The side of the platform, by edge: 1 is right of the way from a to b. */
  private readonly stops = new Map<number, number>();

  constructor(private readonly net: NetworkData, private readonly ways: Ways) {
    for (const s of net.stops) if (!this.stops.has(s.edge)) this.stops.set(s.edge, s.side * s.dir);
  }

  /** The side it lies on: away from the platforms, else on the right of the way trains run. */
  side(edge: number): number { const stop = this.stops.get(edge); return stop ? -stop : this.net.edges[edge].way || 1; }

  pieces(edge: number): readonly Piece[] {
    let out = this.laid.get(edge);
    if (!out) {
      const l = this.free(edge), n = this.net.edges[edge].length; out = [];
      for (let k = 0; k < l.length; k += 2) {
        const before = l[k] > 0 ? 0 : this.on(edge, -1, STUB), after = l[k + 1] < n ? 0 : this.on(edge, 1, STUB);
        if (l[k + 1] - l[k] + before + after >= STUB) out.push({ from: l[k], to: l[k + 1], open: [!before, !after] });
      }
      this.laid.set(edge, out);
    }
    return out;
  }

  /** How many metres it goes on past an end of an edge, on the same side: `most` is far enough. */
  private on(edge: number, way: 1 | -1, most: number): number {
    const side = this.side(edge) * way; let best = 0;
    for (const { edge: f, dir } of this.net.edges[edge].next[way > 0 ? 'b' : 'a']) {
      const e = this.net.edges[f]; if (!e.third || this.side(f) * dir !== side) continue;
      const l = this.free(f), n = e.length, at = dir > 0 ? l[0] === 0 : l.at(-1) === n; if (!l.length || !at) continue;
      const long = dir > 0 ? l[1] : n - l[l.length - 2];
      best = Math.max(best, long >= most || long < n ? long : long + this.on(f, dir, most - long));
    }
    return best;
  }

  /** The lengths of an edge where no other track or road is in the way, as from, to pairs. */
  private free(edge: number): number[] {
    const kept = this.clear.get(edge); if (kept) return kept;
    const e = this.net.edges[edge], n = e.y.length - 1, step = e.length / n, out: number[] = [], room = ROOM - HALF, side = this.side(edge) * OUT;
    const near: number[][] = [], own = this.own(edge), reach = (room + step / 2 + 0.2) ** 2; let any = false, list: number[] = [], ci = NaN, cj = NaN;
    // First roughly: which tracks come near the cover at all, sample by sample. Those round a square of 10 m are looked up once for all samples in it.
    for (let i = 0; i <= n; i++) {
      const w = this.ways.pose(edge, i * step), x = w.x - w.dz * side, z = w.z + w.dx * side, a = Math.floor(x / 10), b = Math.floor(z / 10); let found = NONE;
      if (a !== ci || b !== cj) { ci = a; cj = b; list = []; for (const l of this.ways.close(x, z)) for (let k = 0; k < l.length; k += 2) if (this.net.edges[l[k]].metro && !own.has(l[k])) list.push(l[k], l[k + 1]); }
      for (let k = 0; k < list.length; k += 2) if (off(this.net.edges[list[k]], list[k + 1], x, z, e.y[i]) < reach) { if (found === NONE) found = []; found.push(list[k], list[k + 1]); any = true; }
      near.push(found);
    }
    const roads = e.tunnel ? [] : METRO_CROSSINGS.filter((c) => { for (let i = 0; i <= n; i++) if (Math.abs(e.p[i * 2] - c.x) < OVER && Math.abs(e.p[i * 2 + 1] - c.z) < OVER) return true; return false; });
    const yard = YARD.filter(([x, z]) => { for (let i = 0; i <= n; i += 4) if (Math.abs(e.p[i * 2] - x) < 30 && Math.abs(e.p[i * 2 + 1] - z) < 30) return true; return false; });
    if (!any && !roads.length && !yard.length) out.push(0, e.length);
    else { // then every half metre, whether the cover would lie in their room, or on a road
      const m = Math.ceil(e.length * 2); let from = -1;
      for (let k = 0; k <= m; k++) {
        const s = (k / m) * e.length, by = near[Math.round(s / step)] ?? NONE; let bad = false;
        if (by.length || roads.length || yard.length) { const p = this.ways.pose(edge, s), x = p.x - p.dz * side, z = p.z + p.dx * side; bad = roads.some((c) => onRoad(c, x, z)) || yard.some((b) => apart(b, x, z, p.y) < room * room); for (let q = 0; q < by.length && !bad; q += 2) bad = off(this.net.edges[by[q]], by[q + 1], x, z, p.y) < room * room; }
        if (!bad && from < 0) from = s;
        if (from >= 0 && (bad || k === m)) { const to = bad ? ((k - 1) / m) * e.length : e.length; if (to > from) out.push(from, to); from = -1; }
      }
    }
    this.clear.set(edge, out);
    return out;
  }

  /** The edge itself and what its rails run straight on into, a few metres past its ends: the same track, which is never in its own way. */
  private own(edge: number): Set<number> {
    const out = new Set([edge]), go = (f: number, dir: number, left: number): void => {
      for (const l of this.net.edges[f].next[dir > 0 ? 'b' : 'a']) { out.add(l.edge); const m = this.net.edges[l.edge].length; if (m < left) go(l.edge, l.dir, left - m); }
    };
    go(edge, 1, 3); go(edge, -1, 3); return out;
  }
}

/** Whether a place lies on a road or path that crosses the metro on the level. */
const onRoad = (c: (typeof METRO_CROSSINGS)[number], x: number, z: number): boolean => { const u = x - c.x, v = z - c.z, l = Math.hypot(c.dx, c.dz); return Math.abs(v * c.dx - u * c.dz) / l < c.w / 2 + VERGE && Math.abs(u * c.dx + v * c.dz) / l < 2 * OVER; };
/** How far a place is from the segment that ends at sample `i` of a track, squared, if that is on its level. */
function off(e: EdgeData, i: number, x: number, z: number, y: number): number {
  if (Math.abs(e.y[i] - y) > LEVEL) return Infinity;
  return square(e.p[i * 2 - 2], e.p[i * 2 - 1], e.p[i * 2], e.p[i * 2 + 1], x, z);
}
const apart = ([ax, az, ay, bx, bz, by]: Bit, x: number, z: number, y: number): number => (Math.abs((ay + by) / 2 - y) > LEVEL ? Infinity : square(ax, az, bx, bz, x, z));
function square(ax: number, az: number, bx: number, bz: number, x: number, z: number): number {
  const ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))), dx = ax + ux * t - x, dz = az + uz * t - z;
  return dx * dx + dz * dz;
}

/** The pieces beside one of the sidings, which the network does not know: clear of its tracks and of the other sidings. */
export function spur(name: keyof typeof SIDINGS, net: Pick<NetworkData, 'edges'>, d: { length: number; at(s: number): Pose }, side: number): Piece[] {
  const own = SIDINGS[name], xs = own.map((q) => q[0]), zs = own.map((q) => q[1]), x0 = Math.min(...xs) - 9, x1 = Math.max(...xs) + 9, z0 = Math.min(...zs) - 9, z1 = Math.max(...zs) + 9;
  const near = Object.entries(SIDINGS).flatMap(([k, l]) => (k === name ? [] : bits(l)));
  for (const { third, p, y } of net.edges) if (third) for (let i = 1; i < y.length; i++) if (p[2 * i] > x0 && p[2 * i] < x1 && p[2 * i + 1] > z0 && p[2 * i + 1] < z1) near.push([p[2 * i - 2], p[2 * i - 1], y[i - 1], p[2 * i], p[2 * i + 1], y[i]]);
  const out: Piece[] = [], m = Math.ceil(d.length * 2); let from = -1;
  for (let k = 0; k <= m; k++) {
    const s = (k / m) * d.length, q = d.at(s), x = q.x - q.dz * side * OUT, z = q.z + q.dx * side * OUT, bad = near.some((b) => apart(b, x, z, q.y) < (ROOM - HALF) ** 2);
    if (!bad && from < 0) from = s;
    if (from >= 0 && (bad || k === m)) { const to = bad ? ((k - 1) / m) * d.length : d.length; if (to - from >= STUB) out.push({ from, to, open: [true, true] }); from = -1; }
  }
  return out;
}

/**
 * Draws a piece, or what of it lies between `first` and `last` metres along: its top, the side away from the track, and a ramp and a face at its
 * ends. `every` are the places where the track bends, and `foot` how deep it goes.
 */
export function cover(to: Mesher, c: Piece, side: number, place: (s: number) => Pose, every: Iterable<number>, first = c.from, last = c.to, foot = -0.1): void {
  const from = Math.max(first, c.from), till = Math.min(last, c.to), lo = side * OUT - HALF, hi = side * OUT + HALF; if (till - from < 1e-6) return;
  const at = [from, till]; for (const s of [...(c.open[0] ? [c.from + RAMP] : []), ...(c.open[1] ? [c.to - RAMP] : [])]) if (s > from && s < till) at.push(s);
  const fixed = [...at]; for (const s of every) if (s > from && s < till && fixed.every((f) => Math.abs(f - s) > 0.6)) at.push(s); // no two close to each other
  const rows = at.sort((a, b) => a - b).map((s) => ({ p: place(s), h: LOW + (TOP - LOW) * Math.max(0, Math.min(1, (c.open[0] ? s - c.from : RAMP) / RAMP, (c.open[1] ? c.to - s : RAMP) / RAMP)) }));
  const q = (p: Pose, o: number, up: number): Vec => [p.x - p.dz * o, p.y + up, p.z + p.dx * o];
  for (let k = 1; k < rows.length; k++) {
    const { p: a, h: u } = rows[k - 1], { p: b, h: v } = rows[k];
    to.quad(q(a, lo, u), q(a, hi, u), q(b, hi, v), q(b, lo, v), COVER);
    if (side > 0) to.quad(q(a, hi, foot), q(b, hi, foot), q(b, hi, v), q(a, hi, u), COVER);
    else to.quad(q(b, lo, foot), q(a, lo, foot), q(a, lo, u), q(b, lo, v), COVER);
  }
  if (c.open[0] && first <= c.from + 1e-6) { const { p, h } = rows[0]; to.quad(q(p, lo, foot), q(p, hi, foot), q(p, hi, h), q(p, lo, h), COVER); }
  if (c.open[1] && last >= c.to - 1e-6) { const { p, h } = rows[rows.length - 1]; to.quad(q(p, hi, foot), q(p, lo, foot), q(p, lo, h), q(p, hi, h), COVER); }
}
