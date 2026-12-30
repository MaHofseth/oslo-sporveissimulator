/** A shot, from the gun to what it does to things: what it meets, the marks it leaves, and which car it ends in. */
import * as THREE from 'three';
import type { Holder, Piece, Spot } from '../car/tops';
import { Marks, on } from './marks';
import { around, gather, Known } from './near';
import { aimed, Fallen } from './fallen';
import { crowds } from './stops/manners';
import { isWater, strike, type Crown, type Struck } from './struck';
import type { Traffic } from './traffic';
import type { Thing } from './traffic/drivers';

export const REACHES = 150; // metres

export class Shots {
  readonly marks = new Marks();
  readonly fallen: Fallen;
  private readonly known: Known;
  /** What the last one met, nearest first. */
  met: Struck[] = [];
  /** All that has been met, once the marks are made: for what breaks (damage.ts). */
  onMet: (met: Struck[], dir: THREE.Vector3) => void = () => {};

  /** `not` gives what is no surface: the player's own hands, water and rain, and people. */
  constructor(private readonly scene: THREE.Scene, private readonly traffic: Pick<Traffic, 'group' | 'marked' | 'car'>, private readonly not: () => (THREE.Object3D | undefined)[]) { this.fallen = new Fallen((from, dir, most) => this.look(from, dir, most)); scene.add(this.marks.mesh, this.fallen.mesh); this.known = new Known(scene, () => this.skips()); }

  /** A new drive: nothing is left of the last one. */
  clear(): void { this.marks.clear(); this.fallen.clear(); }
  /** What is in that direction, without a shot. `but` is left out, too, and `leaves` hears of the leaves on the way. */
  look(from: THREE.Vector3, dir: THREE.Vector3, most = REACHES, but: readonly THREE.Object3D[] = [], leaves?: (crown: Crown) => void): Struck[] {
    return strike(this.scene, from, dir, most, this.skips(but), leaves);
  }
  /** What is no surface, and `but`. */
  private skips(but: readonly THREE.Object3D[] = []): (o: THREE.Object3D) => boolean { const { traffic, marks } = this, not = new Set<THREE.Object3D | undefined>([...this.not(), ...crowds, marks.mesh, ...but]); return (o) => not.has(o) || (o.parent === traffic.group && !traffic.marked(o)); }
  /** For whoever walks about, once a picture: finds out what is round them, for so many milliseconds, so that it takes little to fetch it. */
  learn(at: Spot, most: number): boolean { return this.known.learn(at, most); }
  /** All that is drawn round a place, for whoever climbs about on it. */
  around(at: Spot, whose: (o: THREE.Mesh, copy: number, at: Spot) => Holder | undefined): Piece[] { return around(this.scene, at, this.skips(), whose, this.known.near(at)); }
  /** The same in pieces, once it is known what there is. */
  gather(at: Spot, whose: (o: THREE.Mesh, copy: number, at: Spot) => Holder | undefined): Generator<void, Piece[]> | undefined { const near = this.known.near(at); return near && gather(this.scene, at, this.skips(), whose, near); }
  /** How far it gets, if it meets anything at all, and any car there. */
  fire(from: THREE.Vector3, dir: THREE.Vector3): { far?: number; car?: Thing; /** Somebody was hit. */ who?: true } {
    const { scene, traffic, marks } = this; this.met = this.look(from, dir);
    const end = this.met.at(-1), who = aimed(from, dir, end?.last ? end.far : REACHES);
    if (who) { this.met = this.met.filter((h) => h.far < who.far); this.fallen.hit(who, dir); } // it goes no further
    let car: Thing | undefined;
    for (const hit of this.met) {
      const it = traffic.car(hit); car = it?.car;
      if (!isWater(hit)) marks.add(hit, it?.holder ?? on(hit, scene));
    }
    this.onMet(this.met, dir);
    return who ? { far: who.far, who: true } : end && (end.stuff !== 'glass' || end.last) ? { far: end.far, car } : {};
  }
}
