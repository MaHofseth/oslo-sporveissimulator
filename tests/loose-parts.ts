// Finds what hangs in the air on a model: pieces of its paint that touch nothing that leads to the body.
import type * as THREE from 'three';

type V = readonly [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], clamp = (v: number) => Math.min(1, Math.max(0, v));
/** How far apart two lines are, squared, each from one end to the other. */
function lines(p: V, p1: V, q: V, q1: V): number {
  const u = sub(p1, p), v = sub(q1, q), w = sub(p, q), a = dot(u, u), e = dot(v, v), f = dot(v, w), c = dot(u, w), b = dot(u, v), k = a * e - b * b;
  let s = k > 1e-12 ? clamp((b * f - c * e) / k) : 0, t = e > 1e-12 ? (b * s + f) / e : 0;
  if (t < 0 || t > 1) { t = clamp(t); s = a > 1e-12 ? clamp((b * t - c) / a) : 0; }
  const d: V = [w[0] + u[0] * s - v[0] * t, w[1] + u[1] * s - v[1] * t, w[2] + u[2] * s - v[2] * t];
  return dot(d, d);
}
/** Whether a place over or under a triangle is nearer to it than `by`, or a line from `p` to `q` goes through it. */
function through(p: V, q: V, [a, b, c]: V[], by: number): boolean {
  const n = cross(sub(b, a), sub(c, a)), l = Math.sqrt(dot(n, n)); if (l < 1e-10) return false;
  const h = dot(sub(p, a), n) / l, k = dot(sub(q, a), n) / l;
  const over = (r: V) => dot(cross(sub(b, a), sub(r, a)), n) >= 0 && dot(cross(sub(c, b), sub(r, b)), n) >= 0 && dot(cross(sub(a, c), sub(r, c)), n) >= 0;
  if (Math.abs(h) < by && over(p)) return true;
  if (h * k >= 0) return false;
  const t = h / (h - k); return over([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]);
}
/** Whether two triangles touch or cross, or lie nearer to each other than `by`. */
function touch(a: V[], b: V[], by: number): boolean {
  for (let k = 0; k < 3; k++) { if (Math.min(a[0][k], a[1][k], a[2][k]) - by > Math.max(b[0][k], b[1][k], b[2][k]) || Math.min(b[0][k], b[1][k], b[2][k]) - by > Math.max(a[0][k], a[1][k], a[2][k])) return false; }
  for (let i = 0; i < 3; i++) {
    if (through(a[i], a[(i + 1) % 3], b, by) || through(b[i], b[(i + 1) % 3], a, by)) return true;
    for (let j = 0; j < 3; j++) if (lines(a[i], a[(i + 1) % 3], b[j], b[(j + 1) % 3]) < by * by) return true;
  }
  return false;
}

export interface Piece { triangles: number; min: V; max: V; colour: string }
/** The pieces that hang loose, the largest first. What touches is joined, and the body is the piece that reaches furthest, with all that is joined to it. */
export function loose(g: THREE.BufferGeometry, by = 0.01): Piece[] {
  const { position: p, color: c } = g.attributes, n = p.count / 3, tris: V[][] = [], of = Array.from({ length: n }, (_, i) => i);
  const root = (i: number): number => { while (of[i] !== i) i = of[i] = of[of[i]]; return i; }, join = (a: number, b: number) => { const i = root(a), j = root(b); if (i !== j) of[Math.max(i, j)] = Math.min(i, j); };
  for (let i = 0; i < n; i++) tris.push([0, 1, 2].map((k) => [p.getX(i * 3 + k), p.getY(i * 3 + k), p.getZ(i * 3 + k)] as const));
  // Those with a corner in common first, which leaves far fewer to measure.
  const seen = new Map<string, number>();
  tris.forEach((t, i) => { for (const v of t) { const key = v.map((q) => Math.round(q * 1000)).join(), o = seen.get(key); if (o === undefined) seen.set(key, i); else join(i, o); } });
  const CELL = 0.2, cells = new Map<string, number[]>();
  tris.forEach((t, i) => {
    const [a, b] = [Math.min, Math.max].map((f, e) => [0, 1, 2].map((k) => Math.floor((f(t[0][k], t[1][k], t[2][k]) + (e ? by : -by)) / CELL)));
    for (let x = a[0]; x <= b[0]; x++) for (let y = a[1]; y <= b[1]; y++) for (let z = a[2]; z <= b[2]; z++) { const key = `${x},${y},${z}`, l = cells.get(key); if (l) l.push(i); else cells.set(key, [i]); }
  });
  for (const l of cells.values()) for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) if (root(l[i]) !== root(l[j]) && touch(tris[l[i]], tris[l[j]], by)) join(l[i], l[j]);
  const pieces = new Map<number, { triangles: number; min: number[]; max: number[]; colour: string }>();
  tris.forEach((t, i) => {
    const r = root(i); let q = pieces.get(r);
    if (!q) pieces.set(r, q = { triangles: 0, min: [9e9, 9e9, 9e9], max: [-9e9, -9e9, -9e9], colour: [c.getX(i * 3), c.getY(i * 3), c.getZ(i * 3)].map((v) => v.toFixed(2)).join() });
    q.triangles++; for (const v of t) for (let k = 0; k < 3; k++) { q.min[k] = Math.min(q.min[k], v[k]); q.max[k] = Math.max(q.max[k], v[k]); }
  });
  const size = (q: { min: number[]; max: number[] }) => Math.hypot(...q.min.map((v, k) => q.max[k] - v));
  return [...pieces.values()].sort((a, b) => size(b) - size(a)).slice(1) as unknown as Piece[];
}
