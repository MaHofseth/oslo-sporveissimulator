/** People who have been hit by a shot: which one a shot meets, and those who lie where they fell until nobody looks any more. No blood, only a fall. */
import * as THREE from 'three';
import { FALLS, STAYS } from '../vehicle/riders/plan';
import { tipped, type Bolter } from '../vehicle/riders';
import { crowds, scare, sitting, soothe } from './stops/manners';
import { Crowd, wardrobe } from './stops/people';
import type { Struck } from './struck';
import { Flung, SLOWEST, throwBy, type Hull, type Town } from './flung';
import { sideOf } from './traffic/tumble';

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

const ROOM = 70, LONG = 1.7, SLIDES = 0.35, THICK = 0.14; // how many there is room for; metres: lying down, pushed along by the shot, and from the ground to the middle of the body
interface Lying extends Person { dx: number; dz: number; /** How much lower the ground is where the head comes. */ drop: number; age: number; own: number }

export class Fallen {
  readonly list: Lying[] = [];
  /** Those whom a vehicle or a bang has sent flying. */
  readonly flung = new Flung();
  /** What they fall on. Without it nobody is thrown. */
  town?: () => Town;
  /** The vehicles close by, in this picture. */
  hulls: readonly Hull[] = [];
  /** Somebody has been hit: how fast it went, and whether they are thrown, or a child that jumps aside. */
  onHit: (at: Readonly<{ x: number; y: number; z: number }>, speed: number, child: boolean) => void = () => {};
  private readonly crowd = new Crowd(wardrobe(), ROOM + 45, new THREE.Vector3());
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

  /** Whoever is in the way of something that drives. */
  private run(): void {
    // Everybody in town is gone through once, however many vehicles drive, and only those close to one are looked at.
    const by: (Near & { h: Hull })[] = [];
    for (const h of this.hulls) {
      const speed = Math.abs(h.v); if (speed < SLOWEST) continue; const a = h.body[0], b = h.body.at(-1)!; let long = 0;
      for (let i = 1; i < h.body.length; i++) long += Math.hypot(h.body[i].x - h.body[i - 1].x, h.body[i].z - h.body[i - 1].z);
      by.push({ h, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, r: long / 2 + 4 + speed });
    }
    if (by.length) each((mesh, copy, x, y, z, tall) => {
      for (const { h, x: hx, z: hz, r } of by) {
        const dx = x - hx, dz = z - hz; if (dx * dx + dz * dz > r * r || Math.abs(y - h.body[0].y) > 6) continue;
        const speed = Math.abs(h.v), child = tall < CHILD, vx = h.dx * h.v, vz = h.dz * h.v;
        for (const soon of child ? [0, 0.25, 0.5] : [0]) { // children look out, and are gone in time
          const s = sideOf(h, x - vx * soon, y, z - vz * soon); if (!s) continue; const into = (s.nx * s.vx + s.nz * s.vz) / speed; if (s.gap > h.half + (child ? 0.35 : into > 0.35 ? 0.25 : 0.08) || into < -0.35 || (into < 0.35 && speed < 3)) continue;
          this.send(mesh, copy, x, y, z, child, child ? aside(s, h, C) : throwBy(s, Math.random, C), s); this.onHit({ x, y, z }, speed, child); return;
        }
      }
    }, by);
  }
  /** A bang: everybody on foot within `reach` metres is thrown away from it, `speed` m/s close by and less further off. Nobody inside a vehicle. Says how many. */
  blast(x: number, y: number, z: number, reach: number, speed: number): number {
    let n = 0; const walls = this.town?.().walls; scare(x, y, z, Math.max(reach, 12));
    each((mesh, copy, px, py, pz, tall) => {
      const dx = px - x, dz = pz - z, d = Math.hypot(dx, py + 0.9 - y, dz); if (d > reach) return;
      const flat = Math.hypot(dx, dz) || 1; if (walls?.meet(x, z, px, pz, py + 1).some((w) => w.t * flat > 0.4)) return; // behind a house
      const k = speed * (1 - 0.75 * (d / reach)), child = tall < CHILD; n++;
      this.send(mesh, copy, px, py, pz, child, child ? C.set((dx / flat) * 3, 2.4, (dz / flat) * 3) : C.set((dx / flat) * k, 1.5 + k * 0.45, (dz / flat) * k), { x, z });
    }, [{ x, z, r: reach }]);
    return n;
  }
  /** Somebody who is drawn elsewhere, such as on a bicycle, comes off with this speed. */
  fling(who: Person, v: THREE.Vector3, from: { x: number; z: number }): void { if (this.town) this.flung.add(who, v, from); }
  /** Passengers who jump off a tram, `from`, that rolls with its doors open (vehicle/riders.ts). */
  jump({ out, ahead, ...who }: Bolter, from: Hull): void { if (!this.town) return; const v = Math.abs(from.v) * (ahead.x * from.dx * from.v + ahead.z * from.dz * from.v < 0 ? -1 : 1); this.flung.jump(who, ahead.x * v, ahead.z * v, out); }
  private send(mesh: THREE.InstancedMesh, copy: number, x: number, y: number, z: number, child: boolean, v: THREE.Vector3, from: { x: number; z: number }): void {
    if (!this.town) return; const who = (mesh.userData.fell as Fell)(copy, v); mesh.instanceMatrix.array.fill(0, copy * 16, copy * 16 + 16); mesh.instanceMatrix.needsUpdate = true; // once only
    if (who) this.flung.add({ ...who, x, y, z }, v, from, child); if (!child) scare(x, y, z, 8);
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
    if (this.town) { this.run(); if (this.flung.list.length) this.flung.step(dt, this.town(), this.hulls, sees); }
    for (const f of this.flung.list) { const n = crowd.mesh.count; ONE.looks = f.looks; ONE.tall[0] = f.tall; crowd.add(ONE, 0, 0, 0, 0, 0, this.flung.pose(f) || 0.0001); if (crowd.mesh.count > n) crowd.mesh.setMatrixAt(n, this.flung.matrix(f, M)); }
    crowd.end();
  }
  clear(): void { this.list.length = 0; this.flung.clear(); }
}
/** A place, and how far round it. */
interface Near { x: number; z: number; r: number }
/** Everybody on foot or at a table near one of these places, but nobody on board. */
function each(tell: (mesh: THREE.InstancedMesh, copy: number, x: number, y: number, z: number, tall: number) => void, by: readonly Near[]): void {
  for (const mesh of [...crowds, ...sitting]) {
    if (!mesh.count || !mesh.userData.fell || mesh.userData.aboard || !shown(mesh)) continue;
    const a = mesh.instanceMatrix.array, e = mesh.matrixWorld.elements, ball = mesh.frustumCulled ? mesh.boundingSphere : null;
    const here = ball ? by.filter((n) => Math.hypot(n.x - ball.center.x - e[12], n.z - ball.center.z - e[14]) < n.r + ball.radius + 2) : by; if (!here.length) continue; // the whole crowd is far off
    for (let copy = 0; copy < mesh.count; copy++) {
      const i = copy * 16, x = a[i + 12] + e[12], z = a[i + 14] + e[14]; let close = false;
      for (let k = 0; k < here.length && !close; k++) { const dx = x - here[k].x, dz = z - here[k].z; close = dx * dx + dz * dz < here[k].r * here[k].r; }
      if (!close) continue;
      const tall = Math.hypot(a[i + 4], a[i + 5], a[i + 6]); if (tall > 0.3) tell(mesh, copy, x, a[i + 13] + e[13], z, tall);
    }
  }
}
/** A child's jump, clear of the vehicle on the side it is on. */
const aside = (s: { nx: number; nz: number; x: number; z: number; gap: number }, h: Hull, to: THREE.Vector3): THREE.Vector3 => { const side = s.nx * -h.dz + s.nz * h.dx < 0 ? -1 : 1, k = side * (4.2 + Math.min(2.5, Math.abs(h.v) * 0.12)); return to.set(-h.dz * k, 2.3, h.dx * k); };
const C = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), N = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), ONE: { looks: Float32Array; tall: Float32Array } = { looks: new Float32Array(0), tall: new Float32Array(1) };
