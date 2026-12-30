/** One right hand in a uniform sleeve, closed round whatever it holds. The sleeve, and the hand on the pistol, are smooth tubes through rings; the others have a skin (flesh.ts). */
import * as THREE from 'three';
import { Flesh } from './flesh';
import { ARM, BENDS, joints, LONG, SHAPE, SIZE, type Motion } from './waves';

type Ring = [x: number, y: number, z: number, across: number, up: number, color: string];
const CREASE = '#c08467', TIP = '#e0a084', NAIL = '#e9bda8';
/** The skin and the uniform, which the rest of the player has too (src/body). */
export const SKIN = '#d9a98a', CLOTH = '#1f2531', FOLD = '#151922', SHIRT = '#e9edf1';
const UP = new THREE.Vector3(0, 1, 0);
const tones = new Map<string, readonly number[]>();
export const tone = (color: string) => { let c = tones.get(color); if (!c) tones.set(color, c = new THREE.Color(color).toArray()); return c; };

/** Collects the tubes. The same tubes can be made again in other places, into the same memory, so that a hand can move. */
export class Skin {
  protected pos = new Float32Array(48000); protected nor = new Float32Array(48000); protected col = new Float32Array(48000);
  protected readonly index: number[] = [];
  protected n = 0; protected fresh = true;
  /** The rings of the tube being made: x, y, z, across, up, and the colour. */
  private readonly rings = new Float64Array(32 * 8); private m = 0;
  ring(x: number, y: number, z: number, across: number, up: number, color: string): this {
    const { rings } = this, at = this.m++ * 8, c = tone(color);
    rings[at] = x; rings[at + 1] = y; rings[at + 2] = z; rings[at + 3] = across; rings[at + 4] = up; rings[at + 5] = c[0]; rings[at + 6] = c[1]; rings[at + 7] = c[2];
    return this;
  }
  tube(rings: Ring[], sides: number, steps = 2, dark = 0, round = true, side?: THREE.Vector3): this { for (const r of rings) this.ring(...r); return this.join(sides, steps, dark, round, side); }
  /**
   * A tube through the rings given, `steps` from one to the next. `dark` shades where a finger lies against its neighbour: above and below, or, with
   * `side`, to the sides. `round` ends are domes, others flat. `side` is what stays sideways however the tube bends; else that is level.
   */
  join(sides: number, steps = 2, dark = 0, round = true, side?: THREE.Vector3): this {
    const { rings, m, pos, nor, col, index } = this, n = (m - 1) * steps, first = this.n, before = round ? 2 : 0, after = round ? (side ? 3 : 2) : 0, all = before + n + 1 + after;
    for (let row = 0; row < all; row++) {
      const end = row < before ? START[row] : row > before + n ? END[row - before - n - 1] : undefined, size = end ? end[0] : 1, out = end ? end[1] : 0;
      const at = Math.max(0, Math.min(n, row - before)) / steps, i = Math.min(m - 2, Math.floor(at + 1e-6)), w = at - i, a = i * 8, b = a + 8;
      for (let k = 0; k < 3; k++) { // a centripetal spline through the rings
        const p1 = rings[a + k], p2 = rings[b + k], p0 = i ? rings[a - 8 + k] : 2 * p1 - p2, p3 = i < m - 2 ? rings[b + 8 + k] : 2 * p2 - p1;
        if (!k) { D1 = gap(rings, a, b) || 1; D0 = (i && gap(rings, a - 8, a)) || D1; D2 = (i < m - 2 && gap(rings, b, b + 8)) || D1; }
        const t1 = ((p1 - p0) / D0 - (p2 - p0) / (D0 + D1) + (p2 - p1) / D1) * D1, t2 = ((p2 - p1) / D1 - (p3 - p1) / (D1 + D2) + (p3 - p2) / D2) * D1, c2 = 3 * (p2 - p1) - 2 * t1 - t2, c3 = 2 * (p1 - p2) + t1 + t2;
        O.setComponent(k, p1 + w * (t1 + w * (c2 + w * c3))); T.setComponent(k, t1 + w * (2 * c2 + w * 3 * c3));
      }
      T.normalize();
      if (side) S.copy(side).addScaledVector(T, -side.dot(T)).normalize(); else S.crossVectors(UP, T).normalize();
      U.crossVectors(T, S);
      const across = rings[a + 3] + (rings[b + 3] - rings[a + 3]) * w, up = rings[a + 4] + (rings[b + 4] - rings[a + 4]) * w;
      O.addScaledVector(T, out * Math.min(across, up));
      for (let j = 0; j < sides; j++) {
        const angle = (j / sides) * Math.PI * 2, q = Math.cos(angle), y = Math.sin(angle), x = q * across * size, h = y * up * size, shade = 1 - dark * (side ? q : y) ** 4, v = this.n++ * 3;
        // Which way the skin faces: straight out of the ring, and at a round end more and more along the tube.
        const nx = q * up * size, ny = y * across * size, nt = out * Math.min(across, up) * 1.1, l = Math.hypot(nx, ny, nt) || 1;
        for (let k = 0; k < 3; k++) {
          const s = S.getComponent(k), u = U.getComponent(k);
          pos[v + k] = O.getComponent(k) + s * x + u * h; nor[v + k] = (s * nx + u * ny + T.getComponent(k) * nt) / l;
          col[v + k] = (rings[a + 5 + k] + (rings[b + 5 + k] - rings[a + 5 + k]) * w) * shade;
        }
      }
    }
    if (this.fresh) {
      const last = first + (all - 1) * sides;
      for (let k = first; k < last; k += sides) for (let j = 0; j < sides; j++) { const l = (j + 1) % sides; index.push(k + j, k + l, k + sides + j, k + l, k + sides + l, k + sides + j); }
      for (let j = 1; j < sides - 1; j++) index.push(first, first + j + 1, first + j, last, last + j, last + j + 1);
    }
    this.m = 0;
    return this;
  }
  /** From the wrist out along the arm: skin, the edge of a shirt, and cloth with a line of braid, `long` metres of it, as no end of it may be seen. */
  sleeve(from: Readonly<THREE.Vector3>, arm: Readonly<THREE.Vector3>, long = LONG): this {
    for (const part of SLEEVE) {
      for (const [l, r, color] of part) { const d = l === 0.23 ? long : l; this.ring(from.x + arm.x * d, from.y + arm.y * d, from.z + arm.z * d, r * 0.86, r, color); }
      this.join(16, 1, 0, false);
    }
    return this;
  }
  /** The whole arm in its sleeve: from the wrist to the elbow, bent there, and on to the shoulder. `side` is square to both. */
  arm(from: Readonly<THREE.Vector3>, elbow: Readonly<THREE.Vector3>, shoulder: Readonly<THREE.Vector3>, side: THREE.Vector3): this {
    const long = A.subVectors(elbow, from).length(), upper = B.subVectors(shoulder, elbow).length(); A.divideScalar(long); B.divideScalar(upper);
    const put = (o: Readonly<THREE.Vector3>, way: THREE.Vector3, l: number, r: number, color: string) => this.ring(o.x + way.x * l, o.y + way.y * l, o.z + way.z * l, r * 0.9, r, color);
    for (const [l, r, color] of SLEEVE[0]) put(from, A, l, r, color);
    this.join(28, 1, 0, false, side);
    const more = Math.max(1, long / 0.28); // an arm that reaches too far is a little longer, and has as many rings
    for (const [l, r, color] of SLEEVE[1]) if (l < 0.2) put(from, A, l * more, r, color);
    for (const [l, r, color] of ELBOW) if (l <= 0) put(elbow, A, l, r, color); else put(elbow, B, l, r, color);
    for (const [l, r, color] of SHOULDER) put(shoulder, B, l, r, color);
    return this.join(28, 2, 0, false, side);
  }
  /** The cloth from a shoulder that has gone along with the hand back to where it belongs. */
  cap(shoulder: Readonly<THREE.Vector3>, root: Readonly<THREE.Vector3>): this {
    A.subVectors(root, shoulder); if (A.lengthSq() < 1e-6) A.set(1e-3, 0, 0);
    for (const [k, r] of CAP) this.ring(shoulder.x + A.x * k, shoulder.y + A.y * k, shoulder.z + A.z * k, r, r, CLOTH);
    return this.join(20, 1, 0, true, B.set(-A.y, A.x + A.z, -A.y).normalize());
  }
  /** The skin of a whole hand, put in place by `lay`. */
  piece(lay: (pos: Float32Array, nor: Float32Array, at: number) => void): this {
    const { pos, nor, col, index, n } = this;
    lay(pos, nor, n);
    if (this.fresh) { col.set(Flesh.colors, n * 3); for (const i of Flesh.index) index.push(n + i); }
    this.n += Flesh.size();
    return this;
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), size = this.n * 3;
    this.pos = this.pos.slice(0, size); this.nor = this.nor.slice(0, size); this.col = this.col.slice(0, size);
    for (const [name, a] of [['position', this.pos], ['normal', this.nor], ['color', this.col]] as const) g.setAttribute(name, new THREE.BufferAttribute(a, 3));
    g.setIndex(this.index);
    return g;
  }
  /** Makes it all again: the same tubes, in the same order, go where the first ones are. */
  again(): this { this.n = 0; this.fresh = false; return this; }
}
const A = new THREE.Vector3(), B = new THREE.Vector3();
const gap = (r: Float64Array, a: number, b: number) => Math.sqrt(Math.hypot(r[a] - r[b], r[a + 1] - r[b + 1], r[a + 2] - r[b + 2]));
let D0 = 0, D1 = 0, D2 = 0;
const O = new THREE.Vector3(), T = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3();
/** The rings of a dome: how wide, and how far out. */
const START = [[0.4, -0.9], [0.8, -0.55]], END = [[0.8, 0.55], [0.4, 0.9], [0.12, 1]];
const SLEEVE: readonly (readonly (readonly [along: number, r: number, color: string])[])[] = [
  [[0, 0.033, SHIRT], [0.016, 0.0335, SHIRT]],
  [[0.01, 0.035, FOLD], [0.0105, 0.039, CLOTH], [0.048, 0.04, CLOTH], [0.05, 0.0375, FOLD], [0.07, 0.041, CLOTH], [0.095, 0.0415, FOLD], [0.12, 0.0445, CLOTH], [0.16, 0.0455, FOLD], [0.23, 0.05, CLOTH]],
];

/** The cloth round the elbow, metres before it and past it, and at the shoulder, which is round. */
const ELBOW: typeof SLEEVE[number] = [[-0.045, 0.05, CLOTH], [-0.018, 0.0505, FOLD], [0.018, 0.053, CLOTH], [0.05, 0.0535, FOLD], [0.1, 0.057, CLOTH]];
const CAP = [[0, 0.0625], [0.5, 0.064], [1, 0.066]] as const;
const SHOULDER: typeof SLEEVE[number] = [[-0.06, 0.063, CLOTH], [0, 0.064, CLOTH], [0.022, 0.0595, CLOTH], [0.041, 0.047, CLOTH], [0.053, 0.029, CLOTH], [0.058, 0.006, CLOTH]];

/** Where the elbow and the shoulder of a whole arm are, as the hand sees them. Without it there is only a sleeve, straight out of the picture. */
export interface Bent { elbow: THREE.Vector3; shoulder: THREE.Vector3 }
/** Before anybody has said how it bends. */
const straight = (from: Readonly<THREE.Vector3>, way: Readonly<THREE.Vector3>): Bent => ({ elbow: new THREE.Vector3().copy(from).addScaledVector(way, 0.28), shoulder: new THREE.Vector3().copy(from).addScaledVector(way, 0.59) });
/** The sleeve, or all of the arm. */
function limb(skin: Skin, from: Readonly<THREE.Vector3>, way: Readonly<THREE.Vector3>, long?: number, bent?: Bent): Skin {
  if (!bent) return skin.sleeve(from, way, long);
  N.subVectors(bent.shoulder, from).cross(V.subVectors(bent.elbow, from)); if (N.lengthSq() < 1e-9) N.set(way.y, -way.x, 0);
  return skin.arm(from, bent.elbow, bent.shoulder, N.normalize());
}
/** A hand that keeps the pose it has round what it holds, though its arm can go another way. */
export class Still {
  readonly geometry: THREE.BufferGeometry;
  private readonly skin = new Skin();
  /** `rest` is the way down the arm from the wrist, as a rule. */
  constructor(private readonly lay: (skin: Skin, way: Readonly<THREE.Vector3>, long?: number, bent?: Bent) => Skin, readonly rest: Readonly<THREE.Vector3>, readonly wrist: Readonly<THREE.Vector3> = new THREE.Vector3(), whole = false) { this.geometry = lay(this.skin, rest, undefined, whole ? straight(wrist, rest) : undefined).build(); }
  toward(way: Readonly<THREE.Vector3>, long?: number, bent?: Bent): void {
    this.lay(this.skin.again(), way, long, bent);
    for (const name of ['position', 'normal', 'color']) this.geometry.attributes[name].needsUpdate = true;
  }
}
/** Round the grip of a pistol that points ahead, with the forefinger on the guard. The arm goes out to the right more than down, so that the sleeve leaves the picture at the corner. */
export const pistolGrip = (whole = false): Still => new Still(gripping, new THREE.Vector3(0.66, -0.14, 0.74), WRIST, whole);
const WRIST = new THREE.Vector3(0.018, -0.052, 0.094);
function gripping(skin: Skin, way: Readonly<THREE.Vector3>, long?: number, bent?: Bent): Skin {
  const tube = skin.tube.bind(skin);
  const nail = (x: number, y: number, z0: number, z1: number, h: number) => tube([[x + 0.001, y, z0, 0.0008, h * 0.6, NAIL], [x, y, z0 * 0.7 + z1 * 0.3, 0.0012, h, NAIL], [x + 0.001, y, z1, 0.001, h * 0.8, NAIL]], 6, 1, 0, false);
  tube([[0.026, -0.052, 0.104, 0.021, 0.026, SKIN], [0.02, -0.046, 0.08, 0.018, 0.034, SKIN], [0.022, -0.046, 0.045, 0.016, 0.038, SKIN], [0.026, -0.046, 0.016, 0.012, 0.035, CREASE]], 12); // back of the hand
  for (const [y, r, back] of [[-0.043, 0.0098, 0], [-0.0605, 0.0095, -0.001], [-0.0765, 0.0082, -0.005]]) { // three fingers round the front of the grip, which leans
    const z = 0.218 * (y + 0.042);
    tube([[0.03, y, 0.02 + z, r, r, SKIN], [0.029, y, 0.002 + z, r, r, CREASE], [0.018, y, -0.0085 + z, r, r, SKIN], [-0.008, y, -0.0095 + z, r, r, SKIN], [-0.0215, y, 0.001 + z, r, r, CREASE], [-0.0215, y, 0.013 + z + back, r * 0.88, r * 0.9, TIP]], 10, 2, 0.35);
    nail(-0.0213 - r * 0.88, y + 0.001, 0.0185 + z + back, 0.0095 + z + back, r * 0.5);
  }
  tube([[0.028, -0.024, 0.025, 0.009, 0.0105, SKIN], [0.027, -0.014, 0.004, 0.0095, 0.0098, CREASE], [0.022, -0.011, -0.018, 0.0085, 0.009, SKIN], [0.018, -0.015, -0.036, 0.0078, 0.0084, CREASE], [0.008, -0.021, -0.05, 0.0072, 0.008, SKIN], [-0.002, -0.023, -0.053, 0.006, 0.007, TIP]], 10, 2, 0.15); // forefinger, on the guard
  tube([[0.016, -0.056, 0.09, 0.018, 0.026, SKIN], [0.003, -0.044, 0.066, 0.018, 0.029, SKIN], [-0.0135, -0.021, 0.042, 0.0115, 0.017, SKIN], [-0.0215, -0.0085, 0.018, 0.0095, 0.0105, CREASE], [-0.0215, -0.0055, -0.003, 0.009, 0.0098, SKIN], [-0.0205, -0.005, -0.012, 0.0078, 0.0088, TIP]], 10, 2); // thumb, along the frame
  tube([[-0.012, -0.027, 0.045, 0.01, 0.017, SKIN], [0, -0.03, 0.058, 0.012, 0.02, SKIN], [0.014, -0.031, 0.058, 0.013, 0.022, SKIN], [0.025, -0.034, 0.036, 0.011, 0.022, SKIN]], 12, 2); // the web between them, behind the grip
  nail(-0.0292, -0.0015, 0.001, -0.0125, 0.0052);
  return limb(skin, WRIST, way, long, bent);
}

type Bend = readonly [knuckle: number, middle: number, end: number, /** Out to the side, towards the thumb. */ aside?: number]; // degrees
export interface Pose {
  /** From the forefinger to the little one. */
  fingers: readonly [Bend, Bend, Bend, Bend];
  /** The two joints of the thumb and its tip. */
  thumb: readonly (readonly [x: number, y: number, z: number])[];
  /** Which way the arm goes from the wrist. */
  arm: readonly [x: number, y: number, z: number];
}
/** A hand that keeps still, with every joint bent by as much as the pose says. */
export function hand({ fingers, thumb, arm }: Pose, whole = false): Still {
  const bends = fingers.flatMap(([k, m, e, aside = 0]) => [k, m, e, aside]), [a, b, c] = thumb;
  const flat = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]));
  if (flat.lengthSq() < 1e-9) flat.set(0, 1, 0);
  const joints = thumb.flat(); flat.normalize();
  return new Still((skin, way, long, bent) => flesh(skin, bends, joints, flat, way, long, bent), new THREE.Vector3(...arm).normalize(), undefined, whole);
}
/** A hand whose joints go as a `Motion` says. */
export class Moving {
  private readonly skin = new Skin();
  readonly geometry: THREE.BufferGeometry;
  constructor(m: Motion, whole = false) { this.geometry = this.lay(m, undefined, undefined, whole ? straight(WAY.set(0, 0, 0), REACH.set(0.1, -0.2, 1).normalize()) : undefined).build(); this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); }
  /** Puts every joint where the motion has it now. The arm goes the way the motion says, or as `way` does, `long` metres of it. */
  shape(m: Motion, way?: Readonly<THREE.Vector3>, long?: number, bent?: Bent): void {
    this.skin.again(); this.lay(m, way, long, bent);
    for (const name of ['position', 'normal', 'color']) this.geometry.attributes[name].needsUpdate = true;
  }
  private lay({ pose, turn }: Motion, way?: Readonly<THREE.Vector3>, long?: number, bent?: Bent): Skin {
    joints(pose, BONES);
    for (let i = 0; i < 9; i++) THUMB[i] = BONES[4 * 4 * 3 + 3 + i];
    FLAT.set(BONES[60], BONES[61], BONES[62]);
    for (let i = 0; i < 16; i++) BENT[i] = pose[BENDS + i];
    // Down the arm, as the hand sees it.
    if (way) REACH.copy(way); else REACH.set(pose[ARM], pose[ARM + 1], pose[ARM + 2]).normalize().applyQuaternion(I.copy(turn).invert());
    return flesh(this.skin, BENT, THUMB, FLAT, REACH, long, bent);
  }
}
/**
 * The left hand of somebody who holds on to a thing, or with `right` the other one, with the whole arm: the hand opens and closes, and the arm bends to where it is. Its corners are in
 * the frame of what is round it, a cab, as that is where the light in there is worked out. It is worked out as a right hand, with x the other way round.
 */
export class Holding {
  private readonly skin = new Skin();
  private readonly bends: readonly number[]; private readonly thumb: readonly number[];
  readonly geometry: THREE.BufferGeometry;
  /** How far up the arm each corner is: 0 at the wrist and the hand, 1 at the elbow, 2 at the shoulder. */
  readonly along: Float32Array;
  /** `loose` is the hand when it is open. */
  constructor({ fingers, thumb }: Pick<Pose, 'fingers' | 'thumb'>, private readonly loose: Loose = LOOSE, private readonly right = false) {
    this.bends = fingers.flatMap(([k, m, e, aside = 0]) => [k, m, e, aside]); this.thumb = thumb.flat();
    const elbow = new THREE.Vector3(0.05, -0.05, 0.26), shoulder = new THREE.Vector3(0, 0.1, 0.5); this.lay(0, I.identity(), WAY.set(0, 0, 0), elbow, shoulder);
    this.geometry = this.skin.build(); this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
    const p = this.geometry.attributes.position, fore = new THREE.Line3(new THREE.Vector3(), elbow), upper = new THREE.Line3(elbow, shoulder), at = (l: THREE.Line3) => l.closestPointToPointParameter(V, true);
    this.along = Float32Array.from({ length: p.count }, (_, k) => { V.fromBufferAttribute(p, k); const a = at(fore), b = at(upper); return fore.at(a, J2).distanceToSquared(V) < upper.at(b, K2).distanceToSquared(V) ? a : 1 + b; });
    if (right) return;
    const i = this.geometry.index!; for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); } // seen in a mirror, triangles go the other way round
  }
  /** `open` from 0 to 1; how the hand is turned and where its wrist is; the elbow and the shoulder. All as in the mirror. */
  shape(open: number, turn: Readonly<THREE.Quaternion>, wrist: Readonly<THREE.Vector3>, elbow: Readonly<THREE.Vector3>, shoulder: Readonly<THREE.Vector3>, root = shoulder): void {
    this.skin.again(); this.lay(open, turn, wrist, elbow, shoulder, root);
    const { position, normal } = this.geometry.attributes, p = position.array, n = normal.array, m = this.right ? 1 : -1;
    for (let k = 0; k < p.length; k += 3) {
      V.set(p[k], p[k + 1], p[k + 2]).applyQuaternion(turn).add(wrist); p[k] = m * V.x; p[k + 1] = V.y; p[k + 2] = V.z;
      V.set(n[k], n[k + 1], n[k + 2]).applyQuaternion(turn); n[k] = m * V.x; n[k + 1] = V.y; n[k + 2] = V.z;
    }
    position.needsUpdate = normal.needsUpdate = true;
  }
  private lay(open: number, turn: Readonly<THREE.Quaternion>, wrist: Readonly<THREE.Vector3>, elbow: Readonly<THREE.Vector3>, shoulder: Readonly<THREE.Vector3>, root = shoulder): void {
    const back = J.copy(turn).invert(), to = K.subVectors(elbow, wrist).applyQuaternion(back), on = L.subVectors(shoulder, wrist).applyQuaternion(back), { loose } = this;
    for (let i = 0; i < 16; i++) BENT[i] = this.bends[i] + (loose.bends[i] - this.bends[i]) * open;
    for (let i = 0; i < 9; i++) THUMB[i] = this.thumb[i] + (loose.thumb[i] - this.thumb[i]) * open;
    FLAT.set(THUMB[3] - THUMB[0], THUMB[4] - THUMB[1], THUMB[5] - THUMB[2]).cross(V.set(THUMB[6] - THUMB[0], THUMB[7] - THUMB[1], THUMB[8] - THUMB[2])).normalize();
    REACH.copy(to).normalize();
    this.skin.piece((pos, nor, at) => Flesh.lay(pos, nor, at, BENT, THUMB, FLAT, REACH)).arm(WAY.copy(REACH).multiplyScalar(0.02), to, on, N.crossVectors(on, to).normalize()).cap(on, V.subVectors(root, wrist).applyQuaternion(back));
  }
}
/** Four angles for each finger, and the two joints of the thumb and its tip. */
export interface Loose { bends: readonly number[]; thumb: readonly number[] }
/** One of the shapes of a hand that waves (waves.ts). */
export function loosely(shape: keyof typeof SHAPE): Loose {
  const row = new Float64Array(SIZE), at = new Float64Array(63); row.set(SHAPE[shape], BENDS); joints(row, at);
  return { bends: [...row.slice(BENDS, BENDS + 16)], thumb: [...at.slice(51, 60)] };
}
/** A hand about to take hold, or that has just let go. */
const LOOSE: Loose = { bends: [24, 26, 16, 4, 28, 28, 17, 1, 32, 30, 18, -2, 36, 32, 19, -5], thumb: [-0.045, -0.016, -0.042, -0.06, -0.028, -0.07, -0.062, -0.042, -0.097] };
const J2 = new THREE.Vector3(), K2 = new THREE.Vector3(), J = new THREE.Quaternion(), K = new THREE.Vector3(), L = new THREE.Vector3(), N = new THREE.Vector3(), V = new THREE.Vector3();

const BONES = new Float64Array(63), THUMB = new Float64Array(9), BENT = new Float64Array(16), FLAT = new THREE.Vector3(), REACH = new THREE.Vector3(), I = new THREE.Quaternion();

const WAY = new THREE.Vector3();
/** The skin of the hand (flesh.ts) and the sleeve, for the bends of the fingers, the joints of the thumb, and the way down the arm. */
function flesh(skin: Skin, bends: ArrayLike<number>, thumb: ArrayLike<number>, flat: THREE.Vector3, reach: Readonly<THREE.Vector3>, long?: number, bent?: Bent): Skin {
  return limb(skin.piece((pos, nor, at) => Flesh.lay(pos, nor, at, bends, thumb, flat, reach)), WAY.copy(reach).multiplyScalar(0.02), reach, long, bent);
}
