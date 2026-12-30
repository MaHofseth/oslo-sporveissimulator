/** The player at the wheel of the car: the body in its seat, and both hands on the wheel, which slips through them when it is turned far. In the frame of the car's body. */
import * as THREE from 'three';
import { Holding } from '../hands/hand';
import { facing } from '../hands/waves';
import { FIST } from '../vehicle/cab/hand';
import { Form, SHOULDER } from './form';
import { handed, UNDER, veiled } from './veil';
import { type Arm, arm, bendArm, LAID, placed, type Sits, stance } from './seated';

export interface Wheel { middle: Readonly<THREE.Vector3>; /** Radians its top leans ahead: less than 0. */ lean: number; r: number }
/** The eyes are at 1.5 m, 0.4 m ahead of the middle. */
const SITS: Sits = { shoulder: [1.25, -0.345], hip: [0.785, -0.12], knee: [0.15, 0.87, -0.59], heel: [0.12, 0.318, -0.86], toe: [0.36, -1.14], lap: 0.7 };
/** Radians from the top of the wheel to a hand, and how far one goes along with it before the wheel slips. */
const TEN_TO_TWO = 1.2, ALONG = 1.05;
/** Where the rim goes through a closed hand (FIST). */
const GRIP = new THREE.Vector3(0.002, -0.0335, -0.08);
const OUT = new THREE.Vector3(0.7, -0.75, 0.15);

export class Driving {
  readonly group = new THREE.Group();
  readonly right: THREE.Mesh;
  private readonly arm = arm(); private readonly holds: readonly Holding[]; private last = Infinity;
  constructor(private readonly wheel: Wheel, seat: number) {
    const material = veiled(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
    this.holds = [false, true].map((right) => new Holding(FIST, LAID, right));
    const [left, right] = this.holds.map((h) => { const m = new THREE.Mesh(handed(h), material); m.position.x = seat; m.frustumCulled = false; return m; });
    this.right = right; this.group.userData.flesh = true;
    const body = new THREE.Mesh(new Form(stance(SITS, seat)).geometry, material); body.renderOrder = UNDER;
    this.group.add(body, left, right);
  }
  /** The wheel is turned so far, seen from the seat: more than 0 to the left. */
  steer(turned: number): void {
    const by = ALONG * Math.tanh(turned / ALONG);
    if (Math.abs(by - this.last) < 0.002) return; this.last = by;
    this.holds.forEach((h, right) => {
      const a = this.reach(right ? TEN_TO_TWO - by : TEN_TO_TWO + by);
      h.shape(0, a.turn, a.wrist, a.elbow, a.shoulder, ROOT.copy(a.shoulder).setX(SHOULDER - 0.05));
    }); // the right one last, whose arm is kept
  }
  /** An arm to the rim, `round` from its top, worked out as a right one. */
  private reach(round: number): Arm {
    const { wheel: { middle, lean, r }, arm: a } = this, s = Math.sin(round), c = Math.cos(round), on = (x: number, y: number, z: number, to: THREE.Vector3) => to.set(x, y * Math.cos(lean) - z * Math.sin(lean), y * Math.sin(lean) + z * Math.cos(lean));
    on(r * s, r * c, 0, RIM).add(C.copy(middle).setX(0));
    // The thumb lies up along the rim, the palm is on its outside, and the fingers go over the front of it.
    on(-s * 0.35, -c * 0.35, -1, AHEAD); on(-s, -c, -0.3, PALM);
    a.turn.copy(facing([AHEAD.x, AHEAD.y, AHEAD.z], [PALM.x, PALM.y, PALM.z]));
    a.wrist.copy(RIM).sub(C.copy(GRIP).applyQuaternion(a.turn)); a.shoulder.set(SHOULDER, ...SITS.shoulder);
    bendArm(a.shoulder, a.wrist, OUT, a.elbow);
    return a;
  }
  /** The right arm, in the world. */
  place(to: Arm): Arm { return placed(this.arm, this.right.matrixWorld, to); }
}
const RIM = new THREE.Vector3(), AHEAD = new THREE.Vector3(), PALM = new THREE.Vector3(), C = new THREE.Vector3(), ROOT = new THREE.Vector3();
