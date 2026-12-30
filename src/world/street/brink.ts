/**
 * The edge of a street that passes over the mouth of a tunnel, where the land beside it is cut away over the tube (Tracks.holes): a kerb of concrete along it.
 * What is cut away is only painted, a tenth of a metre fine at best, and would leave the street frayed with dark gaps.
 */
import { Mesher, rgb, type Vec } from '../mesh';

/** Bits of such edges, four numbers each: from x, z to x, z, with the street on the right. */
export type Edges = number[];

/** Metres: how wide the kerb is towards the street and away from it, how high it stands over the street, how far down its two sides go, how straight it is laid, and what is too short for one. */
const IN = 0.32, OUT = 0.14, HIGH = 0.13, DOWN = 1.3, UNDER = 0.3, STRAIGHT = 0.2, SHORT = 1;
const CONCRETE = rgb('#a9a69d'), SIDE = rgb('#7d7b74');
type Point = [x: number, z: number];

/** The bits joined to lines. */
export function lines(edges: Edges): Point[][] {
  const key = (x: number, z: number): string => `${Math.round(x * 20)}_${Math.round(z * 20)}`, from = new Map<string, number[]>(), used = new Set<number>(), out: Point[][] = [];
  for (let i = 0; i < edges.length; i += 4) { const k = key(edges[i], edges[i + 1]), l = from.get(k); if (l) l.push(i); else from.set(k, [i]); }
  const next = (x: number, z: number): number | undefined => {
    const a = Math.round(x * 20), b = Math.round(z * 20);
    for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const i of from.get(`${a + u}_${b + v}`) ?? []) if (!used.has(i)) return i;
    return undefined;
  };
  const ends = new Set<string>(); for (let i = 0; i < edges.length; i += 4) ends.add(key(edges[i + 2], edges[i + 3]));
  const order = Array.from({ length: edges.length / 4 }, (_, i) => i * 4).sort((a, b) => Number(ends.has(key(edges[a], edges[a + 1]))) - Number(ends.has(key(edges[b], edges[b + 1])))); // first those that nothing leads to
  for (const first of order) {
    if (used.has(first)) continue;
    const line: Point[] = [[edges[first], edges[first + 1]]]; let i: number | undefined = first;
    while (i !== undefined) { used.add(i); line.push([edges[i + 2], edges[i + 3]]); i = next(edges[i + 2], edges[i + 3]); }
    out.push(line);
  }
  return out;
}

/** A line with only the points it needs to stay within `by` metres of all of them. */
export function straight(p: Point[], by = STRAIGHT): Point[] {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); let far = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = l < 1e-6 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs(dx * (p[i][1] - a[1]) - dz * (p[i][0] - a[0])) / l; if (d > far) { far = d; at = i; } }
  return far <= by ? [a, b] : [...straight(p.slice(0, at + 1), by).slice(0, -1), ...straight(p.slice(at), by)];
}

/** The lines that get a kerb, the longest first: none too short, nor where another already lies, as where two tubes overlap. */
export function whole(edges: Edges): Point[][] {
  const off = (x: number, z: number, p: Point[]): number => Math.min(...p.slice(1).map((b, i) => { const a = p[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); }));
  const long = (p: Point[]): number => p.slice(1).reduce((sum, b, i) => sum + Math.hypot(b[0] - p[i][0], b[1] - p[i][1]), 0), out: Point[][] = [];
  for (const p of lines(edges).map((l) => straight(l)).filter((l) => long(l) >= SHORT).sort((a, b) => long(b) - long(a)))
    if (!out.some((o) => p.every(([x, z], i) => off(x, z, o) < IN && (!i || off((x + p[i - 1][0]) / 2, (z + p[i - 1][1]) / 2, o) < IN)))) out.push(p);
  return out;
}

/** Lays the kerbs along those of such edges that lie in the chunk at (x0, z0); `drawn` is the ground as it is drawn. */
export function kerbs(to: Mesher, edges: Edges, drawn: (x: number, z: number) => number, x0: number, z0: number, size: number): void {
  const mine = edges.filter((_, i) => { const k = i - (i % 4), x = (edges[k] + edges[k + 2]) / 2 - x0, z = (edges[k + 1] + edges[k + 3]) / 2 - z0; return x >= 0 && z >= 0 && x < size && z < size; });
  for (const p of whole(mine)) {
    // Long pieces follow the street's height every few metres.
    const q: Point[] = [p[0]]; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3) || 1; for (let k = 1; k <= n; k++) q.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
    const rows = q.map(([x, z], i): Vec[] => {
      const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], way = (s: Point, t: Point): Point => { const l = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1; return [-(t[1] - s[1]) / l, (t[0] - s[0]) / l]; };
      const u = way(i ? a : q[0], i ? q[i] : b), v = way(i < q.length - 1 ? q[i] : a, b), mx = u[0] + v[0], mz = u[1] + v[1], m = Math.max(0.6, (mx * mx + mz * mz) / 2), nx = mx / m, nz = mz / m; // to the right, longer in a corner
      const y = Math.max(drawn(x + nx * IN, z + nz * IN), drawn(x + nx * (IN + 0.3), z + nz * (IN + 0.3))) + HIGH, side = (o: number, h: number): Vec => [x + nx * o, h, z + nz * o];
      return [side(IN, y - HIGH - UNDER), side(IN, y), side(-OUT, y), side(-OUT, y - DOWN)];
    });
    for (let i = 1; i < rows.length; i++) { const [a, b] = [rows[i - 1], rows[i]]; for (let k = 0; k < 3; k++) to.quad(a[k], b[k], b[k + 1], a[k + 1], k === 1 ? CONCRETE : SIDE); }
    for (const [r, end] of [[rows[0], 0], [rows[rows.length - 1], 1]] as const) if (end) to.quad(r[0], r[3], r[2], r[1], SIDE); else to.quad(r[0], r[1], r[2], r[3], SIDE);
  }
}
