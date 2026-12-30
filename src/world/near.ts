/** What is drawn round a place, triangle by triangle, for somebody on foot to climb (car/tops.ts), and what each of it belongs to. It takes a few milliseconds, so it is asked only when somebody jumps, or walks about up there. */
import * as THREE from 'three';
import { REACH, within, type Holder, type Lie, type Piece, type Spot } from '../car/tops';
import { isUnder } from '../shade/under';
import { nearby } from './damage/cut';
import { isThere, solidity } from './struck';

type Drawn = THREE.Mesh & Partial<Pick<THREE.InstancedMesh, 'isInstancedMesh' | 'instanceMatrix' | 'count'>> & { isSkinnedMesh?: boolean; skeleton?: THREE.Skeleton };
const box = new THREE.Box3(), own = new THREE.Box3(), ball = new THREE.Sphere(), M = new THREE.Matrix4(), COPY = new THREE.Matrix4(), BACK = new THREE.Matrix4(), V = new THREE.Vector3(), HIGH = 2.4;

/** Everything solid within reach. `whose` tells what a mesh, or one of its copies, belongs to, if that may move. */
export function around(scene: THREE.Object3D, at: Spot, skip: (o: THREE.Object3D) => boolean, whose: (o: THREE.Mesh, copy: number, at: Spot) => Holder | undefined): Piece[] {
  const { side, down, up } = REACH, found = new Map<Holder | undefined, number[]>(); box.min.set(at.x - side, at.y - down, at.z - side); box.max.set(at.x + side, at.y + up, at.z + side);
  const keep = (holder: Holder | undefined, t: readonly number[]): void => {
    for (let k = 0; k < 3; k++) { const low = box.min.getComponent(k), high = box.max.getComponent(k); if ((t[k] < low && t[k + 3] < low && t[k + 6] < low) || (t[k] > high && t[k + 3] > high && t[k + 6] > high)) return; }
    let list = found.get(holder); if (!list) found.set(holder, list = []); for (const n of t) list.push(n);
  };
  const T = new Array<number>(9);
  const mesh = (m: Drawn): void => {
    const g = m.geometry, many = Array.isArray(m.material), kinds = (many ? m.material as THREE.Material[] : [m.material as THREE.Material]).map((k) => solidity(k)); if (!kinds.some(Boolean)) return;
    if (m.isSkinnedMesh) { // the bellows of a tram: their bounds say nothing, but their bones do
      if (kinds[0] !== 'solid' || !m.skeleton!.bones.some((b) => { const e = b.matrixWorld.elements; return Math.hypot(e[12] - at.x, e[14] - at.z) < 14; })) return;
      const n = g.index?.count ?? g.attributes.position.count, holder = whose(m, 0, at); for (let i = 0; i + 2 < n; i += 3) { for (let k = 0; k < 3; k++) m.getVertexPosition(g.index?.getX(i + k) ?? i + k, V).applyMatrix4(m.matrixWorld).toArray(T, k * 3); keep(holder, T); }
      return;
    }
    if (!g.boundingSphere) g.computeBoundingSphere(); if (!m.isInstancedMesh && !box.intersectsSphere(ball.copy(g.boundingSphere!).applyMatrix4(m.matrixWorld))) return;
    if (m.isInstancedMesh && m.frustumCulled && m.count! > 100 && (m as unknown as THREE.InstancedMesh).boundingSphere && !box.intersectsSphere(ball.copy((m as unknown as THREE.InstancedMesh).boundingSphere!).applyMatrix4(m.matrixWorld))) return;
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
        // Turned the way it is seen from; what is seen from both sides counts as a top.
        if (stuff.side === THREE.DoubleSide ? (T[5] - T[2]) * (T[6] - T[0]) < (T[3] - T[0]) * (T[8] - T[2]) : (stuff.side === THREE.BackSide) !== turned) for (let k = 0; k < 3; k++) { const n = T[k + 3]; T[k + 3] = T[k + 6]; T[k + 6] = n; }
        if (tree && !stuff.userData.leafy && (Math.hypot(T[0] - M.elements[12], T[2] - M.elements[14]) > 0.5 || T[1] - M.elements[13] > HIGH)) continue; // of other trees only the stem
        if (!asked) { holder = whose(m, i, at); asked = true; } keep(holder, T);
      }
    }
  };
  const look = (o: THREE.Object3D): void => {
    if (!isThere(o) || o.userData.near || o.userData.flesh || skip(o)) return; const m = o as Drawn;
    if (m.isMesh && m.layers.mask && m.geometry.attributes.position && !m.geometry.attributes.part && !isUnder(m)) mesh(m); for (const c of o.children) look(c);
  };
  look(scene);
  return [...found].map(([holder, list]) => {
    const p = Float64Array.from(list), lie = holder?.lies(); if (!lie) return { p };
    for (let i = 0; i < p.length; i += 3) { within(lie, p[i], p[i + 1], p[i + 2], AT); p[i] = AT.x; p[i + 1] = AT.y; p[i + 2] = AT.z; } return { holder, p };
  });
}
const AT: Spot = { x: 0, y: 0, z: 0 };
/** One holder for each thing, so that it is known again. */
export class Holders {
  private readonly made = new WeakMap<object, Map<number, Holder>>();
  of(thing: object, part: number, lies: () => Readonly<Lie> | undefined): Holder { let m = this.made.get(thing); if (!m) this.made.set(thing, m = new Map()); let h = m.get(part); if (!h) m.set(part, h = { lies }); return h; }
}
