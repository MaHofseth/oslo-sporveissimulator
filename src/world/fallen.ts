/** People who have been hit by a shot: which one a shot meets, and those who lie where they fell until nobody looks any more. No blood, only a fall. */
import * as THREE from 'three';
import { FALLS, STAYS } from '../vehicle/riders/plan';
import { tipped } from '../vehicle/riders';
import { crowds, scare, sitting, soothe } from './stops/manners';
import { Crowd, wardrobe } from './stops/people';
import type { Struck } from './struck';

/** Shorter than this is a child, whom a shot goes past (see `dress` in stops/people.ts). */
export const CHILD = 0.85;
const TALL = 1.78, WIDE = 0.25, LEGS = 0.19; // metres: a grown-up's height, and how far to the side a shot still hits
/** Somebody as they stood when hit. */
export interface Person { looks: Float32Array; tall: number; x: number; y: number; z: number; yaw: number; stride: number }
/** Whoever draws people says what becomes of one of them: `fell` in its mesh's user data takes that one out, and gives them back to be drawn here, unless it sees to them itself. */
export type Fell = (copy: number, dir: THREE.Vector3) => Person | undefined;

/** The first grown-up in a direction, no further than `far`. `mesh` and `copy` say who. */
export function aimed(from: THREE.Vector3, dir: THREE.Vector3, far: number): { mesh: THREE.InstancedMesh; copy: number; far: number; x: number; y: number; z: number } | undefined {
  const flat = dir.x ** 2 + dir.z ** 2; let best: ReturnType<typeof aimed>;
  for (const mesh of [...crowds, ...sitting]) {
    if (!mesh.count || !mesh.userData.fell || !shown(mesh)) continue;
    const a = mesh.instanceMatrix.array, e = mesh.matrixWorld.elements, pose = mesh.geometry.attributes.iPose as THREE.BufferAttribute | undefined;
    for (let copy = 0; copy < mesh.count; copy++) {
      const i = copy * 16, tall = Math.hypot(a[i + 4], a[i + 5], a[i + 6]); if (tall < CHILD) continue;
      const x = a[i + 12] + e[12], y = a[i + 13] + e[13], z = a[i + 14] + e[14], ox = x - from.x, oz = z - from.z;
      const t = flat > 1e-4 ? (ox * dir.x + oz * dir.z) / flat : (y + 1 - from.y) / dir.y; if (t < 0 || t > far + WIDE) continue;
      const up = from.y + dir.y * t - y, sits = pose?.getX(copy) ?? 0, high = TALL * tall - sits * 0.45, off = Math.hypot(ox - dir.x * t, oz - dir.z * t);
      if (up < 0 || up > high || off > (up < 0.8 && sits < 0.5 ? LEGS : WIDE)) continue;
      const d = Math.max(0.05, t - Math.sqrt(WIDE * WIDE - off * off)); if (d < far) { far = d; best = { mesh, copy, far: d, x, y, z }; }
    }
  }
  return best;
}
function shown(m: THREE.Object3D | null): boolean { for (; m; m = m.parent) if (!m.visible) return false; return true; }

const ROOM = 40, LONG = 1.7, SLIDES = 0.35, THICK = 0.14; // how many there is room for; metres: lying down, pushed along by the shot, and from the ground to the middle of the body
interface Lying extends Person { dx: number; dz: number; /** How much lower the ground is where the head comes. */ drop: number; age: number; own: number }

export class Fallen {
  readonly list: Lying[] = [];
  private readonly crowd = new Crowd(wardrobe(), ROOM, new THREE.Vector3());
  /** `look` finds what is in a direction (Shots.look), so that nobody falls through a wall or lies in the air. */
  constructor(private readonly look: (from: THREE.Vector3, dir: THREE.Vector3, most: number) => Struck[]) { crowds.delete(this.crowd.mesh); this.crowd.mesh.name = 'fallen'; }
  get mesh(): THREE.InstancedMesh { return this.crowd.mesh; }

  /** The shot hits somebody. */
  hit({ mesh, copy, x, y, z }: NonNullable<ReturnType<typeof aimed>>, dir: THREE.Vector3): void {
    const who = (mesh.userData.fell as Fell)(copy, dir); scare(x, y, z); if (!who) return;
    if (this.list.length >= ROOM) this.list.shift();
    this.list.push({ ...who, ...this.way(who, Math.atan2(dir.z, dir.x)), age: 0, own: Math.random() });
  }
  /** Where there is room to fall: the way the shot goes if possible, or else as near to it as can be. */
  private way({ x, y, z, tall }: Person, along: number): Pick<Lying, 'dx' | 'dz' | 'drop'> {
    let spare: Pick<Lying, 'dx' | 'dz' | 'drop'> | undefined; const long = LONG * tall + SLIDES;
    for (const turn of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) {
      const dx = Math.cos(along + turn), dz = Math.sin(along + turn); if (this.look(A.set(x, y + 0.45, z), B.set(dx, 0, dz), long).some((h) => !h.on.userData.flesh)) continue;
      const under = this.look(A.set(x + dx * long, y + 1, z + dz * long), B.set(0, -1, 0), 3).at(-1), drop = under ? y - under.at.y : 0;
      if (Math.abs(drop) < 0.16) return { dx, dz, drop }; spare ??= { dx, dz, drop: Math.max(-0.5, Math.min(0.5, drop)) };
    }
    return spare ?? { dx: Math.cos(along), dz: Math.sin(along), drop: 0 };
  }

  /** Every frame. `sees` says whether the player would notice if somebody at a place were gone. */
  update(dt: number, sees: (x: number, y: number, z: number) => boolean): void {
    const { crowd, list } = this; soothe(dt);
    for (let i = list.length; i-- > 0;) { const p = list[i]; p.age += dt; if (p.age > STAYS && !sees(p.x, p.y, p.z)) list.splice(i, 1); }
    crowd.begin();
    for (const p of list) {
      const n = crowd.mesh.count; ONE.looks = p.looks; ONE.tall[0] = p.tall; crowd.add(ONE, 0, 0, 0, 0, 0, p.stride > 0 ? p.stride : 0.0001); crowd.mesh.getMatrixAt(n, M);
      const k = tipped(p.age), s = Math.min(1, p.age / FALLS), far = SLIDES * s * (2 - s);
      Q.setFromAxisAngle(A.set(p.dz, 0, -p.dx), k * (Math.PI / 2 + Math.asin(p.drop / (LONG * p.tall)))).multiply(R.setFromAxisAngle(UP, p.yaw + (p.own - 0.5) * 0.7 * s));
      M.premultiply(N.makeRotationFromQuaternion(Q)).setPosition(p.x + p.dx * far, p.y + THICK * k - (p.drop * far) / (LONG + SLIDES), p.z + p.dz * far); crowd.mesh.setMatrixAt(n, M);
    }
    crowd.end();
  }
  clear(): void { this.list.length = 0; }
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), N = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), ONE: { looks: Float32Array; tall: Float32Array } = { looks: new Float32Array(0), tall: new Float32Array(1) };
