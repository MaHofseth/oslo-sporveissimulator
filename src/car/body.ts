/**
 * The shape of the van's bodywork, and what is needed to lay things on it. Local -z is forward, y = 0 is the road.
 *
 * The body is a stack of outlines seen from above, one for each height: a rounded nose, two long sides and a rounded tail.
 * A place on it is (s, y): s runs from the middle of the nose (0) round the corner to the side (1), along it (to 2) and round
 * to the middle of the tail (3). Everything is made for the right side, x > 0, and mirrored.
 */
import * as THREE from 'three';

/** Height, half the width, z of the nose in the middle, of the side's front and rear end and of the tail; then how square the corners are, front and rear. */
type Row = readonly [y: number, half: number, nose: number, from: number, to: number, tail: number, front: number, rear: number];
const ROWS: readonly Row[] = [
  [0.225, 0.895, -2.42, -2.16, 2.3, 2.49, 2.3, 4], [0.26, 0.928, -2.49, -2.16, 2.32, 2.545, 2.3, 4], [0.335, 0.948, -2.53, -2.16, 2.33, 2.572, 2.3, 4], [0.36, 0.941, -2.54, -2.16, 2.33, 2.577, 2.3, 4],
  [0.42, 0.939, -2.55, -2.16, 2.33, 2.58, 2.3, 4], [0.5, 0.943, -2.558, -2.16, 2.33, 2.58, 2.3, 4], [0.535, 0.949, -2.56, -2.16, 2.33, 2.577, 2.3, 4], [0.57, 0.95, -2.559, -2.16, 2.32, 2.55, 2.3, 4], [0.65, 0.948, -2.553, -2.16, 2.3, 2.54, 2.3, 4],
  [0.8, 0.944, -2.52, -2.16, 2.3, 2.538, 2.3, 4], [0.9, 0.941, -2.468, -2.16, 2.3, 2.536, 2.3, 4], [0.95, 0.94, -2.42, -2.14, 2.3, 2.535, 2.3, 4], [1, 0.944, -2.345, -2.08, 2.3, 2.533, 2.3, 4],
  [1.022, 0.953, -2.3, -2.05, 2.3, 2.532, 2.3, 4], [1.035, 0.954, -2.265, -2.02, 2.3, 2.531, 2.3, 4], [1.05, 0.948, -2.22, -1.98, 2.3, 2.53, 2.3, 4], [1.1, 0.941, -2.05, -1.8, 2.295, 2.527, 2.4, 4],
  [1.14, 0.936, -1.885, -1.62, 2.29, 2.524, 2.5, 4], [1.17, 0.932, -1.77, -1.5, 2.285, 2.52, 2.6, 4], [1.25, 0.92, -1.63, -1.365, 2.275, 2.512, 2.7, 4], [1.45, 0.882, -1.3, -1.03, 2.24, 2.482, 2.7, 4],
  [1.65, 0.832, -0.96, -0.69, 2.2, 2.442, 2.7, 4], [1.75, 0.799, -0.78, -0.5, 2.165, 2.415, 2.7, 4], [1.8, 0.773, -0.665, -0.37, 2.13, 2.39, 2.6, 3.8], [1.84, 0.727, -0.53, -0.22, 2.06, 2.33, 2.5, 3.4],
  [1.87, 0.64, -0.35, -0.02, 1.95, 2.23, 2.4, 3], [1.89, 0.515, -0.13, 0.18, 1.8, 2.09, 2.3, 2.7], [1.902, 0.345, 0.13, 0.4, 1.6, 1.9, 2.2, 2.4], [1.908, 0.17, 0.4, 0.62, 1.4, 1.68, 2.1, 2.2], [1.91, 0, 0.8, 0.8, 1.2, 1.2, 2, 2],
];
export const FRONT = -2.56, REAR = 2.58, BOTTOM = ROWS[0][0], SILL = 0.335;
export const WHEEL = 0.335, AXLES = [-1.66, 1.54];
/** The openings for the wheels: a circle round each hub, open at the bottom, with a dark well behind it as deep as a front wheel at full lock reaches in. */
export const ARCH = 0.435, HUB = WHEEL, WELL = 0.62;
/** How much wider the van is halfway along than at the ends of its sides. */
const BARREL = 0.012;

// Smooth curves through the rows that never swing past them.
const slopes = ROWS[0].map((_, c) => ROWS.map((r, i) => {
  if (!i || i === ROWS.length - 1) return i ? r[c] - ROWS[i - 1][c] : ROWS[1][c] - r[c];
  const a = r[c] - ROWS[i - 1][c], b = ROWS[i + 1][c] - r[c];
  return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
}));
function read(v: number, c: number): number {
  const i = Math.max(0, Math.min(ROWS.length - 2, Math.floor(v))), t = Math.max(0, Math.min(1, v - i)), a = ROWS[i][c], b = ROWS[i + 1][c];
  return a + t * (slopes[c][i] + t * (3 * (b - a) - 2 * slopes[c][i] - slopes[c][i + 1] + t * (2 * (a - b) + slopes[c][i] + slopes[c][i + 1])));
}
/** Where a curve that only rises from row `from` on reaches a value. */
function find(c: number, value: number, from = 0, to = ROWS.length - 1): number {
  const up = ROWS[to][c] > ROWS[from][c];
  for (let k = 0; k < 40; k++) { const m = (from + to) / 2; if (read(m, c) < value === up) from = m; else to = m; }
  return (from + to) / 2;
}
const known = new Map<number, number>();
const row = (y: number): number => { let v = known.get(y); if (v === undefined) known.set(y, v = y <= BOTTOM ? 0 : find(0, y)); return v; };

function place(s: number, v: number, to: THREE.Vector3): THREE.Vector3 {
  const y = read(v, 0), half = read(v, 1), from = read(v, 3), end = read(v, 4);
  if (s > 1 && s < 2) {
    const z = from + (end - from) * (s - 1);
    let x = half * (1 + BARREL * (1 - (2 * s - 3) ** 2));
    for (const a of AXLES) x += 0.011 * Math.exp(-(((Math.hypot(z - a, y - HUB) - ARCH) / 0.05) ** 2)); // the lip round a wheel
    return to.set(x, y, z);
  }
  const nose = s <= 1, tip = read(v, nose ? 2 : 5), a = ((nose ? s : 3 - s) * Math.PI) / 2, p = 2 / read(v, nose ? 6 : 7);
  return to.set(half * Math.sign(a) * Math.abs(Math.sin(a)) ** p, y, tip + ((nose ? from : end) - tip) * (1 - Math.max(0, Math.cos(a)) ** p));
}
/** A place on the body and which way is out of it. */
export interface Spot { p: THREE.Vector3; n: THREE.Vector3 }
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
export function spot(s: number, y: number): Spot {
  const v = row(y);
  place(s + 0.004, v, a).sub(place(s - 0.004, v, b)); place(s, Math.min(ROWS.length - 1, v + 0.04), c).sub(place(s, Math.max(0, v - 0.04), d));
  const n = c.clone().cross(a);
  return { p: place(s, v, new THREE.Vector3()), n: n.lengthSq() < 1e-16 ? n.set(0, 1, 0) : n.normalize() };
}
/** Turns a place seen from the side, or from ahead or behind, into one on the body. */
export function fromSide(z: number, y: number): number {
  const v = row(y), [tip, from, to, end] = [2, 3, 4, 5].map((k) => read(v, k)), corner = (f: number, p: number) => (2 / Math.PI) * Math.acos(Math.max(0, Math.min(1, 1 - f)) ** (p / 2));
  return z < from ? corner((z - tip) / (from - tip), read(v, 6)) : z > to ? 3 - corner((end - z) / (end - to), read(v, 7)) : 1 + (z - from) / (to - from);
}
export function fromEnd(x: number, y: number, rear = false): number {
  const v = row(y), s = (2 / Math.PI) * Math.asin(Math.min(1, Math.abs(x) / read(v, 1)) ** (read(v, rear ? 7 : 6) / 2)) * Math.sign(x);
  return rear ? 3 - s : s;
}
export const onSide = (z: number, y: number): Spot => spot(fromSide(z, y), y);
export const onEnd = (x: number, y: number, rear = false): Spot => { const q = spot(fromEnd(Math.abs(x), y, rear), y); if (x < 0) { q.p.x *= -1; q.n.x *= -1; } return q; };
/** Half the width at a height. */
export const side = (z: number, y: number): number => onSide(z, y).p.x;
/** How high the body is along its middle. */
export const top = (z: number): number => read(z < 1 ? find(2, z, 6) : find(5, z, 6), 0);

/** Triangles facing the way of their normals. */
export class Faces {
  private readonly pos: number[] = []; private readonly nor: number[] = [];
  tri(...q: Spot[]): void {
    a.subVectors(q[1].p, q[0].p).cross(b.subVectors(q[2].p, q[0].p));
    if (a.lengthSq() < 1e-14) return;
    for (const k of a.dot(c.copy(q[0].n).add(q[1].n).add(q[2].n)) < 0 ? [0, 2, 1] : [0, 1, 2]) { this.pos.push(...q[k].p.toArray()); this.nor.push(...q[k].n.toArray()); }
  }
  quad(p: Spot, q: Spot, r: Spot, s: Spot): void { this.tri(p, q, r); this.tri(p, r, s); }
  /** Between rows of places, as many in each. */
  rows(rows: Spot[][]): this { for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[i].length; j++) this.quad(rows[i - 1][j - 1], rows[i][j - 1], rows[i][j], rows[i - 1][j]); return this; }
  done(): THREE.BufferGeometry { return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); }
}
/** The same on the other side. */
export function mirrored(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const m = (g.index ? g.toNonIndexed() : g.clone()), swap = (name: string, flip: boolean) => {
    const t = m.getAttribute(name); if (!t) return;
    const arr = t.array as Float32Array, n = t.itemSize;
    if (flip) for (let i = 0; i < arr.length; i += n) arr[i] *= -1;
    for (let i = 0; i < arr.length; i += n * 3) for (let k = 0; k < n; k++) { const q = arr[i + n + k]; arr[i + n + k] = arr[i + 2 * n + k]; arr[i + 2 * n + k] = q; }
  };
  swap('position', true); swap('normal', true); swap('uv', false);
  return m;
}

export type Outline = [s: number, y: number][];
/** A polygon with rounded corners, with points no further apart than `step`. Its own coordinates are in metres. */
export function rounded(points: readonly (readonly [x: number, y: number, r?: number])[], step = 0.16): [number, number][] {
  const out: [number, number][] = [], n = points.length, near = points.map(([x, y, r = 0], i) => [points[(i + n - 1) % n], points[(i + 1) % n]].map(([u, v]) => { const l = Math.hypot(u - x, v - y), f = Math.min(r / l, 0.5); return [x + (u - x) * f, y + (v - y) * f]; }));
  points.forEach(([x, y, r = 0], i) => {
    const [p, q] = near[i], m = r ? 4 : 0;
    for (let k = 0; k <= m; k++) { const t = m ? k / m : 0; out.push([(1 - t) ** 2 * p[0] + 2 * t * (1 - t) * x + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * y + t * t * q[1]]); }
    const [e] = near[(i + 1) % n], more = Math.floor(Math.hypot(e[0] - q[0], e[1] - q[1]) / step);
    for (let k = 1; k <= more; k++) out.push([q[0] + ((e[0] - q[0]) * k) / (more + 1), q[1] + ((e[1] - q[1]) * k) / (more + 1)]);
  });
  return out;
}
export const sideways = (points: Parameters<typeof rounded>[0], step?: number): Outline => rounded(points, step).map(([z, y]) => [fromSide(z, y), y]);
/** Metres for each step of s, about, at the nose. */
const NOSE = 1.25;
const across = (points: Parameters<typeof rounded>[0], step?: number): Outline => rounded(points.map(([s, y, r]) => [s * NOSE, y, r]), step).map(([x, y]) => [x / NOSE, y]);

/** An opening: the cells of the body's own grid it lies in, its outline, and a point from where all of that is seen. `open` is one that a side of the cells cuts off. */
export interface Hole { cells: [s0: number, s1: number, y0: number, y1: number]; outline: Outline; middle: [s: number, y: number]; wide: number; open?: boolean }
const LONG = 4.49, column = (z: number) => 1 + (z + 2.16) / LONG;
const arch = (axle: number): Outline => { const low = Math.asin((HUB - BOTTOM) / ARCH), n = 30; return Array.from({ length: n + 1 }, (_, i) => { const t = -low + ((Math.PI + 2 * low) * i) / n, y = i && i < n ? HUB + ARCH * Math.sin(t) : BOTTOM; return [fromSide(axle + ARCH * Math.cos(t), y), y]; }); };
/** The glass of the front doors, all of it: the small triangle ahead too. */
export const DOOR: Outline = sideways([[-1.45, 1.158, 0.04], [-0.24, 1.218, 0.03], [-0.215, 1.765, 0.05], [-0.435, 1.768, 0.12]]);
export const LAMP = across([[0.345, 0.7, 0.03], [0.6, 0.655, 0.05], [0.93, 0.74, 0.05], [0.985, 0.885, 0.03], [0.62, 0.848, 0.12], [0.335, 0.79, 0.03]], 0.07);
/** From straight down, against the clock as seen from outside the right side. */
const turn = ([s, y]: readonly [number, number], [ms, my]: readonly [number, number], wide: number): number => { const t = Math.atan2(y - my, (s - ms) * wide); return t < -Math.PI / 2 - 1e-9 ? t + 2 * Math.PI : t; };
/** The right half of an outline across the middle of the nose, from its lower edge up. */
const halfway = (points: Parameters<typeof rounded>[0]): Outline => { const all = across([[0, points[0][1]], ...points, [0, points[points.length - 1][1]]], 0.05); return all.slice(0, 1 + all.findIndex(([s], i) => i > 0 && !s)); };
export const GRILLE = halfway([[0.262, 0.66, 0.03], [0.292, 0.795, 0.02]]), INTAKE = halfway([[0.4, 0.29, 0.03], [0.44, 0.425, 0.03]]);
export const HOLES: Readonly<Record<'front' | 'rear' | 'door' | 'lamp' | 'grille' | 'intake', Hole>> = {
  front: { cells: [1, column(-1.18), BOTTOM, 0.86], outline: arch(AXLES[0]), middle: [fromSide(AXLES[0], HUB), HUB], wide: LONG, open: true },
  rear: { cells: [column(1.06), column(2.02), BOTTOM, 0.86], outline: arch(AXLES[1]), middle: [fromSide(AXLES[1], HUB), HUB], wide: LONG, open: true },
  door: { cells: [1, column(-0.15), 1.12, 1.8], outline: DOOR, middle: [fromSide(-0.55, 1.47), 1.47], wide: 3.2 },
  lamp: { cells: [0.31, 1, 0.61, 0.9], outline: LAMP, middle: [0.66, 0.765], wide: NOSE },
  grille: { cells: [0, 0.31, 0.61, 0.86], outline: GRILLE, middle: [0, 0.7275], wide: NOSE, open: true },
  intake: { cells: [0, 0.5, 0.26, 0.45], outline: INTAKE, middle: [0, 0.3575], wide: NOSE, open: true },
};
/** The windscreen, in cells. */
export const SCREEN = { to: 0.8, low: 1.19, high: 1.785 } as const;
/** The grid. Every opening's cells end on a line of it, and the creases have lines close by. */
const COLUMNS = [0, 0.1, 0.2, 0.31, 0.4, 0.5, 0.6, 0.7, SCREEN.to, 0.9, 1, ...[-1.82, -1.5, -1.18, -0.85, -0.5, -0.15, 0.2, 0.55, 0.82, 1.06, 1.38, 1.7, 2.02, 2.18].map(column), 2, 2.1, 2.2, 2.3, 2.4, 2.5, 2.65, 2.82, 3];
export const LEVELS = [BOTTOM, 0.26, 0.3, SILL, 0.36, 0.45, 0.515, 0.535, 0.57, 0.61, 0.7, 0.8, 0.86, 0.9, 0.95, 1.005, 1.022, 1.035, 1.05, 1.085, 1.12, 1.155, SCREEN.low, 1.25, 1.37, 1.51, 1.65, 1.73, SCREEN.high, 1.8, 1.823, 1.845, 1.865, 1.88, 1.892, 1.902, 1.908, 1.91];

function cells(keep: (s0: number, s1: number, y0: number, y1: number) => boolean): THREE.BufferGeometry {
  const f = new Faces(), grid = LEVELS.map((y) => COLUMNS.map((s) => spot(s, y)));
  for (let j = 1; j < LEVELS.length; j++) for (let i = 1; i < COLUMNS.length; i++) if (keep(COLUMNS[i - 1], COLUMNS[i], LEVELS[j - 1], LEVELS[j])) f.quad(grid[j - 1][i - 1], grid[j - 1][i], grid[j][i], grid[j][i - 1]);
  return f.done();
}
const E = 1e-6, inside = ([a0, a1, b0, b1]: readonly number[], s0: number, s1: number, y0: number, y1: number) => s0 > a0 - E && s1 < a1 + E && y0 > b0 - E && y1 < b1 + E;
const screen = [0, SCREEN.to, SCREEN.low, SCREEN.high];
/** One side of the bodywork without the openings and what is close round them. */
export const shell = (): THREE.BufferGeometry => cells((...q) => !inside(screen, ...q) && !Object.values(HOLES).some((h) => inside(h.cells, ...q)));
export const windscreen = (): THREE.BufferGeometry => cells((...q) => inside(screen, ...q));
/** The bonnet as it is seen from the driver's seat. */
export const bonnet = (): THREE.BufferGeometry => cells((_, s1, y0, y1) => s1 < 1.12 && y0 > 0.9 - E && y1 < SCREEN.low + E);

/** Bodywork round an opening: from the lines of the grid in to its outline. */
export function surround({ cells: [s0, s1, y0, y1], outline, middle, wide, open }: Hole): THREE.BufferGeometry {
  const S = COLUMNS.filter((s) => s > s0 - E && s < s1 + E), Y = LEVELS.filter((y) => y > y0 - E && y < y1 + E), f = new Faces(), at = (q: readonly [number, number]) => turn(q, middle, wide);
  type Turned = { q: [number, number]; t: number };
  const order = (list: [number, number][]): Turned[] => {
    const out = list.map((q) => ({ q, t: at(q) })).filter(({ q }, i, all) => all.findIndex(({ q: o }) => Math.hypot(o[0] - q[0], o[1] - q[1]) < 1e-9) === i).sort((p, q) => p.t - q.t);
    return open ? out : [...out, { q: out[0].q, t: out[0].t + 2 * Math.PI }];
  };
  const rim: [number, number][] = [...S.map((s): [number, number] => [s, y1]), ...Y.map((y): [number, number] => [s1, y])];
  if (s0 > 0) rim.push(...Y.map((y): [number, number] => [s0, y])); // what lies in the middle of the nose goes on in the other half
  if (y0 > BOTTOM) rim.push(...S.map((s): [number, number] => [s, y0]));
  const edge = order(rim), hole = order(outline.map((q) => [...q]));
  const out = (t: number): [number, number] => { if (!open) t += 2 * Math.PI * (t < edge[0].t ? 1 : t > edge[edge.length - 1].t ? -1 : 0); let i = 1; while (i < edge.length - 1 && edge[i].t < t) i++; const p = edge[i - 1], q = edge[i], k = Math.max(0, Math.min(1, (t - p.t) / (q.t - p.t || 1))); return [p.q[0] + (q.q[0] - p.q[0]) * k, p.q[1] + (q.q[1] - p.q[1]) * k]; };
  const rings = [0, 0.45].map((k) => hole.map(({ q, t }) => { const o = k ? out(t) : q; return spot(q[0] + (o[0] - q[0]) * k, q[1] + (o[1] - q[1]) * k); }));
  f.rows(rings);
  const last = rings[1], far = edge.map(({ q }) => spot(...q));
  let i = 0, j = 0;
  while (i < far.length - 1 || j < last.length - 1) {
    if (j === last.length - 1 || (i < far.length - 1 && edge[i + 1].t <= hole[j + 1].t)) f.tri(far[i], far[++i], last[j]); else f.tri(far[i], last[++j], last[j - 1]);
  }
  return f.done();
}

/** Something on the body inside an outline, `out` metres off it: glass, or the floor of an opening. */
export function panel(outline: Outline, [ms, my]: readonly [number, number], out: number, open = false, rings = 3): THREE.BufferGeometry {
  const list = open ? outline : [...outline, outline[0]];
  return new Faces().rows(Array.from({ length: rings + 1 }, (_, k) => list.map(([s, y]) => raised(spot(ms + ((s - ms) * k) / rings, my + ((y - my) * k) / rings), out)))).done();
}
export const raised = ({ p, n }: Spot, out: number): Spot => ({ p: p.clone().addScaledVector(n, out), n });
/** The sides of an opening, so far in. */
export function sides(outline: Outline, [ms, my]: readonly [number, number], deep: number, open = false, from = 0): THREE.BufferGeometry {
  const mid = spot(ms, my).p, list = (open ? outline : [...outline, outline[0]]).map((q) => { const e = spot(...q), n = mid.clone().sub(e.p); return { e, n: n.addScaledVector(e.n, -n.dot(e.n)).normalize() }; });
  return new Faces().rows([from, -deep].map((o) => list.map(({ e, n }) => ({ p: e.p.clone().addScaledVector(e.n, o), n })))).done();
}
/** Places along a line of points: wherever it meets a line of the grid, as the body is straight between those, and no further apart along it than `step`. */
export function path(points: readonly (readonly [number, number])[], on: (u: number, y: number) => Spot = onSide, step = 0.25): Spot[] {
  const out: Spot[] = [on(...points[0])];
  for (let i = 1; i < points.length; i++) {
    const [[u, y], [v, z]] = [points[i - 1], points[i]], n = Math.max(1, Math.ceil(Math.abs(v - u) / step)), parts = new Set(Array.from({ length: n }, (_, k) => (k + 1) / n));
    if (z !== y) for (const l of LEVELS) { const t = (l - y) / (z - y); if (t > 0.02 && t < 0.98) parts.add(t); }
    for (const t of [...parts].sort((p, q) => p - q)) out.push(on(u + (v - u) * t, y + (z - y) * t));
  }
  return out;
}
/**
 * A strip along a line. `section` is how it looks from its end: how far across, how far out, and how much it leans that way, where that
 * is not to be worked out from its shape. Along a line that runs to the rear, across is down.
 */
export function strip(line: Spot[], section: readonly (readonly [across: number, out: number, lean?: number])[], closed = false): THREE.BufferGeometry {
  const n = line.length, rows = line.map(({ p, n: up }, i) => {
    const prev = line[closed ? (i + n - 1) % n : Math.max(0, i - 1)].p, next = line[closed ? (i + 1) % n : Math.min(n - 1, i + 1)].p, over = up.clone().cross(next.clone().sub(prev)).normalize();
    return section.map(([x, o, lean], k) => {
      const [f, g] = [section[Math.max(0, k - 1)], section[Math.min(section.length - 1, k + 1)]], t = lean ?? Math.atan2(-(g[1] - f[1]), g[0] - f[0]);
      return { p: p.clone().addScaledVector(over, x).addScaledVector(up, o), n: up.clone().multiplyScalar(Math.cos(t)).addScaledVector(over, Math.sin(t)).normalize() };
    });
  });
  return new Faces().rows(closed ? [...rows, rows[0]] : rows).done();
}
/** The dark wells behind the openings on one side: a round roof, open below, and a wall at the inner end. */
export function wells(): THREE.BufferGeometry {
  const f = new Faces(), wall = new THREE.Vector3(1, 0, 0);
  for (const [axle, { outline }] of [[AXLES[0], HOLES.front], [AXLES[1], HOLES.rear]] as const) {
    const outer = outline.map(([s, y]) => { const { p } = spot(s, y); return { p, n: new THREE.Vector3(0, HUB - p.y, axle - p.z).normalize() }; }), far = side(axle, 0.6) - WELL;
    const inner = outer.map(({ p, n }) => ({ p: p.clone().setX(far), n })), hub: Spot = { p: new THREE.Vector3(far, BOTTOM, axle), n: wall };
    f.rows([outer, inner]);
    for (let i = 1; i < inner.length; i++) f.tri(hub, { p: inner[i - 1].p, n: wall }, { p: inner[i].p, n: wall });
  }
  return f.done();
}
