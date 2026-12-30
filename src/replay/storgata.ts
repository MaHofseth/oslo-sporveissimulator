/**
 * How a tram on line 19 left the rails and went into the shop at Storgata 17 on 29 October 2024, a little after 11 in the morning, to be shown as a replay. No graphics here.
 *
 * Known, from the Norwegian Safety Investigation Authority's report Bane 2025/02 (havarikommisjonen.no), which has measured it on the spot and read the tram's recorder:
 * the speeds and their times (SPEED until the wall), where the first wheels left the rails and the marks they made (MARKS), how every section lay afterwards (LAY), how wide
 * the opening in the wall was and where (GAP).
 * Guessed: how the speed fell from the wall on, between the recorder's few numbers, and how the sections turned while they came to lie as they did.
 * Nobody is shown and no cause is given: it is only about where the tram went.
 */
import type { NetworkData } from '../map';
import type { Pose } from '../sim/types';
import { SL18 } from '../vehicle/plan';

/** The corner of the house at Pløens gate, from which everything is measured: metres to the east and to the south. */
export const CORNER = { x: 1227.4, z: 546.3 } as const;
/** Along the front of the house from there, and out of it. */
export const FRONT = { ux: 0.8536, uz: -0.5209, nx: 0.5209, nz: 0.8536 } as const;
/** The middle of the opening, metres along the front, and half its width, its height, and how far in it is empty. */
export const GAP = { along: 5.6, half: 2.35, high: 4.1, deep: 8.2 } as const;
/** The nose, the four hinges and the tail as they lay afterwards. */
export const LAY: readonly (readonly [number, number])[] = [[2.85, -9.45], [5.15, -2.43], [5.22, 4.58], [7.35, 8.86], [13.5, 13.1], [20.5, 16.4]];
/** Middle of the marks of the first wheels, from where they left the rails to the wall. */
export const MARKS: readonly (readonly [number, number])[] = [[23.36, 20.6], [19.96, 16.43], [17.1, 12.04], [14.36, 8.25], [12, 5.13], [9.54, 2.65], [7.3, 0.53], [5.77, -1.71]];
/** Seconds after leaving the stop, and km/h. The nose is at the wall at WALL. */
const SPEED: readonly (readonly [number, number])[] = [[25.6, 13.5], [34.2, 26.6], [37.4, 35], [38, 37], [38.4, 35.9], [40, 31], [40.3, 17], [41, 9], [42.1, 0.6], [42.6, 0]];
export const WALL = 40, FROM = 34.4, STILL = 42.6;

const J = [0, ...SL18.pivots, SL18.length], LONG = J.slice(1).map((d, i) => d - J[i]);
/** km/h at a time. */
export function kmh(t: number): number { for (let i = 1; i < SPEED.length; i++) if (t <= SPEED[i][0]) { const [a, u] = SPEED[i - 1], [b, v] = SPEED[i]; return u + ((v - u) * Math.max(0, t - a)) / (b - a); } return 0; }
const rolled = (from: number, to: number): number => { let s = 0; const n = Math.max(1, Math.ceil((to - from) * 100)); for (let i = 0; i < n; i++) s += (kmh(from + ((i + 0.5) * (to - from)) / n) / 3.6) * ((to - from) / n); return s; };
const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (k: number) => k * k * (3 - 2 * k);

export type Point = readonly [x: number, z: number];
/** The track that line 19 comes on, from some way before the shop to some way past it, or nothing if the network has no such line there. */
export function approach(net: Pick<NetworkData, 'lines' | 'edges'>): Point[] | undefined {
  const out: Point[] = []; for (const { edge, dir } of net.lines.find((l) => l.id === '19')?.dirs[0].path ?? []) { const e = net.edges[edge], p: Point[] = []; for (let i = 0; i < e.p.length; i += 2) p.push([e.p[i], e.p[i + 1]]); if (dir < 0) p.reverse(); out.push(...p); }
  const [mx, mz] = [CORNER.x + MARKS[0][0], CORNER.z + MARKS[0][1]]; let near = -1, best = 3; out.forEach(([x, z], i) => { const d = Math.hypot(x - mx, z - mz); if (d < best) { best = d; near = i; } });
  return near < 0 ? undefined : out.slice(Math.max(0, near - 90), near + 30);
}
/** The whole of it: `at(t)` gives where each part of the tram is. */
export class Course {
  /** The way of the nose: along the rails, and then by the marks into the shop. */
  private readonly way: Point[] = []; private readonly far: number[] = [0];
  /** How far along that the wall is, and the end. */
  private readonly wall: number; private readonly last: number; private readonly slip: number;
  private readonly frames: { t: number; x: number[]; z: number[] }[] = [];

  /** `rails` is the middle of the track that the tram came on, from somewhere up the street to the points and beyond. */
  constructor(rails: readonly Point[]) {
    const own = ([e, s]: Point): Point => [CORNER.x + e, CORNER.z + s], marks = MARKS.map(own), [mx, mz] = marks[0];
    let near = 0; rails.forEach(([x, z], i) => { if (Math.hypot(x - mx, z - mz) < Math.hypot(rails[near][0] - mx, rails[near][1] - mz)) near = i; });
    this.way.push(...rails.slice(0, Math.max(1, near)), ...marks.slice(1, -1), own(blend(MARKS[MARKS.length - 1], LAY[0], 0.45)), own(LAY[0]));
    for (let i = 1; i < this.way.length; i++) this.far.push(this.far[i - 1] + Math.hypot(this.way[i][0] - this.way[i - 1][0], this.way[i][1] - this.way[i - 1][1]));
    this.last = this.far[this.far.length - 1]; let s = this.last;
    while (s > 0) { const [x, z] = this.point(s); if ((x - CORNER.x) * FRONT.nx + (z - CORNER.z) * FRONT.nz > 0) break; s -= 0.02; }
    this.wall = s; this.slip = (this.last - this.wall) / rolled(WALL, STILL);
    this.trail();
  }
  /** Metres the nose has come along its way. */
  nose(t: number): number { return t <= WALL ? this.wall - rolled(t, WALL) : this.wall + rolled(WALL, Math.min(t, STILL)) * this.slip; }
  private point(s: number): Point { let i = 1; while (i < this.far.length - 1 && this.far[i] < s) i++; return blend(this.way[i - 1], this.way[i], (s - this.far[i - 1]) / (this.far[i] - this.far[i - 1] || 1)); }

  /** Each section is pulled by the one before, and from the wall on they turn the way they came to lie. */
  private trail(): void {
    let yaws: number[] | undefined; const end = LONG.map((_, i) => Math.atan2(LAY[i + 1][0] - LAY[i][0], LAY[i + 1][1] - LAY[i][1]));
    for (let t = FROM; t < STILL + 1e-6; t += 1 / 60) {
      const s = this.nose(t), k = t < WALL ? 0 : ease(Math.min(1, (this.nose(t) - this.wall) / (this.last - this.wall))); let [x, z] = this.point(s);
      if (!yaws) { let d = s; yaws = LONG.map((l) => { const a = this.point(d), b = this.point((d -= l)); return Math.atan2(b[0] - a[0], b[1] - a[1]); }); }
      const xs = [x], zs = [z], was = this.frames[this.frames.length - 1];
      yaws = yaws.map((yaw, i) => {
        const to: number = was ? Math.atan2(was.x[i + 1] - x, was.z[i + 1] - z) : yaw, a = to + turned(end[i] - to) * (k >= 1 ? 1 : was ? Math.min(1, (k - this.turnedBy(was.t)) / Math.max(1e-6, 1 - this.turnedBy(was.t))) : 0);
        x += Math.sin(a) * LONG[i]; z += Math.cos(a) * LONG[i]; xs.push(x); zs.push(z); return a;
      });
      this.frames.push({ t, x: xs, z: zs });
    }
  }
  private turnedBy(t: number): number { return t < WALL ? 0 : ease(Math.min(1, (this.nose(t) - this.wall) / (this.last - this.wall))); }

  /** Where the tram is, by metres behind its nose, as for a tram off its rails. `high` is how high the street is there. */
  pose(t: number, back: number, high: (x: number, z: number) => number): Pose {
    const f = Math.max(0, Math.min(this.frames.length - 1, (t - FROM) * 60)), a = this.frames[Math.floor(f)], b = this.frames[Math.ceil(f)], u = f - Math.floor(f);
    let i = 0; while (i < LONG.length - 1 && back > J[i + 1]) i++;
    const on = (k: number): Point => [a.x[k] + (b.x[k] - a.x[k]) * u, a.z[k] + (b.z[k] - a.z[k]) * u], p = on(i), q = on(i + 1), dx = p[0] - q[0], dz = p[1] - q[1], l = Math.hypot(dx, dz) || 1, g = (back - J[i]) / LONG[i];
    const hp = high(...p), hq = high(...q); return { x: p[0] - dx * g, y: hp + (hq - hp) * g, z: p[1] - dz * g, dx: dx / l, dz: dz / l };
  }
}
const blend = (a: Point, b: Point, k: number): Point => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
