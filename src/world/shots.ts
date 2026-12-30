/** A shot, from the gun to what it does to things: what it meets, the marks it leaves, and which car it ends in. */
import * as THREE from 'three';
import { Marks, on } from './marks';
import { crowds } from './stops/manners';
import { isWater, strike, type Struck } from './struck';
import type { Traffic } from './traffic';
import type { Thing } from './traffic/drivers';

export const REACHES = 150; // metres

export class Shots {
  readonly marks = new Marks();
  /** What the last one met, nearest first. */
  met: Struck[] = [];
  /** All that has been met, once the marks are made: for what breaks (damage.ts). */
  onMet: (met: Struck[], dir: THREE.Vector3) => void = () => {};

  /** `not` gives what is no surface: the player's own hands, water and rain, and people. */
  constructor(private readonly scene: THREE.Scene, private readonly traffic: Pick<Traffic, 'group' | 'marked' | 'car'>, private readonly not: () => (THREE.Object3D | undefined)[]) { scene.add(this.marks.mesh); }

  /** What is in that direction, without a shot. */
  look(from: THREE.Vector3, dir: THREE.Vector3, most = REACHES): Struck[] {
    const { scene, traffic, marks } = this, not = new Set<THREE.Object3D | undefined>([...this.not(), ...crowds, marks.mesh]);
    return strike(scene, from, dir, most, (o) => not.has(o) || (o.parent === traffic.group && !traffic.marked(o)));
  }
  /** How far it gets, if it meets anything at all, and any car there. */
  fire(from: THREE.Vector3, dir: THREE.Vector3): { far?: number; car?: Thing } {
    const { scene, traffic, marks } = this; this.met = this.look(from, dir);
    let car: Thing | undefined;
    for (const hit of this.met) {
      const it = traffic.car(hit); car = it?.car;
      if (!isWater(hit)) marks.add(hit, it?.holder ?? on(hit, scene));
    }
    this.onMet(this.met, dir);
    const end = this.met.at(-1);
    return end && (end.stuff !== 'glass' || end.last) ? { far: end.far, car } : {};
  }
}
