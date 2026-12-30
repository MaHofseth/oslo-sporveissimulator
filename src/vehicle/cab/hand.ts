/**
 * The driver's left hand on the controller, and the arm it belongs to. It comes up when the player gives power or brakes, takes hold, and moves the
 * controller, which waits for it. It stays while the tram rolls, and goes down again a while after it has stopped, or when the autopilot drives.
 * Where it goes follows from the desk's own controller, so a desk that has it elsewhere needs nothing more. All in the cab's frame.
 * The rest of the player hangs on it (src/body/seated.ts): then the hand lies on the thigh when it has nothing to do.
 */
import * as THREE from 'three';
import { atOnce, type Pieces } from '../../breath';
import { SHOULDER as ASIDE } from '../../body/form';
import { CAB_SHOULDER, FORE, LAID, Seated, type Sits, UPPER } from '../../body/seated';
import { handed, veiled } from '../../body/veil';
import { Holding } from '../../hands/hand';
import { facing } from '../../hands/waves';
import type { Tram } from '../../sim/tram';

/** A controller: its hinge, with y along it and z back, how big its ball is and how far out, or that it is a `stick` with a grip to close the hand round. */
export interface Lever { hinge: Readonly<THREE.Matrix4>; r: number; reach: number; stick?: boolean }

type Three = readonly [number, number, number];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Fingers and thumb over a ball of 24 mm, found by closing them until they touched it; and round a grip of 16. */
const BALL = { fingers: [[78, 50, 30, 2], [74, 52, 31, -1], [72, 50, 30, -2], [78, 60, 37, -4]], thumb: [[-0.035, -0.0244, -0.0506], [-0.042, -0.0434, -0.078], [-0.0245, -0.066, -0.0875]] } as const;
export const FIST = { fingers: [[66, 62, 37, 2], [72, 68, 46, 0], [66, 66, 40, -2], [50, 50, 34, -4]], thumb: [[-0.0294, -0.009, -0.0563], [-0.0443, -0.0044, -0.0865], [-0.0374, -0.0227, -0.1099]] } as const;
/** Laid over the ball of a lever so short that fingers round it would go into the panel. */
const OVER = { fingers: [[12, 36, 21, 3], [13, 37, 22, 0], [13, 37, 22, -2], [12, 34, 20, -5]], thumb: [[-0.0357, -0.0206, -0.0516], [-0.05, -0.0285, -0.0808], [-0.0405, -0.035, -0.1085]] } as const;
/** Metres: a lever shorter than this is taken that way. */
const SHORT = 0.1;
/** How much of such a lever's way forward the hand goes with it. The rest it slips back over the ball, as the raised lid of the desk is close ahead. */
const SLIPS = 0.6;
/** How long the arm is. The shoulder comes along when that is not enough. */
export { FORE, UPPER };
/** The rest of this file is worked out in a mirror, x to the left, as the hand is made as a right one. The shoulder, below the eyes at (0, 2.2, 0); the wrist when the hand is down, out of sight; and where the elbow tends to. */
const SHOULDER = V(ASIDE, ...CAB_SHOULDER), ROOT = V(ASIDE - 0.05, ...CAB_SHOULDER), DOWN = V(0.2, 1.62, -0.06), OUT = V(0.75, -0.6, 0.25);
/** Seconds to get there, and how long it stays when the tram stands still. */
export const COMES = 0.26, STAYS = 5;
const smooth = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

export class LeverHand {
  material?: THREE.MeshStandardMaterial;
  /** Made when it is first needed. */
  private readonly mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>();
  private holding?: Holding;
  /** The rest of whoever sits here, when somebody does. */
  private seated?: Seated; private here = false;
  /** Set while a desk is only painted, for a cab that nobody is about to sit in: then no body and no hand is made for it. */
  empty = false;
  /** How far it has come, 0 to 1. */
  private there = 0;
  private was?: number;
  private idle = Infinity;
  private drawn = '';
  readonly wrist = V(); readonly elbow = V(); readonly shoulder = V(); readonly turn = new THREE.Quaternion();

  constructor(private readonly lever: Lever, private readonly sits?: Sits) { this.mesh.visible = false; this.mesh.frustumCulled = false; this.mesh.userData.flesh = true; }
  /** What to draw it with, lit as all else in that cab. Gives what is to be hung in the cab. */
  wear(m: THREE.MeshStandardMaterial): THREE.Object3D { this.mesh.material = this.material = this.sits ? veiled(m) : m; return this.mesh; }

  /** Every frame with the player at the desk. Says whether the controller may move: not until the hand that is on its way has got there. */
  step(dt: number, tram: Pick<Tram, 'notch' | 'farebrems' | 'v'>, auto: boolean): boolean {
    const now = tram.farebrems ? -6 : tram.notch, moved = this.was !== undefined && now !== this.was;
    this.here = !this.empty; this.was = now; this.idle = auto ? Infinity : moved || Math.abs(tram.v) > 0.05 ? 0 : this.idle + dt;
    const wanted = this.idle < STAYS;
    this.there = Math.max(0, Math.min(1, this.there + (wanted ? dt / COMES : -dt / (COMES * 2))));
    return !wanted || this.there > 0.9;
  }
  /** Nobody sits here. */
  away(): void { this.here = false; this.there = 0; this.was = undefined; this.idle = Infinity; this.mesh.visible = false; }
  /** Leaves it out of a picture, or puts it back. */
  show(on: boolean): void { this.mesh.visible = on && this.seen; }
  private get seen(): boolean { return this.there > 0 || (this.here && !!this.sits); }
  /** The body, while somebody sits here. */
  get body(): Seated | undefined { return this.here ? this.seated : undefined; }
  /** How far the hand has come to the controller, 0 to 1. */
  get held(): number { return this.there; }

  /** Makes the body and the hand in pieces, for a cab that somebody is about to sit down in. */
  *soon(): Pieces<void> {
    const { sits, lever } = this;
    if (sits && !this.seated) { const form = Seated.form(sits); yield; this.seated ??= new Seated(sits, this.material!, form); this.mesh.add(this.seated.body, this.seated.right); yield; }
    if (!this.holding) { this.holding = new Holding(lever.stick ? FIST : lever.reach < SHORT ? OVER : BALL, sits && LAID); this.mesh.geometry = handed(this.holding); }
  }
  /** Puts the hand where the controller is, turned by `angle` about its hinge: back is more than 0. */
  follow(angle: number): void {
    const { there, seen } = this; this.mesh.visible = seen; if (!seen) return;
    if (!this.holding) atOnce(this.soon());
    const key = there ? `${there.toFixed(3)} ${angle.toFixed(4)}` : 'rests'; if (key === this.drawn) return; this.drawn = key;
    this.place(angle);
    this.holding!.shape(1 - smooth((there - 0.65) / 0.35), this.turn, this.wrist, this.elbow, this.shoulder, ROOT);
  }

  /** Where the wrist, the elbow and the shoulder are. */
  place(angle: number): void {
    const { hinge, r, reach, stick } = this.lever, short = !stick && reach < SHORT, { wrist, elbow, shoulder, turn } = this, on = smooth(this.there);
    // The way the controller stands, and what is ahead for it. The hand only goes half the way round with a ball, which turns in it, and stays level with the panel over a short one.
    const along = (a: number, y: number, z: number, out: THREE.Vector3) => mirror(out.set(0, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)).transformDirection(hinge));
    const a = stick ? angle : short ? 0 : angle * 0.5, up = along(a, 1, 0, UP), ahead = along(a, 0, -1, AHEAD), top = mirror(TOP.set(0, Math.cos(angle), Math.sin(angle) * (short && angle < 0 ? SLIPS : 1)).multiplyScalar(stick ? reach * 0.72 : reach).applyMatrix4(hinge));
    // The fingers go on from the forearm, more or less.
    const line = LINE.subVectors(top, SHOULDER); line.addScaledVector(up, -line.dot(up)).normalize(); ahead.lerp(line, 0.5).normalize();
    if (stick) turn.copy(facing(arr(ahead), arr(SIDE.crossVectors(ahead, up).negate()))); // the thumb is on top, and the palm to the side
    else turn.copy(facing(arr(ahead.addScaledVector(up, short ? 0.24 : 0.12)), arr(up.negate())));
    const grip = stick ? GRIP.set(0.002, -0.0335, -0.08) : GRIP.set(-0.004, -0.0135 - r, -0.072);
    wrist.copy(top).sub(grip.applyQuaternion(turn));
    // It comes from below, over the top of the ball, and down on it.
    if (on < 1) {
      const clear = smooth(this.there * 1.6) * (1 - smooth((this.there - 0.55) / 0.45));
      if (this.seated) turn.slerp(this.seated.arm.turn, 1 - smooth(this.there / 0.8));
      wrist.lerpVectors(this.seated?.arm.wrist ?? DOWN, wrist, smooth(this.there / 0.8)).addScaledVector(LINE.set(0, 1, 0).applyQuaternion(turn), clear * 0.07);
    }
    shoulder.copy(SHOULDER);
    const far = LINE.subVectors(wrist, shoulder), most = (UPPER + FORE) * 0.985, over = far.length() - most;
    if (over > 0) shoulder.addScaledVector(far.normalize(), over);
    far.subVectors(wrist, shoulder); const d = far.length(); far.divideScalar(d);
    const by = (UPPER * UPPER - FORE * FORE + d * d) / (2 * d);
    const out = this.seated ? SIDE.subVectors(this.seated.arm.elbow, SHOULDER).normalize().lerp(OUT, on) : OUT;
    elbow.copy(out).addScaledVector(far, -out.dot(far)).normalize().multiplyScalar(Math.sqrt(Math.max(0, UPPER * UPPER - by * by))).addScaledVector(far, by).add(shoulder);
  }
}
const mirror = (v: THREE.Vector3) => { v.x = -v.x; return v; };
const arr = (v: THREE.Vector3): Three => [v.x, v.y, v.z];
const UP = V(), AHEAD = V(), TOP = V(), LINE = V(), SIDE = V(), GRIP = V();
