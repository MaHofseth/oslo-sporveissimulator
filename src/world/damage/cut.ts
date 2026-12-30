/** Cuts holes in meshes and presses dents into them. Only the triangles close by are touched, and what comes out is a new geometry, so the old one can be put back. */
import * as THREE from 'three';

/** A hole through a surface, seen from outside: x to the right, y up and z out of it. The outline runs counter-clockwise round the middle. */
export interface Hole { frame: THREE.Matrix4; ring: readonly (readonly [number, number])[]; /** How far out of the surface and how far into it things go. */ out: number; inn: number }
/** A push into a surface: where, which way, how wide and how deep, in the measure of whatever the mesh hangs on. */
export interface Dent { at: THREE.Vector3; way: THREE.Vector3; r: number; deep: number; seed: number }

/** A corner of a piece: its place, and how much it has of each corner of the triangle it was cut from. */
type Corner = readonly [x: number, y: number, z: number, a: number, b: number, c: number];
type Piece = readonly Corner[];
type Plane = readonly [x: number, y: number, z: number, d: number];
const SPECK = 1e-6; // m2, pieces smaller than this are left out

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
      if (rest.length && size(rest) > SPECK) next.push(...off); else next.push(p); // it does not reach into this slice
    }
    left = next;
  }
  return [...kept, ...left].filter((p) => size(p) > SPECK);
}

type Plain = Float32Array | Int8Array | Uint8Array | Int16Array | Uint16Array | Uint32Array;
/** Where triangles begin in the index that come near a box, which is in the mesh's own measure. Only plain numbers are looked at, as there may be a hundred thousand. */
function nearby(g: THREE.BufferGeometry, { min, max }: THREE.Box3): number[] {
  const pos = g.attributes.position as THREE.BufferAttribute & { isInterleavedBufferAttribute?: boolean }, plain = !pos.isInterleavedBufferAttribute && !pos.normalized && pos.itemSize === 3, p = plain ? pos.array : Float32Array.from({ length: pos.count * 3 }, (_, i) => pos.getComponent((i / 3) | 0, i % 3));
  const index = g.index?.array, end = Math.min(index?.length ?? pos.count, g.drawRange.start + g.drawRange.count) - 2, out: number[] = [], { x: x0, y: y0, z: z0 } = min, { x: x1, y: y1, z: z1 } = max;
  for (let i = g.drawRange.start; i < end; i += 3) {
    const a = (index ? index[i] : i) * 3, b = (index ? index[i + 1] : i + 1) * 3, c = (index ? index[i + 2] : i + 2) * 3;
    if ((p[a] < x0 && p[b] < x0 && p[c] < x0) || (p[a] > x1 && p[b] > x1 && p[c] > x1) || (p[a + 2] < z0 && p[b + 2] < z0 && p[c + 2] < z0) || (p[a + 2] > z1 && p[b + 2] > z1 && p[c + 2] > z1) || (p[a + 1] < y0 && p[b + 1] < y0 && p[c + 1] < y0) || (p[a + 1] > y1 && p[b + 1] > y1 && p[c + 1] > y1)) continue;
    out.push(i);
  }
  return out;
}
/** Calls `each` for every triangle near a box; it says what comes in its place, or nothing to leave it. Gives nothing if all were left. */
function remake(g: THREE.BufferGeometry, box: THREE.Box3, each: (a: number, b: number, c: number) => Piece[] | undefined, move?: (at: THREE.Vector3) => void): THREE.BufferGeometry | undefined {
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
const P = new THREE.Vector3(), Q = new THREE.Vector3(), R = new THREE.Vector3(), N = new THREE.Vector3();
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
    const t: Piece = [[q[0], q[1], q[2], 1, 0, 0], [q[3], q[4], q[5], 0, 1, 0], [q[6], q[7], q[8], 0, 0, 1]], left = outside(t, hole);
    return Math.abs(left.reduce((s, o) => s + size(o), 0) - size(t)) < SPECK * 4 ? undefined : left;
  });
}
const apart = (q: ArrayLike<number>, k: number, low: number, high: number): boolean => Math.min(q[k], q[k + 3], q[k + 6]) > high || Math.max(q[k], q[k + 3], q[k + 6]) < low;

/** The mesh with a dent in it, or nothing if it is too far off. `place` is where the mesh is in what the dent is measured in. */
export function dent(g: THREE.BufferGeometry, place: THREE.Matrix4, { at, way, r, deep, seed }: Dent): THREE.BufferGeometry | undefined {
  const back = new THREE.Matrix4().copy(place).invert(), p = g.attributes.position as THREE.BufferAttribute, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), most = Math.max(0.06, r / 5), box = new THREE.Box3(), near = new THREE.Sphere(at, r);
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
    o.applyMatrix4(place); const d = o.distanceTo(at) / r;
    if (d < 1) { const k = (1 - d * d) ** 2 * deep, crease = 1 + 0.35 * Math.sin(o.x * 23 + seed * 9) * Math.sin(o.y * 19 + seed * 5) * Math.sin(o.z * 21 + seed * 7); o.addScaledVector(way, k * crease); }
    o.applyMatrix4(back);
  });
}

/** What a hole would go through: how much of it is wall that faces whoever made it, how much the back of something thin, from 0 to 1, and how high that wall goes over its middle. */
export function measure(meshes: Iterable<{ geometry: THREE.BufferGeometry; matrixWorld: THREE.Matrix4 }>, hole: Hole): { front: number; back: number; top: number } {
  const xs = hole.ring.map((p) => p[0]), ys = hole.ring.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), inv = new THREE.Matrix4().copy(hole.frame).invert(), M = new THREE.Matrix4(), q = new Float64Array(9);
  const all = hole.ring.reduce((s, [x, y], i) => { const [u, v] = hole.ring[(i + 1) % hole.ring.length]; return s + (x * v - y * u) / 2; }, 0);
  let front = 0, back = 0, top = -Infinity;
  for (const { geometry: g, matrixWorld } of meshes) {
    const e = M.multiplyMatrices(inv, matrixWorld).elements, p = g.attributes.position, index = g.index?.array;
    for (const i of nearby(g, reach(hole, matrixWorld, 12))) {
      for (let k = 0; k < 3; k++) { const v = index ? index[i + k] : i + k, x = p.getX(v), y = p.getY(v), z = p.getZ(v); q[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; q[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; q[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
      if (apart(q, 0, x0, x1) || apart(q, 2, -hole.inn, hole.out)) continue;
      N.set(q[3] - q[0], q[4] - q[1], q[5] - q[2]).cross(P.set(q[6] - q[0], q[7] - q[1], q[8] - q[2])).normalize(); if (Math.abs(N.z) < 0.7) continue;
      if (N.z > 0 && !apart(q, 0, -0.5, 0.5)) top = Math.max(top, q[1], q[4], q[7]);
      if (apart(q, 1, y0, y1)) continue;
      const t: Piece = [[q[0], q[1], q[2], 1, 0, 0], [q[3], q[4], q[5], 0, 1, 0], [q[6], q[7], q[8], 0, 0, 1]], inside = (size(t) - outside(t, hole).reduce((s, o) => s + size(o), 0)) * Math.abs(N.z);
      if (N.z > 0) front += inside; else back += inside;
    }
  }
  return { front: front / all, back: back / all, top };
}

/** How far the wall round a place goes on without a break: to the left, to the right, down and up, no further than `far`. */
export interface Span { left: number; right: number; down: number; up: number }
export function span(meshes: Iterable<{ geometry: THREE.BufferGeometry; matrixWorld: THREE.Matrix4 }>, frame: THREE.Matrix4, out: number, inn: number, far: number): Span {
  const box: Hole = { frame, ring: [[-far, -far], [far, -far], [far, far], [-far, far]], out, inn }, inv = new THREE.Matrix4().copy(frame).invert(), M = new THREE.Matrix4(), wall: number[][] = [];
  for (const { geometry: g, matrixWorld } of meshes) {
    const e = M.multiplyMatrices(inv, matrixWorld).elements, p = g.attributes.position, index = g.index?.array;
    for (const i of nearby(g, reach(box, matrixWorld))) {
      const q: number[] = []; for (let k = 0; k < 3; k++) { const v = index ? index[i + k] : i + k, x = p.getX(v), y = p.getY(v), z = p.getZ(v); q.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); }
      if (!apart(q, 2, -inn, out) && N.set(q[3] - q[0], q[4] - q[1], q[5] - q[2]).cross(P.set(q[6] - q[0], q[7] - q[1], q[8] - q[2])).normalize().z > 0.7) wall.push(q);
    }
  }
  const on = (x: number, y: number): boolean => wall.some((q) => { const side = (i: number, j: number) => (q[j] - q[i]) * (y - q[i + 1]) - (q[j + 1] - q[i + 1]) * (x - q[i]); return side(0, 3) >= -1e-6 && side(3, 6) >= -1e-6 && side(6, 0) >= -1e-6; });
  const go = (dx: number, dy: number): number => Math.min(...[0, -0.12, 0.12].map((s) => { let d = 0.05; while (d < far && on(dx * d + dy * s, dy * d + dx * s)) d += 0.1; return Math.min(far, d - 0.05); }));
  return { left: go(-1, 0), right: go(1, 0), down: go(0, -1), up: go(0, 1) };
}
