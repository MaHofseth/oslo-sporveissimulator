/** Where the player sits or stands while they drive, for whoever looks at them from outside. The figure is the one that drives other trams too (vehicle/driver.ts); here is what is not the same as in the seat of a tram's cab. */
import * as THREE from 'three';
import { type Post, pose } from '../vehicle/driver';
import { PLACE } from '../vehicle/driver/figure';
import type { Wheel } from './driving';
import { type Sits, SITS } from './seated';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Fingers closed round something: how bent the two pairs and the thumb are. */
const ROUND = [1.25, 1.35, 0.7] as const;
/** A place in the cab, for a figure moved `by`. */
const from = (by: THREE.Vector3, x: number, y: number, z: number, to = V()): THREE.Vector3 => to.set(PLACE.x + by.x - x, y - by.y, PLACE.z + by.z - z);

const BACK = V(-0.02, 0, 0.16);
/** Bent over the bench to the desk at the back of an SL79: the left hand on its small controller, the right one beside the buttons. */
export const REAR: Post = {
  sits: { ...SITS.shunt, hip: [1.6, 0.25], knee: [0.13, 1.225, 0.115], heel: [0.13, 0.886, 0.4], toe: [0.886, 0.12] },
  by: BACK, lean: 0.78,
  left: pose(from(BACK, -0.19, 1.735, -0.61), V(0, -0.45, 0.9), V(0, -0.9, -0.45), V(0.6, -1, -0.3), 0.75, 0.85, 0.5),
  right: pose(from(BACK, 0.24, 1.79, -0.6), V(0.15, -0.3, 0.95), V(0.1, -0.95, -0.3), V(-0.6, -1, -0.3), 0.2, 0.3, 0.1),
};

/** Radians from the top of a wheel to a hand, and how far one goes along with it before the wheel slips: less than in driving.ts, as these arms are shorter. */
const TEN_TO_TWO = 1.2, ALONG = 0.7;
/** In the seat of a car, with both hands on the wheel. */
export class AtWheel {
  private readonly sits: Sits = { shoulder: [1.25, -0.345], hip: [0.83, -0.2], knee: [0.15, 0.87, -0.59], heel: [0.12, 0.43, -0.86], toe: [0.47, -1.14], lap: 0.7 };
  readonly post: Post;
  constructor(private readonly wheel: Wheel) {
    this.post = { sits: this.sits, by: V(wheel.middle.x - PLACE.x, -0.76, -0.32), lean: 0.24, left: pose(V(), V(-0.12, 0.05, 1), V(-1, -0.35, -0.1), V(0.45, -1, -0.2), ...ROUND), right: pose(V(), V(0.12, 0.05, 1), V(1, -0.35, -0.1), V(-0.45, -1, -0.2), ...ROUND) };
    this.steer(0);
  }
  /** The wheel is turned so far, seen from the seat: more than 0 to the left. */
  steer(turned: number): void {
    const by = ALONG * Math.tanh(turned / ALONG), { middle, lean, r } = this.wheel;
    for (const side of [-1, 1] as const) {
      const round = TEN_TO_TWO - side * by, out = (r + 0.03) * Math.sin(round), up = (r + 0.03) * Math.cos(round);
      from(this.post.by, middle.x + side * out, middle.y + up * Math.cos(lean), middle.z + up * Math.sin(lean) + 0.075, (side < 0 ? this.post.left : this.post.right).wrist);
    }
  }
}
