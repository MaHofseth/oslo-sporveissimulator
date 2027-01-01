/**
 * The ground where the car roads lie at their own heights (bed.ts). The map's 10 m grid is drawn as it is, its corners where the roads put
 * them, but for the squares where its two triangles would miss the roads by more than TOL (LOOSE down their banks): those are cut into flat
 * pieces, first along the lines where the land bends (the edges of a road's shoulders and the foot of a high bank, Bed.creases) and then
 * across, until none misses by more. The points on an edge of the grid are the same for the squares on either side, and any point a cut makes
 * on an edge another piece has goes into that piece too, so no crack opens. No graphics: the worker that makes the ground uses it.
 */
import { FINE_STEP } from '../cuts/site';
import { aslant, placeAt, roadbed } from '../land';
import { CLEAR, bedAt, type Bed } from './bed';

/** Metres a road must cut or fill the land by before the edges of its shoulders are lines to cut the ground along. */
export const LEAST = 0.04;
const E = 1e-7;
/** Metres within which points where lines cross the grid count as one, and below which a cut would leave a sliver. */
const NEAR = 0.05;
/** Metres the roads may move the land at a corner of the grid and still count as leaving it be. */
const STILL = 0.005;
/** Metres one corner of a square may lie off the plane of the other three before a square by a track or a road keeps the grid's own fold: its middle would be drawn half as much off. */
const FOLD = 0.1;
/** Metres the ground drawn may be off the roads' heights before a square or a piece of one is cut further. */
export const TOL = 0.04;
/** The same off the roads and their shoulders, down their banks. */
export const LOOSE = 0.25;
/** The same down there where a small street runs, one without heights of its own: wheels are on the land itself, and nothing of it may stand up in the street. */
export const WAY = 0.08;
/** How many times an edge of the grid is halved, at most, to follow the roads. */
const DEPTH = 3;
/** How many times a piece of a square may be cut, how many times at most while it is still far off (GROSS, BANKED), and every how many metres it is looked at. */
const CUTS = 6, MOST = 14, LOOK = 10 / 3;
/**
 * A piece still so many metres further off than it may be is cut on: on a road or a lane, where its bank would else lie on the asphalt in splinters, as between
 * the legs of a hairpin bend, and down the bank itself, or where a wall holds a road up behind a platform (stops/shelf.ts).
 */
const GROSS = 0.06, BANKED = 0.25;
/** Metres between the lowest and the highest corner of a square from which it is looked at three times as closely: a street under a wall may lie in it. */
const CLIFF = 1.5;
/** Metres beside an edge of the grid within which rails hold it down. */
const SIDE = 0.5;
/** Twice the area in square metres under which a triangle is let be. */
const THIN = 0.4;
/** How many times more ground drawn over a rail counts than ground a little off elsewhere. */
const BURIED = 6;

type P = [x: number, z: number, y: number];
export interface Finer {
  /** Whether a street without heights of its own runs there. */
  way(x: number, z: number): boolean;
  readonly size: number;
  /** Whether the square of the grid with its corner nearest the origin at (x, z) is cut along the roads. */
  moved(x: number, z: number): boolean;
  /** The height of a corner of the grid as drawn. */
  corner(x: number, z: number): number;
  /** The ground as drawn, for what lies on it; undefined in the squares drawn by a place with land of its own. */
  drawn(x: number, z: number): number | undefined;
  /** Cuts a shape lying within one square (x, z flat) where the ground there is cut, for marks laid on it. */
  split(p: number[], put: (p: number[]) => void): void;
  /** The same of a whole square, for what is laid on it by hand: the heights of its four corners (two flat triangles) or FACE numbers for each triangle; null where a place with land of its own draws it. */
  faces(x: number, z: number): Float64Array | null;
  /** The pieces a square is drawn as: each a convex outline, its corners at their own heights, drawn as fan() has it. */
  pieces(x: number, z: number): P[][];
  /** The height of a point on an edge of the grid, as the squares on either side draw it. */
  rim(x: number, z: number): number;
  /** The land without the roads. */
  land(x: number, z: number): number;
  /** The slope of the road itself at a place, a unit up; and whether a place lies on a road's own level. */
  tilt(x: number, z: number): readonly [number, number, number];
  level(x: number, z: number): boolean;
  /** Whether the square of the grid a place is in is drawn as the grid's, not by a place with land of its own. */
  open(x: number, z: number): boolean;
  /** The points the squares have on a line of the grid between (ax, az) and (bx, bz), from a to b, ends left out. */
  between(ax: number, az: number, bx: number, bz: number): [number, number][];
}

/**
 * For squares of `size` metres. `grid(x, z)` is the height of the land as the grid draws it; `own(x, z)` says whether the square at (x, z) is
 * drawn by somebody else (land.ts's places with finer land).
 */
export function finer(size: number, grid: (x: number, z: number) => number | undefined, own: (x: number, z: number) => boolean, /** Whether a small street runs there. */ way: (x: number, z: number) => boolean = () => false): Finer {
  const g = (x: number, z: number): number => grid(x, z) ?? 0, key = (x: number, z: number): number => (Math.round(x * 64) + 2e7) * 4e7 + Math.round(z * 64) + 2e7;
  const knives = new Map<number, number[]>(), corners = new Map<number, number>(), edges = new Map<number, number[]>(), lines = new Map<number, number[]>(), cut = new Map<number, P[][]>();
  let inside = false, ax = 0, az = 0;
  /** The land with the roads in it. */
  const bed = (x: number, z: number): number => { const h = roadbed(x, z, g(x, z)); inside = !!bedAt(x, z)?.inside; ax = x; az = z; return h; };
  /** How far off the ground may be drawn at the place bed() was last asked about. */
  const slack = (): number => (inside ? TOL : way(ax, az) ? WAY : LOOSE);
  /** Whether a small street runs through a square of the grid. */
  const crossed = (x: number, z: number): boolean => { for (let a = 1; a < 6; a += 2) for (let b = 1; b < 6; b += 2) if (way(x + (a * size) / 6, z + (b * size) / 6)) return true; return false; };
  /** The same at a corner of the grid, kept. */
  const corner = (x: number, z: number): number => {
    const i = Math.round(x / size), j = Math.round(z / size), k = (i + 1e5) * 2e5 + j + 1e5; let h = corners.get(k);
    if (h === undefined) corners.set(k, h = bed(i * size, j * size));
    return h;
  };
  const floor = (v: number): number => Math.floor(v / size + 1e-9) * size;
  /** The lines that cross a box, from the bed of the chunk its middle is in. */
  const creases = (x0: number, z0: number, x1: number, z1: number): number[] => bedAt((x0 + x1) / 2, (z0 + z1) / 2)?.creases(x0, z0, x1, z1, g, LEAST) ?? [];
  const across = (x: number, z: number): number[] => { const k = key(x, z); let l = lines.get(k); if (!l) lines.set(k, l = own(x, z) ? [] : creases(x, z, x + size, z + size)); return l; };
  /**
   * The points along an edge of the grid, from (x, z) along x (dir 0) or z (dir 1), as distances along it with their heights, its ends included:
   * as few as keep it within TOL of the roads (LOOSE off them), first where lines cross it, then halfway between. The same for the squares on
   * either side, which draw it so.
   */
  const edge = (x: number, z: number, dir: 0 | 1): number[] => {
    const k = key(x, z) * 2 + dir; let e = edges.get(k);
    if (!e) {
      const bx = dir ? x : x + size, bz = dir ? z + size : z, at: number[] = [];
      const h = (s: number): number => bed(dir ? x : x + s, dir ? z + s : z);
      e = [0, corner(x, z), size, corner(bx, bz)];
      const mid = bedAt((x + bx) / 2, (z + bz) / 2); if (mid && (mid.reaches((x + bx) / 2, (z + bz) / 2) || mid.track(x, z, bx, bz))) {
        // The lines across the square it is an edge of touch it, and those beside the rails, which count only where it would miss the land there.
        const l = [...across(x, z), ...(bedAt((x + bx) / 2, (z + bz) / 2)?.flanks(x, z, bx, bz) ?? [])];
        for (let i = 0; i < l.length; i += 4) {
          const [ax, az, cx, cz] = [l[i], l[i + 1], l[i + 2], l[i + 3]], d = dir ? cx - ax : cz - az; // across the edge
          if (Math.abs(d) < 1e-12) continue;
          const u = ((dir ? x : z) - (dir ? ax : az)) / d; if (u < -E || u > 1 + E) continue;
          const s = (dir ? az + (cz - az) * u : ax + (cx - ax) * u) - (dir ? z : x);
          if (s > NEAR && s < size - NEAR) at.push(s);
        }
        const line = (s: number): number => { let i = 2; while (i < e!.length - 2 && e![i] < s) i += 2; return e![i - 1] + ((e![i + 1] - e![i - 1]) * (s - e![i - 2])) / (e![i] - e![i - 2]); };
        const put = (s: number, y: number): void => { let i = 0; while (e![i] < s) i += 2; e!.splice(i, 0, s, y); };
        // Where no line crosses it and the roads move neither end, they leave it be.
        if (!at.length && Math.abs(e[1] - g(x, z)) < STILL && Math.abs(e[3] - g(bx, bz)) < STILL) { edges.set(k, e); return e; }
        const ys = at.map((s) => [h(s), slack()]);
        for (;;) {
          let best = -1, most = 0;
          at.forEach((s, i) => { const miss = Math.abs(ys[i][0] - line(s)) - ys[i][1]; if (miss > most && e!.every((q, j) => j % 2 || Math.abs(q - s) > NEAR)) { most = miss; best = i; } });
          if (best < 0) break;
          put(at[best], ys[best][0]);
        }
        const fill = (s0: number, h0: number, s1: number, h1: number, d: number, out: number[]): void => {
          if (d >= DEPTH || s1 - s0 < 4 * NEAR) return;
          let m = (s0 + s1) / 2, hm = h(m); if (Math.abs(hm - (h0 + h1) / 2) <= slack()) return;
          const b = turned(h, s0, h0, s1, h1); if (b) [m, hm] = b;
          fill(s0, h0, m, hm, d + 1, out); out.push(m, hm); fill(m, hm, s1, h1, d + 1, out);
        };
        const out = [e[0], e[1]];
        for (let i = 2; i < e.length; i += 2) { fill(e[i - 2], e[i - 1], e[i], e[i + 1], 0, out); out.push(e[i], e[i + 1]); }
        e = out;
        // And where rails cross it, or lie right beside it, it goes no higher than they allow, however little it is off there.
        const r = rails(Math.min(x, bx) - SIDE, Math.min(z, bz) - SIDE, Math.max(x, bx) + SIDE, Math.max(z, bz) + SIDE, g);
        for (let i = 0; i < r.length; i += 6) {
          const s = bx === x ? r[i + 1] - z : r[i] - x; if (s < NEAR || s > size - NEAR || line(s) <= r[i + 2] || e.some((q, j) => j % 2 === 0 && Math.abs(q - s) < 2 * NEAR)) continue;
          const y = h(s); if (y < line(s)) put(s, y);
        }
      }
      edges.set(k, e);
    }
    return e;
  };
  /** The height of a point on an edge of the grid, as both squares beside it draw it. */
  const along = (x: number, z: number): number => {
    const onX = Math.abs(x / size - Math.round(x / size)) < 1e-9, onZ = Math.abs(z / size - Math.round(z / size)) < 1e-9;
    if (onX && onZ) return corner(x, z);
    const e = onX ? edge(Math.round(x / size) * size, floor(z), 1) : edge(floor(x), Math.round(z / size) * size, 0), s = onX ? z - floor(z) : x - floor(x);
    let i = 2; while (i < e.length - 2 && e[i] < s) i += 2;
    const u = (s - e[i - 2]) / (e[i] - e[i - 2] || 1);
    return e[i - 1] + (e[i + 1] - e[i - 1]) * Math.max(0, Math.min(1, u));
  };
  const off = new Map<number, boolean>(), reached = (x: number, z: number): boolean => !!bedAt(x, z)?.reaches(x, z);
  const moved = (x: number, z: number): boolean => {
    x = floor(x); z = floor(z);
    const k = key(x, z); let m = off.get(k);
    if (m !== undefined) return m;
    m = false;
    const mid = own(x, z) ? undefined : bedAt(x + size / 2, z + size / 2), track = !!mid?.track(x, z, x + size, z + size);
    // No road reaches it, but one the square beside it, whose edge may be cut: it has the same points there, or a crack opens.
    if (mid && !track && !mid.reaches(x + size / 2, z + size / 2)) m = (reached(x + size, z + size / 2) && edge(x + size, z, 1).length > 4) || (reached(x + size / 2, z + size) && edge(x, z + size, 0).length > 4); // its two other edges lie in the square itself, by bed.ts's count
    else if (mid) {
      const l = across(x, z), c00 = corner(x, z) - g(x, z), c10 = corner(x + size, z) - g(x + size, z), c01 = corner(x, z + size) - g(x, z + size), c11 = corner(x + size, z + size) - g(x + size, z + size);
      // Where no line crosses it and the roads move none of its corners, they leave it be (as edge() does).
      if (track || l.length || Math.abs(c00) >= STILL || Math.abs(c10) >= STILL || Math.abs(c01) >= STILL || Math.abs(c11) >= STILL) {
        m = edge(x, z, 0).length > 4 || edge(x, z, 1).length > 4 || edge(x + size, z, 1).length > 4 || edge(x, z + size, 0).length > 4;
        // Or the roads bend it within, where the grid's two triangles would miss them: looked for along the lines across it, and in its middle.
        const test: number[] = l.length ? [x + size / 3, z + size / 3, x + (size * 2) / 3, z + (size * 2) / 3, x + size / 2, z + size / 2] : [];
        if (!m && crossed(x, z)) for (let a = 1; a < 6; a += 2) for (let b = 1; b < 6; b += 2) test.push(x + (a * size) / 6, z + (b * size) / 6);
        for (let i = 0; i < l.length; i += 4) clip(l, i, x, z, x + size, z + size, 4, (px, pz) => test.push(px, pz));
        for (let i = 0; i < test.length && !m; i += 2) {
          const px = test[i], pz = test[i + 1], d = bed(px, pz) - g(px, pz), t = slack(), u = (px - x) / size, v = (pz - z) / size;
          m = Math.abs(d - (u + v < 1 ? c00 + (c10 - c00) * u + (c01 - c00) * v : c11 + (c01 - c11) * (1 - u) + (c10 - c11) * (1 - v))) > t;
        }
        // Or over the rails of a track.
        if (!m) { const r = rails(x, z, x + size, z + size, g), h = (a: number, b: number): number => corner(x + a * size, z + b * size); for (let i = 0; i < r.length && !m; i += 6) { const u = (r[i] - x) / size, v = (r[i + 1] - z) / size; m = (u + v < 1 ? h(0, 0) * (1 - u - v) + h(1, 0) * u + h(0, 1) * v : h(1, 1) * (u + v - 1) + h(0, 1) * (1 - u) + h(1, 0) * (1 - v)) > r[i + 2]; } }
      }
    }
    off.set(k, m);
    return m;
  };
  const pieces = (x: number, z: number): P[][] => {
    x = floor(x); z = floor(z);
    const k = key(x, z); let out = cut.get(k);
    if (!out) {
      // The outline, with the points where lines cross its edges, then cut along every line.
      const ring: P[] = [], side = (e: number[], put: (s: number, y: number) => P, back: boolean): void => {
        const n = e.length / 2; for (let i = 0; i < n - 1; i++) { const q = back ? n - 1 - i : i; ring.push(put(e[q * 2], e[q * 2 + 1])); }
      };
      side(edge(x, z, 0), (s, y) => [x + s, z, y], false);
      side(edge(x + size, z, 1), (s, y) => [x + size, z + s, y], false);
      side(edge(x, z + size, 0), (s, y) => [x + s, z + size, y], true);
      side(edge(x, z, 1), (s, y) => [x, z + s, y], true);
      const height = (p: P[]): void => { for (const v of p) if (Number.isNaN(v[2])) v[2] = v[0] <= x + E || v[0] >= x + size - E || v[1] <= z + E || v[1] >= z + size - E ? along(v[0], v[1]) : bed(v[0], v[1]); };
      const knife: number[] = [];
      // STOPS: beside a platform by the heights themselves: the map's land under the square is two planes, and a piece may lie on both.
      const close = !!bedAt(x + size / 2, z + size / 2)?.station(x + size / 2, z + size / 2), under = close ? (): number => 0 : g;
      // By a track first from corner to corner, where the map's two triangles meet at an angle there: a piece on both would leave a hole beside the
      // track where a bank falls away in one of them.
      // So would one anywhere else be drawn: folded the other way, with earth over a lane that the roads themselves leave be.
      const small = crossed(x, z), l = across(x, z), most = l.length || bedAt(x + size / 2, z + size / 2)?.track(x, z, x + size, z + size) ? FOLD : 2 * (small ? WAY : LOOSE);
      const fold = !close && Math.abs(g(x, z) + g(x + size, z + size) - g(x + size, z) - g(x, z + size)) > most;
      out = refine(ring, l, [x, z, x + size, z + size], height, under, (px, pz) => [bed(px, pz) - under(px, pz), slack()], knife, close, rails(x, z, x + size, z + size, g), fold, small);
      knives.set(k, knife);
      cut.set(k, out);
    }
    return out;
  };
  /** What drawn() needs of a square, kept, as many places in each are asked for: its corners' heights, or its triangles; null where others draw it. */
  const faces = new Map<number, Float64Array | null>(); let hx = NaN, hz = NaN, here: Float64Array | null = null;
  const facesOf = (x: number, z: number): Float64Array | null => {
    if (own(x, z)) return null;
    if (!moved(x, z)) return Float64Array.of(corner(x, z), corner(x + size, z), corner(x, z + size), corner(x + size, z + size));
    const out: number[] = [];
    for (const p of pieces(x, z)) {
      const t = fan(p), q = t.includes(p.length) ? [...p, middle(p)] : p;
      for (let i = 0; i < t.length; i += 3) {
        const a = q[t[i]], b = q[t[i + 1]], c = q[t[i + 2]], bx = b[0] - a[0], bz = b[1] - a[1], cx = c[0] - a[0], cz = c[1] - a[1], d = bx * cz - cx * bz;
        if (Math.abs(d) >= 1e-12) out.push(a[0], a[1], a[2], bx, bz, b[2] - a[2], cx, cz, c[2] - a[2], d);
      }
    }
    return Float64Array.from(out);
  };
  const kept = (x: number, z: number): Float64Array | null => { const k = key(x, z); let f = faces.get(k); if (f === undefined) faces.set(k, f = facesOf(x, z)); return f; };
  const drawn = (x: number, z: number): number | undefined => {
    const sx = floor(x), sz = floor(z);
    if (sx !== hx || sz !== hz) { here = kept(sx, sz); hx = sx; hz = sz; }
    const f = here; if (!f) return undefined;
    if (f.length === 4) {
      const u = (x - sx) / size, v = (z - sz) / size;
      return u + v < 1 ? f[0] + (f[1] - f[0]) * u + (f[2] - f[0]) * v : f[3] + (f[2] - f[3]) * (1 - u) + (f[1] - f[3]) * (1 - v);
    }
    for (let i = 0; i < f.length; i += FACE) { // as within() does
      const ax = f[i], az = f[i + 1], bx = f[i + 3], bz = f[i + 4], cx = f[i + 6], cz = f[i + 7], d = f[i + 9];
      const u = ((x - ax) * cz - cx * (z - az)) / d, v = (bx * (z - az) - (x - ax) * bz) / d;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) return f[i + 2] + f[i + 5] * u + f[i + 8] * v;
    }
    return bed(x, z);
  };
  const split = (p: number[], put: (p: number[]) => void): void => {
    let mx = 0, mz = 0; for (let i = 0; i < p.length; i += 2) { mx += (p[i] * 2) / p.length; mz += (p[i + 1] * 2) / p.length; }
    const sx = floor(mx), sz = floor(mz);
    if (!moved(sx, sz)) return put(p);
    let parts: P[][] = [[]]; for (let i = 0; i < p.length; i += 2) parts[0].push([p[i], p[i + 1], 0]);
    pieces(sx, sz); const l = knives.get(key(sx, sz)) ?? []; // along the cuts the ground there was cut along
    for (let i = 0; i < l.length; i += 4) parts = parts.flatMap((q) => halve(q, l[i], l[i + 1], l[i + 2], l[i + 3]));
    for (const q of parts) if (q.length > 2) put(q.flatMap((v) => [v[0], v[1]]));
  };
  const between = (ax: number, az: number, bx: number, bz: number): [number, number][] => {
    const dir: 0 | 1 = Math.abs(ax - bx) < 1e-6 ? 1 : 0, lo = dir ? Math.min(az, bz) : Math.min(ax, bx), hi = dir ? Math.max(az, bz) : Math.max(ax, bx), out: [number, number][] = [];
    for (let s = floor(lo); s < hi - 1e-9; s += size) {
      const e = dir ? edge(Math.round(ax / size) * size, s, 1) : edge(s, Math.round(az / size) * size, 0);
      for (let i = 2; i < e.length - 2; i += 2) { const v = s + e[i]; if (v > lo + 1e-6 && v < hi - 1e-6) out.push(dir ? [ax, v] : [v, az]); }
      if (s + size > lo + 1e-6 && s + size < hi - 1e-6) out.push(dir ? [ax, s + size] : [s + size, az]); // a corner of the grid
    }
    return (dir ? az > bz : ax > bx) ? out.reverse() : out;
  };
  const tilts = new Map<number, readonly [number, number, number]>();
  const tilt = (x: number, z: number): readonly [number, number, number] => {
    const k = key(x, z); let t = tilts.get(k);
    if (!t) {
      // On whichever side it changes less, as on the other a wall may begin; on a wall itself, where it does on both, level.
      const h = bed(x, z), one = (a: number, b: number): number => { const s = Math.abs(a) < Math.abs(b) ? a : b; return Math.abs(s) > STEEP * FELT ? 0 : s / FELT; };
      const u = one(bed(x + FELT, z) - h, h - bed(x - FELT, z)), v = one(bed(x, z + FELT) - h, h - bed(x, z - FELT)), l = Math.hypot(u, 1, v);
      tilts.set(k, t = [-u / l, 1 / l, -v / l]);
    }
    return t;
  };
  const level = (x: number, z: number): boolean => { bed(x, z); return inside; };
  return { size, way, tilt, level, moved, corner, drawn, faces: (x, z) => kept(floor(x), floor(z)), split, pieces, rim: along, land: g, between, open: (x, z) => !own(floor(x), floor(z)) };
}

/** Numbers for each triangle in faces: a corner, the way to the two others, and twice its size. */
export const FACE = 10;
/** The places along the rails in a box (Bed.tops) but those where the road itself lies over them, as where it crosses. `land` is the land under the roads. */
const rails = (x0: number, z0: number, x1: number, z1: number, land: (x: number, z: number) => number): number[] => {
  const l = bedAt((x0 + x1) / 2, (z0 + z1) / 2)?.tops(x0, z0, x1, z1) ?? [], out: number[] = [];
  for (let i = 0; i < l.length; i += 6) if (roadbed(l[i], l[i + 1], land(l[i], l[i + 1])) < l[i + 2]) out.push(l[i], l[i + 1], l[i + 2], l[i + 3], l[i + 4], l[i + 5]);
  return out;
};

/**
 * Places along the part of the segment at l[i] (ax, az, bx, bz) within the box x0, z0, x1, z1: n of them evenly between its ends there, or
 * as many as leave LOOK metres between them if n is 0.
 */
function clip(l: number[], i: number, x0: number, z0: number, x1: number, z1: number, n: number, put: (x: number, z: number) => void, look = LOOK): void {
  const ax = l[i], az = l[i + 1], dx = l[i + 2] - ax, dz = l[i + 3] - az; let t0 = 0, t1 = 1;
  const side = (p: number, q: number): void => { if (Math.abs(p) < 1e-12) { if (q < 0) t1 = -1; return; } const t = q / p; if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); };
  side(-dx, ax - x0); side(dx, x1 - ax); side(-dz, az - z0); side(dz, z1 - az);
  if (t1 <= t0) return;
  const m = n || Math.max(2, Math.ceil((Math.hypot(dx, dz) * (t1 - t0)) / look));
  for (let q = 1; q < m; q++) { const t = t0 + ((t1 - t0) * q) / m; put(ax + dx * t, az + dz * t); }
}

/**
 * The triangles of a flat, convex outline, as their corners: fanned from one corner whose triangles all have some size (not one beside points
 * in line on an edge, whose triangles would cut across them), or else from its middle.
 */
function fan(p: P[]): number[] {
  const n = p.length, area = (a: P, b: P, c: P): number => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), out: number[] = [];
  for (let i = 0; i < n; i++) {
    let ok = true; for (let j = 1; j < n - 1 && ok; j++) ok = Math.abs(area(p[i], p[(i + j) % n], p[(i + j + 1) % n])) > 1e-6;
    if (ok) { for (let j = 1; j < n - 1; j++) out.push(i, (i + j) % n, (i + j + 1) % n); return out; }
  }
  // From its middle, a point more at index n (middle()).
  const m = middle(p);
  for (let j = 0; j < n; j++) if (Math.abs(area(m, p[j], p[(j + 1) % n])) > 1e-9) out.push(n, j, (j + 1) % n);
  return out;
}
const middle = (p: P[]): P => { const m: P = [0, 0, 0]; for (const q of p) { m[0] += q[0] / p.length; m[1] += q[1] / p.length; m[2] += q[2] / p.length; } return m; };

/**
 * Cuts a flat, convex outline lying in the box x0, z0, x1, z1 where it misses the land with the roads in it by more than it may: along the
 * line of `l` (ax, az, bx, bz, …) through the place it misses most, or else across it there, and again. `height` puts heights on the corners
 * of a piece; `base` is the land under the roads, and `probe(x, z)` how far the roads lift it at a place and how far off that may be drawn.
 * The lines it was cut along go in `knife`.
 */
function refine(ring: P[], l: number[], box: readonly number[], height: (p: P[]) => void, base: (x: number, z: number) => number, probe: (x: number, z: number) => readonly [number, number], knife: number[] = [], /** STOPS: looked at more closely, beside a platform. */ close = false, /** Places along rails it must stay under (Bed.tops). */ tops: readonly number[] = [], /** Cut from corner to corner first, as the grid is. */ fold = false, /** A small street runs through it. */ street = false, /** Metres it must be off for a bend to be looked for (brow). */ bold = 0): P[][] {
  // Where to look: along the lines, every few metres, and over a grid.
  const test: number[] = [], dev: number[] = [], slack: number[] = [], [x0, z0, x1, z1] = box; height(ring);
  let low = Infinity, high = -Infinity; for (const p of ring) { low = Math.min(low, p[2]); high = Math.max(high, p[2]); } const steep = high - low > CLIFF, look = steep ? LOOK / 3 : street ? LOOK / 2 : LOOK;
  for (let i = 0; i < l.length; i += 4) clip(l, i, x0, z0, x1, z1, 0, (px, pz) => test.push(px, pz, i), close ? LOOK / 6 : look);
  const nx = Math.max(1, Math.round((x1 - x0) / look)), nz = Math.max(1, Math.round((z1 - z0) / look));
  for (let a = 0.5; a < nx; a++) for (let b = 0.5; b < nz; b++) test.push(x0 + ((x1 - x0) * a) / nx, z0 + ((z1 - z0) * b) / nz, -1);
  for (let i = 0; i < test.length; i += 3) { const [d, t] = probe(test[i], test[i + 1]); dev.push(d); slack.push(t); }
  const first = test.length; for (let i = 0; i < tops.length; i += 6) { test.push(tops[i], tops[i + 1], -2); dev.push(tops[i + 2]); slack.push(0); }
  const land = (i: number): boolean => test[i + 2] !== -2; // a place on the land, not along rails
  // The pieces so far, and those to look at. Where a cut makes a point on an edge that another piece has too, that piece gets it as well, at
  // its own height, so none of them meet at a point the other does not have.
  const all: P[][] = [ring], work: [P[], number, number[]][] = [[ring, 0, test.map((_, i) => i).filter((i) => i % 3 === 0)]];
  if (fold) {
    const two = halve(ring, x1, z0, x0, z1, x0, z0, x1, z1);
    if (two.length > 1) { knife.push(x1, z0, x0, z1); all.splice(0, 1, ...two); const [, d, seen] = work.pop()!; for (const q of two) work.push([q, d, seen]); }
  }
  /** STOPS: the pieces found good, with what they were looked at with: a point put on the edge of one turns its triangles, so it is looked at again. */
  const good = new Map<P[], [number, number[]]>();
  while (work.length) {
    const [p, d, seen] = work.pop()!;
    if (d >= MOST) continue;
    const f = fan(p), v = p.map((q) => [q[0], q[1], q[2] - base(q[0], q[1])] as P); if (f.includes(p.length)) v.push(middle(v));
    const w = f.includes(p.length) ? [...p, middle(p)] : p; // as drawn, for the rails: the land under a piece may be two planes
    let worst = -1, most = 0, bend = -1, sharp = 0, lx = Infinity, lz = Infinity, hx = -Infinity, hz = -Infinity;
    for (const q of p) { lx = Math.min(lx, q[0]); lz = Math.min(lz, q[1]); hx = Math.max(hx, q[0]); hz = Math.max(hz, q[1]); }
    const mine: number[] = []; // the places within it, for its pieces
    for (const i of seen) {
      const px = test[i], pz = test[i + 1]; if (px < lx || px > hx || pz < lz || pz > hz) continue;
      for (let q = 0; q < f.length; q += 3) { const y = within(...(land(i) ? [v[f[q]], v[f[q + 1]], v[f[q + 2]]] : [w[f[q]], w[f[q + 1]], w[f[q + 2]]]) as [P, P, P], px, pz); if (y === undefined) continue; mine.push(i); const miss = land(i) ? Math.abs(dev[i / 3] - y) - slack[i / 3] : (y - dev[i / 3]) * BURIED; if (miss > most) { most = miss; worst = i; } if (test[i + 2] >= 0 && miss > sharp) { sharp = miss; bend = i; } break; }
    }
    // Along a line where the land bends before any cut across, or the pieces end in teeth along it; but the rails come first.
    if (bend >= 0 && land(worst)) worst = bend;
    // A triangle can be so thin that it slips between those places, and hang down across a whole street (Voksenlia): each is looked at in its middle too.
    const had = test.length;
    if (worst < 0) for (let q = 0; q < f.length; q += 3) {
      const [a, b, c] = [v[f[q]], v[f[q + 1]], v[f[q + 2]]]; if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) < THIN && !(steep && Math.max(a[2], b[2], c[2]) - Math.min(a[2], b[2], c[2]) > CLIFF)) continue; // however thin, one as high as a wall stands out before it as a tooth
      const m = middle([a, b, c]), [lift, may] = probe(m[0], m[1]), miss = Math.abs(lift - m[2]) - may; if (miss <= Math.max(most, may)) continue; // in a street half as far off as down its banks is far too much
      most = miss; worst = test.length; test.push(m[0], m[1], steep ? parted(l, a, b, c) : -1); dev.push(lift); slack.push(may); mine.push(worst);
    }
    if (worst < 0 || (d >= CUTS && most < (slack[worst / 3] > WAY ? BANKED : GROSS) && land(worst))) { if (close || steep || street || tops.length) good.set(p, [d, mine]); continue; }
    const at = test[worst + 2], px = test[worst], pz = test[worst + 1], made: [P, P, P][] = [];
    let two = at === -2 ? strip(p, tops, (worst - first) * 2, [x0, z0, x1, z1], knife, made) : at >= 0 ? halve(p, l[at], l[at + 1], l[at + 2], l[at + 3], x0, z0, x1, z1, made) : [p];
    if (two.length > 1) { if (at >= 0) knife.push(l[at], l[at + 1], l[at + 2], l[at + 3]); }
    else {
      // Along the bend itself, where two slopes meet that no line is known for: the brow of the bank beside rails, wherever that comes up through the land.
      const c = land(worst) && most + slack[worst / 3] > bold && (hx - lx) * (hz - lz) > ROOM ? brow(p, px, pz, (x, z) => probe(x, z)[0]) : undefined; if (c) { two = halve(p, c[0], c[1], c[2], c[3], x0, z0, x1, z1, made); if (two.length > 1) knife.push(...c); }
      if (two.length < 2) {
        // Or across its longest way, through there.
        let a = p[0], b = p[1], far = 0;
        for (const q of p) for (const r of p) { const e = (q[0] - r[0]) ** 2 + (q[1] - r[1]) ** 2; if (e > far) { far = e; a = q; b = r; } }
        two = halve(p, px, pz, px - (b[1] - a[1]), pz + (b[0] - a[0]), x0, z0, x1, z1, made);
        if (two.length > 1) knife.push(px, pz, px - (b[1] - a[1]), pz + (b[0] - a[0]));
      }
    }
    if (two.length < 2) { if ((close || steep || street || at === -2) && mine.length > 1 && (worst < had || !steep)) work.push([p, d, mine.filter((i) => i !== worst)]); continue; } // STOPS: a sliver there, but maybe not at the next place
    for (const q of two) height(q);
    all.splice(all.indexOf(p), 1, ...two);
    for (const [q, r, m] of made) for (const o of all) {
      if (o === two[0] || o === two[1]) continue;
      for (let i = 0; i < o.length; i++) if (o[i] === r && o[(i + 1) % o.length] === q) { o.splice(i + 1, 0, m); const g = good.get(o); if (g) { good.delete(o); work.push([o, ...g]); } break; }
    }
    for (const q of two) work.push([q, d + 1, mine]);
  }
  return all;
}

/** Metres over which a slope is felt to find where it meets the next, how much the two must differ, and how far off their line the ground may be there. */
const FEEL = 0.05, UNLIKE = 0.25, TRUE = 0.06, /** And how large the box round a piece must be, in square metres, for it to be looked for: it is asked for at a few of its corners, which costs time. */ ROOM = 1.5, /** In a place with land of its own, whose squares are half as wide, small bends are let be: cut out, each side of one would have a light of its own. */ BOLD = 0.35;
/** Where on an edge from s0 to s1 the slope from the one end meets that from the other, and how high, if the ground bends there: cut anywhere else the bend is drawn as teeth. */
function turned(h: (s: number) => number, s0: number, h0: number, s1: number, h1: number): [s: number, h: number] | undefined {
  const a = (h(s0 + FEEL) - h0) / FEEL, b = (h1 - h(s1 - FEEL)) / FEEL; if (Math.abs(a - b) < UNLIKE) return undefined;
  const s = (h1 - h0 + a * s0 - b * s1) / (a - b); if (!(s > s0 + 2 * NEAR && s < s1 - 2 * NEAR)) return undefined;
  const y = h(s); return Math.abs(y - h0 - a * (s - s0)) < TRUE ? [s, y] : undefined;
}
/** The line along which two slopes meet within a piece, as two places on it, if it is found: of the slopes at its corners and at (x, z), the two that differ most. `h` is how high the ground is. */
function brow(p: readonly P[], x: number, z: number, h: (x: number, z: number) => number): [number, number, number, number] | undefined {
  const mid = middle(p as P[]), at = [[x, z], ...p.filter((_, i) => p.length < 6 || i % 2 === 0).map((q) => [q[0] + (mid[0] - q[0]) * 0.08, q[1] + (mid[1] - q[1]) * 0.08])].map(([a, b]) => { const y = h(a, b); return [a, b, y, (h(a + FEEL, b) - y) / FEEL, (h(a, b + FEEL) - y) / FEEL] as const; });
  let best: [number, number, number, number] | undefined, most = UNLIKE;
  for (let i = 0; i < at.length; i++) for (let j = 0; j < i; j++) {
    const [ax, az, ay, au, aw] = at[i], [bx, bz, by, bu, bw] = at[j], u = au - bu, w = aw - bw, d = Math.hypot(u, w); if (d <= most) continue;
    // The one's height less the other's, 0 along the line: the place on that nearest the middle, and its way.
    const off = (ay + au * (mid[0] - ax) + aw * (mid[1] - az) - by - bu * (mid[0] - bx) - bw * (mid[1] - bz)) / d, cx = mid[0] - (u / d) * off, cz = mid[1] - (w / d) * off, dx = -w / d, dz = u / d;
    let lo = Infinity, hi = -Infinity; // where it crosses the piece
    p.forEach((q, k) => { const r = p[(k + 1) % p.length], s = (q[0] - cx) * dz - (q[1] - cz) * dx, t = (r[0] - cx) * dz - (r[1] - cz) * dx; if (s > 0 === t > 0) return; const f = s / (s - t), v = (q[0] + (r[0] - q[0]) * f - cx) * dx + (q[1] + (r[1] - q[1]) * f - cz) * dz; lo = Math.min(lo, v); hi = Math.max(hi, v); });
    if (!(hi - lo > 4 * NEAR)) continue;
    if ([0.2, 0.5, 0.8].some((f) => { const t = lo + (hi - lo) * f, qx = cx + dx * t, qz = cz + dz * t; return Math.abs(h(qx, qz) - ay - au * (qx - ax) - aw * (qz - az)) > TRUE; })) continue;
    let a = 0, b = 0; for (const q of p) { const s = (q[0] - cx) * dz - (q[1] - cz) * dx; a = Math.max(a, -s); b = Math.max(b, s); } if (Math.min(a, b) <= 2 * NEAR) continue;
    most = d; best = [cx, cz, cx + dx, cz + dz];
  }
  return best;
}

/** Metres from the middle of a track, just past its sleepers. */
const BESIDE = 1.4;
/** Cuts a piece along the line CLEAR metres to one side of a track, or the other, or just past its sleepers, or else across the track, where it lies over the rail at tops[i]. */
function strip(p: P[], tops: readonly number[], i: number, [x0, z0, x1, z1]: readonly number[], knife: number[], made: [P, P, P][]): P[][] {
  const [x, z, , ux, uz, o] = tops.slice(i, i + 6);
  for (const out of [CLEAR, -CLEAR, BESIDE]) { const by = out * Math.sign(o) - o;
    const ax = x - uz * by, az = z + ux * by, two = halve(p, ax, az, ax + ux, az + uz, x0, z0, x1, z1, made); if (two.length > 1) { knife.push(ax, az, ax + ux, az + uz); return two; }
  }
  const two = halve(p, x, z, x - uz, z + ux, x0, z0, x1, z1, made); if (two.length > 1) knife.push(x, z, x - uz, z + ux);
  return two;
}

/** The line of `l` that cuts a triangle most evenly, or -1 where none leaves more than a sliver on both sides. */
function parted(l: readonly number[], a: P, b: P, c: P): number {
  let best = -1, most = NEAR;
  for (let i = 0; i < l.length; i += 4) {
    const nx = l[i + 1] - l[i + 3], nz = l[i + 2] - l[i], n = Math.hypot(nx, nz) || 1; let lo = 0, hi = 0;
    for (const q of [a, b, c]) { const s = ((q[0] - l[i]) * nx + (q[1] - l[i + 1]) * nz) / n; lo = Math.max(lo, -s); hi = Math.max(hi, s); }
    if (Math.min(lo, hi) > most) { most = Math.min(lo, hi); best = i; }
  }
  return best;
}
/** The height at (x, z) on the triangle a, b, c, if it lies on it. */
function within(a: P, b: P, c: P, x: number, z: number): number | undefined {
  const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-12) return undefined;
  const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (z - a[1])) / d, v = ((b[0] - a[0]) * (z - a[1]) - (x - a[0]) * (b[1] - a[1])) / d;
  return u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6 ? a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v : undefined;
}

/**
 * A convex outline cut along the line through (ax, az) and (bx, bz): the pieces on either side that are not slivers, the points made on its
 * edges put in `made` with the ends of the edge each is on (the pieces share them). Points made on an edge of
 * the box x0, z0, x1, z1 are put exactly on it.
 */
function halve(p: P[], ax: number, az: number, bx: number, bz: number, x0 = NaN, z0 = NaN, x1 = NaN, z1 = NaN, made?: [P, P, P][]): P[][] {
  const mid: [P, P, P][] = [];
  const nx = az - bz, nz = bx - ax, l = Math.hypot(nx, nz), side = (q: P): number => ((q[0] - ax) * nx + (q[1] - az) * nz) / l;
  const lo: P[] = [], hi: P[] = [];
  p.forEach((q, i) => {
    const r = p[(i + 1) % p.length], s = side(q), t = side(r);
    if (s <= 1e-6) lo.push(q); if (s >= -1e-6) hi.push(q);
    if ((s < -1e-6 && t > 1e-6) || (s > 1e-6 && t < -1e-6)) {
      const u = s / (s - t), m: P = [q[0] + (r[0] - q[0]) * u, q[1] + (r[1] - q[1]) * u, NaN]; // its height to come
      for (const [k, v] of [[0, x0], [0, x1], [1, z0], [1, z1]] as const) if (Math.abs(q[k] - v) < 1e-7 && Math.abs(r[k] - v) < 1e-7) m[k] = v;
      lo.push(m); hi.push(m); mid.push([q, r, m]);
    }
  });
  // Not into slivers.
  let a = 0, b = 0; for (const q of p) { const d = side(q); a = Math.max(a, -d); b = Math.max(b, d); }
  if (!(a > NEAR && b > NEAR)) return [p];
  made?.push(...mid);
  return [lo, hi];
}

/** Whether a place lies in a convex outline, whichever way that is turned. */
function holds(p: readonly P[], x: number, z: number): boolean { let a = false, b = false; p.forEach((q, i) => { const r = p[(i + 1) % p.length], s = (r[0] - q[0]) * (z - q[1]) - (r[1] - q[1]) * (x - q[0]); if (s > E) a = true; if (s < -E) b = true; }); return !(a && b); }

/** The height at t on a line given as distances and heights in turn. */
function bent(e: readonly number[], t: number): number { let i = 2; while (i < e.length - 2 && e[i] < t) i += 2; return e[i - 1] + ((e[i + 1] - e[i - 1]) * (t - e[i - 2])) / (e[i] - e[i - 2]); }

/** Where the geometry of the ground goes: positions relative to (cx, cz), normals as bytes, and uv over the patch. */
export interface Mesh { pos: number[]; nor: number[]; uv: number[]; idx: number[]; /** Points whose light is that of the road itself, and is not evened out with what is beside. */ lit?: Set<number> }

/**
 * Metres over which the slope of a road is felt for its light, the steepest that is still a road, and how level a triangle must be to be a road's at all (the cosine). The ground
 * is drawn up to TOL off a road, which nobody sees, but a triangle lying so much aslant would shine as a splinter in it, and one that goes a little way up a wall too.
 */
const FELT = 0.3, STEEP = 0.25, LEVEL = 0.9, /** One that is no higher than this from corner to corner may be steeper: a step between two roadways side by side. */ STEP = 0.6, STEPS = 0.5;
/** Adds the flat pieces of an outline to `out`, facing up. (cx, cz) is the chunk's corner, (x0, z0) and span the patch's, for uv. */
export function lay(out: Mesh, p: P[], cx: number, cz: number, x0: number, z0: number, span: number, road?: Finer): void {
  // Its slope, from the whole outline (Newell's method), the same for all its points.
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; nx += (a[2] - b[2]) * (a[1] + b[1]); ny += (a[1] - b[1]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[2] + b[2]); }
  if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
  let turn = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; turn += q[0] * r[1] - r[0] * q[1]; }
  const l = Math.hypot(nx, ny, nz) / 127 || 1, t = fan(p), first = out.pos.length / 3, a = Math.round(nx / l), b = Math.round(ny / l), c = Math.round(nz / l);
  if (road) {
    // Each triangle of it that lies on a road is lit as the road is, and the others, as those up a wall, by their own slope if it has both.
    const q = t.includes(p.length) ? [...p, middle(p)] : p, own: ([number, number, number] | undefined)[] = []; let on = 0;
    for (let i = 0; i < t.length; i += 3) {
      const [u, v, w] = [q[t[i]], q[t[i + 1]], q[t[i + 2]]], ex = v[0] - u[0], ey = v[2] - u[2], ez = v[1] - u[1], fx = w[0] - u[0], fy = w[2] - u[2], fz = w[1] - u[1];
      const x = ey * fz - ez * fy, y = ez * fx - ex * fz, z = ex * fy - ey * fx, k = Math.hypot(x, y, z) * (y < 0 ? -1 : 1) || 1;
      if ((y / k > LEVEL || (y / k > STEPS && Math.max(u[2], v[2], w[2]) - Math.min(u[2], v[2], w[2]) < STEP)) && road.level((u[0] + v[0] + w[0]) / 3, (u[1] + v[1] + w[1]) / 3)) { own.push(undefined); on++; } else own.push(Math.abs(y) < 1e-3 ? [a, b, c] : [Math.round((x / k) * 127), Math.round((y / k) * 127), Math.round((z / k) * 127)]);
    }
    if (on) {
      const lit = (out.lit ??= new Set()), put = ([x, z, y]: P, n: readonly [number, number, number] | undefined): number => {
        const at = out.pos.length / 3; let o = n; if (!o) { const l = road.tilt(x, z); o = [Math.round(l[0] * 127), Math.round(l[1] * 127), Math.round(l[2] * 127)]; lit.add(at); }
        out.pos.push(x - cx, y, z - cz); out.nor.push(o[0], o[1], o[2], 0); out.uv.push((x - x0) / span, (z - z0) / span); return at;
      };
      const had = new Map<number, number>(), of = (k: number): number => { let v = had.get(k); if (v === undefined) had.set(k, v = put(q[k], undefined)); return v; };
      for (let i = 0; i < t.length; i += 3) { const n = own[i / 3], l = turn > 0 ? [t[i], t[i + 2], t[i + 1]] : [t[i], t[i + 1], t[i + 2]]; for (const k of l) out.idx.push(n ? put(q[k], n) : of(k)); }
      return;
    }
  }
  for (const [x, z, y] of t.includes(p.length) ? [...p, middle(p)] : p) { out.pos.push(x - cx, y, z - cz); out.nor.push(a, b, c, 0); out.uv.push((x - x0) / span, (z - z0) / span); }
  for (let i = 0; i < t.length; i += 3) if (turn > 0) out.idx.push(first + t[i], first + t[i + 2], first + t[i + 1]); else out.idx.push(first + t[i], first + t[i + 1], first + t[i + 2]);
}

/** The cosine of the angle within which pieces that meet at a point count as one surface, and how finely points are told apart, per metre. */
const ALIKE = Math.cos((32 * Math.PI) / 180), POINTS = 50;
/** The same for earth, which is no steeper than UPRIGHT (the cosine): a bank folded more than that looked like heaps of broken rock. What stands up straighter is a wall, and keeps its edges; and what is LEVEL keeps its own light, or the asphalt at the foot of a bank would shine in splinters. */
const ROUNDED = Math.cos((70 * Math.PI) / 180), UPRIGHT = 0.3;
/** Earth steeper than this (the cosine) is lit by the slope of the land itself, felt so many metres to each side, where it is drawn no further than NIGH from that: its pieces do not all meet point to point, and each fold between two of them showed. */
const BANK = 0.87, AROUND = 1.25, NIGH = 0.3;
/**
 * Lets the light run on from piece to piece from the point `from` on: each point gets the slope of all triangles there that lie much like its own piece, by their size.
 * By itself each piece is lit as one flat face, and a street of pieces a hair's breadth off each other looks laid with glass.
 */
export function smooth({ pos, nor, idx, lit }: Mesh, from: number, /** The height of the land, at a position in the mesh. */ land?: (x: number, z: number) => number): void {
  const sloped = new Map<number, readonly [number, number, number] | undefined>();
  /** The slope of the land at a point of a steep piece, if that is earth and lies on it. */
  const bank = (v: number, k: number): readonly [number, number, number] | undefined => {
    if (sloped.has(k)) return sloped.get(k);
    const x = pos[v * 3], z = pos[v * 3 + 2]; let n: [number, number, number] | undefined;
    if (Math.abs(land!(x, z) - pos[v * 3 + 1]) < NIGH) { const a = land!(x - AROUND, z) - land!(x + AROUND, z), c = land!(x, z - AROUND) - land!(x, z + AROUND), l = Math.hypot(a, 2 * AROUND, c) / 127; n = [Math.round(a / l), Math.round((2 * AROUND) / l), Math.round(c / l)]; }
    sloped.set(k, n); return n;
  };
  const key = (v: number): number => Math.round(pos[v * 3] * POINTS + 1000) * 65536 + Math.round(pos[v * 3 + 2] * POINTS + 1000), at = new Map<number, number[]>();
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]; if (idx[i] < from) continue;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z); if (l < 1e-6) continue;
    for (let q = 0; q < 3; q++) { const k = key(idx[i + q]), o = at.get(k); if (o) o.push(x, y, z, l); else at.set(k, [x, y, z, l]); }
  }
  for (let v = from; v < pos.length / 3; v++) {
    if (lit?.has(v)) continue;
    const here = key(v), o = at.get(here), up = nor[v * 4 + 1] / 127;
    if (land && up < BANK && up > UPRIGHT) { const n = bank(v, here); if (n) { nor[v * 4] = n[0]; nor[v * 4 + 1] = n[1]; nor[v * 4 + 2] = n[2]; continue; } }
    if (!o || o.length < 8) continue;
    const a = nor[v * 4], b = nor[v * 4 + 1], c = nor[v * 4 + 2], long = Math.hypot(a, b, c), earth = b > long * UPRIGHT && b < long * LEVEL; let x = 0, y = 0, z = 0;
    for (let i = 0; i < o.length; i += 4) if (o[i] * a + o[i + 1] * b + o[i + 2] * c >= long * o[i + 3] * (earth && o[i + 1] > o[i + 3] * UPRIGHT ? ROUNDED : ALIKE)) { x += o[i]; y += o[i + 1]; z += o[i + 2]; }
    const l = Math.hypot(x, y, z) / 127; if (l > 0) { nor[v * 4] = Math.round(x / l); nor[v * 4 + 1] = Math.round(y / l); nor[v * 4 + 2] = Math.round(z / l); }
  }
}

/** Adds a square of the grid cut along the roads, its corner nearest the origin at (x, z). */
export function square(out: Mesh, x: number, z: number, f: Finer, cx: number, cz: number, x0: number, z0: number, span: number): void {
  for (const p of f.pieces(x, z)) lay(out, p, cx, cz, x0, z0, span, f);
}

/** The same for one that a place with land of its own reaches into: only what lies in the boxes (x0, z0, x1, z1) that this leaves. */
export function rest(out: Mesh, x: number, z: number, f: Finer, boxes: readonly (readonly number[])[], cx: number, cz: number, x0: number, z0: number, span: number): void {
  const s = f.size, at = (a: number, b: number): P => [x + a * s, z + b * s, f.corner(x + a * s, z + b * s)], all = f.moved(x, z) ? f.pieces(x, z) : [[at(0, 0), at(0, 1), at(1, 0)], [at(1, 0), at(0, 1), at(1, 1)]];
  for (const p of all) {
    const t = fan(p), q = t.includes(p.length) ? [...p, middle(p)] : p;
    for (let i = 0; i < t.length; i += 3) for (const b of boxes) {
      let l = [q[t[i]], q[t[i + 1]], q[t[i + 2]]];
      for (const [k, v, way] of [[0, b[0], 1], [0, b[2], -1], [1, b[1], 1], [1, b[3], -1]] as const) l = l.flatMap((a, j) => {
        const c = l[(j + 1) % l.length], d = (a[k] - v) * way, e = (c[k] - v) * way, put: P[] = d >= 0 ? [a] : [];
        if ((d > 0 && e < 0) || (d < 0 && e > 0)) { const u = d / (d - e), m: P = [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u, a[2] + (c[2] - a[2]) * u]; m[k] = v; put.push(m); } return put;
      });
      if (l.length > 2) lay(out, l, cx, cz, x0, z0, span, f);
    }
  }
}

/**
 * STOPS: the points where the land bends beside a platform on the edge from q to r of a shape, in order. The same for the shape on its other
 * side, so that the two meet there, however either is cut.
 */
function bends(q: P, r: P, b: Bed): [number, number][] {
  const turned = q[0] > r[0] || (q[0] === r[0] && q[1] > r[1]), [s, t] = turned ? [r, q] : [q, r], dx = t[0] - s[0], dz = t[1] - s[1], long = Math.hypot(dx, dz), at: number[] = [];
  const l = b.shelf(Math.min(s[0], t[0]), Math.min(s[1], t[1]), Math.max(s[0], t[0]), Math.max(s[1], t[1]));
  for (let i = 0; i < l.length; i += 4) {
    const ux = l[i + 2] - l[i], uz = l[i + 3] - l[i + 1], d = dx * uz - dz * ux; if (Math.abs(d) < 1e-9) continue;
    const ox = l[i] - s[0], oz = l[i + 1] - s[1], a = (ox * uz - oz * ux) / d, c = (ox * dz - oz * dx) / d; if (c >= 0 && c <= 1) at.push(a * long);
  }
  at.sort((a, c) => a - c);
  const out: [number, number][] = []; let last = 0;
  for (const a of at) if (a - last > NEAR && long - a > NEAR) { out.push([s[0] + (dx * a) / long, s[1] + (dz * a) / long]); last = a; }
  return turned ? out.reverse() : out;
}

/** The bent lines of the places' own grids (seam in piece), kept for as long as the chunk's. */
const lined = new WeakMap<Finer, Map<string, number[]>>();

/**
 * A shape of a place's own land (cuts/site.ts), cut along the roads that cut or fill it there, if any: then it is added to `out` and true comes
 * back. Its corners on the edges of the grid follow the squares beside it.
 */
export function piece(out: Mesh, p: readonly P[], box: readonly number[], f: Finer, cx: number, cz: number, x0: number, z0: number, span: number): boolean {
  let lx = Infinity, lz = Infinity, hx = -Infinity, hz = -Infinity;
  for (const [x, z] of p) { lx = Math.min(lx, x); lz = Math.min(lz, z); hx = Math.max(hx, x); hz = Math.max(hz, z); }
  // Meet the floor of the metro where the step is too low for a wall. Ease the
  // change out over the bank too, so the triangles next to the cut stay smooth.
  const cuts = placeAt((lx + hx) / 2, (lz + hz) / 2)?.cuts;
  function join(bank: P[]): boolean {
    let moved = false;
    if (cuts) for (const cut of cuts) if (cut.plan.kind === 'plain' && cut.plan.rail === 'bars') {
      for (const v of bank) {
        const [x, z, y] = v, q = cut.deck.find(x, z, 1.6);
        if (!q || cut.covers(q.s)) continue;
        const a = cut.deck.at(q.s), w = q.side < 0 ? a.l : a.r;
        const across = Math.max(0, Math.abs(q.side) - w), past = Math.abs((x - a.x) * a.dx + (z - a.z) * a.dz);
        const off = Math.hypot(across, past), rise = q.y + cut.lean(q.s, Math.sign(q.side) * Math.min(w, Math.abs(q.side))) - y;
        if (off >= 1.6 || Math.abs(rise) >= 1) continue;
        const bed = bedAt(x, z);
        if (bed) { bed.height(x, z, y); if (bed.carriageway || bed.sheer) continue; }
        const to = y + rise * Math.min(1, (1.6 - off) / 1.5);
        v[2] = rise < 0 ? Math.max(to, Math.min(y, bed?.least(x, z, y) ?? to)) : to; // but not from under another track beside the cutting
        moved = true;
      }
    }
    return moved;
  }
  const b = bedAt((lx + hx) / 2, (lz + hz) / 2);
  if (!b) return false;
  function bankOnly(): boolean {
    if (!cuts?.length) return false;
    const bank = p.map((v): P => [...v]);
    if (!join(bank)) return false;
    lay(out, bank, cx, cz, x0, z0, span);
    return true;
  }
  const near = [[lx, lz], [hx, lz], [lx, hz], [hx, hz]].some(([x, z]) => b.reaches(x, z));
  if (!near && !b.track(lx, lz, hx, hz)) return bankOnly();
  // The plane the shape lies in, the land of the place without the roads.
  const [a, c, e] = p, ux = c[0] - a[0], uy = c[2] - a[2], uz = c[1] - a[1], vx = e[0] - a[0], vy = e[2] - a[2], vz = e[1] - a[1], d = ux * vz - uz * vx;
  const plane = (x: number, z: number): number => (Math.abs(d) < 1e-9 ? a[2] : a[2] + (((x - a[0]) * vz - (z - a[1]) * vx) * uy + ((z - a[1]) * ux - (x - a[0]) * uz) * vy) / d);
  // Its edges on the edge of the place, where the grid's squares meet them, with the points those squares have on them.
  const grid = (v: number): boolean => Math.abs(v / f.size - Math.round(v / f.size)) < 1e-9, h = f.size / 2;
  const on = (v: P): boolean =>
    grid(v[0]) && ((Math.abs(v[0] - box[0]) < 1e-6 && f.open(v[0] - h, v[1])) || (Math.abs(v[0] - box[2]) < 1e-6 && f.open(v[0] + h, v[1]))) ||
    (grid(v[1]) && ((Math.abs(v[1] - box[1]) < 1e-6 && f.open(v[0], v[1] - h)) || (Math.abs(v[1] - box[3]) < 1e-6 && f.open(v[0], v[1] + h))));
  // Its corners lie where the roads put them, but those on a line of the place's own grid (FINE_STEP, its squares cut corner to corner as
  // site.ts does) on the line between its ends there, and so any point made on its edges: as the shapes beside it draw them. Where a road's
  // bank or the rails of a track bend the land that line bends too, for the shapes on both sides of it alike (seam).
  const at = (x: number, z: number): number => roadbed(x, z, plane(x, z));
  const X = (k: number): number => box[0] + k * FINE_STEP, Z = (k: number): number => box[1] + k * FINE_STEP, e6 = 1e-6;
  /** The line of that grid a place is on, by its ends, and how far along it. */
  const lineAt = (v: P): readonly [ax: number, az: number, bx: number, bz: number, t: number] | undefined => {
    const fx = (v[0] - box[0]) / FINE_STEP, fz = (v[1] - box[1]) / FINE_STEP, i = Math.floor(fx + 1e-9), j = Math.floor(fz + 1e-9), u = fx - i, w = fz - j;
    if (u < e6 && w < e6) return undefined; // a corner of the grid
    if (u < e6) return [X(i), Z(j), X(i), Z(j + 1), w];
    if (w < e6) return [X(i), Z(j), X(i + 1), Z(j), u];
    if (Math.abs(u + w - 1) >= e6 && Math.abs(u - w) >= e6) return undefined;
    return aslant(X(i) + h / 2, Z(j) + h / 2) ? (Math.abs(u - w) < e6 ? [X(i), Z(j), X(i + 1), Z(j + 1), w] : undefined) : Math.abs(u + w - 1) < e6 ? [X(i + 1), Z(j), X(i), Z(j + 1), w] : undefined;
  };
  let seams = lined.get(f); if (!seams) lined.set(f, seams = new Map());
  /**
   * Such a line as distances along it, from 0 to 1, with their heights: its ends, and between them as few points as keep it within TOL of the
   * roads (LOOSE off them), first where the land bends beside roads and rails, then halfway between, as an edge of the map's grid (finer).
   */
  const seam = (ax: number, az: number, bx: number, bz: number): number[] => {
    const k = `${box[0]},${box[1]} ${ax},${az},${bx},${bz}`; let e = seams!.get(k);
    if (!e) {
      const dx = bx - ax, dz = bz - az, bed = bedAt((ax + bx) / 2, (az + bz) / 2), lo: [number, number] = [Math.min(ax, bx), Math.min(az, bz)], hi: [number, number] = [Math.max(ax, bx), Math.max(az, bz)], put: [number, number, number][] = [];
      const l = bed ? [...bed.creases(...lo, ...hi, f.land, LEAST), ...bed.flanks(...lo, ...hi)] : [];
      const look = (t: number): [t: number, y: number, slack: number] => { const x = ax + dx * t, z = az + dz * t, y = at(x, z); return [t, y, bedAt(x, z)?.inside ? TOL : f.way(x, z) ? WAY : LOOSE]; };
      e = [0, at(ax, az), 1, at(bx, bz)];
      for (let i = 0; i < l.length; i += 4) {
        const cx = l[i + 2] - l[i], cz = l[i + 3] - l[i + 1], n = dx * cz - dz * cx; if (Math.abs(n) < 1e-9) continue;
        const t = ((l[i] - ax) * cz - (l[i + 1] - az) * cx) / n, u = ((l[i] - ax) * dz - (l[i + 1] - az) * dx) / n;
        if (u > -E && u < 1 + E && t * FINE_STEP > NEAR && (1 - t) * FINE_STEP > NEAR) put.push(look(t));
      }
      for (;;) {
        let best = -1, most = 0;
        put.forEach(([t, y, slack], i) => { const miss = Math.abs(y - bent(e!, t)) - slack; if (miss > most && e!.every((q, j) => j % 2 || Math.abs(q - t) * FINE_STEP > NEAR)) { most = miss; best = i; } });
        if (best < 0) break;
        let i = 0; while (e[i] < put[best][0]) i += 2; e.splice(i, 0, put[best][0], put[best][1]);
      }
      const out = [e[0], e[1]], fill = (t0: number, h0: number, t1: number, h1: number, d: number): void => {
        if (d >= DEPTH - 1 || (t1 - t0) * FINE_STEP < 4 * NEAR) return;
        let [m, y, slack] = look((t0 + t1) / 2); if (Math.abs(y - (h0 + h1) / 2) <= slack) return;
        const b = turned((s) => look(s / FINE_STEP)[1], t0 * FINE_STEP, h0, t1 * FINE_STEP, h1); if (b) { m = b[0] / FINE_STEP; y = b[1]; }
        fill(t0, h0, m, y, d + 1); out.push(m, y); fill(m, y, t1, h1, d + 1);
      };
      for (let i = 2; i < e.length; i += 2) { fill(e[i - 2], e[i - 1], e[i], e[i + 1], 0); out.push(e[i], e[i + 1]); }
      seams!.set(k, e = out);
    }
    return e;
  };
  // By the rails alone it is cut only where they keep the land down: at a corner, along a line of the grid, or within.
  if (!near && p.every((q, i) => {
    const r = p[(i + 1) % p.length], m = lineAt([(q[0] + r[0]) / 2, (q[1] + r[1]) / 2, 0]);
    return Math.abs(at(q[0], q[1]) - q[2]) < STILL && (!m || seam(m[0], m[1], m[2], m[3]).length <= 4);
  })) { const l = b.tops(lx, lz, hx, hz); let over = false; for (let i = 0; i < l.length && !over; i += 6) over = plane(l[i], l[i + 1]) > l[i + 2] && holds(p, l[i], l[i + 1]); if (!over) return bankOnly(); }
  const line = (v: P): number | undefined => { const l = lineAt(v); return l && bent(seam(l[0], l[1], l[2], l[3]), l[4]); };
  const ring: P[] = [];
  p.forEach((q, i) => {
    const r = p[(i + 1) % p.length]; ring.push([q[0], q[1], NaN]);
    if (on(q) && on(r) && (Math.abs(q[0] - r[0]) < 1e-6 || Math.abs(q[1] - r[1]) < 1e-6)) { for (const [x, z] of f.between(q[0], q[1], r[0], r[1])) ring.push([x, z, NaN]); return; }
    const put: P[] = bends(q, r, b).map(([x, z]) => [x, z, roadbed(x, z, plane(x, z))]), far = (v: P): number => Math.hypot(v[0] - q[0], v[1] - q[1]);
    const m = lineAt([(q[0] + r[0]) / 2, (q[1] + r[1]) / 2, 0]);
    if (m) {
      const [ax, az, cx, cz] = m, dx = cx - ax, dz = cz - az, t = (v: P): number => ((v[0] - ax) * dx + (v[1] - az) * dz) / (dx * dx + dz * dz), off = (v: P): number => Math.abs((v[0] - ax) * dz - (v[1] - az) * dx), t0 = Math.min(t(q), t(r)), t1 = Math.max(t(q), t(r));
      if (off(q) < 1e-5 && off(r) < 1e-5) { const l = seam(ax, az, cx, cz); for (let k = 2; k < l.length - 2; k += 2) { const v: P = [ax + dx * l[k], az + dz * l[k], NaN]; if (l[k] > t0 + 1e-3 && l[k] < t1 - 1e-3 && put.every((o) => Math.hypot(o[0] - v[0], o[1] - v[1]) > NEAR)) put.push(v); } }
    }
    ring.push(...put.sort((v, w) => far(v) - far(w)));
  });
  /** STOPS: beside a metro platform the land has its own height all along, not that of the line between two corners. */
  const sheer = (v: P): number | undefined => { const y = at(v[0], v[1]); return bedAt(v[0], v[1])?.sheer ? y : undefined; };
  const own = (v: P): number => (on(v) ? f.rim(v[0], v[1]) : sheer(v) ?? line(v) ?? at(v[0], v[1]));
  for (const v of ring) if (Number.isNaN(v[2])) v[2] = own(v);
  const along = (v: P): number | undefined => {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
      const t = ((v[0] - a[0]) * dx + (v[1] - a[1]) * dz) / (l2 || 1);
      if (t >= 0 && t <= 1 && Math.abs((v[0] - a[0]) * dz - (v[1] - a[1]) * dx) < 1e-6 * Math.sqrt(l2)) return a[2] + (b[2] - a[2]) * t;
    }
    return undefined;
  };
  const height = (q: P[]): void => {
    for (const v of q) if (Number.isNaN(v[2])) v[2] = on(v) ? f.rim(v[0], v[1]) : along(v) ?? own(v);
  };
  const probe = (x: number, z: number): [number, number] => { const h = roadbed(x, z, plane(x, z)); return [h - plane(x, z), bedAt(x, z)?.inside ? TOL : f.way(x, z) ? WAY : LOOSE]; };
  const pieces = refine(ring, b.creases(lx, lz, hx, hz, f.land, LEAST), [lx, lz, hx, hz], height, plane, probe, [], b.station((lx + hx) / 2, (lz + hz) / 2), rails(lx, lz, hx, hz, plane), false, false, BOLD);
  // Keep new points on shared edges in line with their ends, even if the other side stayed whole.
  if (join(ring)) for (const q of pieces) for (const v of q) if (!ring.includes(v)) v[2] = along(v) ?? v[2];
  for (const q of pieces) lay(out, q, cx, cz, x0, z0, span, f);
  return true;
}
