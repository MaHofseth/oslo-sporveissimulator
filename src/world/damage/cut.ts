/** Cuts holes in meshes and presses dents into them. Only the triangles close by are touched, and what comes out is a new geometry, so the old one can be put back. */
import * as THREE from 'three';
import { atOnce, type Pieces } from '../../breath';

/** A hole through a surface, seen from outside: x to the right, y up and z out of it. The outline runs counter-clockwise round the middle. */
export interface Hole { frame: THREE.Matrix4; ring: readonly (readonly [number, number])[]; /** How far out of the surface and how far into it things go. */ out: number; inn: number; /** What lies level and lower than this stays: the street. */ street?: number }
/** A push into a surface: where, which way, how wide and how deep, in the measure of whatever the mesh hangs on. */
export interface Dent { at: THREE.Vector3; way: THREE.Vector3; r: number; deep: number; seed: number; /** So many folds from its middle to its edge, 10 if not said: the fewer, the less work. */ folds?: number }

/** A corner of a piece: its place, and how much it has of each corner of the triangle it was cut from. */
type Corner = readonly [x: number, y: number, z: number, a: number, b: number, c: number];
type Piece = readonly Corner[];
type Plane = readonly [x: number, y: number, z: number, d: number];
const SPECK = 1e-6; // m2, pieces smaller than this are left out
const HAIR = 1e-4; // but one that is all but a line may reach into a hole with less than a speck: this share of it counts, too

const height = (p: Plane, c: Corner): number => p[0] * c[0] + p[1] * c[1] + p[2] * c[2] + p[3];
/** The two sides of a piece cut by a plane: what lies over it, and what lies under. */
export function split(piece: Piece, plane: Plane): [over: Piece, under: Piece] {
  const over: Corner[] = [], under: Corner[] = [];
  for (let i = 0; i < piece.length; i++) {
    const a = piece[i], b = piece[(i + 1) % piece.length], ha = height(plane, a), hb = height(plane, b);
    if (ha >= 0) over.push(a);
    if (ha <= 0) under.push(a);
    if (ha * hb < 0) { const f = ha / (ha - hb), m = a.map((v, k) => v + (b[k] - v) * f) as unknown as Corner; over.push(m); under.push(m); }
  }
  return [over.length > 2 ? over : [], under.length > 2 ? under : []];
}
const size = (p: Piece): number => { let x = 0, y = 0, z = 0; for (let i = 1; i < p.length - 1; i++) { const [a, b, c] = [p[0], p[i], p[i + 1]], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; x += uy * vz - uz * vy; y += uz * vx - ux * vz; z += ux * vy - uy * vx; } return Math.hypot(x, y, z) / 2; };

/** What is left of a triangle outside a hole. The hole is taken a slice at a time, from its middle to one side of its outline, as it need not be round. */
function outside(t: Piece, { ring, out, inn }: Hole): Piece[] {
  const [front, a] = split(t, [0, 0, 1, -out]), [mid, behind] = split(a, [0, 0, 1, inn]), kept = [front, behind].filter((p) => p.length);
  let left: Piece[] = mid.length ? [mid] : [];
  for (let i = 0; i < ring.length && left.length; i++) {
    const [px, py] = ring[i], [qx, qy] = ring[(i + 1) % ring.length], sides: Plane[] = [[-py, px, 0, 0], [qy, -qx, 0, 0], [-(qy - py), qx - px, 0, (qy - py) * px - (qx - px) * py]], next: Piece[] = [];
    for (const p of left) {
      let rest: Piece = p; const off: Piece[] = [];
      for (const s of sides) { if (!rest.length) break; const [over, under] = split(rest, s); if (under.length) off.push(under); rest = over; }
      const part = rest.length ? size(rest) : 0; if (part > SPECK || part > size(p) * HAIR) next.push(...off); else next.push(p); // it does not reach into this slice
    }
    left = next;
  }
  return [...kept, ...left];
}

type Plain = Float32Array | Int8Array | Uint8Array | Int16Array | Uint16Array | Uint32Array;
const BLOCK = 96; // triangles
/** The box round every so many triangles, in the mesh's own measure. Neighbours in the list are mostly neighbours in town, so nearly all can be passed over at once. */
const boxes = new WeakMap<THREE.BufferGeometry, { of: unknown; /** The corners as they were then. */ at: unknown; turn: number; box: Float32Array }>();
const places = (g: THREE.BufferGeometry): ArrayLike<number> => { const pos = g.attributes.position as THREE.BufferAttribute & { isInterleavedBufferAttribute?: boolean }; return !pos.isInterleavedBufferAttribute && !pos.normalized && pos.itemSize === 3 ? pos.array : Float32Array.from({ length: pos.count * 3 }, (_, i) => pos.getComponent((i / 3) | 0, i % 3)); };
const ends = (g: THREE.BufferGeometry): number => Math.min(g.index?.count ?? g.attributes.position.count, g.drawRange.start + g.drawRange.count) - 2;
/** Works that out ahead of time. Says how many triangles it had to look at. */
export function sorted(g: THREE.BufferGeometry): number { const had = boxes.get(g); if (had && had.of === (g.index ?? g.attributes.position)) return 0; blocks(g); return ends(g) / 3; }
const known = (g: THREE.BufferGeometry): Float32Array | undefined => { const at = g.attributes.position as THREE.BufferAttribute, had = boxes.get(g); return had?.of === (g.index ?? at) && had.at === at && had.turn === at.version ? had.box : undefined; };
function blocks(g: THREE.BufferGeometry): Float32Array { return known(g) ?? atOnce(sorting(g)); }
/** The same in pieces of a quarter of a millisecond or so, as the largest shapes take several of them. */
export function* sorting(g: THREE.BufferGeometry): Pieces<Float32Array> {
  const had = known(g); if (had) return had; const of = g.index ?? g.attributes.position, at = g.attributes.position as THREE.BufferAttribute, turn = at.version;
  const p = places(g), index = g.index?.array, start = g.drawRange.start, end = ends(g), n = Math.max(0, Math.ceil((end - start) / (BLOCK * 3))), box = new Float32Array(n * 6);
  if (!p.length) return new Float32Array(0); // packed, as it is far off (world/shapes.ts): nothing to be kept of that
  for (let k = 0; k < n; k++) {
    if (k % 64 === 63) yield;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity; const from = start + k * BLOCK * 3, to = Math.min(end + 2, from + BLOCK * 3);
    for (let i = from; i < to; i++) { const v = (index ? index[i] : i) * 3, x = p[v], y = p[v + 1], z = p[v + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const o = k * 6; box[o] = x0; box[o + 1] = y0; box[o + 2] = z0; box[o + 3] = x1; box[o + 4] = y1; box[o + 5] = z1;
  }
  boxes.set(g, { of, at, turn, box }); return box;
}
/**
 * The parts of a list of triangles that a ray may meet, as from and to in it, one after the other: a wall of the town has tens of thousands of them. All of it where there are few.
 */
export function* onWay(g: THREE.BufferGeometry, { origin: o, direction: d }: THREE.Ray, from: number, to: number): Generator<readonly [number, number]> {
  if (to - from < BLOCK * 9) { yield [from, to]; return; }
  const box = blocks(g), start = g.drawRange.start, step = BLOCK * 3, ix = 1 / d.x, iy = 1 / d.y, iz = 1 / d.z;
  for (let k = Math.max(0, Math.floor((from - start) / step)); k * 6 < box.length && start + k * step < to; k++) {
    const q = k * 6, E = 1e-4; let a = 0, b = Infinity;
    for (const [low, high, p, i] of [[box[q] - E, box[q + 3] + E, o.x, ix], [box[q + 1] - E, box[q + 4] + E, o.y, iy], [box[q + 2] - E, box[q + 5] + E, o.z, iz]]) {
      if (Math.abs(i) > 1e12) { if (p < low || p > high) b = -1; continue; } const s = (low - p) * i, t = (high - p) * i; a = Math.max(a, Math.min(s, t)); b = Math.min(b, Math.max(s, t));
    }
    if (a <= b) yield [Math.max(from, start + k * step), Math.min(to, start + (k + 1) * step)];
  }
}
/** Where triangles begin in the index that come near a box, which is in the mesh's own measure. */
export function nearby(g: THREE.BufferGeometry, { min, max }: THREE.Box3): number[] {
  const p = places(g), index = g.index?.array, start = g.drawRange.start, end = ends(g), out: number[] = [], { x: x0, y: y0, z: z0 } = min, { x: x1, y: y1, z: z1 } = max, box = blocks(g);
  for (let k = 0; k * 6 < box.length; k++) {
    const o = k * 6; if (box[o] > x1 || box[o + 3] < x0 || box[o + 1] > y1 || box[o + 4] < y0 || box[o + 2] > z1 || box[o + 5] < z0) continue;
    for (let i = start + k * BLOCK * 3, to = Math.min(end, i + BLOCK * 3); i < to; i += 3) {
      const a = (index ? index[i] : i) * 3, b = (index ? index[i + 1] : i + 1) * 3, c = (index ? index[i + 2] : i + 2) * 3;
      if ((p[a] < x0 && p[b] < x0 && p[c] < x0) || (p[a] > x1 && p[b] > x1 && p[c] > x1) || (p[a + 2] < z0 && p[b + 2] < z0 && p[c + 2] < z0) || (p[a + 2] > z1 && p[b + 2] > z1 && p[c + 2] > z1) || (p[a + 1] < y0 && p[b + 1] < y0 && p[c + 1] < y0) || (p[a + 1] > y1 && p[b + 1] > y1 && p[c + 1] > y1)) continue;
      out.push(i);
    }
  }
  return out;
}
/** The triangles in a box of the world that lie more or less level and face up, or the way `up` says, nine numbers each and no more than `most` of them, those nearest to the middle first: sills, awnings, steps and streets. */
export function ledges(meshes: Iterable<{ geometry: THREE.BufferGeometry; matrixWorld: THREE.Matrix4 }>, box: THREE.Box3, most: number, up: Readonly<THREE.Vector3> = LEVEL): Float32Array {
  const found: { away: number; t: number[] }[] = [], inv = new THREE.Matrix4(), own = new THREE.Box3(), mid = box.getCenter(new THREE.Vector3());
  for (const { geometry: g, matrixWorld } of meshes) {
    const p = g.attributes.position, index = g.index?.array;
    for (const i of nearby(g, own.copy(box).applyMatrix4(inv.copy(matrixWorld).invert()))) {
      const t: number[] = []; for (let k = 0; k < 3; k++) { const v = index ? index[i + k] : i + k; P.set(p.getX(v), p.getY(v), p.getZ(v)).applyMatrix4(matrixWorld); t.push(P.x, P.y, P.z); }
      N.set(t[3] - t[0], t[4] - t[1], t[5] - t[2]).cross(P.set(t[6] - t[0], t[7] - t[1], t[8] - t[2])).normalize(); if (N.dot(up) < 0.7) continue;
      const near = (k: number) => Math.max(0, Math.min(t[k], t[k + 3], t[k + 6]) - mid.getComponent(k), mid.getComponent(k) - Math.max(t[k], t[k + 3], t[k + 6])); found.push({ away: Math.hypot(near(0), near(2)), t });
    }
  }
  return Float32Array.from(found.sort((a, b) => a.away - b.away).slice(0, most).flatMap((f) => f.t));
}
/** Calls `each` for every triangle near a box; it says what comes in its place, or nothing to leave it. Gives nothing if all were left, or if it has no corners at all. */
function remake(g: THREE.BufferGeometry, box: THREE.Box3, each: (a: number, b: number, c: number) => Piece[] | undefined, move?: (at: THREE.Vector3) => void): THREE.BufferGeometry | undefined {
  if (!g.attributes.position) return undefined;
  const pos = g.attributes.position as THREE.BufferAttribute, index = g.index?.array, start = g.drawRange.start, end = Math.min(index?.length ?? pos.count, start + g.drawRange.count), groups = g.groups.length ? g.groups : [{ start: 0, count: Infinity, materialIndex: undefined }];
  const names = Object.keys(g.attributes), made: { from: readonly [number, number, number]; corner: Corner }[] = [], news: { i: number; idx: number[] }[] = [], parts: { start: number; count: number; materialIndex?: number }[] = [];
  let n = pos.count, more = 0;
  for (const i of nearby(g, box)) {
    const a = index ? index[i] : i, b = index ? index[i + 1] : i + 1, c = index ? index[i + 2] : i + 2, now = each(a, b, c); if (!now) continue;
    const idx: number[] = [];
    for (const p of now) { for (const corner of p) made.push({ from: [a, b, c], corner }); for (let k = 1; k < p.length - 1; k++) idx.push(n, n + k, n + k + 1); n += p.length; }
    news.push({ i, idx }); more += idx.length;
  }
  if (!news.length) return undefined;
  const room = new Uint32Array(end - start + more); let fill = 0, next = 0;
  const copy = (from: number, to: number): void => { if (index) room.set(index.subarray(from, to), fill); else for (let i = from; i < to; i++) room[fill + i - from] = i; fill += to - from; };
  for (const q of groups) {
    const first = fill, stop = Math.min(end, q.start + q.count); let at = Math.max(q.start, start);
    while (next < news.length && news[next].i < at) next++;
    for (; next < news.length && news[next].i < stop; next++) { copy(at, news[next].i); room.set(news[next].idx, fill); fill += news[next].idx.length; at = news[next].i + 3; }
    if (stop > at) copy(at, stop);
    parts.push({ start: first, count: fill - first, materialIndex: q.materialIndex });
  }
  const kept = room.subarray(0, fill);
  const out = new THREE.BufferGeometry();
  for (const name of names) {
    const was = g.attributes[name] as THREE.BufferAttribute & { isInterleavedBufferAttribute?: boolean }, w = was.itemSize, loose = was.isInterleavedBufferAttribute, from = was.array as Plain;
    const Kind = (loose ? Float32Array : from.constructor) as new (n: number) => Plain, to = new Kind(n * w), round = !(to instanceof Float32Array);
    if (loose) for (let i = 0; i < was.count; i++) for (let k = 0; k < w; k++) to[i * w + k] = was.getComponent(i, k); else to.set(from.subarray(0, was.count * w));
    made.forEach(({ from: [a, b, c], corner }, i) => { for (let k = 0; k < w; k++) { const v = to[a * w + k] * corner[3] + to[b * w + k] * corner[4] + to[c * w + k] * corner[5]; to[(was.count + i) * w + k] = round ? Math.round(v) : v; } });
    out.setAttribute(name, new THREE.BufferAttribute(to, w, loose ? false : was.normalized));
  }
  out.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(kept) : kept.slice(), 1));
  if (g.groups.length) for (const p of parts) out.addGroup(p.start, p.count, p.materialIndex);
  if (move) press(out, pos.count, move);
  out.boundingSphere = g.boundingSphere?.clone() ?? null; if (!out.boundingSphere) out.computeBoundingSphere(); // it never grows
  out.boundingBox = g.boundingBox?.clone() ?? null;
  return out;
}
const P = new THREE.Vector3(), Q = new THREE.Vector3(), R = new THREE.Vector3(), N = new THREE.Vector3(), LEVEL = new THREE.Vector3(0, 1, 0);
/** Moves the new corners, and turns their normals the way the metal now lies. */
function press(g: THREE.BufferGeometry, first: number, move: (at: THREE.Vector3) => void): void {
  const pos = g.attributes.position as THREE.BufferAttribute, nor = g.attributes.normal as THREE.BufferAttribute | undefined, idx = g.index!.array;
  for (let i = first; i < pos.count; i++) { move(P.fromBufferAttribute(pos, i)); pos.setXYZ(i, P.x, P.y, P.z); }
  if (nor) for (let i = 0; i < idx.length; i += 3) if (idx[i] >= first) {
    P.fromBufferAttribute(pos, idx[i]); N.crossVectors(Q.fromBufferAttribute(pos, idx[i + 1]).sub(P), R.fromBufferAttribute(pos, idx[i + 2]).sub(P)); if (N.lengthSq() < 1e-16) continue;
    N.normalize(); for (let k = 0; k < 3; k++) { Q.fromBufferAttribute(nor, idx[i + k]).normalize(); if (Q.dot(N) < 0) continue; Q.lerp(N, 0.8).normalize(); nor.setXYZ(idx[i + k], Q.x, Q.y, Q.z); }
  }
}

/** The box round a hole in a mesh's own measure. */
function reach({ frame, ring, out, inn }: Hole, place: THREE.Matrix4, high = 0): THREE.Box3 {
  const box = new THREE.Box3(); for (const [x, y] of ring) { box.expandByPoint(P.set(x, y, out)); box.expandByPoint(P.set(x, y + high, -inn)); }
  return box.applyMatrix4(new THREE.Matrix4().copy(place).invert().multiply(frame));
}
/** The mesh with a hole in it, or nothing if the hole does not touch it. `place` is where the mesh is. */
export function pierce(g: THREE.BufferGeometry, place: THREE.Matrix4, hole: Hole): THREE.BufferGeometry | undefined {
  const xs = hole.ring.map((p) => p[0]), ys = hole.ring.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const e = new THREE.Matrix4().copy(hole.frame).invert().multiply(place).elements, p = g.attributes.position, q = new Float64Array(9), v = [0, 0, 0];
  return remake(g, reach(hole, place), (a, b, c) => {
    v[0] = a; v[1] = b; v[2] = c;
    for (let k = 0; k < 3; k++) { const x = p.getX(v[k]), y = p.getY(v[k]), z = p.getZ(v[k]); q[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; q[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; q[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    if (apart(q, 0, x0, x1) || apart(q, 1, y0, y1) || apart(q, 2, -hole.inn, hole.out)) return undefined;
    if (hole.street !== undefined && Math.max(q[1], q[4], q[7]) < hole.street && Math.abs(N.set(q[3] - q[0], q[4] - q[1], q[5] - q[2]).cross(P.set(q[6] - q[0], q[7] - q[1], q[8] - q[2])).normalize().y) > 0.6) return undefined;
    const t: Piece = [[q[0], q[1], q[2], 1, 0, 0], [q[3], q[4], q[5], 0, 1, 0], [q[6], q[7], q[8], 0, 0, 1]], left = outside(t, hole), all = size(t), gone = Math.abs(left.reduce((s, o) => s + size(o), 0) - all);
    return gone < SPECK * 4 && gone <= all * HAIR ? undefined : left.filter((o) => size(o) > SPECK);
  });
}
const apart = (q: ArrayLike<number>, k: number, low: number, high: number): boolean => Math.min(q[k], q[k + 3], q[k + 6]) > high || Math.max(q[k], q[k + 3], q[k + 6]) < low;

/** Moves a place on what is dented as far as the dent does. */
export function pushed(o: THREE.Vector3, { at, way, r, deep, seed }: Dent): boolean {
  const d = o.distanceTo(at) / r; if (d >= 1) return false;
  o.addScaledVector(way, (1 - d * d) ** 2 * deep * (1 + 0.3 * Math.sin(o.x * 10 + seed * 9) * Math.sin(o.y * 9 + seed * 5) * Math.sin(o.z * 11 + seed * 7))); return true;
}
/** The mesh with a dent in it, or nothing if it is too far off. `place` is where the mesh is in what the dent is measured in. */
export function dent(g: THREE.BufferGeometry, place: THREE.Matrix4, press: Dent): THREE.BufferGeometry | undefined {
  const { at, r } = press, back = new THREE.Matrix4().copy(place).invert(), p = g.attributes.position as THREE.BufferAttribute, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), most = Math.max(0.05, r / (press.folds ?? 10)), box = new THREE.Box3(), near = new THREE.Sphere(at, r);
  const around = new THREE.Box3().setFromCenterAndSize(at, new THREE.Vector3().setScalar(r * 2)).applyMatrix4(back);
  const cut = (t: Piece, into: Piece[], depth: number): void => { // halves its longest side until the pieces are small enough to bend
    let far = 0, k = 0; for (let i = 0; i < 3; i++) { const u = t[i], v = t[(i + 1) % 3], l = Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]); if (l > far) { far = l; k = i; } }
    box.makeEmpty(); for (const c of t) box.expandByPoint(A.set(c[0], c[1], c[2]));
    if (far < most || depth > 14 || !box.intersectsSphere(near)) return void into.push(t);
    const u = t[k], v = t[(k + 1) % 3], w = t[(k + 2) % 3], m = u.map((x, i) => (x + v[i]) / 2) as unknown as Corner;
    cut([u, m, w], into, depth + 1); cut([m, v, w], into, depth + 1);
  };
  return remake(g, around, (a, b, c) => {
    A.fromBufferAttribute(p, a).applyMatrix4(place); B.fromBufferAttribute(p, b).applyMatrix4(place); C.fromBufferAttribute(p, c).applyMatrix4(place);
    box.makeEmpty(); box.expandByPoint(A).expandByPoint(B).expandByPoint(C); if (!box.intersectsSphere(near)) return undefined;
    const t: Piece = [[A.x, A.y, A.z, 1, 0, 0], [B.x, B.y, B.z, 0, 1, 0], [C.x, C.y, C.z, 0, 0, 1]], out: Piece[] = [];
    if (THREE.Triangle.getNormal(A, B, C, N).lengthSq() && t.length) new THREE.Triangle(new THREE.Vector3(...(t[0].slice(0, 3) as [number, number, number])), new THREE.Vector3(...(t[1].slice(0, 3) as [number, number, number])), new THREE.Vector3(...(t[2].slice(0, 3) as [number, number, number]))).closestPointToPoint(at, Q);
    if (Q.distanceTo(at) > r) return undefined;
    cut(t, out, 0); return out;
  }, (o) => {
    pushed(o.applyMatrix4(place), press); o.applyMatrix4(back);
  });
}

/** What a hole would go through: how much of it is wall that faces whoever made it, how much the back of something thin, from 0 to 1, how far out each of them is, and how high that wall goes over its middle. */
export function measure(meshes: Iterable<{ geometry: THREE.BufferGeometry; matrixWorld: THREE.Matrix4; material: THREE.Material | THREE.Material[] }>, hole: Hole): { front: number; back: number; near: number; far: number; top: number; /** The colour of the wall. */ tint: THREE.Color } {
  const xs = hole.ring.map((p) => p[0]), ys = hole.ring.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), inv = new THREE.Matrix4().copy(hole.frame).invert(), M = new THREE.Matrix4(), q = new Float64Array(9);
  const all = hole.ring.reduce((s, [x, y], i) => { const [u, v] = hole.ring[(i + 1) % hole.ring.length]; return s + (x * v - y * u) / 2; }, 0);
  let front = 0, back = 0, near = 0, far = 0, top = -Infinity; const tint = new THREE.Color(0, 0, 0);
  for (const mesh of meshes) {
    const { geometry: g, matrixWorld, material } = mesh, paint = (Array.isArray(material) ? material[0] : material) as THREE.MeshStandardMaterial, hue = paint.vertexColors ? g.attributes.color as THREE.BufferAttribute | undefined : undefined;
    const e = M.multiplyMatrices(inv, matrixWorld).elements, p = g.attributes.position, index = g.index?.array;
    for (const i of nearby(g, reach(hole, matrixWorld, 12))) {
      for (let k = 0; k < 3; k++) { const v = index ? index[i + k] : i + k, x = p.getX(v), y = p.getY(v), z = p.getZ(v); q[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; q[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; q[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
      if (apart(q, 0, x0, x1) || apart(q, 2, -hole.inn, hole.out)) continue;
      N.set(q[3] - q[0], q[4] - q[1], q[5] - q[2]).cross(P.set(q[6] - q[0], q[7] - q[1], q[8] - q[2])).normalize(); if (Math.abs(N.z) < 0.7) continue;
      if (N.z > 0 && !apart(q, 0, -0.5, 0.5)) top = Math.max(top, q[1], q[4], q[7]);
      if (apart(q, 1, y0, y1)) continue;
      const t: Piece = [[q[0], q[1], q[2], 1, 0, 0], [q[3], q[4], q[5], 0, 1, 0], [q[6], q[7], q[8], 0, 0, 1]], inside = (size(t) - outside(t, hole).reduce((s, o) => s + size(o), 0)) * Math.abs(N.z);
      const z = (q[2] + q[5] + q[8]) / 3; if (N.z <= 0) { back += inside; far += inside * z; continue; } near += inside * z;
      const v = index ? index[i] : i, own = paint.color, dull = paint.map && !hue ? 0.6 : 1; front += inside; tint.r += inside * dull * (own?.r ?? 1) * (hue ? hue.getX(v) : 1); tint.g += inside * dull * (own?.g ?? 1) * (hue ? hue.getY(v) : 1); tint.b += inside * dull * (own?.b ?? 1) * (hue ? hue.getZ(v) : 1);
    }
  }
  return { front: front / all, back: back / all, near: front ? near / front : 0, far: back ? far / back : 0, top, tint: front ? tint.multiplyScalar(1 / front) : tint.setScalar(0.6) };
}

/** How far the wall round a place goes on without a break: to the left, to the right, down and up, no further than `far`. `gone` says where there was wall until something broke it. */
export interface Span { left: number; right: number; down: number; up: number }
export function span(meshes: Iterable<{ geometry: THREE.BufferGeometry; matrixWorld: THREE.Matrix4 }>, frame: THREE.Matrix4, out: number, inn: number, far: number, gone: (x: number, y: number) => boolean = () => false): Span {
  const box: Hole = { frame, ring: [[-far, -far], [far, -far], [far, far], [-far, far]], out, inn }, inv = new THREE.Matrix4().copy(frame).invert(), M = new THREE.Matrix4(), wall: number[][] = [];
  for (const { geometry: g, matrixWorld } of meshes) {
    const e = M.multiplyMatrices(inv, matrixWorld).elements, p = g.attributes.position, index = g.index?.array;
    for (const i of nearby(g, reach(box, matrixWorld))) {
      const q: number[] = []; for (let k = 0; k < 3; k++) { const v = index ? index[i + k] : i + k, x = p.getX(v), y = p.getY(v), z = p.getZ(v); q.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); }
      if (!apart(q, 2, -inn, out) && N.set(q[3] - q[0], q[4] - q[1], q[5] - q[2]).cross(P.set(q[6] - q[0], q[7] - q[1], q[8] - q[2])).normalize().z > 0.7) wall.push(q);
    }
  }
  const on = (x: number, y: number): boolean => gone(x, y) || wall.some((q) => { const side = (i: number, j: number) => (q[j] - q[i]) * (y - q[i + 1]) - (q[j + 1] - q[i + 1]) * (x - q[i]); return side(0, 3) >= -1e-6 && side(3, 6) >= -1e-6 && side(6, 0) >= -1e-6; });
  const go = (dx: number, dy: number): number => Math.min(...[0, -0.12, 0.12].map((s) => { let d = 0.05; while (d < far && on(dx * d + dy * s, dy * d + dx * s)) d += 0.1; return Math.min(far, d - 0.05); }));
  return { left: go(-1, 0), right: go(1, 0), down: go(0, -1), up: go(0, 1) };
}

/** How far out a wall reaches at each place round a hole, `far` metres to all sides. Nothing where it is glass, or there is none. */
export function skin(meshes: Iterable<{ geometry: THREE.BufferGeometry; matrixWorld: THREE.Matrix4; material: THREE.Material | THREE.Material[] }>, { frame, ring, inn }: Hole, far: number): (x: number, y: number) => number | undefined {
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), x0 = Math.min(...xs) - far, x1 = Math.max(...xs) + far, y0 = Math.min(...ys), y1 = Math.max(...ys) + far, box: Hole = { frame, ring: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], out: 0.35, inn: Math.min(inn, 0.35) }, inv = new THREE.Matrix4().copy(frame).invert(), M = new THREE.Matrix4();
  const CELL = 0.5, wide = Math.ceil((x1 - x0) / CELL) + 1, cells = new Map<number, number[][]>(), q = new Float64Array(9);
  for (const { geometry: g, matrixWorld, material } of meshes) {
    const e = M.multiplyMatrices(inv, matrixWorld).elements, p = g.attributes.position, index = g.index?.array, one = (Array.isArray(material) ? material[0] : material) as THREE.MeshStandardMaterial, glass = one.transparent || (one.roughness ?? 1) < 0.35;
    for (const i of nearby(g, reach(box, matrixWorld))) {
      for (let k = 0; k < 3; k++) { const v = index ? index[i + k] : i + k, x = p.getX(v), y = p.getY(v), z = p.getZ(v); q[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; q[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; q[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
      if (apart(q, 0, x0, x1) || apart(q, 1, y0, y1) || apart(q, 2, -box.inn, box.out) || N.set(q[3] - q[0], q[4] - q[1], q[5] - q[2]).cross(P.set(q[6] - q[0], q[7] - q[1], q[8] - q[2])).normalize().z < 0.95) continue;
      const t = [...q, glass ? 1 : 0], c = (v: number, from: number, most: number): number => Math.max(0, Math.min(most, Math.floor((v - from) / CELL)));
      for (let a = c(Math.min(q[0], q[3], q[6]), x0, wide - 1); a <= c(Math.max(q[0], q[3], q[6]), x0, wide - 1); a++) for (let b = c(Math.min(q[1], q[4], q[7]), y0, 99); b <= c(Math.max(q[1], q[4], q[7]), y0, 99); b++) { const k = b * wide + a, l = cells.get(k); if (l) l.push(t); else cells.set(k, [t]); }
    }
  }
  return (x, y) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return undefined; let best = -Infinity, clear = false;
    for (const t of cells.get(Math.floor((y - y0) / CELL) * wide + Math.floor((x - x0) / CELL)) ?? []) {
      const ax = t[3] - t[0], ay = t[4] - t[1], bx = t[6] - t[0], by = t[7] - t[1], d = ax * by - ay * bx, u = ((x - t[0]) * by - (y - t[1]) * bx) / d, v = (ax * (y - t[1]) - ay * (x - t[0])) / d; if (!(u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6)) continue;
      const z = t[2] + (t[5] - t[2]) * u + (t[8] - t[2]) * v; if (z > best) { best = z; clear = !!t[9]; }
    }
    return best > -Infinity && !clear ? best : undefined;
  };
}
