/** The player's own body on a bicycle or a scooter, as they see it: the driver's uniform, both hands on the bar and the feet where the ride has them. It is the body they have on foot and in a cab (src/body), and what is too near the eyes is left out in the same way (veil.ts). */
import * as THREE from 'three';
import { bendLeg, Form, leg, overHeel, SHOULDER, type Stance } from '../body/form';
import { type Arm, arm, bendArm } from '../body/seated';
import { handed, UNDER, veiled } from '../body/veil';
import { Holding } from '../hands/hand';
import { FRAMES, type Seat, turned } from './model';
import type { Make } from './physics';

/** In a hand: where the middle of the bar lies, and how the fingers go round it. */
const BAR = new THREE.Vector3(0.002, -0.0285, -0.083);
const FIST = { fingers: [[48, 84, 58, 2], [52, 86, 60, 0], [56, 86, 60, -2], [60, 86, 58, -4]], thumb: [[-0.041, -0.02, -0.046], [-0.034, -0.047, -0.068], [-0.008, -0.061, -0.083]] } as const;
/** One finger on the brake. */
const BRAKING = { bends: [20, 46, 34, 4, 30, 60, 40, 1, 56, 86, 60, -2, 60, 86, 58, -4], thumb: FIST.thumb.flat() };
/** The wrist is a little higher than the bar. */
const WRIST = 0.3;
/** The eyes are at 1.63 m and 0.34 m back (view.ts): the shoulders and the hips of the trunk, up and back, and how far back the arms begin, which reach further ahead than a trunk that is not in the way of the eyes. */
const SITS: Record<Make, { shoulder: readonly [number, number]; hip: readonly [number, number] }> = { bike: { shoulder: [1.39, 0.44], hip: [0.98, 0.38] }, scooter: { shoulder: [1.42, 0.44], hip: [0.98, 0.33] } };
const ARMS = 0.35, UPPER = 0.35, FORE = 0.32, NECK = 0.11;
const OUT = new THREE.Vector3(0.75, -0.7, 0.1);

/** Of one make: the trunk and the legs in one, and the arms. */
class Own {
  readonly group = new THREE.Group();
  readonly arms: readonly THREE.Mesh[];
  private readonly stance: Stance; private readonly form: Form; private readonly holds: readonly Holding[];
  private readonly turn = new THREE.Quaternion(); private readonly at = new THREE.Vector3(); private readonly reach: Arm = arm();
  private walked = ''; private held = ['', ''];
  constructor(private readonly make: Make, material: THREE.Material) {
    const { grip, along } = FRAMES[make], { shoulder, hip } = SITS[make];
    this.turn.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(along[2], along[0])).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -WRIST));
    this.at.set(grip[0] - 0.008, grip[1], grip[2] - 0.003).sub(V.copy(BAR).applyQuaternion(this.turn));
    this.stance = { shoulder: new THREE.Vector3(0, ...shoulder), hip: new THREE.Vector3(0, ...hip), legs: [leg(), leg()] };
    this.legs([0, 0, 0, 0]); this.form = new Form(this.stance, NECK);
    this.holds = [false, true].map((right) => new Holding(FIST, BRAKING, right)); this.arms = this.holds.map((h) => new THREE.Mesh(handed(h), material));
    const body = new THREE.Mesh(this.form.geometry, material); body.renderOrder = UNDER; this.group.add(body, ...this.arms);
    for (const m of this.group.children) m.frustumCulled = false;
  }
  /** `feet` is how high the soles are and how far back the middle of the shoes, the left one first, as for the others who ride (model.ts, sit). */
  private legs(feet: readonly number[]): void {
    const { legs, hip } = this.stance;
    legs.forEach((l, i) => {
      const s = i ? 1 : -1;
      l.hip.copy(hip).setX(s * 0.095); l.along.set(s * 0.05, 0, -1).normalize(); l.up.set(0, 1, 0);
      l.heel.set(s * 0.11, feet[i * 2], feet[i * 2 + 1] + 0.13); overHeel(l); bendLeg(l, V.set(s * 0.12, 0.25, -1));
    });
  }
  /** `busy`, 0 to 1: the right hand is off the bar. `brake`, 0 to 1: a finger is on the lever. */
  update({ feet }: Pick<Seat, 'feet'>, steer: number, busy: number, brake: number): void {
    const step = feet.map((n) => n.toFixed(4)).join();
    if (step !== this.walked) { this.walked = step; this.legs(feet); this.form.walk(this.stance.legs); }
    this.arms[1].visible = busy < 0.98;
    this.holds.forEach((h, right) => {
      const off = right ? busy : 0, key = `${steer.toFixed(4)} ${off.toFixed(3)} ${brake.toFixed(2)}`;
      if (key === this.held[right]) return; this.held[right] = key;
      // Worked out as a right one: for the left hand the bar goes the other way.
      const { reach: a } = this; turned(this.make, right ? steer : -steer, BENT);
      a.wrist.copy(this.at).applyMatrix4(BENT); a.wrist.x += 0.06 * off; a.wrist.y -= 0.3 * off * off; a.wrist.z += 0.12 * off;
      a.turn.setFromRotationMatrix(BENT).multiply(this.turn); a.shoulder.set(SHOULDER, SITS[this.make].shoulder[0], ARMS); bendArm(a.shoulder, a.wrist, OUT, a.elbow, UPPER, FORE);
      h.shape(brake, a.turn, a.wrist, a.elbow, a.shoulder, V.copy(a.shoulder).setX(SHOULDER - 0.05));
    });
  }
}

export class Grip {
  readonly group = new THREE.Group();
  readonly own: Record<Make, Own>;
  private brake = 0;
  constructor() {
    const material = veiled(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
    this.own = { bike: new Own('bike', material), scooter: new Own('scooter', material) };
    this.group.add(this.own.bike.group, this.own.scooter.group); this.group.visible = false;
  }
  /** `busy`, 0 to 1: the right hand is off the bar, with something in it. */
  update(dt: number, make: Make, seat: Pick<Seat, 'feet'>, steer: number, busy: number, braking: boolean): void {
    this.brake = Math.max(0, Math.min(1, this.brake + (braking ? dt : -dt) * 9));
    for (const kind of ['bike', 'scooter'] as const) this.own[kind].group.visible = kind === make;
    this.own[make].update(seat, steer, busy, this.brake);
  }
}
const V = new THREE.Vector3(), BENT = new THREE.Matrix4();
