/**
 * The windows of a tram, as shots break them: the first in a pane leaves a hole with cracks all over it, the second lets the whole of it fall out in small cubes, as
 * toughened glass does. All the glass of a section is one shape, and a pane is what hangs together in it. The same pane may be drawn more than once: from outside, from
 * within, and in the cab with the rain on it. So it is known by the room it takes up in its section, and goes from all of them (dents.ts leaves its triangles out).
 */
import * as THREE from 'three';

/** Triangles of a shape that hang together: the room they take up, and their corners, three to each. */
export interface Part { box: THREE.Box3; at: Float32Array }
const known = new WeakMap<object, Part[]>();
/** The panes in a shape. Corners at the same place are one. */
export function parts(g: THREE.BufferGeometry): Part[] {
  if (!g.attributes.position) return []; // a section may have no such glass
  const key = g.index ?? g.attributes.position, had = known.get(key); if (had) return had;
  const p = g.attributes.position, n = Math.min(g.index?.count ?? p.count, g.drawRange.start + g.drawRange.count), at = (k: number) => g.index?.getX(k) ?? k, spots = new Map<string, number>(), up: number[] = [], own: number[] = [];
  const top = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let k = g.drawRange.start; k < n; k++) { const i = at(k), id = `${Math.round(p.getX(i) * 1e3)} ${Math.round(p.getY(i) * 1e3)} ${Math.round(p.getZ(i) * 1e3)}`; let s = spots.get(id); if (s === undefined) { spots.set(id, (s = up.length)); up.push(s); } own.push(s); }
  for (let k = 0; k + 2 < own.length; k += 3) { up[top(own[k])] = top(own[k + 1]); up[top(own[k + 1])] = top(own[k + 2]); }
  const all = new Map<number, number[]>(); for (let k = 0; k + 2 < own.length; k += 3) { const t = top(own[k]), l = all.get(t) ?? []; all.set(t, l); for (let q = 0; q < 3; q++) { const i = at(g.drawRange.start + k + q); l.push(p.getX(i), p.getY(i), p.getZ(i)); } }
  const out = [...all.values()].map((l): Part => ({ at: Float32Array.from(l), box: new THREE.Box3().setFromArray(l) })); known.set(key, out); return out;
}
/** The one a place is on, or nearly. */
export function partAt(g: THREE.BufferGeometry, p: THREE.Vector3): Part | undefined {
  let best: Part | undefined, near = 0.6; for (const o of parts(g)) { const d = o.box.distanceToPoint(p) + 0.001 * o.box.getSize(S).length(); if (d < near) { near = d; best = o; } } return best;
}
/** Whether two boxes are the same pane, seen from its two sides. */
export function same(a: THREE.Box3, b: THREE.Box3): boolean {
  for (const k of ['x', 'y', 'z'] as const) { const wa = a.max[k] - a.min[k], wb = b.max[k] - b.min[k], both = Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]); if (both < (Math.min(wa, wb) < 0.15 ? -0.12 : 0.5 * Math.min(wa, wb)) || Math.max(wa, wb) > 2.2 * Math.min(wa, wb) + 0.3) return false; }
  return true;
}
/** The room in which triangles belong to a pane, also when a dent has pushed it, or it is a little further in. */
export function roomOf({ min, max }: THREE.Box3): THREE.Box3 {
  const out = new THREE.Box3(), grow = (k: 'x' | 'y' | 'z') => (max[k] - min[k] < 0.15 ? 0.3 : 0.02); for (const k of ['x', 'y', 'z'] as const) { out.min[k] = min[k] - grow(k); out.max[k] = max[k] + grow(k); } return out;
}
/** The shape without the triangles whose middle lies in there, or nothing if there are none. */
export function without(g: THREE.BufferGeometry, place: THREE.Matrix4, room: THREE.Box3): THREE.BufferGeometry | undefined {
  if (!g.attributes.position) return undefined;
  const p = g.attributes.position, start = g.drawRange.start, n = Math.min(g.index?.count ?? p.count, start + g.drawRange.count), left: number[] = [], groups = g.groups.map((q) => ({ ...q, first: 0, many: 0 })); let gone = 0;
  for (let k = start; k + 2 < n; k += 3) {
    const t = [0, 1, 2].map((q) => g.index?.getX(k + q) ?? k + q); A.setScalar(0); for (const i of t) A.add(B.fromBufferAttribute(p as THREE.BufferAttribute, i)); A.multiplyScalar(1 / 3).applyMatrix4(place);
    if (room.containsPoint(A)) { gone++; continue; } const q = groups.find((o) => k >= o.start && k < o.start + o.count); if (q) { if (!q.many) q.first = left.length; q.many += 3; } left.push(...t);
  }
  if (!gone) return undefined;
  const out = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) out.setAttribute(k, (a as THREE.BufferAttribute).clone()); // its own, as it is thrown away again
  out.setIndex(left); for (const q of groups) if (q.many) out.addGroup(q.first, q.many, q.materialIndex);
  out.boundingSphere = g.boundingSphere?.clone() ?? null; out.boundingBox = g.boundingBox?.clone() ?? null; return out;
}

/** A hole in a pane, crushed white round it, and cracks that run out over all of the glass, however it bends, with a few across near the hole. `at` is on the pane, whose corners are `tris`. */
export function crackle(tris: Float32Array, at: THREE.Vector3, roll: () => number = Math.random): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  let far = Infinity; const n = new THREE.Vector3(0, 0, 1), plane = new THREE.Triangle(), on = at.clone();
  for (let i = 0; i < tris.length; i += 9) { plane.a.fromArray(tris, i); plane.b.fromArray(tris, i + 3); plane.c.fromArray(tris, i + 6); plane.closestPointToPoint(at, A); const d = A.distanceTo(at); if (d < far) { far = d; on.copy(A); plane.getNormal(n); } }
  const ux = new THREE.Vector3(-n.z, 0, n.x); if (ux.lengthSq() < 1e-6) ux.set(1, 0, 0); ux.normalize(); const uy = new THREE.Vector3().crossVectors(n, ux), line = new THREE.Ray();
  /** The glass over a place in the plane through the hole, a hair in front of it. */
  const lie = (u: number, v: number): THREE.Vector3 | undefined => {
    line.origin.copy(on).addScaledVector(ux, u).addScaledVector(uy, v).addScaledVector(n, 1.2); line.direction.copy(n).negate(); let best: THREE.Vector3 | undefined, d = 2.4;
    for (let i = 0; i < tris.length; i += 9) { const q = line.intersectTriangle(A.fromArray(tris, i), B.fromArray(tris, i + 3), C.fromArray(tris, i + 6), false, S); if (q) { const f = q.distanceTo(line.origin); if (f < d) { d = f; best = q.clone(); } } }
    return best?.addScaledVector(n, 0.003);
  };
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, k: number): void => { for (const p of [a, b, c]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(k, k, k); } };
  const stroke = (a: THREE.Vector3, b: THREE.Vector3, wa: number, wb: number): void => { const w = S.copy(b).sub(a).cross(n).normalize(), a0 = a.clone().addScaledVector(w, -wa), a1 = a.clone().addScaledVector(w, wa), b0 = b.clone().addScaledVector(w, -wb), b1 = b.clone().addScaledVector(w, wb); tri(a0, a1, b1, 0.9); tri(a0, b1, b0, 0.9); };
  const many = 13 + Math.floor(roll() * 5), ways: THREE.Vector3[][] = [];
  for (let i = 0; i < many; i++) {
    let a = ((i + roll() * 0.6) / many) * Math.PI * 2, r = 0.012, was = lie(Math.cos(a) * r, Math.sin(a) * r); const way: THREE.Vector3[] = [], long = roll() < 0.55 ? 3 : 0.12 + roll() * 0.5, slope = (roll() - 0.5) * 0.25; let u = Math.cos(a) * r, v = Math.sin(a) * r;
    for (let k = 0; was && r < long && k < 40; k++) { const step = 0.03 + 0.05 * Math.min(1, k / 4); a += slope * step + (roll() - 0.5) * 0.16; u += Math.cos(a) * step; v += Math.sin(a) * step; r += step; const to = lie(u, v); if (!to) break; stroke(was, to, Math.max(0.0007, 0.0024 - r * 0.0022), Math.max(0.0006, 0.0022 - r * 0.0022)); way.push(to); was = to; }
    ways.push(way);
  }
  for (const k of [0, 1, 2, 4]) for (let i = 0; i < many; i++) { const a = ways[i][k], b = ways[(i + 1) % many][k]; if (a && b && roll() < 0.72 - k * 0.1) stroke(a, b, 0.001, 0.001); }
  const ring = (r: number, rag: number, lift: number, k: number): void => { const c = on.clone().addScaledVector(n, lift), p = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * Math.PI * 2, d = r * (1 - rag * roll()); return c.clone().addScaledVector(ux, Math.cos(a) * d).addScaledVector(uy, Math.sin(a) * d); }); p.forEach((q, i) => tri(c, q, p[(i + 1) % 11], k)); };
  ring(0.034, 0.55, 0.0035, 0.95); ring(0.011, 0.25, 0.0045, 0.01); ring(0.034, 0.55, -0.0035, 0.95); ring(0.011, 0.25, -0.0045, 0.01); // from both sides
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeBoundingSphere(); return g;
}
/** What lies on the floor below a pane that has fallen out, and on its sill: cubes, hardly more than a centimetre. They stay with the tram. `inwards` points into it. */
export function crumbs({ min, max }: THREE.Box3, inwards: THREE.Vector3, floor: number, roll: () => number = Math.random): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], long = max.x - min.x > max.z - min.z ? 'x' : 'z', from = min[long], wide = max[long] - from, at = new THREE.Vector3();
  const cube = (p: THREE.Vector3, s: number, a: number): void => {
    const c = Math.cos(a) * s, d = Math.sin(a) * s, k = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(p.x + x * c - z * d, p.y + y * s, p.z + x * d + z * c);
    const face = (q: THREE.Vector3[]): void => { const [e, f, g, h] = q; S.subVectors(f, e).cross(A.subVectors(g, e)).normalize(); for (const v of [e, f, g, e, g, h]) { pos.push(v.x, v.y, v.z); nor.push(S.x, S.y, S.z); } };
    face([k(-1, 1.6, 1), k(1, 1.6, 1), k(1, 1.6, -1), k(-1, 1.6, -1)]); for (const [x0, z0, x1, z1] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) face([k(x0, 0, z0), k(x1, 0, z1), k(x1, 1.6, z1), k(x0, 1.6, z0)]);
  };
  const many = Math.round(16 + 16 * Math.min(2, wide));
  for (let i = 0; i < many; i++) { const sill = i < many * 0.22; at.copy(min).add(max).multiplyScalar(0.5); at[long] = from + wide * (0.04 + 0.92 * roll()); at.y = sill ? min.y + 0.004 : floor + 0.004; at.addScaledVector(inwards, sill ? 0.03 + 0.03 * roll() : 0.1 + 0.75 * roll() ** 1.7); cube(at, 0.005 + 0.006 * roll(), roll() * 1.6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.computeBoundingSphere(); return g;
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), S = new THREE.Vector3();
let shared: { crack: THREE.Material; crumb: THREE.Material } | undefined;
/** What cracks and cubes look like: the same for all trams. */
export const looks = () => (shared ??= { crack: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }), crumb: new THREE.MeshStandardMaterial({ color: '#c3dcdc', roughness: 0.25 }) });
/** One of each, so that their shaders are there before the first pane cracks. */
export const samples = (): THREE.Mesh[] => { const g = crumbs(new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.01, 0.1, 0.1)), new THREE.Vector3(1, 0, 0), 0), { crack, crumb } = looks(), a = new THREE.Mesh(g, crack), b = new THREE.Mesh(g, crumb); g.setAttribute('color', g.attributes.normal); b.receiveShadow = true; return [a, b]; };
/** A pane has fallen out: where, which way out of the tram, half as wide and as high as it is, how high the floor is, and how the tram moves. All in the world. */
export interface Shattered { at: THREE.Vector3; out: THREE.Vector3; wide: number; high: number; floor: number; along: THREE.Vector3 }
