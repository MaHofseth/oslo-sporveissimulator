/**
 * What is drawn round a place, triangle by triangle, for somebody on foot to climb (car/tops.ts), and what each of it belongs to. To look through the whole town for it takes up to
 * some tens of milliseconds the first time somewhere, so `Known` does that a little at a time while they walk; then it is asked only when they jump, or walk about up there.
 */
import * as THREE from 'three';
import { REACH, withinAll, type Holder, type Lie, type Piece, type Spot } from '../car/tops';
import { atOnce, type Pieces } from '../breath';
import { isUnder } from '../shade/under';
import { nearby, sorting } from './damage/cut';
import { isThere, solidity } from './struck';

type Drawn = THREE.Mesh & Partial<Pick<THREE.InstancedMesh, 'isInstancedMesh' | 'instanceMatrix' | 'count'>> & { isSkinnedMesh?: boolean; skeleton?: THREE.Skeleton };
const own = new THREE.Box3(), ball = new THREE.Sphere(), M = new THREE.Matrix4(), COPY = new THREE.Matrix4(), BACK = new THREE.Matrix4(), V = new THREE.Vector3(), HIGH = 2.4;

/** Triangles as they are gathered: `n` numbers of it are in use. */
interface Heap { n: number; /** So many of them are in the holder's frame by now. */ own: number; p: Float64Array; /** It is gone, or does not move. */ still?: boolean }
type Skip = (o: THREE.Object3D) => boolean;
const hidden = (o: THREE.Object3D, skip: Skip): boolean => !isThere(o) || !!o.userData.near || !!o.userData.flesh || skip(o);
const shape = (m: Drawn): boolean => m.isMesh && !!m.layers.mask && !!m.geometry.attributes.position && !m.geometry.attributes.part && !isUnder(m);
/** A forest has a ball round all of it; other copies are looked at one by one. */
const ballOf = (m: Drawn): THREE.Sphere | null | undefined => (!m.isInstancedMesh ? m.geometry.boundingSphere : m.frustumCulled && m.count! > 100 ? (m as unknown as THREE.InstancedMesh).boundingSphere : undefined);

/** A railing that is only painted on a pane: a shot goes through it, but nobody climbs through. What lies on the ground like that is a mark or shade. */
const painted = (m: THREE.Material): boolean => { const k = m as THREE.MeshStandardMaterial; return !!k.isMeshStandardMaterial && k.visible && k.colorWrite && k.transparent && !!k.map && k.opacity > 0.9 && k.blending === THREE.NormalBlending; };
const upright = (t: readonly number[]): boolean => { const ux = t[3] - t[0], uy = t[4] - t[1], uz = t[5] - t[2], vx = t[6] - t[0], vy = t[7] - t[1], vz = t[8] - t[2], ny = uz * vx - ux * vz; return Math.abs(ny) < 0.3 * Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx); };

/** Triangles of a shape with bones that are looked at together, and how much further than at rest the bones may take a corner from the first one of them, metres. */
const LOT = 32, GIVES = 2.5;
const lots = new WeakMap<THREE.BufferGeometry, Float32Array>();
/** How far the corners of each lot are from its first one. */
function widths(g: THREE.BufferGeometry): Float32Array {
  let w = lots.get(g); if (w) return w; const p = g.attributes.position, n = g.index?.count ?? p.count, id = (i: number) => g.index?.getX(i) ?? i; w = new Float32Array(Math.ceil(n / (LOT * 3)));
  for (let i = 0, a = 0; i < n; i++) { if (i % (LOT * 3) === 0) a = id(i); const b = id(i), k = Math.floor(i / (LOT * 3)); w[k] = Math.max(w[k], Math.hypot(p.getX(b) - p.getX(a), p.getY(b) - p.getY(a), p.getZ(b) - p.getZ(a))); }
  lots.set(g, w); return w;
}

/** The shapes round somebody who walks about, found out ahead of time. */
export class Known {
  private list?: Drawn[]; private readonly at = { x: 0, y: 0, z: 0 }; private since = 0; private going?: Pieces<void>;
  constructor(private readonly scene: THREE.Object3D, private readonly skip: () => Skip) {}
  /** Goes on with it for so many milliseconds, and begins again when it is a while ago or they have gone on. False if there was nothing to do. */
  learn(at: Spot, most: number): boolean {
    const began = performance.now(); if (!this.going) { if (this.list && began - this.since < AGAIN && this.away(at) < MOVED) return false; this.going = this.look({ x: at.x, y: at.y, z: at.z }); }
    do if (this.going.next().done) { this.going = undefined; return true; } while (performance.now() - began < most); return true;
  }
  /** Those that are still drawn. Nothing if it is not known there, or no longer. */
  near(at: Spot): THREE.Mesh[] | undefined {
    if (!this.list || this.away(at) > MARGIN / 2 || performance.now() - this.since > LASTS) return undefined; const { scene } = this, skip = this.skip();
    return this.list.filter((m) => { for (let o: THREE.Object3D | null = m; o; o = o.parent) { if (hidden(o, skip)) return false; if (o === scene) return true; } return false; });
  }
  private away(at: Spot): number { return Math.hypot(at.x - this.at.x, at.y - this.at.y, at.z - this.at.z); }
  private *look(at: Spot): Pieces<void> {
    const began = performance.now(), skip = this.skip(), left: THREE.Object3D[] = [this.scene], found: Drawn[] = []; let n = 0;
    while (left.length) {
      if (++n % 32 === 0) yield; const o = left.pop()!; if (hidden(o, skip)) continue; for (const c of o.children) left.push(c);
      const m = o as Drawn; if (!shape(m)) continue; const g = m.geometry; if (!g.boundingSphere) { g.computeBoundingSphere(); yield; }
      const all = m.isSkinnedMesh ? undefined : ballOf(m), far = all ? ball.copy(all).applyMatrix4(m.matrixWorld).center.distanceTo(V.set(at.x, at.y, at.z)) - ball.radius : 0; if (far > MARGIN) continue;
      found.push(m); if (far > READY) continue; if (m.isSkinnedMesh) { widths(g); yield; } else yield* sorting(g);
    }
    this.list = found; this.since = began; Object.assign(this.at, at);
  }
}
/** Metres round somebody that are found out, enough for a tram to come from there meanwhile, and that are made ready; after how many of them it is done again, and after how many milliseconds; and for how long it holds. */
const MARGIN = 30, READY = 9, MOVED = 4, AGAIN = 400, LASTS = 2000;

/** Everything solid within reach, among those that are `known` or else in all of the scene. `whose` tells what a mesh, or one of its copies, belongs to, if that may move. */
export function around(scene: THREE.Object3D, at: Spot, skip: Skip, whose: Whose, known?: readonly THREE.Mesh[]): Piece[] { return atOnce(gather(scene, at, skip, whose, known)); }
type Whose = (o: THREE.Mesh, copy: number, at: Spot) => Holder | undefined;
/** The same in pieces. What moves meanwhile is put down in its holder's frame before each pause. */
export function* gather(scene: THREE.Object3D, at: Spot, skip: Skip, whose: Whose, known?: readonly THREE.Mesh[]): Pieces<Piece[]> {
  const { side, down, up } = REACH, box = new THREE.Box3(), found = new Map<Holder | undefined, Heap>(); box.min.set(at.x - side, at.y - down, at.z - side); box.max.set(at.x + side, at.y + up, at.z + side);
  const keep = (holder: Holder | undefined, t: readonly number[]): void => {
    for (let k = 0; k < 3; k++) { const low = box.min.getComponent(k), high = box.max.getComponent(k); if ((t[k] < low && t[k + 3] < low && t[k + 6] < low) || (t[k] > high && t[k + 3] > high && t[k + 6] > high)) return; }
    let heap = found.get(holder); if (!heap) found.set(holder, heap = { n: 0, own: 0, p: new Float64Array(2304) }); if (heap.n + 9 > heap.p.length) { const more = new Float64Array(heap.p.length * 3); more.set(heap.p); heap.p = more; } for (let k = 0; k < 9; k++) heap.p[heap.n++] = t[k];
  };
  const settle = (): void => {
    for (const [holder, heap] of found) if (heap.own < heap.n) { const { p } = heap, lie = holder?.lies(); if (!lie) heap.still = true; else withinAll(lie, p, heap.own, heap.n); heap.own = heap.n; }
  };
  const T = new Array<number>(9);
  const mesh = function* (m: Drawn): Pieces<void> {
    const g = m.geometry, many = Array.isArray(m.material), kinds = (many ? m.material as THREE.Material[] : [m.material as THREE.Material]).map((k) => solidity(k) ?? (painted(k) ? 'painted' : undefined)); if (!kinds.some(Boolean)) return;
    if (m.isSkinnedMesh) { // the bellows of a tram: their bounds say nothing, but their bones do
      if (kinds[0] !== 'solid' || !m.skeleton!.bones.some((b) => { const e = b.matrixWorld.elements; return Math.hypot(e[12] - at.x, e[14] - at.z) < 14; })) return;
      const n = g.index?.count ?? g.attributes.position.count, wide = widths(g), corners = new Map<number, THREE.Vector3>(); let holder: Holder | undefined, asked = false, lots = 0;
      for (let i = 0; i + 2 < n; i += 3) {
        if (i % (LOT * 3) === 0) { const r = wide[i / (LOT * 3)] + GIVES; m.getVertexPosition(g.index?.getX(i) ?? i, V).applyMatrix4(m.matrixWorld); if (box.distanceToPoint(V) > r) { i += LOT * 3 - 3; continue; } if (++lots % 12 === 0) { settle(); yield; corners.clear(); } if (!asked) { asked = true; holder = whose(m, 0, at); } }
        for (let k = 0; k < 3; k++) { const v = g.index?.getX(i + k) ?? i + k; let c = corners.get(v); if (!c) corners.set(v, c = m.getVertexPosition(v, new THREE.Vector3()).applyMatrix4(m.matrixWorld)); c.toArray(T, k * 3); }
        keep(holder, T);
      }
      return;
    }
    if (!g.boundingSphere) g.computeBoundingSphere(); if (!m.isInstancedMesh && !box.intersectsSphere(ball.copy(g.boundingSphere!).applyMatrix4(m.matrixWorld))) return;
    const all = m.isInstancedMesh && ballOf(m); if (all && !box.intersectsSphere(ball.copy(all).applyMatrix4(m.matrixWorld))) return;
    const tree = !!m.isInstancedMesh && !!g.attributes.color && !(m.material as THREE.MeshStandardMaterial).metalness && (m.material as THREE.MeshStandardMaterial).roughness === 1, { color, position } = g.attributes, e = m.matrixWorld.elements, { center, radius } = g.boundingSphere!;
    for (let i = 0, copies = m.isInstancedMesh ? m.count! : 1; i < copies; i++) {
      M.copy(m.matrixWorld);
      if (m.isInstancedMesh) {
        const a = m.instanceMatrix!.array, k = i * 16, x = e[0] * a[k + 12] + e[4] * a[k + 13] + e[8] * a[k + 14] + e[12], z = e[2] * a[k + 12] + e[6] * a[k + 13] + e[10] * a[k + 14] + e[14], big = (center.length() + radius) * Math.max(1, Math.hypot(a[k], a[k + 1], a[k + 2]), Math.hypot(a[k + 8], a[k + 9], a[k + 10])) * 1.8;
        if (Math.abs(x - at.x) > side + big || Math.abs(z - at.z) > side + big) continue; M.multiply(COPY.fromArray(a, k)); if (!box.intersectsSphere(ball.copy(g.boundingSphere!).applyMatrix4(M))) continue;
      }
      const size = M.determinant(), turned = size < 0; if (!size) continue; own.copy(box).applyMatrix4(BACK.copy(M).invert()); let holder: Holder | undefined, asked = false;
      for (const first of nearby(g, own)) {
        const by = many ? g.groups.find((q) => first >= q.start && first < q.start + q.count)?.materialIndex ?? 0 : 0; if (!kinds[by]) continue;
        const stuff = (many ? (m.material as THREE.Material[])[by] : m.material) as THREE.Material, a = g.index ? g.index.getX(first) : first;
        if (stuff.userData.leafy && (!color || color.getX(a) <= color.getY(a))) continue; // through leaves, but not through branches
        for (let k = 0; k < 3; k++) V.fromBufferAttribute(position as THREE.BufferAttribute, g.index ? g.index.getX(first + k) : first + k).applyMatrix4(M).toArray(T, k * 3);
        if (kinds[by] === 'painted' && !upright(T)) continue;
        // Turned the way it is seen from; what is seen from both sides counts as a top.
        if (stuff.side === THREE.DoubleSide ? (T[5] - T[2]) * (T[6] - T[0]) < (T[3] - T[0]) * (T[8] - T[2]) : (stuff.side === THREE.BackSide) !== turned) for (let k = 0; k < 3; k++) { const n = T[k + 3]; T[k + 3] = T[k + 6]; T[k + 6] = n; }
        if (tree && !stuff.userData.leafy && (Math.hypot(T[0] - M.elements[12], T[2] - M.elements[14]) > 0.5 || T[1] - M.elements[13] > HIGH)) continue; // of other trees only the stem
        if (!asked) { holder = whose(m, i, at); asked = true; } keep(holder, T);
      }
    }
  };
  const look = function* (o: THREE.Object3D): Pieces<void> {
    if (hidden(o, skip)) return; const m = o as Drawn;
    if (shape(m)) yield* mesh(m); for (const c of o.children) yield* look(c);
  };
  if (known) for (const m of known) { let had = 0; for (const h of found.values()) had += h.n; yield* mesh(m as Drawn); let has = 0; for (const h of found.values()) has += h.n; if (has > had) { settle(); yield; } } else yield* look(scene);
  settle(); return [...found].map(([holder, { p, n, still }]) => ({ holder: still ? undefined : holder, p: p.subarray(0, n) }));
}
/** One holder for each thing, so that it is known again. */
export class Holders {
  private readonly made = new WeakMap<object, Map<number, Holder>>();
  of(thing: object, part: number, lies: () => Readonly<Lie> | undefined): Holder { let m = this.made.get(thing); if (!m) this.made.set(thing, m = new Map()); let h = m.get(part); if (!h) m.set(part, h = { lies }); return h; }
}
