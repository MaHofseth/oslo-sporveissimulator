/**
 * How a button is met with what is in the hand: with a fingertip, the palm, the muzzle of the gun, the nozzle of the water gun, or the foot of a glass, or its rim if the button is overhead.
 * All of it is in the hand's own space, as the player sees it (index.ts). No graphics here.
 */
import * as THREE from 'three';
import type { ThingId } from './kit';
import type { Sort } from './press';
import { joints, SHAPE, type Motion } from './waves';

type V3 = Readonly<THREE.Vector3>;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const RAD = Math.PI / 180;

/** Which bit of it touches. */
interface Tip {
  at: THREE.Vector3;
  /** The way it points when it presses, and what of it goes towards the shoulder, or, for a gun, up. */
  way: THREE.Vector3; ref: THREE.Vector3; up: boolean;
  /** How much it presses straight in, and not along the arm: 0 to 1. */
  straight: number;
  /** Metres it goes past the top of the thing, for what is held between two fingers. */
  past: number;
  /** What of it may not go through the panel: x, y, z and how thick it is there, over and over. */
  hull: number[];
}
/** Half the thickness of the fingers at their joints, from the knuckle out, and at the tip; and of the thumb. */
const THICK = [0.0108, 0.0096, 0.0091, 0.0076], THUMB = [0.0135, 0.0126, 0.0113, 0.0088];
const FORE = 3, MIDDLE = 7, THUMB_TIP = 19;
/** Down from straight ahead, as the hand sees it. */
const down = (degrees: number) => v(0, -Math.sin(degrees * RAD), -Math.cos(degrees * RAD));
const BACK = v(0, 0, 1);

/** The hull of a hand whose joints are these, `turn` and `move` being how it lies among what it holds. */
function round(bones: ArrayLike<number>, out: number[], turn?: THREE.Quaternion, move?: V3): number[] {
  out.length = 0;
  for (let i = 0; i < 20; i++) {
    A.set(bones[i * 3], bones[i * 3 + 1], bones[i * 3 + 2]);
    // The bone ends a little behind the end of the skin.
    if (i % 4 === 3) { B.set(bones[i * 3 - 3], bones[i * 3 - 2], bones[i * 3 - 1]).sub(A).setLength(i === THUMB_TIP ? 0.0088 : 0.0076); A.add(B); }
    if (turn) A.applyQuaternion(turn); if (move) A.add(move);
    out.push(A.x, A.y, A.z, i < 16 ? THICK[i % 4] : THUMB[i - 16]);
  }
  return out;
}
const bone = (hull: readonly number[], i: number, out: THREE.Vector3) => out.set(hull[i * 4], hull[i * 4 + 1], hull[i * 4 + 2]);
const GUN = [-0.006, 0.006].flatMap((x) => [0.026, 0.038].flatMap((y) => [x, y, -0.154, 0])).concat([-0.014, 0.014].flatMap((x) => [0.014, 0.046].flatMap((y) => [x, y, -0.145, 0])));
const ring = (n: number, r: number, at: (x: number, y: number) => number[]) => Array.from({ length: n }, (_, i) => at(Math.cos((i / n) * 2 * Math.PI) * r, Math.sin((i / n) * 2 * Math.PI) * r)).flat();
const NOZZLE = [...ring(8, 0.006, (x, y) => [x, 0.018 + y, -0.188, 0]), ...ring(12, 0.0205, (x, y) => [x, 0.018 + y, -0.181, 0])];
/** The foot of the glass, and its rim: how wide and how high up (props.ts). */
const FOOT = 0.0315, RIM = [0.0411, 0.148] as const;

/** How a held hand lies: its joints, and how it is turned and moved among what it holds. */
export interface Lies { bones: ArrayLike<number>; turn: THREE.Quaternion; move: THREE.Vector3 }

export class Meeting {
  private readonly tips: Partial<Record<ThingId, Tip>> = {};
  private readonly bare: Tip = { at: v(0, 0, 0), way: v(0, 0, 0), ref: BACK.clone(), up: false, straight: 0.95, past: 0, hull: [] };
  private readonly bones = new Float64Array(63);
  constructor(lies: Record<'finger' | 'cigarette' | 'beer', Lies>) {
    const poke = (l: Lies, i: number, bent: number, straight: number): Tip => {
      const hull = round(l.bones, [], l.turn, l.move), at = bone(hull, i, v(0, 0, 0)), way = down(bent).applyQuaternion(l.turn);
      return { at: at.addScaledVector(way, THICK[3]), way, ref: BACK.clone().applyQuaternion(l.turn), up: false, straight, past: 0, hull };
    };
    this.tips.finger = poke(lies.finger, MIDDLE, 42, 0.7);
    this.tips.cigarette = poke(lies.cigarette, MIDDLE, 72, 0.75);
    this.tips.gun = { at: v(0, 0.032, -0.154), way: v(0, 0, -1), ref: v(0, 1, 0), up: true, straight: 0.62, past: 0, hull: GUN };
    this.tips.water = { at: v(0, 0.018, -0.188), way: v(0, 0, -1), ref: v(0, 1, 0), up: true, straight: 0.62, past: 0, hull: NOZZLE };
    this.tips.beer = { at: v(0, 0, -FOOT), way: v(0, 0, -1), ref: v(0, 1, 0), up: true, straight: 1, past: 0, hull: [...ring(16, FOOT, (x, z) => [x, 0, z, 0]), ...ring(16, RIM[0], (x, z) => [x, RIM[1], z, 0.0012]), ...round(lies.beer.bones, [], lies.beer.turn, lies.beer.move)] };
  }
  /** The pose the bare hand takes for it. */
  static pose(sort: Sort): keyof typeof SHAPE { return sort === 'knob' || sort === 'stick' ? 'pinch' : sort === 'stop' ? 'palm' : 'press'; }

  private tip(what: ThingId, sort: Sort, motion: Motion): Tip {
    if (what !== 'wave') return this.tips[what]!;
    const { bare, bones } = this, { hull, at, way } = bare;
    joints(motion.pose, bones); round(bones, hull); bare.past = 0;
    if (sort === 'stop') { at.set(0, -0.0187, -0.085); way.copy(down(77)); hull.push(0, -0.0085, -0.085, 0.0102); }
    else if (sort === 'knob' || sort === 'stick') { way.copy(down(88)); bone(hull, FORE, at).add(bone(hull, THUMB_TIP, A)).multiplyScalar(0.5).addScaledVector(way, THICK[3]); if (sort === 'stick') bare.past = 0.006; }
    else { way.copy(down(40)); bone(hull, FORE, at).addScaledVector(way, THICK[3]); }
    return bare;
  }

  /**
   * Where the hand goes (`to`) and how it is turned (`face`), for a button at `spot` that is square to `out`. `into` is the way in there, `size` how
   * large the hand is, and `twist` how far a knob has been turned since it was taken hold of.
   */
  goal(what: ThingId, sort: Sort, motion: Motion, spot: V3, out: V3, into: V3, size: number, twist: number, to: THREE.Vector3, face: THREE.Quaternion): void {
    const tip = this.tip(what, sort, motion);
    if (what === 'beer' && out.y < -0.2) {
      // To a panel that faces down it goes upright, and touches with its rim.
      WAY.set(-out.x, 0, -out.z - 1e-6).normalize(); tip.at.copy(WAY).multiplyScalar(RIM[0]).setY(RIM[1]); face.identity();
    } else if (what === 'beer') {
      // A glass stays as upright as it can, or it is spilt. It touches with the edge of its foot that is nearest, which has to be a little ahead of the rest.
      WAY.set(into.x, 0, into.z - 0.25).normalize(); tip.at.copy(WAY).multiplyScalar(FOOT);
      face.setFromAxisAngle(A.set(-WAY.z, 0, WAY.x), Math.min(LEANS, Math.atan2(Math.hypot(out.x, out.z), out.y) - EDGE));
    } else {
      const arm = A.subVectors(SHOULDER, spot).normalize();
      WAY.copy(into).multiplyScalar(tip.straight).addScaledVector(arm, tip.straight - 1).normalize();
      frame(M1, WAY, tip.up ? UPWARD : arm); frame(M2, tip.way, tip.ref);
      face.setFromRotationMatrix(M1.multiply(M2.transpose()));
      if (twist) face.premultiply(Q.setFromAxisAngle(out as THREE.Vector3, twist));
    }
    // So far back that nothing of it goes in.
    const { hull } = tip; let deep = -Infinity;
    if (!tip.past) for (let i = 0; i < hull.length; i += 4) deep = Math.max(deep, hull[i + 3] - B.set(hull[i], hull[i + 1], hull[i + 2]).applyQuaternion(face).dot(out));
    B.copy(tip.at).applyQuaternion(face);
    const more = tip.past ? -tip.past : Math.max(0, deep + B.dot(out));
    to.copy(spot).addScaledVector(B, -size).addScaledVector(out, more * size);
  }
}
/** Radians: how far a glass leans at most, and how much less than the panel it goes to. */
const LEANS = 0.72, EDGE = 0.3;
/** Where the arm comes from: below the picture, to the right. */
export const SHOULDER: V3 = v(0.28, -0.4, 0.02);
/** Up on a gun that points ahead; when it points down, ahead. */
const UPWARD: V3 = v(0, 0.75, -0.66);
/** Three axes: the first one, what is left of the second one square to it, and the third one. */
function frame(m: THREE.Matrix4, a: V3, b: V3): THREE.Matrix4 { X.copy(a).normalize(); Y.copy(b).addScaledVector(X, -b.dot(X)).normalize(); return m.makeBasis(X, Y, Z.crossVectors(X, Y)); }
const A = v(0, 0, 0), B = v(0, 0, 0), WAY = v(0, 0, 0), X = v(0, 0, 0), Y = v(0, 0, 0), Z = v(0, 0, 0), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion();
