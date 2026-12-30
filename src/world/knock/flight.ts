/** How a tree or a pole flies once it has been knocked over: a stiff body that turns about its middle, falls, bounces, slides and comes to lie on the ground. No graphics. */
import { Matrix4, Quaternion, Vector3 } from 'three';
import { sideOf } from '../traffic/tumble';
import type { TramView } from '../traffic/drivers';

const G = 9.81, STEP = 1 / 100, HALF = 1.4; // of a tram, with some air
/** How fast it turns at the most, radians a second, after how many seconds it calms down, and when it lies whatever happens. */
const MOST = 9, CALM = 5, END = 11;

/** A shape as the flight sees it, in its own measure with its foot at 0: its middle, half its size, what it can lie on, and places all along it that a tram can meet. */
export interface Form { mid: Vector3; half: Vector3; ends: Vector3[]; spine: Vector3[] }
const WAYS = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].flatMap((z) => (x || y || z ? [new Vector3(x, y, z).normalize()] : []))));
/** From the corners of a shape. `give`: how much of its width bends away under it, as a crown does. */
export function formOf(at: ArrayLike<number>, scale = new Vector3(1, 1, 1), give = 0): Form {
  const lo = new Vector3(Infinity, Infinity, Infinity), hi = lo.clone().negate(), p = new Vector3(), n = at.length / 3, far = WAYS.map(() => -Infinity), which = WAYS.map(() => 0);
  const get = (i: number): Vector3 => p.set(at[i * 3], at[i * 3 + 1], at[i * 3 + 2]).multiply(scale);
  for (let i = 0; i < n; i++) { get(i); lo.min(p); hi.max(p); WAYS.forEach((w, k) => { const d = w.dot(p); if (d > far[k]) { far[k] = d; which[k] = i; } }); }
  const mid = lo.clone().add(hi).multiplyScalar(0.5), half = hi.clone().sub(lo).multiplyScalar(0.5), ends = [...new Set(which)].map((i) => { const e = get(i).clone().sub(mid); if (give && e.y > -half.y * 0.9) { e.x *= 1 - give; e.z *= 1 - give; } return e; });
  const long = half.y >= half.x && half.y >= half.z ? 'y' : half.x > half.z ? 'x' : 'z', many = Math.max(3, Math.min(8, Math.ceil(half[long] / 0.6)));
  return { mid, half, ends, spine: Array.from({ length: many }, (_, i) => new Vector3().setComponent('xyz'.indexOf(long), half[long] * 0.94 * ((2 * i) / (many - 1) - 1))) };
}

export interface Round {
  /** The ground at a place, or what one could stand on there from the height `y`. */ ground(x: number, z: number, y: number): number | undefined;
  /** The wall of a house that a circle there touches: which way out, and how deep. */ wall?(x: number, z: number, r: number, low: number, high: number): { nx: number; nz: number; depth: number } | undefined;
  readonly trams: readonly TramView[];
}

export class Flight {
  /** Its middle, its speed, how it is turned, and how fast it turns. */
  readonly p = new Vector3(); readonly v = new Vector3(); readonly q = new Quaternion(); readonly w = new Vector3();
  rests = false; age = 0;
  /** One over how hard it is to turn about its own axes, for each kilo. */
  private readonly ease = new Vector3();
  private readonly floors: (number | undefined)[];
  private quiet = 0; private still = 0;

  /** `foot` is where it stood, turned by `q`. */
  constructor(readonly form: Form, foot: { x: number; y: number; z: number }, q: Quaternion, private readonly bounce = 0.25) {
    const [a, b, c] = form.half.toArray().map((h) => Math.max(h, 0.18)); this.ease.set(3 / (b * b + c * c), 3 / (a * a + c * c), 3 / (a * a + b * b));
    this.q.copy(q); this.p.copy(form.mid).applyQuaternion(q).add(R.set(foot.x, foot.y, foot.z)); this.floors = form.ends.map(() => undefined);
  }

  /**
   * It is struck low by something that goes (x, y, z) m/s, `off` of its half width beside the middle of that, -1 to 1 with 1 to the right. The lighter it is, the further and
   * the faster it goes. As its foot is what was hit, that goes ahead and the top comes over after it; but by something slow it is pushed over, with its top ahead.
   */
  strike(x: number, y: number, z: number, kg: number, off: number, random: () => number = Math.random): void {
    const v = Math.hypot(x, z), light = 1 / (1 + kg / 1500), u = v ? x / v : 0, w = v ? z / v : 0, roll = (by: number) => 1 + (random() - 0.5) * by, side = v * (0.22 * off + 0.12 * (random() - 0.5));
    const go = v * (0.9 + 0.45 * light) * roll(0.12);
    this.v.set(u * go - w * side, y + Math.min(11, 1.2 + v * 0.42) * (0.35 + 0.65 * light) * roll(0.3), w * go + u * side);
    const spin = Math.min(7, v * 0.42 - 2.8) * (0.25 + 0.75 * light) * roll(0.5), twist = Math.abs(spin) * 0.35;
    this.w.set(-w * spin + u * twist * (random() - 0.5), twist * 2 * (random() - 0.5), u * spin + w * twist * (random() - 0.5));
    this.wake();
  }
  wake(): void { this.rests = false; this.age = 0; this.still = 0; }

  private push(r: Vector3, j: Vector3): void { this.v.add(j); this.w.add(this.turned(T.crossVectors(r, j))); }
  private turned(t: Vector3): Vector3 { return t.applyQuaternion(BACK.copy(this.q).invert()).multiply(this.ease).applyQuaternion(this.q); }
  private gives(r: Vector3, n: Vector3): number { return 1 + this.turned(T.crossVectors(r, n)).cross(r).dot(n); }

  /** `onLand` tells how hard it met the ground, m/s. */
  step(dt: number, round: Round, onLand: (hard: number) => void = () => {}): void {
    this.quiet += dt;
    if (this.rests) { if (!round.trams.some((t) => Math.abs(t.v) > 0.3 && this.meets(t))) return; this.wake(); }
    this.age += dt;
    // Where the ground is under each end is asked once for a picture, and not for every small step.
    this.form.ends.forEach((e, i) => { const r = C.copy(e).applyQuaternion(this.q).add(this.p); this.floors[i] = round.ground(r.x, r.z, r.y + 0.9) ?? round.ground(r.x, r.z, r.y + 5); });
    let hard = 0;
    for (let left = Math.min(dt, 0.1); left > 1e-6; left -= STEP) { const h = Math.min(STEP, left); for (const t of round.trams) this.shove(t, h); hard = Math.max(hard, this.move(h)); }
    if (round.wall) this.fend(round.wall);
    if (hard > 1.2 && this.quiet > 0.12) { this.quiet = 0; onLand(hard); }
    const slow = this.v.length() + this.w.length() * 0.7; this.still = this.touching && slow < 0.45 ? this.still + dt : 0;
    if (this.still > 0.35 || (this.age > END && this.touching)) this.lie();
    else if (this.p.y < -200) this.rests = true;
  }
  private touching = false;
  private lie(): void { this.rests = true; this.v.set(0, 0, 0); this.w.set(0, 0, 0); }

  private meets(t: TramView): boolean {
    const a = t.body[0], reach = 70 + this.form.half.length(); if (Math.abs(a.x - this.p.x) > reach || Math.abs(a.z - this.p.z) > reach) return false;
    return this.form.spine.some((e) => { const r = C.copy(e).applyQuaternion(this.q).add(this.p), s = sideOf(t, r.x, r.y, r.z); return !!s && s.gap < HALF; });
  }
  /** A tram is against it: whatever of it is in the way is shoved out. */
  private shove(t: TramView, dt: number): void {
    const a = t.body[0], reach = 70 + this.form.half.length(); if (Math.abs(a.x - this.p.x) > reach || Math.abs(a.z - this.p.z) > reach) return;
    const { spine } = this.form;
    for (const e of spine) {
      const r = new Vector3().copy(e).applyQuaternion(this.q), s = sideOf(t, this.p.x + r.x, this.p.y + r.y, this.p.z + r.z); if (!s) continue;
      const deep = HALF - s.gap; if (deep <= 0) continue;
      const n = new Vector3(s.nx, 0, s.nz); this.p.addScaledVector(n, Math.min(deep, (Math.abs(t.v) + 4) * dt) / 2);
      const at = V.crossVectors(this.w, r).add(this.v), into = (s.vx - at.x) * s.nx + (s.vz - at.z) * s.nz + Math.min(1.5, deep * 3); if (into <= 0) continue;
      this.push(r, n.multiplyScalar(into / this.gives(r, n)));
    }
  }
  /** Not through houses. */
  private fend(wall: NonNullable<Round['wall']>): void {
    const { spine } = this.form;
    for (const e of [spine[0], spine[spine.length >> 1], spine[spine.length - 1]]) {
      const r = new Vector3().copy(e).applyQuaternion(this.q), y = this.p.y + r.y, hit = wall(this.p.x + r.x, this.p.z + r.z, 0.35, y - 0.1, y + 0.1); if (!hit) continue;
      const n = new Vector3(hit.nx, 0, hit.nz), at = V.crossVectors(this.w, r).add(this.v), into = -at.dot(n); this.p.addScaledVector(n, Math.min(0.3, hit.depth));
      if (into > 0) this.push(r, n.multiplyScalar((into * 1.25) / this.gives(r, n)));
    }
  }

  private move(dt: number): number {
    const { p, v, q, w, form } = this; v.y -= G * dt; const air = Math.exp(-dt * 0.08); v.x *= air; v.z *= air; p.addScaledVector(v, dt);
    const l = w.length(); if (l > MOST) w.multiplyScalar(MOST / l);
    if (l > 1e-5) q.premultiply(TURN.setFromAxisAngle(R.copy(w).normalize(), w.length() * dt)).normalize();
    let deep = 0, hard = 0; this.touching = false; const grip = 0.55 + Math.max(0, this.age - CALM) * 0.3;
    for (let i = 0; i < form.ends.length; i++) {
      const floor = this.floors[i]; if (floor === undefined) continue;
      const r = C.copy(form.ends[i]).applyQuaternion(q), under = floor - p.y - r.y; if (under <= -0.02) continue;
      this.touching = true; if (under <= 0) continue; deep = Math.max(deep, under);
      const at = V.crossVectors(w, r).add(v), down = -at.y; if (down <= 0) continue; hard = Math.max(hard, down);
      const j = (down * (1 + (down > 1.2 ? this.bounce : 0))) / this.gives(r, UP), slide = Math.hypot(at.x, at.z); J.set(0, j, 0);
      if (slide > 1e-3) { const n = N.set(-at.x / slide, 0, -at.z / slide), k = Math.min(grip * j, slide / this.gives(r, n)); J.x = n.x * k; J.z = n.z * k; }
      this.push(r, J);
    }
    if (deep) p.y += Math.min(deep, 0.02 + dt * 4);
    if (this.touching) { const calm = Math.exp(-dt * (1.4 + Math.max(0, this.age - CALM) * 1.5)); w.multiplyScalar(calm); v.x *= calm; v.z *= calm; }
    return hard;
  }

  /** How far its lowest end is over the ground it last knew of. */
  get over(): number { return Math.min(...this.form.ends.map((e, i) => { const f = this.floors[i]; return f === undefined ? Infinity : C.copy(e).applyQuaternion(this.q).y + this.p.y - f; })); }
  /** Where a shape with its foot at 0 is now, drawn as large as `scale`. */
  place(to: Matrix4, scale: Vector3): Matrix4 { return to.compose(R.copy(this.form.mid).negate().applyQuaternion(this.q).add(this.p), this.q, scale); }
}
const UP = new Vector3(0, 1, 0), BACK = new Quaternion(), TURN = new Quaternion(), R = new Vector3(), T = new Vector3(), V = new Vector3(), C = new Vector3(), N = new Vector3(), J = new Vector3();
