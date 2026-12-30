/**
 * The player's own body as they see it when they look down: the trunk from the collar to the hips, two legs and the shoes, in the driver's uniform. There
 * is no head, and the arms are made with the hands (src/hands/hand.ts). x is to the right, y up and -z ahead.
 */
import * as THREE from 'three';
import { Part } from './veil';
import { CLOTH, FOLD, SHIRT, Skin, tone } from '../hands/hand';

type V3 = Readonly<THREE.Vector3>;
export interface Leg {
  hip: THREE.Vector3; knee: THREE.Vector3; ankle: THREE.Vector3;
  /** Under the heel; the way from there to the toes, and what is square to the sole. */
  heel: THREE.Vector3; along: THREE.Vector3; up: THREE.Vector3;
}
export interface Stance {
  /** In the middle between the shoulders, and between the hips. */
  shoulder: THREE.Vector3; hip: THREE.Vector3;
  /** The left one first. */
  legs: readonly [Leg, Leg];
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const leg = (): Leg => ({ hip: V(), knee: V(), ankle: V(), heel: V(), along: V(0, 0, -1), up: V(0, 1, 0) });
/** Metres: from the middle to a shoulder and to a hip; from the shoulders down to the hips; the thigh and the shin; and a shoe. */
export const SHOULDER = 0.2, HIP = 0.095, TRUNK = 0.48, THIGH = 0.44, SHIN = 0.43, SHOE = 0.285;
/** How thick a leg is half-way down the thigh, for a hand that lies on it. */
export const LAP = 0.077;

const TROUSERS = '#1b1f27', CREASE = '#12151b', LAPEL = '#262d3b', TIE = '#4f6977', BADGE = '#2f9fb0', BUTTON = '#8f979c', LEATHER = '#17181b', SOLE = '#0b0b0c', LACE = '#2a2c30';
/** Half an outline of the trunk: how far up from the shoulders, half the width, how deep in front, and behind. As the other drivers have it (vehicle/driver/figure.ts). */
const OUTLINE: readonly (readonly [number, number, number, number])[] = [
  [-0.6, 0.194, 0.142, 0.134], [-0.53, 0.19, 0.138, 0.13], [-0.448, 0.183, 0.132, 0.12], [-0.368, 0.17, 0.122, 0.106], [-0.278, 0.168, 0.119, 0.105], [-0.178, 0.18, 0.126, 0.115],
  [-0.088, 0.19, 0.122, 0.118], [-0.028, 0.186, 0.108, 0.112], [0.012, 0.166, 0.09, 0.098], [0.036, 0.122, 0.07, 0.082], [0.047, 0.078, 0.058, 0.066], [0.06, 0.066, 0.053, 0.06],
];
/** The collar, and how the jacket closes: metres from the shoulders, up. */
const COLLAR = 0.047, CLOSED = -0.2;
/** The player never sees higher up than this on their own chest: that is where the collar and the neck would begin, and there is nothing there. Down from WAIST the trunk is always drawn whole (veil.ts), and from TURNED up it turns all the way with the shoulders. */
const TOP = 0.03, WAIST = -0.33, TURNED = -0.12, DIP = 0.03;
/** How far back the neck is over the chest: in life the chin hides it from whoever looks down. */
const NECK = 0.1;
const COLUMNS = 40, ROWS = 32;
const smooth = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

/** The trunk's outline at a height, without a corner. */
function outline(up: number, i: 1 | 2 | 3): number {
  let k = 0; while (k < OUTLINE.length - 2 && up > OUTLINE[k + 1][0]) k++;
  const slope = (j: number) => { const a = OUTLINE[Math.max(0, j - 1)], b = OUTLINE[Math.min(OUTLINE.length - 1, j + 1)]; return (b[i] - a[i]) / (b[0] - a[0]); };
  const a = OUTLINE[k], b = OUTLINE[k + 1], h = b[0] - a[0], t = Math.max(0, Math.min(1, (up - a[0]) / h)), t2 = t * t, t3 = t2 * t;
  return a[i] * (2 * t3 - 3 * t2 + 1) + slope(k) * h * (t3 - 2 * t2 + t) + b[i] * (3 * t2 - 2 * t3) + slope(k + 1) * h * (t3 - t2);
}

/** How far the cloth is set back there, for the neck: level, so that it does not come up towards the eyes of whoever stoops. */
const back = (up: number, neck: number) => neck * smooth((up + 0.09) / 0.14);
/** Heights from one to another that are as far apart along the cloth, where it goes nearly level over the shoulders too, and closer there than further down. */
function spread(from: number, to: number, rows: number, neck: number): number[] {
  const N = 240, u = (k: number) => from + ((to - from) * k) / N, far = [0], out: number[] = [];
  for (let k = 1; k <= N; k++) { const a = u(k - 1), b = u(k); far.push(far[k - 1] + Math.hypot(b - a, outline(b, 1) - outline(a, 1), outline(b, 2) - back(b, neck) - outline(a, 2) + back(a, neck)) * (b > -0.12 ? 1.9 : 1)); }
  for (let i = 0, k = 1; i <= rows; i++) { const want = (far[N] * i) / rows; while (k < N && far[k] < want) k++; out.push(u(k - 1 + (want - far[k - 1]) / (far[k] - far[k - 1]))); }
  return out;
}
/** The height so far through such a list. */
const among = (list: readonly number[], s: number): number => { const f = s * (list.length - 1), i = Math.min(list.length - 2, Math.floor(f)); return list[i] + (list[i + 1] - list[i]) * (f - i); };

export class Form extends Skin {
  /** Where the legs begin among the corners. */
  legsFrom = 0;
  /** The middle of the shoulders, the way up from the hips, and ahead; and how much of the outline there is below the shoulders. */
  private readonly top = V(); private readonly rise = V(); private readonly ahead = V(); private long = 1;
  readonly geometry: THREE.BufferGeometry;

  /** `hem` is how far below the hips the jacket ends, and `neck` how far back the neck is. */
  constructor(stance: Stance, private readonly hem = 0.06, private readonly neck = NECK) {
    super();
    this.trunk(stance);
    // Behind the edge of the shirt it is closed by the shade under a chin: a shallow dip, that goes with the chest.
    this.sheet(5, COLUMNS, true, (s, t, to) => { this.on(TOP, Math.PI * 2 * t, 0, to); C2.copy(this.top).setZ(this.top.z + back(TOP, this.neck)).addScaledVector(this.rise, TOP); to.lerp(C2, s * 0.999).addScaledVector(this.rise, -DIP * Math.sin((s * Math.PI) / 2)); }, (s) => [CLOTH, 0.8 - 0.4 * s]);
    this.legsFrom = this.n; this.legs(stance.legs);
    this.geometry = this.build();
    this.geometry.setAttribute('part', new THREE.BufferAttribute(this.parts(), 1)).setAttribute('turns', new THREE.BufferAttribute(this.turns(), 1));
    this.fadesLast();
    this.geometry.computeBoundingSphere();
  }
  /** What always stays is drawn first: a shoulder that is half gone (veil.ts) would else keep the lap behind it out of the picture, and one would see the street through it. */
  private fadesLast(): void {
    const { part } = this.geometry.attributes, all = Array.from(this.geometry.index!.array), stays: number[] = [], fades: number[] = [];
    for (let i = 0; i < all.length; i += 3) { const t = all.slice(i, i + 3); (t.every((v) => part.getX(v) === Part.Lap) ? stays : fades).push(...t); }
    this.geometry.setIndex([...stays, ...fades]);
  }
  /** Which part each corner is: the jacket from the waist down goes with the legs, and further up the shoulders are told from the chest. */
  private parts(): Float32Array {
    return new Float32Array(this.n).fill(Part.Lap).map((lap, i) => (i < this.legsFrom && P.fromArray(this.pos, i * 3).sub(this.top).dot(this.rise) > WAIST * this.long ? Part.Chest + Math.min(0.4, Math.abs(P.x) * 2) : lap));
  }
  /** How much of the shoulders' turn each corner takes part in: all of it at the chest, and nothing from the hips down. */
  private turns(): Float32Array { return new Float32Array(this.n).map((_, i) => (i < this.legsFrom ? smooth((P.fromArray(this.pos, i * 3).sub(this.top).dot(this.rise) / this.long + TRUNK) / (TRUNK + TURNED)) : 0)); }
  /** The legs and shoes alone, which go where these go. */
  legsOnly(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), all = this.geometry.index!.array, kept: number[] = []; for (let i = 0; i < all.length; i += 3) if (all[i] >= this.legsFrom) kept.push(all[i], all[i + 1], all[i + 2]);
    for (const name of ['position', 'normal', 'color']) g.setAttribute(name, this.geometry.attributes[name]); return g.setIndex(kept);
  }
  /** The same trunk on other legs. */
  walk(legs: Stance['legs']): void {
    this.n = this.legsFrom; this.fresh = false; this.legs(legs);
    for (const name of ['position', 'normal'] as const) { const a = this.geometry.attributes[name] as THREE.BufferAttribute; a.clearUpdateRanges(); a.addUpdateRange(this.legsFrom * 3, (this.n - this.legsFrom) * 3); a.needsUpdate = true; }
  }

  private cloth(up: number, angle: number, to: THREE.Vector3): THREE.Vector3 {
    const s = Math.sin(angle), c = Math.cos(angle), e = 0.86;
    to.copy(this.top).addScaledVector(this.rise, up < 0 ? up * this.long : up).addScaledVector(this.ahead, Math.sign(c) * Math.abs(c) ** e * outline(up, c > 0 ? 2 : 3));
    to.z += back(up, this.neck); to.x += Math.sign(s) * Math.abs(s) ** e * outline(up, 1); return to;
  }
  /** On the cloth, `up` from the shoulders and round by `angle` from the middle of the chest to the right, `out` metres square off it. */
  private on(up: number, angle: number, out: number, to: THREE.Vector3): THREE.Vector3 {
    if (out) { this.cloth(up + 2e-3, angle, OVER); OVER.sub(this.cloth(up - 2e-3, angle, to)); this.cloth(up, angle + 0.02, ROUND); ROUND.sub(this.cloth(up, angle - 0.02, to)); OVER.cross(ROUND).normalize(); }
    this.cloth(up, angle, to); return out ? to.addScaledVector(OVER, out) : to;
  }
  /** The angle at which the front is so far to the side there. */
  private aside(up: number, x: number): number { return Math.sign(x) * Math.asin(Math.min(0.97, (Math.abs(x) / outline(up, 1)) ** (1 / 0.86))); }

  /** A sheet of `rows` by `columns`, where `at` says; `closed` goes all the way round. */
  private sheet(rows: number, columns: number, closed: boolean, at: (s: number, t: number, to: THREE.Vector3) => void, color: (s: number, t: number) => readonly [string, number]): void {
    const { pos, nor, col, index } = this, first = this.n, row = closed ? columns : columns + 1, d = 1e-3;
    for (let i = 0; i <= rows; i++) for (let j = 0; j < row; j++) {
      const s = i / rows, t = j / columns, v = this.n++ * 3, [hex, k] = color(s, t), c = tone(hex);
      at(s, t, P); at(Math.min(1, s + d), t, A); at(Math.max(0, s - d), t, B); A.sub(B); at(s, t + d, B); at(s, t - d, C); B.sub(C); C.crossVectors(A, B).normalize();
      for (let q = 0; q < 3; q++) { pos[v + q] = P.getComponent(q); nor[v + q] = C.getComponent(q); col[v + q] = c[q] * k; }
    }
    if (this.fresh) for (let i = 0; i < rows; i++) for (let j = 0; j < columns; j++) { const a = first + i * row + j, b = first + i * row + ((j + 1) % row), e = a + row, f = b + row; index.push(a, e, b, b, e, f); }
  }

  private trunk({ shoulder, hip }: Stance): void {
    const { top, rise, ahead } = this; top.copy(shoulder); rise.subVectors(shoulder, hip); this.long = rise.length() / TRUNK; rise.normalize(); ahead.set(0, rise.z, -rise.y);
    const low = -TRUNK - this.hem / this.long, heights = spread(low, TOP, ROWS, this.neck), up = (s: number) => among(heights, s);
    // The jacket, a little creased round the waist and where it lies on the lap.
    this.sheet(ROWS, COLUMNS, true, (s, t, to) => { this.on(up(s), Math.PI * 2 * t, 0, to); }, (s, t) => {
      const u = up(s), a = Math.PI * 2 * t;
      const low = smooth((-0.2 - u) / 0.12), crease = Math.sin(u * 74 + Math.sin(a * 2) * 1.6) * Math.sin(a * 3 + u * 19);
      return [CLOTH, 1 + crease * 0.16 * low];
    });
    // The shirt where the jacket is open, the tie, and the lapels over them.
    const open = (u: number) => 0.05 * smooth((u - CLOSED) / (COLLAR - CLOSED + 0.03)) ** 0.8;
    /** Something that lies on the front, from one height to another, with its two edges and how far off the cloth it is across. */
    const lies = (rows: number, columns: number, from: number, to: number, edge: (u: number, s: number, right: number) => number, off: (t: number, s: number) => number, color: (s: number, t: number) => readonly [string, number]) =>
    {
      const at = spread(from, to, rows, this.neck);
      this.sheet(rows, columns, false, (q, t, out) => { const u = among(at, q), s = (u - from) / (to - from), l = edge(u, s, 0), r = edge(u, s, 1); this.on(u, this.aside(u, l + (r - l) * t), off(t, s), out); }, color);
    };
    lies(12, 6, CLOSED, TOP, (u, _, r) => (r ? 1 : -1) * (open(u) + 0.004), () => 0.003, () => [SHIRT, 1]);
    lies(26, 6, CLOSED, TOP, (_, s, r) => (r ? 1 : -1) * (0.027 - 0.012 * s), (t) => 0.0055 + 0.0045 * Math.sin(Math.PI * t), (s, t) => [TIE, 1 - 0.1 * Math.abs(t - 0.5) - 0.06 * Math.sin(s * 40)]);
    for (const side of [-1, 1]) {
      const inner = (u: number) => open(u) - 0.002, wide = (s: number) => 0.012 + 0.05 * smooth(s / 0.62) * (s > 0.62 ? 1 - 0.42 * smooth((s - 0.62) / 0.05) : 1);
      lies(24, 5, CLOSED - 0.012, TOP, (u, s, r) => (side > 0 ? inner(u) + wide(s) * r : -inner(u) - wide(s) * (1 - r)), (t) => 0.004 + 0.004 * Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t))), (_, t) => { const e = side > 0 ? t : 1 - t; return e > 0.95 ? [FOLD, 0.8] : [LAPEL, 1]; });
    }
    // Down from there the edge of the jacket and its buttons; a pocket with the badge over it, and one to each side.
    lies(14, 2, low, CLOSED, (u, _, r) => 0.022 + 0.0025 * r + 0.00001 * u, () => 0.0012, () => [FOLD, 0.7]);
    const patch = (x: number, u: number, w: number, h: number, off: number, hex: string, k = 1) => lies(2, 4, u - h / 2, u + h / 2, (_, _s, r) => x + (r - 0.5) * w, (t, s) => off * (Math.sin(Math.PI * t) * Math.sin(Math.PI * s)) ** 0.25 + 0.001, () => [hex, k]);
    for (const u of [-0.222, -0.305, -0.388]) this.sheet(3, 10, true, (s, t, to) => { const a = t * Math.PI * 2, r = 0.0075 * s, y = u + Math.cos(a) * r; this.on(y, this.aside(y, 0.008 + Math.sin(a) * r), 0.0045 - 0.003 * s * s, to); }, (s) => [BUTTON, 1 - 0.4 * s * s]);
    patch(-0.09, -0.118, 0.088, 0.016, 0.0025, FOLD, 0.9); patch(-0.09, -0.092, 0.05, 0.016, 0.004, BADGE); patch(0.09, -0.1, 0.055, 0.014, 0.004, BUTTON, 1.15);
    for (const x of [-0.115, 0.115]) patch(x, -0.36, 0.1, 0.03, 0.003, FOLD, 1.05);
  }

  private legs(legs: Stance['legs']): void {
    legs.forEach(({ hip, knee, ankle, heel, along, up }) => {
      const put = (a: V3, b: V3, t: number, r: number, hex: string) => this.ring(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t, r, r * 1.04, hex);
      // The cloth is stretched over the knee, and hangs out from it and over the shoe.
      BEND.copy(knee).multiplyScalar(2).sub(hip).sub(ankle); const bent = Math.min(0.014, BEND.length() * 0.03); K.copy(knee).addScaledVector(BEND.normalize(), bent);
      for (const [t, r, hex] of [[0, 0.088, TROUSERS], [0.24, 0.085, CREASE], [0.34, 0.083, TROUSERS], [0.62, 0.075, TROUSERS], [0.84, 0.0675, CREASE], [0.93, 0.066, TROUSERS]] as const) put(hip, K, t, r, hex);
      for (const [t, r, hex] of [[0.05, 0.064, TROUSERS], [0.14, 0.061, CREASE], [0.25, 0.0625, TROUSERS], [0.6, 0.0605, TROUSERS], [0.86, 0.056, CREASE], [0.96, 0.058, TROUSERS], [1.03, 0.0585, CREASE]] as const) put(K, ankle, t, r, hex);
      this.join(20, 2, 0, false, AXIS);
      const shoe = (d: number, high: number, w: number, h: number, hex: string) => this.ring(heel.x + along.x * d + up.x * high, heel.y + along.y * d + up.y * high, heel.z + along.z * d + up.z * high, w, h, hex);
      S.crossVectors(along, up);
      for (const [d, w, h] of [[0.022, 0.029, 0.034], [0.06, 0.034, 0.045], [0.105, 0.036, 0.04], [0.15, 0.0415, 0.03], [0.2, 0.045, 0.0245], [0.243, 0.041, 0.021], [0.268, 0.031, 0.0165]] as const) shoe(d, 0.012 + h * 0.9, w, h, d === 0.105 || d === 0.15 ? LACE : LEATHER);
      this.join(16, 2, 0, true, S);
      for (const [d, w] of [[0.018, 0.03], [0.06, 0.034], [0.12, 0.034], [0.19, 0.0465], [0.24, 0.044], [0.272, 0.031]] as const) shoe(d, 0.009, w, 0.009, SOLE);
      this.join(12, 2, 0, true, S);
    });
  }
}
/** Only the legs and shoes, for somebody whose trunk is another one (vehicle/driver.ts). */
export function trousers(stance: Stance): THREE.BufferGeometry {
  const { geometry: g, legsFrom } = new Form(stance), all = g.index!.array, kept: number[] = [];
  for (let i = 0; i < all.length; i += 3) if (all[i] >= legsFrom) kept.push(all[i], all[i + 1], all[i + 2]);
  return g.setIndex(kept);
}
const P = V(), OVER = V(), ROUND = V(), A = V(), B = V(), C = V(), C2 = V(), K = V(), BEND = V(), S = V(), AXIS = V(1, 0, 0);

const TO = V(), WAY = V();
/** Bends a leg at the knee, from the hip to the ankle, with the knee towards `ahead`. One that is too short is stretched a little. */
export function bendLeg(l: Leg, ahead: V3): void {
  TO.subVectors(l.ankle, l.hip); const d = TO.length(), k = Math.max(1, d / ((THIGH + SHIN) * 0.995)), a = THIGH * k, b = SHIN * k, by = (a * a - b * b + d * d) / (2 * d);
  TO.divideScalar(d); WAY.copy(ahead).addScaledVector(TO, -ahead.dot(TO)); if (WAY.lengthSq() < 1e-6) WAY.set(0, 0, -1); WAY.normalize();
  l.knee.copy(l.hip).addScaledVector(TO, by).addScaledVector(WAY, Math.sqrt(Math.max(0, a * a - by * by)));
}
/** Puts the ankle over a heel, for the way the shoe lies. */
export const overHeel = (l: Leg): void => { l.ankle.copy(l.heel).addScaledVector(l.along, 0.062).addScaledVector(l.up, 0.092); };
