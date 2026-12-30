/**
 * What a shot meets, found on the very triangles that are drawn, as neither houses nor trams have anything else that is as exact. It goes
 * through glass and stops at the first solid thing. Only plain numbers are looked at, so it takes a few milliseconds, once for each shot.
 */
import * as THREE from 'three';
import { isGlass } from '../shade/coat';
import { isUnder } from '../shade/under';

/** What it looks like where a shot has gone in. */
export type Stuff = 'glass' | 'metal' | 'stone' | 'plain';
/** One surface on the way: `copy` is which one of an instanced mesh, or the bone of a skinned one. */
export interface Struck { on: THREE.Mesh; copy: number; far: number; at: THREE.Vector3; /** Towards whoever shot. */ out: THREE.Vector3; stuff: Stuff; /** It stops here. */ last?: boolean; /** The corners of the triangle. */ corners: readonly [number, number, number]; /** How large a mark there is room for, in metres. */ room: number }

const CLOSE = 0.06, PANES = 4; // panes nearer to each other than this are one, and so many get a mark
const TRUNK = { r: 0.4, high: 2.4 }; // of a tree: a shot goes through the leaves
type Drawn = THREE.Mesh & Partial<Pick<THREE.InstancedMesh, 'isInstancedMesh' | 'instanceMatrix' | 'count'>> & { isSkinnedMesh?: boolean; skeleton?: THREE.Skeleton };
type Plain = THREE.Material & { map?: THREE.Texture | null; roughness?: number; metalness?: number; isShaderMaterial?: boolean; isMeshBasicMaterial?: boolean };

/** Whether a shot stops at it, goes through it and breaks it, or takes no notice: signs and shade only lie on something else. */
export function solidity(m: Plain): 'solid' | 'glass' | undefined {
  if (!m.visible || !m.colorWrite) return undefined;
  if (m.userData.pane) return 'glass'; // the cab's windows, of which only the rain is drawn
  if (m.isShaderMaterial) return undefined;
  if (!m.transparent) return 'solid';
  if (isGlass(m)) return 'glass';
  return m.map || m.opacity > 0.9 || m.blending !== THREE.NormalBlending ? undefined : 'glass';
}

/** The cab's windows are there in dry weather, too, when there is nothing to draw on them. */
export const isThere = (o: THREE.Object3D): boolean => o.visible || !!((o as THREE.Mesh).material as THREE.Material | undefined)?.userData?.pane;

const ray = new THREE.Ray(), back = new THREE.Matrix4(), own = new THREE.Matrix4(), ball = new THREE.Sphere(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), P = new THREE.Vector3();

/** Everything in the way, by the distance: any glass first, then what it stops at, if anything. What is hidden, or in `skip`, is not there. */
export function strike(scene: THREE.Object3D, from: THREE.Vector3, dir: THREE.Vector3, most: number, skip: (o: THREE.Object3D) => boolean = () => false): Struck[] {
  let far = most, solid: Struck | undefined;
  const panes: Struck[] = [];
  const look = (o: THREE.Object3D): void => {
    if (!isThere(o) || o.userData.near || o.userData.flesh || skip(o)) return; // grass has `near`
    const m = o as Drawn;
    if (m.isMesh && m.layers.mask && m.geometry.attributes.position && !m.geometry.attributes.part && !isUnder(m)) meet(m);
    for (const c of o.children) look(c);
  };
  const meet = (m: Drawn): void => {
    const many = Array.isArray(m.material), kinds = (many ? m.material as THREE.Material[] : [m.material as THREE.Material]).map((k) => solidity(k));
    if (!kinds.some(Boolean)) return;
    if (m.isSkinnedMesh) { if (kinds[0] === 'solid') bent(m); return; }
    const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    const copies = m.isInstancedMesh ? m.count! : 1, { center, radius } = g.boundingSphere!, tree = !!m.isInstancedMesh && !!g.attributes.color && !(m.material as Plain).metalness && (m.material as Plain).roughness === 1;
    for (let i = 0; i < copies; i++) {
      own.copy(m.matrixWorld); if (m.isInstancedMesh) { const a = m.instanceMatrix!.array, k = i * 16; if (quick(m.matrixWorld.elements, a, k, center, radius, from, dir, far)) continue; own.multiply(MANY.fromArray(a, k)); }
      ball.center.copy(center); ball.radius = radius; ball.applyMatrix4(own);
      const along = A.copy(ball.center).sub(from).dot(dir);
      if (along < -ball.radius || along > far + ball.radius || A.addScaledVector(dir, -along).lengthSq() > ball.radius ** 2) continue;
      if (!own.determinant()) continue;
      ray.origin.copy(from); ray.direction.copy(dir); back.copy(own).invert(); ray.origin.applyMatrix4(back); ray.direction.transformDirection(back);
      const scale = P.copy(dir).applyMatrix3(TURN.setFromMatrix4(back)).length(), flipped = own.determinant() < 0; // metres of the world to those of the mesh
      const groups = many ? g.groups : [{ start: 0, count: Infinity, materialIndex: 0 }];
      for (const q of groups) {
        const how = kinds[q.materialIndex ?? 0]; if (!how) continue;
        const by = (many ? (m.material as THREE.Material[])[q.materialIndex ?? 0] : m.material) as THREE.Material;
        cross(g, ray, q.start, q.count, by.side === THREE.DoubleSide || how === 'glass' ? 0 : (by.side === THREE.BackSide) !== flipped ? -1 : 1, (t, a, b, c) => {
          const d = t / scale; if (d < 0.02 || d >= (how === 'glass' ? most : far)) return;
          corner(g, a, A).applyMatrix4(own); corner(g, b, B).applyMatrix4(own); corner(g, c, C).applyMatrix4(own);
          const at = from.clone().addScaledVector(dir, d), out = N.crossVectors(B.sub(A), C.sub(A)).normalize().clone(); if (out.dot(dir) > 0) out.negate();
          if (by.alphaTest && Math.abs(out.y) < 0.7) return; // fences and letters, most of which is not there
          if (tree && (Math.hypot(at.x - own.elements[12], at.z - own.elements[14]) > TRUNK.r || at.y - own.elements[13] > TRUNK.high)) return;
          const hit: Struck = { on: m, copy: i, far: d, at, out, stuff: 'plain', corners: [a, b, c], room: 1 };
          if (how === 'glass') panes.push(hit); else { far = d; solid = hit; }
        });
      }
    }
  };
  /** Bellows: each corner goes with the sections. There are few of them, and only those close by the shot are looked at. */
  const bent = (m: Drawn): void => {
    const { bones } = m.skeleton!, reach = 4 + Math.max(...bones.slice(1).map((b, i) => A.setFromMatrixPosition(b.matrixWorld).distanceTo(B.setFromMatrixPosition(bones[i].matrixWorld)))) / 2, near = /* halfway from one section to the next */ bones.some((b) => { const e = b.matrixWorld.elements, x = e[12] - from.x, y = e[13] - from.y, z = e[14] - from.z, t = Math.max(0, Math.min(far, x * dir.x + y * dir.y + z * dir.z)); return Math.hypot(x - dir.x * t, y - dir.y * t, z - dir.z * t) < reach; });
    if (!near) return;
    const g = m.geometry, n = g.index?.count ?? g.attributes.position.count, id = (i: number) => g.index?.getX(i) ?? i;
    for (let i = 0; i < n; i += 3) {
      const [a, b, c] = [id(i), id(i + 1), id(i + 2)]; m.getVertexPosition(a, A).applyMatrix4(m.matrixWorld); m.getVertexPosition(b, B).applyMatrix4(m.matrixWorld); m.getVertexPosition(c, C).applyMatrix4(m.matrixWorld);
      ray.origin.copy(from); ray.direction.copy(dir);
      if (!ray.intersectTriangle(A, B, C, false, P)) continue;
      const d = P.distanceTo(from); if (d >= far || d < 0.02) continue;
      const out = N.crossVectors(B.sub(A), C.sub(A)).normalize().clone(), at = P.clone(); if (out.dot(dir) > 0) out.negate();
      const copy = bones.reduce((best, _, k) => (at.distanceToSquared(P.setFromMatrixPosition(bones[k].matrixWorld)) < at.distanceToSquared(A.setFromMatrixPosition(bones[best].matrixWorld)) ? k : best), 0);
      far = d; solid = { on: m, copy, far: d, at, out, stuff: 'plain', corners: [a, b, c], room: 1 };
    }
  };
  look(scene);
  const out: Struck[] = [];
  for (const p of panes.sort((a, b) => a.far - b.far)) if (p.far < far && out.length < PANES && !(out.length && p.far - out[out.length - 1].far < CLOSE)) out.push(Object.assign(p, { stuff: 'glass' }));
  if (solid) { solid.stuff = stuffOf(solid); solid.last = true; out.push(solid); }
  for (const o of out) o.room = room(o);
  return out;
}

const MANY = new THREE.Matrix4(), TURN = new THREE.Matrix3();
/** Whether a copy lies clear of the ray, before anything is worked out for it: there are thousands of trees. */
function quick(m: ArrayLike<number>, a: ArrayLike<number>, k: number, c: THREE.Vector3, r: number, from: THREE.Vector3, dir: THREE.Vector3, far: number): boolean {
  const lx = a[k + 12], ly = a[k + 13], lz = a[k + 14], x = m[0] * lx + m[4] * ly + m[8] * lz + m[12] - from.x, y = m[1] * lx + m[5] * ly + m[9] * lz + m[13] - from.y, z = m[2] * lx + m[6] * ly + m[10] * lz + m[14] - from.z;
  let big = 0; for (let i = 0; i < 12; i += 4) big = Math.max(big, a[k + i] ** 2 + a[k + i + 1] ** 2 + a[k + i + 2] ** 2);
  const all = (c.length() + r) * Math.sqrt(big), t = x * dir.x + y * dir.y + z * dir.z;
  return t < -all || t > far + all || (x - dir.x * t) ** 2 + (y - dir.y * t) ** 2 + (z - dir.z * t) ** 2 > all * all;
}
const corner = (g: THREE.BufferGeometry, i: number, to: THREE.Vector3): THREE.Vector3 => to.fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, i);
/** Every triangle of a part of a mesh that a ray goes through. `face`: 1 only from the front, -1 only from behind, 0 both. */
function cross(g: THREE.BufferGeometry, { origin: o, direction: d }: THREE.Ray, start: number, count: number, face: number, met: (t: number, a: number, b: number, c: number) => void): void {
  const pos = g.attributes.position as THREE.BufferAttribute, index = g.index?.array, plain = !(pos as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute && !pos.normalized && pos.itemSize === 3;
  const p: ArrayLike<number> = plain ? pos.array : Float32Array.from({ length: pos.count * 3 }, (_, i) => pos.getComponent((i / 3) | 0, i % 3));
  const from = Math.max(start, g.drawRange.start), end = Math.min(index?.length ?? pos.count, start + count, g.drawRange.start + g.drawRange.count) - 2, { x: ox, y: oy, z: oz } = o, { x: dx, y: dy, z: dz } = d;
  for (let i = from; i < end; i += 3) {
    const a = index ? index[i] : i, b = index ? index[i + 1] : i + 1, c = index ? index[i + 2] : i + 2, ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2];
    const ex = p[b * 3] - ax, ey = p[b * 3 + 1] - ay, ez = p[b * 3 + 2] - az, fx = p[c * 3] - ax, fy = p[c * 3 + 1] - ay, fz = p[c * 3 + 2] - az;
    const px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz;
    if (face ? det * face < 1e-12 : det < 1e-12 && det > -1e-12) continue;
    const tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
    const qx = ty * ez - tz * ey, qy = tz * ex - tx * ez, qz = tx * ey - ty * ex, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue;
    const t = (fx * qx + fy * qy + fz * qz) / det; if (t > 0) met(t, a, b, c);
  }
}

/** The place on the picture of a wall, for walls whose windows are painted. */
function uvAt({ on, corners: [a, b, c], at }: Struck, m: THREE.Matrix4): { u: number; v: number } | undefined {
  const uv = on.geometry.attributes.uv; if (!uv) return undefined;
  P.copy(at).applyMatrix4(back.copy(m).invert()); const w = THREE.Triangle.getBarycoord(P, corner(on.geometry, a, A), corner(on.geometry, b, B), corner(on.geometry, c, C), N); if (!w) return undefined;
  return { u: uv.getX(a) * w.x + uv.getX(b) * w.y + uv.getX(c) * w.z, v: uv.getY(a) * w.x + uv.getY(b) * w.y + uv.getY(c) * w.z };
}
/** What something solid is made of, by its material: nobody has to say so anywhere else. */
function stuffOf(s: Struck): Stuff {
  const { on, corners: [a] } = s, m = (Array.isArray(on.material) ? on.material[0] : on.material) as Plain, { color, surf } = on.geometry.attributes, coat = m.defines?.AIR_COAT as number | undefined;
  if (coat !== undefined) return coat === 4 ? 'plain' : 'metal';
  if (m.map?.isRenderTargetTexture || (m.isMeshBasicMaterial && m.map && !m.vertexColors)) return 'glass'; // mirrors and screens
  const pane = m.userData.paneAt as ((u: number, v: number, layer: number) => boolean) | undefined, uv = pane && uvAt(s, on.matrixWorld);
  if (uv && pane(uv.u, uv.v, Math.round(color.getW(a) * 255))) return 'glass';
  if (m.isMeshBasicMaterial) return 'plain';
  if ((m.roughness ?? 1) <= 0.3 && !m.vertexColors) return 'glass';
  if (surf) return surf.getZ(a) < 0.5 ? 'metal' : 'stone'; // at the stops
  if ((m.metalness ?? 0) >= 0.1) return 'metal';
  for (let o: THREE.Object3D | null = on; o; o = o.parent) if (o.userData.vehicle) return 'plain'; // desks, seats and floors
  return 'stone';
}
/** Water closes over it, so nothing is left to see. */
export function isWater({ on, out }: Struck): boolean { const m = on.material as Plain; return out.y > 0.9 && !m.defines?.AIR_COAT && (m.roughness ?? 1) <= 0.3; }

// ---------- the triangles round it ----------

const AROUND = 0.15;
/** Where a thing is that stands in one place in its mesh. */
export function placeOf({ on, copy }: Pick<Struck, 'on' | 'copy'>, to: THREE.Matrix4): THREE.Matrix4 {
  const m = on as Drawn;
  if (m.isSkinnedMesh) return to.copy(m.skeleton!.bones[copy].matrixWorld);
  to.copy(m.matrixWorld); if (m.isInstancedMesh) to.multiply(MANY.fromArray(m.instanceMatrix!.array, copy * 16));
  return to;
}
/** The corners, three by three, of the triangles within a hand's breadth of where it was hit, as seen from there: x and y along the surface, z out of it. */
export function nearby(s: Struck): Float32Array {
  const { on } = s, g = on.geometry; if ((on as Drawn).isSkinnedMesh) return new Float32Array();
  const to = frame(s, new THREE.Matrix4()).invert().multiply(placeOf(s, own)).elements, p = g.attributes.position as THREE.BufferAttribute, index = g.index?.array, out: number[] = [], end = Math.min(index?.length ?? p.count, g.drawRange.start + g.drawRange.count) - 2;
  const q = new Float32Array(9);
  // Only those in a box round the place in the mesh's own measure are turned.
  const c = P.copy(s.at).applyMatrix4(back.copy(own).invert()), { x: cx, y: cy, z: cz } = c, big = AROUND / Math.min(...[0, 4, 8].map((k) => Math.hypot(own.elements[k], own.elements[k + 1], own.elements[k + 2])));
  for (let i = g.drawRange.start; i < end; i += 3) {
    for (let k = 0; k < 3; k++) { const v = index ? index[i + k] : i + k; q[k * 3] = p.getX(v); q[k * 3 + 1] = p.getY(v); q[k * 3 + 2] = p.getZ(v); }
    if (Math.min(q[0], q[3], q[6]) > cx + big || Math.max(q[0], q[3], q[6]) < cx - big || Math.min(q[1], q[4], q[7]) > cy + big || Math.max(q[1], q[4], q[7]) < cy - big || Math.min(q[2], q[5], q[8]) > cz + big || Math.max(q[2], q[5], q[8]) < cz - big) continue;
    for (let k = 0; k < 9; k += 3) for (let j = 0; j < 3; j++) out.push(to[j] * q[k] + to[4 + j] * q[k + 1] + to[8 + j] * q[k + 2] + to[12 + j]);
  }
  return Float32Array.from(out);
}
/** The place itself, in the world: z out of the surface, and y up along it where there is an up. */
export function frame({ at, out }: Pick<Struck, 'at' | 'out'>, to: THREE.Matrix4): THREE.Matrix4 {
  A.set(0, 1, 0); if (Math.abs(out.y) > 0.98) A.set(0, 0, 1);
  B.crossVectors(A, out).normalize(); A.crossVectors(out, B);
  return to.makeBasis(B, A, out).setPosition(at);
}
/** How far the surface goes on round it: at an edge or on a thin pole there is less room for a mark. */
function room(s: Struck): number {
  const t = nearby(s); if (!t.length) return 0.06;
  const holds = (x: number, y: number): boolean => {
    for (let i = 0; i < t.length; i += 9) {
      const d = (t[i + 4] - t[i + 7]) * (t[i] - t[i + 6]) + (t[i + 6] - t[i + 3]) * (t[i + 1] - t[i + 7]); if (Math.abs(d) < 1e-9) continue;
      const u = ((t[i + 4] - t[i + 7]) * (x - t[i + 6]) + (t[i + 6] - t[i + 3]) * (y - t[i + 7])) / d, v = ((t[i + 7] - t[i + 1]) * (x - t[i + 6]) + (t[i] - t[i + 6]) * (y - t[i + 7])) / d, w = 1 - u - v;
      if (u > -0.01 && v > -0.01 && w > -0.01 && Math.abs(u * t[i + 2] + v * t[i + 5] + w * t[i + 8]) < 0.008) return true;
    }
    return false;
  };
  for (const r of [0.13, 0.08, 0.05, 0.03]) if (RING.every(([c, d]) => holds(c * r, d * r))) return r;
  return 0.02;
}
const RING = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)] as const);

/** Whether something hangs on something else. */
export const within = (o: THREE.Object3D, top: THREE.Object3D): boolean => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === top) return true; return false; };
/** Is it one of the round buttons beside a door that a shot has gone into, or right beside? They are looked for by their shape: small, round and flat, and nothing else on a tram at that height is. */
export function isButton(s: Struck): boolean {
  const t = nearby(s), n = t.length / 9, of = Array.from({ length: n }, (_, i) => i), top = (i: number): number => { while (of[i] !== i) i = of[i] = of[of[i]]; return i; }, at = new Map<string, number>();
  for (let i = 0; i < n; i++) for (let k = 0; k < 9; k += 3) { const key = [0, 1, 2].map((j) => Math.round(t[i * 9 + k + j] * 2000)).join(), was = at.get(key); if (was === undefined) at.set(key, i); else of[top(i)] = top(was); }
  const parts = new Map<number, number[]>(); for (let i = 0; i < n; i++) { const k = top(i); parts.set(k, [...(parts.get(k) ?? []), i]); }
  for (const list of parts.values()) {
    if (list.length < 10) continue;
    const box = new THREE.Box3(), spots = new Set<string>();
    for (const i of list) for (let k = 0; k < 9; k += 3) { box.expandByPoint(A.set(t[i * 9 + k], t[i * 9 + k + 1], t[i * 9 + k + 2])); spots.add(`${Math.round(A.x * 1000)} ${Math.round(A.y * 1000)} ${Math.round(A.z * 1000)}`); }
    const [thin, w, h] = box.getSize(A).toArray().sort((a, b) => a - b), mid = box.getCenter(B);
    if (h > 0.026 && h < 0.1 && w > h * 0.8 && thin < 0.026 && spots.size >= 11 && mid.z > -0.015 && Math.hypot(mid.x, mid.y) < h / 2 + 0.015) return true; // and not one on the other side of the door
  }
  return false;
}
