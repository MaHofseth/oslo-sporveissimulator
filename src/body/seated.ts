/** The player's body in a driver's seat, or stooped over the desk at the back of an SL79, with the hands on the thighs until there is something for them to do. In the cab's frame, or a car's. */
import * as THREE from 'three';
import { Holding, loosely } from '../hands/hand';
import { facing } from '../hands/waves';
import { Form, HIP, LAP, leg, overHeel, SHOULDER, type Stance } from './form';
import { handed, UNDER } from './veil';

type V3 = Readonly<THREE.Vector3>;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Where a body sits: the right side of it, as the left one is the same in a mirror. Heights and how far back, with x to the right. */
export interface Sits {
  /** The middle between the shoulders, a little below and behind the eyes; and between the hips. */
  shoulder: readonly [y: number, z: number]; hip: readonly [y: number, z: number];
  knee: readonly [x: number, y: number, z: number];
  /** Under the heel, and the sole under the toes, which tells how it slopes. */
  heel: readonly [x: number, y: number, z: number]; toe: readonly [y: number, z: number];
  /** How far down the thigh a hand lies, 0 to 1. */
  lap: number;
  /** How far back the neck is, where one looks straight down past it. */
  neck?: number;
}
/** Below and behind the eyes of whoever drives a tram, which are 2.2 m over the rails. The arm to the controller comes from there too. */
export const CAB_SHOULDER = [1.95, 0.06] as const;
/** The seats have their cushion at the same height in all but the metro; the floors and pedals differ. */
export const SITS = {
  sl18: { shoulder: CAB_SHOULDER, hip: [1.59, 0.18], knee: [0.135, 1.505, -0.27], heel: [0.115, 0.99, -0.375], toe: [1.018, -0.66], lap: 0.68 },
  sl79: { shoulder: CAB_SHOULDER, hip: [1.59, 0.18], knee: [0.13, 1.485, -0.28], heel: [0.105, 0.89, -0.46], toe: [0.945, -0.74], lap: 0.68 },
  sl95: { shoulder: CAB_SHOULDER, hip: [1.59, 0.18], knee: [0.135, 1.475, -0.27], heel: [0.11, 0.846, -0.42], toe: [0.968, -0.68], lap: 0.68 },
  mx3000: { shoulder: CAB_SHOULDER, hip: [1.64, 0.18], knee: [0.135, 1.56, -0.28], heel: [0.11, 1.126, -0.45], toe: [1.126, -0.73], lap: 0.68 },
  /** On their feet in front of the bench, bent over it. */
  shunt: { shoulder: [1.925, 0.07], hip: [1.6, 0.385], knee: [0.13, 1.3, 0.07], heel: [0.13, 0.886, 0.4], toe: [0.886, 0.12], lap: 0.72, neck: 0.17 },
} satisfies Record<string, Sits>;

/** Metres: the arm from the shoulder to the elbow and on to the wrist. */
export const UPPER = 0.31, FORE = 0.28;
/** Puts the elbow where an arm of that length has it, towards `out`. */
export function bendArm(shoulder: V3, wrist: V3, out: V3, elbow: THREE.Vector3, upper = UPPER, fore = FORE): void {
  FAR.subVectors(wrist, shoulder); const d = Math.max(1e-6, FAR.length()), k = Math.max(1, d / ((upper + fore) * 0.985)), a = upper * k, b = fore * k, by = (a * a - b * b + d * d) / (2 * d); FAR.divideScalar(d);
  SIDE.copy(out).addScaledVector(FAR, -out.dot(FAR)); if (SIDE.lengthSq() < 1e-8) SIDE.set(0, -1, 0).addScaledVector(FAR, FAR.y); SIDE.normalize();
  elbow.copy(shoulder).addScaledVector(FAR, by).addScaledVector(SIDE, Math.sqrt(Math.max(0, a * a - by * by)));
}
const FAR = V(), SIDE = V();

/** A right arm that rests: where its joints are and how the hand is turned. The left one is the same in a mirror. */
export interface Arm { shoulder: THREE.Vector3; elbow: THREE.Vector3; wrist: THREE.Vector3; turn: THREE.Quaternion }
export const arm = (): Arm => ({ shoulder: V(), elbow: V(), wrist: V(), turn: new THREE.Quaternion() });
/** The same arm in the world, for something that lies as `m` says. */
export function placed(a: Arm, m: Readonly<THREE.Matrix4>, to: Arm): Arm {
  for (const k of ['shoulder', 'elbow', 'wrist'] as const) to[k].copy(a[k]).applyMatrix4(m);
  to.turn.setFromRotationMatrix(m).multiply(a.turn);
  return to;
}

export function stance(s: Sits, x0 = 0): Stance {
  const legs = [-1, 1].map((side) => {
    const l = leg(), [x, y, z] = s.heel, [ty, tz] = s.toe;
    l.hip.set(x0 + side * HIP, s.hip[0], s.hip[1]); l.knee.set(x0 + side * s.knee[0], s.knee[1], s.knee[2]); l.heel.set(x0 + side * x, y, z);
    // The toes point a little out.
    l.along.set(side * 0.03, ty - y, tz - z).setLength(1); l.up.crossVectors(V(1, 0, 0), l.along).normalize(); overHeel(l);
    return l;
  }) as [ReturnType<typeof leg>, ReturnType<typeof leg>];
  return { shoulder: V(x0, ...s.shoulder), hip: V(x0, ...s.hip), legs };
}
/** The hand on the thigh, with the elbow out and back. */
export function lapped(s: Sits): Arm {
  const a = arm(), { legs: [, l] } = stance(s), way = V().subVectors(l.knee, l.hip).normalize(), up = V(0, -way.z, way.y).normalize();
  a.shoulder.set(SHOULDER, ...s.shoulder); a.wrist.lerpVectors(l.hip, l.knee, s.lap).addScaledVector(up, LAP + 0.03); a.wrist.x += 0.012;
  way.addScaledVector(up, 0.13); way.x -= 0.16; a.turn.copy(facing([way.x, way.y, way.z], [-up.x - 0.12, -up.y, -up.z]));
  bendArm(a.shoulder, a.wrist, OUT, a.elbow);
  return a;
}
const OUT = V(0.55, -0.35, 0.75);
/** How the fingers lie on a thigh. */
export const LAID = loosely('cup');

/** Everything of them but the left arm, which belongs to the controller (vehicle/cab/hand.ts). */
export class Seated {
  readonly body: THREE.Mesh; readonly right: THREE.Mesh;
  /** The right arm at rest. */
  readonly arm: Arm;
  /** Everything but the arms, which may be made ahead, as it is half of the work. */
  static form(sits: Sits): Form { return new Form(stance(sits), undefined, sits.neck); }
  constructor(sits: Sits, material: THREE.Material, form = Seated.form(sits)) {
    this.arm = lapped(sits);
    const hold = new Holding({ fingers: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], thumb: [[-0.04, 0, -0.05], [-0.06, 0, -0.07], [-0.07, 0, -0.09]] }, LAID, true), { turn, wrist, elbow, shoulder } = this.arm;
    hold.shape(1, turn, wrist, elbow, shoulder, V(shoulder.x - 0.05, shoulder.y, shoulder.z));
    const mesh = (g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, material); m.userData.flesh = true; return m; };
    this.body = mesh(form.geometry); this.body.renderOrder = UNDER; this.right = mesh(handed(hold));
  }
}
