/**
 * Road bridges, and streets that run at heights of their own. The map gives streets as flat lines only, so wherever roads cross
 * over each other or over the tram they are written down as a `DeckPlan`: a line with heights and widths. The models are made
 * from it (decks/model.ts), and whatever drives or walks asks here how high the road is. No graphics.
 */
import { PATH as BUSPATH } from './areas/busterminal/plan';
import type { Walls } from '../car/walls';
import type { NetworkData } from '../map';
import { JOINS } from './decks/joins';
import { PLANS as AKERSELVA } from './areas/akerselva/plan';
import { FORSKNINGSPARKEN } from './areas/forskningsparken/plan';
import { GAUSTAD } from './areas/gaustad/plan';
import { MAJORSTUEN } from './areas/majorstuen/plan';
import { OSLOS } from './areas/oslos/plan';
import { ROA } from './areas/roa/plan';
import { SAETER } from './areas/saeter/plan';
import { SINSEN } from './areas/sinsen/plan';
import { SKOYEN } from './areas/skoyen/plan';
import { STORO } from './areas/storo/plan';
import { MOUTH } from './structures/mouth/plan';
import { TOWN } from './structures/town/plan';
import { STRUCTURES as WEST } from './structures/west/plan';
import { ROAD_DECKS as METRO } from './metro/bridges/roads';
import { STAIRS } from './metro/bridges/stairs';

export type Spot3 = readonly [x: number, z: number, y: number];
/** `guard` crash barrier of steel, `bars` a railing for people, `wall` a parapet of concrete, `screen` a noise wall on a low parapet. */
export type Rail = 'guard' | 'bars' | 'wall' | 'screen' | 'none';
export interface Pier {
  /** Metres along the deck, and how far to the right of its line each column stands. */
  s: number; at: readonly number[];
  /** Radius of round columns, or [across, along] of square ones and walls. */
  size: number | readonly [number, number];
  /** Height of a crosshead on top of them. */
  head?: number;
}
export interface DeckPlan {
  name: string;
  /** The middle of the road and the height of its surface. Corners are rounded off. */
  line: readonly Spot3[];
  /** Metres from the line out to the edges, left and right as seen along the line: one pair, or [along, left, right] at several places. */
  half: readonly [number, number] | readonly (readonly [number, number, number])[];
  /** Where it is a bridge, metres along from and to. The rest lies on the ground and has no underside. All of it if left out, nothing if null. */
  span?: readonly [number, number] | null;
  /** Stretches off the span where it stands on walls that go straight down to the ground, as ramps do. */
  solid?: readonly (readonly [number, number])[];
  /** From the road down to the underside (1.2). */
  thick?: number;
  /** Width of the edge beams, outside `half` (0.45). */
  beam?: number;
  rails?: readonly [left: Rail, right: Rail];
  /** White lines: metres to the right of the line, dashed if so many metres on and off, from and to if not all along, and width. */
  marks?: readonly { at: number; dash?: readonly [on: number, off: number]; from?: number; to?: number; w?: number }[];
  /** Raised pavements: each from so many metres to the right of the line out to that edge (to the left if negative), and from and to if not all along. Those of a side that nearly meet are one. */
  curbs?: readonly (readonly [at: number, from?: number, to?: number])[];
  piers?: readonly Pier[];
  /** End walls under the two ends of the bridge, down to the ground (both). */
  abut?: readonly [boolean, boolean];
  /** Lamp posts: metres along, and to the right of the line. */
  lamps?: readonly (readonly [s: number, side: number])[];
  /** For people, not for cars. */
  foot?: boolean;
  /** Stairs: steps wherever it is steep. */
  stepped?: boolean;
  /** Stretches without a railing where another deck comes in at the side: 0 left or 1 right, metres along from and to. */
  openings?: readonly (readonly [side: 0 | 1, from: number, to: number])[];
  /** A railing across its start and its end. */
  shut?: readonly [boolean, boolean];
  /** A road with paths of the map on it as well: these are not painted on the ground below either. */
  walk?: boolean;
  /** One of a knot of roads that run into each other, as at a roundabout: its railings stop where another of them carries on beside it. */
  knot?: boolean;
  /** Colour of a railing of bars, 0 to 255 each, if it is not of plain steel. */
  tint?: readonly [number, number, number];
  /** A closed line, round a roundabout, has an island of grass in it, rising so many metres from its kerb to the middle. */
  island?: number;
}
/** A cross-section: the middle of the road, the direction of the line, and the width to either side. */
export interface Station { s: number; x: number; y: number; z: number; dx: number; dz: number; l: number; r: number }
export interface Found { /** Metres along. */ s: number; /** To the right of the line. */ side: number; y: number; dx: number; dz: number }

const STEP = 3; // metres between stations
const EIGHT = 8; // and how many of them share a box in `find`
/** Height of the kerb along the edges, as decks/model.ts draws it. */
export const KERB = 0.14;
/** Height of a raised pavement over the road beside it, as of those along the streets; how far it takes to come down at an end that is not the deck's; and the narrowest there is. */
const PAVED = 0.12, EASE = 1.5, NARROW = 0.5;
/** Pieces of pavement on the same side no further apart than this are one, which shifts from the one to the other in between, over at least so many metres for each across. */
const JOIN = 5, SHIFT = 5;
/** How much above or below its surface something still counts as being on a deck. */
export const REACH = 1.3;
/** Roads that overlap closer together than this are one surface, of which the upper is seen. */
const SEAM = 0.6, /** And one for people that lies so near a road bridge's pavement is one with it. */ SAME = 0.2;

export class Deck {
  readonly stations: Station[] = [];
  readonly length: number;
  readonly thick: number; readonly beam: number;
  readonly box: readonly [number, number, number, number];
  /** Whether its line comes back to where it began, as around a roundabout: then it has no ends. */
  readonly closed: boolean;
  /** Stretches of each side, left and right, without a railing, in metres along: where another road carries on beside it. See `meet`. */
  readonly gaps: [number, number][][] = [[], []];
  /** The island inside a closed line: the outer edge of its kerb all round, level with the top of the kerb, and the middle. */
  readonly isle?: { rim: Spot3[]; middle: Spot3 };
  /** Its raised pavements: the side, and its kerb as [metres along, metres to the right of the line] from one end to the other. */
  readonly curbs: readonly { side: 0 | 1; at: readonly (readonly [s: number, side: number])[] }[];
  /** Metres from each station to the next, for `find`, which is asked hundreds of thousands of times. */
  private readonly steps: Float64Array;
  /** Boxes round every EIGHT of those, and how far off a place on it can be from the line: most of a long line is ruled out by them. */
  private readonly parts: Float64Array; private readonly far: number;

  constructor(readonly plan: DeckPlan) {
    for (const [side, a, b] of [...(plan.openings ?? []), ...(JOINS[`${Math.round(plan.line[0][0])},${Math.round(plan.line[0][1])}`] ?? [])]) this.gaps[side].push([a, b]);
    this.thick = plan.thick ?? 1.2; this.beam = plan.beam ?? 0.45;
    const p = plan.line, n = p.length, along = [0], between = (a: Spot3, b: Spot3): number => Math.hypot(b[0] - a[0], b[1] - a[1]);
    const closed = this.closed = n > 3 && p[0][0] === p[n - 1][0] && p[0][1] === p[n - 1][1] && p[0][2] === p[n - 1][2];
    // A curve through the points, so that the map's corners are rounded off. Round a closed line it goes on past the seam.
    const at = (i: number, t: number): [number, number, number] => {
      const a = closed && i === 0 ? p[n - 2] : p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = closed && i + 2 > n - 1 ? p[i + 2 - (n - 1)] : p[Math.min(n - 1, i + 2)], l = between(b, c), ka = l / (l + between(a, b) || 1), kd = l / (l + between(c, d) || 1), t2 = t * t, t3 = t2 * t;
      const one = (k: 0 | 1 | 2): number => (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * (c[k] - a[k]) * ka + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * (d[k] - b[k]) * kd;
      return [one(0), one(1), one(2)];
    };
    const fine: Spot3[] = [p[0]];
    for (let i = 0; i + 1 < n; i++) { const m = Math.max(1, Math.ceil(between(p[i], p[i + 1]))); for (let k = 1; k <= m; k++) { const q = at(i, k / m); along.push(along[along.length - 1] + between(fine[fine.length - 1], q)); fine.push(q); } }
    this.length = along[along.length - 1];
    const count = Math.max(1, Math.round(this.length / STEP)), cuts = new Set(Array.from({ length: count + 1 }, (_, i) => (this.length * i) / count));
    for (const s of plan.span ?? []) if (s > 0.5 && s < this.length - 0.5) { for (const q of [...cuts]) if (Math.abs(q - s) < STEP / 2 && q > 0 && q < this.length) cuts.delete(q); cuts.add(s); }
    let k = 0;
    for (const s of [...cuts].sort((a, b) => a - b)) {
      while (k + 2 < fine.length && along[k + 1] < s) k++;
      const last = fine.length - 1, u = Math.max(0, Math.min(1, (s - along[k]) / (along[k + 1] - along[k] || 1))), a = fine[k], b = fine[k + 1], c = closed && k < 1 ? fine[last - 1 + k] : fine[Math.max(0, k - 1)], d = closed && k + 2 > last ? fine[k + 2 - last] : fine[Math.min(last, k + 2)], l = between(c, d) || 1, [left, right] = this.half(s);
      this.stations.push({ s, x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, y: a[2] + (b[2] - a[2]) * u, dx: (d[0] - c[0]) / l, dz: (d[1] - c[1]) / l, l: left, r: right });
    }
    this.steps = Float64Array.from({ length: Math.max(0, this.stations.length - 1) }, (_, i) => Math.hypot(this.stations[i + 1].x - this.stations[i].x, this.stations[i + 1].z - this.stations[i].z));
    const xs = this.stations.map((q) => q.x), zs = this.stations.map((q) => q.z), w = Math.max(...this.stations.map((q) => Math.max(q.l, q.r))) + this.beam + 1;
    this.box = [Math.min(...xs) - w, Math.min(...zs) - w, Math.max(...xs) + w, Math.max(...zs) + w];
    this.far = xs.some((x, i) => i > 0 && i + 1 < xs.length && (x - xs[i - 1]) * (xs[i + 1] - x) + (zs[i] - zs[i - 1]) * (zs[i + 1] - zs[i]) < 0.51 * this.steps[i - 1] * this.steps[i]) ? Infinity : 2 * (w - this.beam - 1); // twice its width, but no end to it where it turns by more than 60 degrees
    this.parts = new Float64Array(Math.ceil(this.steps.length / EIGHT) * 4);
    for (let i = 0; i < this.parts.length; i += 4) { const m = i / 4 * EIGHT, X = xs.slice(m, m + EIGHT + 1), Z = zs.slice(m, m + EIGHT + 1); this.parts.set([Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)], i); }
    this.curbs = ([0, 1] as const).flatMap((side) => {
      const runs: [number, number][][] = [];
      for (const [at, a = 0, b = this.length] of (plan.curbs ?? []).filter((c) => (c[0] < 0) === (side === 0)).sort((p, q) => (p[1] ?? 0) - (q[1] ?? 0))) {
        const last = runs[runs.length - 1], from = a < JOIN ? 0 : a, to = Math.min(this.length, b > this.length - JOIN ? this.length : b);
        if (last && from - last[last.length - 1][0] < JOIN) {
          const end = last[last.length - 1], more = Math.max(0, (Math.abs(at - end[1]) * SHIFT - (from - end[0])) / 2), a = Math.min(from + more, to), b = Math.max(end[0] - more, last[last.length - 2][0]);
          end[0] = b; last.push([a, at], [to, at]);
        } else runs.push([[from, at], [to, at]]);
      }
      return runs.map((at) => ({ side, at }));
    });
    if (closed && plan.island !== undefined) {
      const rim = this.stations.map((q): Spot3 => { const [x, y, z] = out(q, -q.l - this.beam, KERB); return [x, z, y]; }), m = (k: 0 | 1 | 2): number => rim.reduce((t, p) => t + p[k], 0) / rim.length;
      this.isle = { rim, middle: [m(0), m(1), m(2) + plan.island] };
    }
  }

  /** Width left and right of the line at a place along it. */
  half(s: number): [number, number] {
    const h = this.plan.half;
    if (typeof h[0] === 'number') return [h[0], h[1] as number];
    const list = h as readonly (readonly [number, number, number])[], i = Math.max(0, list.findIndex((_, k) => s < (list[k + 1]?.[0] ?? Infinity))), a = list[i], b = list[i + 1];
    if (!b) return [a[1], a[2]];
    const t = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0] || 1)));
    return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  at(s: number): Station {
    const l = this.stations; let f = 0; // the first that is not before it
    for (let end = l.length; f < end;) { const mid = (f + end) >> 1; if (l[mid].s >= s) end = mid; else f = mid + 1; }
    const i = Math.max(1, Math.min(l.length - 1, f)), a = l[i - 1], b = l[i], t = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s || 1))), m = (p: number, q: number): number => p + (q - p) * t;
    const dx = m(a.dx, b.dx), dz = m(a.dz, b.dz), d = Math.hypot(dx, dz) || 1;
    return { s, x: m(a.x, b.x), y: m(a.y, b.y), z: m(a.z, b.z), dx: dx / d, dz: dz / d, l: m(a.l, b.l), r: m(a.r, b.r) };
  }
  /** Where the kerb of a pavement stands at a place along it, and how high the pavement is there. */
  kerb(c: Deck['curbs'][number], s: number): { at: number; up: number } | undefined {
    const l = c.at, n = l.length - 1, [a] = l[0], [b] = l[n]; if (s < a || s > b) return undefined;
    let k = 1; while (k < n && l[k][0] < s) k++;
    const [p, x] = l[k - 1], [q, y] = l[k], t = q > p ? (s - p) / (q - p) : 1;
    return { at: x + (y - x) * t, up: PAVED * Math.min(1, a > 0 ? (s - a) / EASE : 1, b < this.length ? (b - s) / EASE : 1) };
  }
  /** How much higher than the road it is at a place on it: on a raised pavement, unless another road carries on beside that. Where only people come in from the side (`openings`: stairs, a path) it goes on past them. */
  raised(s: number, side: number): number {
    for (const c of this.curbs) {
      if ((side < 0) !== (c.side === 0)) continue;
      const k = this.kerb(c, s); if (k && Math.abs(side) >= Math.abs(k.at) && (!this.gaps[c.side].some(([a, b]) => s > a && s < b) || this.plan.openings?.some(([on, a, b]) => on === c.side && s > a && s < b))) { const h = this.half(s)[c.side]; return h - Math.abs(k.at) < NARROW ? 0 : k.up; }
    }
    return 0;
  }
  /** Whether it is a bridge there. */
  open(s: number): boolean { const { span } = this.plan; return span === undefined || (span !== null && s >= span[0] - 0.01 && s <= span[1] + 0.01); }

  /**
   * The top of its island at a place, if there is one there, and its underside, which meets the foot of the edge beam all round. It is drawn
   * as triangles from the middle to its rim, and this is the same.
   */
  island(x: number, z: number): { top: number; under: number } | undefined {
    if (!this.isle) return undefined;
    const { rim, middle: c } = this.isle;
    for (let i = 1; i < rim.length; i++) {
      const a = rim[i - 1], b = rim[i], d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (!d) continue;
      const u = ((x - a[0]) * (c[1] - a[1]) - (z - a[1]) * (c[0] - a[0])) / d, v = ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / d;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      const k = (p: Spot3, up: number): number => p[2] + up, low = -KERB - Math.min(0.5, this.thick), rise = c[2] - (this.plan.island ?? 0);
      return { top: k(a, 0) * (1 - u - v) + k(b, 0) * u + c[2] * v, under: k(a, low) * (1 - u - v) + k(b, low) * u + (rise + low) * v };
    }
    return undefined;
  }

  /** The top of what is drawn at a place: the road, and in a knot of roads also the kerb of an edge beam beside it, for whoever is up on the road at y, or the island in the middle. */
  surface(x: number, z: number, y = Infinity): number | undefined {
    const f = this.find(x, z);
    if (f) return this.curbs.length ? f.y + this.raised(f.s, f.side) : f.y;
    if (!this.plan.knot) return undefined;
    const k = this.find(x, z, this.beam), side = k && (k.side < 0 ? 0 : 1);
    if (k && (this.closed || (k.s > 0.01 && k.s < this.length - 0.01)) && !this.gaps[side!].some(([a, b]) => k.s > a && k.s < b)) return k.y - y < SEAM / 2 ? k.y + KERB : undefined;
    return this.island(x, z)?.top;
  }

  /** Where a place lies on it, if it is between the edges or at most `more` metres outside them. */
  find(x: number, z: number, more = 0): Found | undefined {
    const b = this.box;
    if (x < b[0] || z < b[1] || x > b[2] || z > b[3]) return undefined;
    let best: Found | undefined, near = this.far + 2 * more + 0.2, wide = 0, beyond = 0, most = near * near;
    const { stations, steps, parts } = this;
    for (let i = 1; i < stations.length; i++) {
      if (i % EIGHT === 1) { const m = (i - 1) / EIGHT * 4, ax = Math.max(parts[m] - x, 0, x - parts[m + 2]), az = Math.max(parts[m + 1] - z, 0, z - parts[m + 3]); if (ax * ax + az * az > most) { i += EIGHT - 1; continue; } }
      const p = stations[i - 1], q = stations[i], ux = q.x - p.x, uz = q.z - p.z, l = steps[i - 1], raw = ((x - p.x) * ux + (z - p.z) * uz) / (l * l), t = raw > 0 ? (raw < 1 ? raw : 1) : raw <= 0 ? 0 : raw, ox = x - p.x - ux * t, oz = z - p.z - uz * t;
      if (ox * ox + oz * oz > most) continue; // surely further off: spares the slow Math.hypot
      const d = Math.hypot(ox, oz);
      if (d >= near) continue;
      most = d * d * (1 + 1e-9);
      const side = ((z - p.z) * ux - (x - p.x) * uz) / l;
      near = d; wide = side < 0 ? p.l + (q.l - p.l) * t : p.r + (q.r - p.r) * t;
      beyond = !this.closed && ((i === 1 && raw < 0) || (i === this.stations.length - 1 && raw > 1)) ? Math.abs(raw - t) * l : 0; // past an end
      best = { s: p.s + (q.s - p.s) * t, side, y: p.y + (q.y - p.y) * t, dx: ux / l, dz: uz / l };
    }
    return best && Math.abs(best.side) <= wide + more && beyond <= Math.max(0.05, more) ? best : undefined;
  }

  /** The cross-sections from `from` to `till`, in runs that stop at the gaps in the railing of a side (0 left, 1 right) if one is given. */
  runs(side?: 0 | 1, from = 0, till = this.length): Station[][] {
    const out: Station[][] = [], gaps = side === undefined ? [] : [...this.gaps[side]].sort((p, q) => p[0] - q[0]);
    let a = from;
    for (const [g0, g1] of [...gaps, [till, till]]) {
      const b = Math.min(till, g0);
      if (b - a > 0.3) out.push([this.at(a), ...this.stations.filter((q) => q.s > a + 0.05 && q.s < b - 0.05), this.at(b)]);
      a = Math.max(a, g1);
      if (a >= till) break;
    }
    return out;
  }

  /**
   * Leaves the railing out along the stretches of its sides where another road carries on beside it at about the same height: where two
   * decks meet, as the roads into a roundabout do, there is no railing between them. `near` gives the decks around a place.
   */
  meet(near: (x: number, z: number) => readonly Deck[]): void {
    if (!this.plan.knot) return;
    for (const side of [0, 1] as const) {
      let from: number | undefined;
      for (let s = 0; s <= this.length + 0.25; s += 0.5) {
        const q = this.at(Math.min(s, this.length)), [x, , z] = out(q, side ? q.r + 0.3 : -q.l - 0.3);
        const on = near(x, z).some((d) => d !== this && d.plan.knot && Math.abs((d.find(x, z)?.y ?? Infinity) - q.y) < SEAM);
        if (on && from === undefined) from = Math.max(0, s - 0.25);
        else if (!on && from !== undefined) { this.gaps[side].push([from, s - 0.25]); from = undefined; }
      }
      if (from !== undefined) this.gaps[side].push([from, this.length]);
      short(this.gaps[side]);
    }
  }

  /** Parapets and columns, for the van, the walker and the loose tram to bump into. Those along its sides are owned by `railing`, as they give way to a tram. */
  walls(to: Walls, owner: unknown, ground: (x: number, z: number) => number, railing = owner): void {
    const rails = this.plan.rails ?? ['guard', 'guard'], l = this.stations;
    for (const w of this.plan.solid ?? []) for (let i = 1; i < l.length; i++) if (l[i].s > w[0] + 0.01 && l[i].s <= w[1] + 0.01) for (const side of [0, 1]) {
      const [ax, , az] = out(l[i - 1], side ? l[i - 1].r : -l[i - 1].l), [bx, , bz] = out(l[i], side ? l[i].r : -l[i].l);
      to.add(owner, ax, az, bx, bz, ground(ax, az) - 1, l[i].y - 0.7);
    }
    for (const side of [0, 1] as const) if (rails[side] !== 'none') for (const run of this.runs(side)) for (let i = 1; i < run.length; i++) {
      const [ax, , az] = out(run[i - 1], side ? run[i - 1].r : -run[i - 1].l), [bx, , bz] = out(run[i], side ? run[i].r : -run[i].l);
      to.add(railing, ax, az, bx, bz, Math.min(run[i - 1].y, run[i].y) - 0.6, Math.max(run[i - 1].y, run[i].y) + 1.1);
    }
    for (const k of [0, 1] as const) if (this.plan.shut?.[k]) { const q = l[k ? l.length - 1 : 0], [ax, , az] = out(q, -q.l), [bx, , bz] = out(q, q.r); to.add(owner, ax, az, bx, bz, q.y - 0.6, q.y + 1.1); }
    for (const p of this.plan.piers ?? []) {
      const q = this.at(p.s), [w, d] = typeof p.size === 'number' ? [p.size * 2, p.size * 2] : p.size;
      for (const o of p.at) {
        const c = (f: number, g: number): [number, number] => { const [x, , z] = out(q, o + (f * w) / 2); return [x + (q.dx * g * d) / 2, z + (q.dz * g * d) / 2]; }, [x, , z] = out(q, o), low = ground(x, z) - 1;
        for (const [a, b, e, f] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) to.add(owner, ...c(a, b), ...c(e, f), low, q.y - this.thick);
      }
    }
  }
}
/** A railing shorter than a car is no railing: gaps that are nearer than that to each other are one. */
function short(g: [number, number][]): void { g.sort((a, b) => a[0] - b[0]); for (let i = g.length - 1; i > 0; i--) if (g[i][0] - g[i - 1][1] < 2) { g[i - 1][1] = Math.max(g[i - 1][1], g[i][1]); g.splice(i, 1); } }
/** A point `side` metres to the right of a station and `up` above its road. */
export const out = (q: Station, side: number, up = 0): readonly [number, number, number] => [q.x - q.dz * side, q.y + up, q.z + q.dx * side];

// ---------- where they are ----------
/** Every deck in town. Each part of town writes its own in a plan.ts without graphics, and adds it here. */
const PLANS: readonly (readonly DeckPlan[])[] = [SINSEN, [BUSPATH], GAUSTAD, OSLOS, STORO, MAJORSTUEN, FORSKNINGSPARKEN, ROA, SAETER, SKOYEN, AKERSELVA, MOUTH, WEST, TOWN, METRO, STAIRS];
const CELL = 20, grid = new Map<string, Deck[]>(), cell = (x: number, z: number): string => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
export const DECKS: readonly Deck[] = PLANS.flat().map((p) => {
  const d = new Deck(p), seen = new Set<string>();
  for (const q of d.stations) for (let o = -q.l - 4; o < q.r + 12; o += 8) { const [x, , z] = out(q, Math.min(o, q.r + 4)); for (const a of [-4, 4]) for (const b of [-4, 4]) seen.add(cell(x + a, z + b)); }
  if (d.isle) for (let x = d.box[0]; x < d.box[2] + CELL; x += CELL) for (let z = d.box[1]; z < d.box[3] + CELL; z += CELL) seen.add(cell(x, z));
  for (const k of seen) { const l = grid.get(k); if (l) l.push(d); else grid.set(k, [d]); }
  return d;
});
/** Those of the stairs at Bekkestua (metro/bridges/stairs.ts), and their floor for whoever walks onto them from a platform: a floor in the sense of car/walker.ts. */
export const STAIR_DECKS: readonly Deck[] = DECKS.filter((d) => STAIRS.includes(d.plan));
export function stairFloor(x: number, z: number): number | undefined {
  let y: number | undefined;
  for (const d of STAIR_DECKS) { const f = d.find(x, z); if (f && (y === undefined || f.y > y)) y = f.y; }
  return y;
}
/** On the map with the old tracks: leaves the railings of the bridges out where an old track runs through them, and the path from Galleri Oslo, which is not there. */
export function openForTracks(edges: NetworkData['edges']): void {
  for (const [k, l] of grid) if (l.some((d) => d.plan === BUSPATH)) grid.set(k, l.filter((d) => d.plan !== BUSPATH));
  const cut = new Map<[number, number][], number[]>();
  for (const e of edges) if (e.old && !e.tunnel) for (let k = 1; k < e.y.length; k++) for (const t of [0, 0.5]) {
    const x = e.p[k * 2 - 2] * (1 - t) + e.p[k * 2] * t, z = e.p[k * 2 - 1] * (1 - t) + e.p[k * 2 + 1] * t;
    const l = Math.hypot(e.p[k * 2] - e.p[k * 2 - 2], e.p[k * 2 + 1] - e.p[k * 2 - 1]) || 1, nx = -(e.p[k * 2 + 1] - e.p[k * 2 - 1]) / l, nz = (e.p[k * 2] - e.p[k * 2 - 2]) / l;
    for (const o of [0, -HALF_TRAM, HALF_TRAM]) for (const d of here(x + nx * o, z + nz * o)) { // the middle of the track, and both sides of a tram where a railing crosses it
      const q = d.find(x + nx * o, z + nz * o, HALF_TRAM); if (!q || Math.abs(q.y - e.y[k]) > SEAM) continue;
      const a = d.at(q.s); for (const side of [0, 1] as const) if (Math.abs(q.side - (side ? a.r : -a.l)) < (o ? 0.8 : HALF_TRAM)) cut.get(d.gaps[side])?.push(q.s) ?? cut.set(d.gaps[side], [q.s]);
      // Where today's road lies over the old rails it comes down to them.
      if (Math.abs(q.side) < (q.side < 0 ? a.l : a.r) + 0.1 && q.y > e.y[k] + 0.05) for (const p of d.stations) if (Math.abs(p.s - q.s) < STEP) p.y = Math.min(p.y, e.y[k]);
    }
  }
  for (const [gaps, at] of cut) {
    for (const s of at.sort((p, q) => p - q)) { const last = gaps[gaps.length - 1]; if (last && s - 1 <= last[1] && s > last[0]) last[1] = Math.max(last[1], s + 1); else gaps.push([s - 1, s + 1]); }
    short(gaps);
  }
}
/** Metres from the middle of a track that a railing has to keep. */
const HALF_TRAM = 1.6;
const NONE: readonly Deck[] = [], here = (x: number, z: number): readonly Deck[] => grid.get(cell(x, z)) ?? NONE;
for (const d of DECKS) d.meet(here);

/**
 * Height of the road under something now at height y: the nearest deck within `REACH`. Nothing if it is on the ground, under or beside the
 * bridges. Where two roads of a knot lie over each other at about the same height, as where one runs into a roundabout, the upper one is what is seen.
 */
export function deckHeight(x: number, z: number, y: number): number | undefined {
  let best: number | undefined, off = REACH;
  const all = here(x, z).flatMap((d) => { const h = d.surface(x, z, y); return h === undefined ? [] : [{ h, knot: d.plan.knot }]; });
  for (const { h } of all) if (Math.abs(h - y) < off) { off = Math.abs(h - y); best = h; }
  const knot = all.find((a) => a.h === best)?.knot;
  if (knot) for (const { h, knot } of all) if (knot && h > best! && h - best! < SEAM) best = h;
  return best;
}
/** The highest road of a bridge here that is no higher than y: what something lands on. */
export function deckBelow(x: number, z: number, y: number): number | undefined { let best: number | undefined; for (const d of here(x, z)) { const h = d.surface(x, z, y); if (h !== undefined && h <= y && (best === undefined || h > best)) best = h; } return best; }
/** How nearly a street runs a bridge's way at a place, as a cosine. Where one begins on its middle line in a bend, the way it bends to counts as well. */
const along = (d: Deck, f: { s: number; side: number; dx: number; dz: number }, ux: number, uz: number): number => { const c = Math.abs(f.dx * ux + f.dz * uz); return c > 0.85 || c < 0.75 || Math.abs(f.side) > 0.3 ? c : ([-0.5, 0.5].some((e) => { const q = d.at(f.s + e); return Math.abs(q.dx * ux + q.dz * uz) > 0.95; }) ? 1 : c); };
/** Height of the street that runs along (dx, dz) through a place, for putting cars on it: of bridges that cross there, the right one. */
export function streetHeight(x: number, z: number, dx: number, dz: number, /** How nearly it must run the deck's way, as a cosine. */ least = 0.85): number | undefined { return bearing(x, z, dx, dz, least)?.f.y; }
/** That bridge, and where the place lies on it. */
function bearing(x: number, z: number, dx: number, dz: number, least: number): { d: Deck; f: Found } | undefined {
  let best: { d: Deck; f: Found } | undefined, off = Infinity; const l = Math.hypot(dx, dz) || 1;
  for (const d of here(x, z)) { if (d.plan.foot) continue; const f = d.find(x, z); if (f && along(d, f, dx / l, dz / l) > least && Math.abs(f.side) < off) { off = Math.abs(f.side); best = { d, f }; } }
  return best;
}
/** How far that street is from the outer edges of the bridge it runs over: to the right of its way, and to the left. A bridge is often wider than the map's street. */
export function verges(x: number, z: number, dx: number, dz: number): readonly [right: number, left: number] | undefined {
  const on = bearing(x, z, dx, dz, 0.85); if (!on) return undefined;
  const [l, r] = on.d.half(on.f.s), right = r + on.d.beam - on.f.side, left = l + on.d.beam + on.f.side; return dx * on.f.dx + dz * on.f.dz < 0 ? [left, right] : [right, left];
}
/** The lowest underside above y, for cameras, masts, the wire, and whoever might hit the roof. */
export function ceiling(x: number, z: number, y: number): number | undefined {
  let best: number | undefined;
  for (const d of here(x, z)) {
    const f = d.find(x, z, d.beam), under = f ? (d.open(f.s) ? f.y - d.thick : undefined) : d.island(x, z)?.under;
    if (under !== undefined && under > y && (best === undefined || under < best)) best = under;
  }
  return best;
}
/** Whether a place lies on or under one of these, or so many metres beside it: grass and trees there would come up through its road. */
export function decked(x: number, z: number, by: number): boolean { return here(x, z).some((d) => !!d.find(x, z, d.beam + by)); }
/** Whether the road of a bridge lies at a place at about the height `y` of the land, so that what is laid on the land there would lie on that road. Not right at its ends, where a pavement on the land goes up to it. */
export function roadOn(x: number, z: number, y: number): boolean { return here(x, z).some((d) => { const f = d.plan.foot ? undefined : d.find(x, z); return !!f && Math.abs(f.y - y) < SEAM && (d.closed || (f.s > 0.3 && f.s < d.length - 0.3)); }); }
/** How high a road bridge lies at a place where one for people lies on it at about the same height `y`, as a cycleway over its pavement: that one is not to be seen there. */
export function footing(x: number, z: number, y: number): number | undefined { let best: number | undefined; for (const d of here(x, z)) { const h = d.plan.foot ? undefined : d.surface(x, z, y); if (h !== undefined && Math.abs(h - y) < SAME && (best === undefined || h > best)) best = h; } return best; }
/** Whether a piece of street on the map runs along one of these, and so is not to be painted on the ground. */
export function carried(ax: number, az: number, bx: number, bz: number, foot = false): boolean {
  const l = Math.hypot(bx - ax, bz - az) || 1;
  return [0.02, 0.5, 0.98].every((t) => { const x = ax + (bx - ax) * t, z = az + (bz - az) * t; return here(x, z).some((d) => { const f = !!d.plan.foot === foot || (foot && d.plan.walk) ? d.find(x, z, 0.3) : undefined; return !!f && Math.abs(f.dx * (bx - ax) + f.dz * (bz - az)) / l > 0.85; }); });
}
/** The parts of a street on the map (x, z pairs) that lie on the ground; `foot` for a path. */
export function grounded(p: number[], foot = false): number[][] {
  let near = false;
  for (let i = 2; i < p.length && !near; i += 2) { const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]), n = Math.ceil(l / CELL) || 1; for (let k = 0; k <= n && !near; k++) near = here(p[i - 2] + ((p[i] - p[i - 2]) * k) / n, p[i - 1] + ((p[i + 1] - p[i - 1]) * k) / n).length > 0; }
  if (!near) return [p];
  const out: number[][] = []; let run: number[] | undefined;
  for (let i = 2; i < p.length; i += 2) {
    const ax = p[i - 2], az = p[i - 1], ux = p[i] - ax, uz = p[i + 1] - az, n = Math.max(1, Math.ceil(Math.hypot(ux, uz) / 2));
    for (let k = 0; k < n; k++) {
      const a = [ax + (ux * k) / n, az + (uz * k) / n], b = [ax + (ux * (k + 1)) / n, az + (uz * (k + 1)) / n];
      if (carried(a[0], a[1], b[0], b[1], foot)) { run = undefined; continue; }
      if (run) run.push(b[0], b[1]); else out.push(run = [...a, ...b]);
    }
  }
  return out;
}
