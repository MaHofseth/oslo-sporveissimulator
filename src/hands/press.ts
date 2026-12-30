/**
 * The way of a hand to a button and back. It sets off from wherever the hand is, in the middle of a wave too, and with the speed it has; it comes down on
 * the button from its front, stays on it for as long as it is held in, and goes back to what the hand was doing. No graphics here.
 */
import * as THREE from 'three';

type Spot = Readonly<{ x: number; y: number; z: number }>;
/** Metres from the eyes to what a hand can touch, for whoever sits or stands and leans a little. */
export const REACH = 1.35;
/** Whether a button there is pushed by hand, with whatever the hand holds. What is further off is not: that one can only be shot at. */
export const withinReach = (eyes: Spot, button: Spot): boolean => Math.hypot(button.x - eyes.x, button.y - eyes.y, button.z - eyes.z) <= REACH;

/** What there is to touch, by how it is worked. `glass` is a screen, `stop` the big red button. */
export type Sort = 'button' | 'rocker' | 'knob' | 'stick' | 'glass' | 'stop';
export interface Touch { sort: Sort; /** Where the top of it is now, in the world, with z out of it: it goes along when the thing moves. */ at(out: THREE.Matrix4): THREE.Matrix4 }

/** Seconds: the way there, by how far it is, and by how much it has to turn, the shortest and the longest; how long it stays at least, a small hop on the same button, and the way back. */
const SLOW = 0.24, TURNS = 0.07, QUICK = [0.09, 0.2], STAYS = 0.075, HOP = 0.1, BACK = 0.34;
/** m/s towards the button when it lands on it, and away from it when it leaves. */
const LANDS = 1.5, LEAVES = 0.6;

export class Press {
  phase: 'none' | 'there' | 'on' | 'back' = 'none';
  touch?: Touch;
  /** Where the hand is, and how it is turned: what `step` was given last, or what came out of it. */
  readonly at = new THREE.Vector3(); readonly turn = new THREE.Quaternion();
  /** How far the hand has gone over to the pose it presses in, 0 to 1. */
  share = 0;
  private t = 0; private long = 0; private held = false; private known = false;
  private readonly from = new THREE.Vector3(); private readonly way = new THREE.Quaternion(); private readonly speed = new THREE.Vector3();
  private readonly v0 = new THREE.Vector3(); private readonly round = new THREE.Quaternion(); private was = 0;
  private lands?: () => void; private leaves?: () => void;

  /** The hand is on its way, on the button, or on its way back. */
  get busy(): boolean { return this.phase !== 'none'; }
  /** It is wanted at the button, so whatever else it did has to wait. */
  get keen(): boolean { return this.phase === 'there' || this.phase === 'on'; }

  /** To a button. `lands` is called when the hand is there, and `leaves` when it goes, or gives up on the way there. */
  go(touch: Touch, lands: () => void, leaves: () => void): void {
    const again = this.phase === 'on';
    this.done();
    this.touch = touch; this.lands = lands; this.leaves = leaves; this.held = true;
    this.phase = 'there'; this.t = 0; this.long = again ? HOP : 0;
  }
  /** The button is let go of. The hand may still be on its way: then it only taps it. */
  lift(): void { this.held = false; }
  /** It gives up, and goes back to what it was doing. */
  quit(): void { if (this.keen) { this.done(); this.back(STILL); } }
  private back(speed: Readonly<THREE.Vector3>): void { this.phase = 'back'; this.t = 0; this.from.copy(this.at); this.way.copy(this.turn); this.v0.copy(speed); this.was = this.share; this.long = BACK; this.round.identity(); }
  /**
   * Turns `q` a part of the way to `to`. A palm that faces up is nearly half a turn from one on a button, and both ends move: it goes on the way round it
   * began with, also when the other one has become the shorter.
   */
  private part(q: THREE.Quaternion, to: Readonly<THREE.Quaternion>, share: number): void {
    const { round } = this;
    R.copy(q).invert().multiply(to); if (R.dot(round) < 0) R.set(-R.x, -R.y, -R.z, -R.w);
    round.copy(R);
    const l = Math.hypot(R.x, R.y, R.z); if (l < 1e-9) return;
    q.multiply(R.setFromAxisAngle(AXIS.set(R.x / l, R.y / l, R.z / l), 2 * Math.atan2(l, R.w) * share));
  }
  /** Away with it at once, when the player is no longer where the button is. */
  drop(): void { this.done(); this.phase = 'none'; this.share = 0; this.touch = undefined; this.known = false; this.speed.set(0, 0, 0); }
  private done(): void { const { leaves } = this; this.leaves = this.lands = undefined; leaves?.(); }

  /** Where the hand is while there is no button for it, as it sets off from there with the speed it has. */
  rests(dt: number, rest: Readonly<THREE.Vector3>, lie: Readonly<THREE.Quaternion>): void {
    if (dt <= 0) return;
    if (this.known) this.speed.subVectors(rest, this.at).divideScalar(dt).clampLength(0, 4); else this.speed.set(0, 0, 0);
    this.at.copy(rest); this.turn.copy(lie); this.known = true;
  }
  /** It is not seen, so it comes from wherever it is needed next time. */
  gone(): void { this.known = false; }

  /**
   * Goes on by `dt` seconds. `rest` and `lie` are where the hand would be without this and how it would be turned, `goal` and `face` the same with it on
   * the button, and `into` is the way it presses. All as the player sees it.
   */
  step(dt: number, rest: Readonly<THREE.Vector3>, lie: Readonly<THREE.Quaternion>, goal: Readonly<THREE.Vector3>, face: Readonly<THREE.Quaternion>, into: Readonly<THREE.Vector3>): void {
    const { at, turn, from, way, speed, v0 } = this;
    if (!this.known) { at.copy(rest); turn.copy(lie); speed.set(0, 0, 0); this.known = true; }
    if (dt <= 0) return;
    WAS.copy(at);
    if (this.phase === 'there') {
      if (!this.t) {
        this.round.identity();
        from.copy(at); way.copy(lie).invert().premultiply(turn); v0.copy(speed); this.was = this.share; // from here, as fast as it goes now
        if (this.long === HOP) v0.copy(into).multiplyScalar(-LEAVES * 0.7); else this.long = Math.max(QUICK[0], Math.min(QUICK[1], QUICK[0] * 0.6 + at.distanceTo(goal) * SLOW), turn.angleTo(face) * TURNS);
      }
      this.t += dt;
      const u = Math.min(1, this.t / this.long);
      curve(from, v0, goal, END.copy(into).multiplyScalar(LANDS), this.long, u, at); this.part(turn.copy(way).multiply(lie), face, smooth(u)); this.share = this.was + (1 - this.was) * smooth(u);
      if (u === 1) { this.phase = 'on'; this.t = 0; this.lands?.(); this.lands = undefined; }
    } else if (this.phase === 'on') {
      this.t += dt; at.copy(goal); turn.copy(face); this.share = 1;
      if (!this.held && this.t >= STAYS) { this.done(); this.back(END.copy(into).multiplyScalar(-LEAVES)); }
    } else if (this.phase === 'back') {
      this.t += dt;
      const u = Math.min(1, this.t / this.long);
      curve(from, v0, rest, STILL, this.long, u, at); this.part(turn.copy(way), lie, smooth(u)); this.share = this.was * (1 - smooth(u));
      if (u === 1) { this.phase = 'none'; this.share = 0; this.touch = undefined; }
    }
    speed.subVectors(at, WAS).divideScalar(dt).clampLength(0, 4);
  }
}
const smooth = (u: number): number => u * u * (3 - 2 * u);
/** From `a` with speed `va` to `b` with speed `vb` in `long` seconds, without a corner. */
function curve(a: Readonly<THREE.Vector3>, va: Readonly<THREE.Vector3>, b: Readonly<THREE.Vector3>, vb: Readonly<THREE.Vector3>, long: number, u: number, out: THREE.Vector3): void {
  const u2 = u * u, u3 = u2 * u, p = 2 * u3 - 3 * u2 + 1, q = 3 * u2 - 2 * u3, r = (u3 - 2 * u2 + u) * long, s = (u3 - u2) * long;
  out.set(a.x * p + va.x * r + b.x * q + vb.x * s, a.y * p + va.y * r + b.y * q + vb.y * s, a.z * p + va.z * r + b.z * q + vb.z * s);
}
const R = new THREE.Quaternion(), AXIS = new THREE.Vector3(), WAS = new THREE.Vector3(), END = new THREE.Vector3(), STILL = new THREE.Vector3();
