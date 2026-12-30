/**
 * How something heavy goes when a tram has hit it: a stiff body with weight, that is shoved along, tips over, lands, rolls and scrapes to a stop.
 * A tram weighs some thirty times as much as a car, so it is taken as something that cannot be slowed down. No graphics here.
 */
import { Euler, Quaternion, Vector3 } from 'three';
import type { Kind, TramView } from './drivers';

/** Of a tram: half its width, and how high its roof is. */
const HALF = 1.33, ROOF = 3.3;
const G = 9.81, STEP = 1 / 120;
/** Of what hits the road: how much of the speed comes back, and how well it slides. */
const BOUNCE = 0.24, GRIP = 0.55;
/** How much of the speed between tram and car comes back, and how well the one drags the other along. */
const SPRING = 0.8, DRAG = 0.3;
/** How fast it turns at the most, radians a second. */
const MOST = 8;

/** `lift`: metres from the road to the middle. `at`: what it can stand, lie and land on, from the middle. */
interface Shape { lift: number; half: [x: number, y: number, z: number]; at: Vector3[] }
const pairs = (...list: [x: number, y: number, z: number][]) => list.flatMap(([x, y, z]) => [new Vector3(x, y, z), new Vector3(-x, y, z)]);
export const SHAPES: Record<Kind, Shape> = {
  car: { lift: 0.7, half: [0.9, 0.7, 2.1], at: pairs([0.84, -0.7, -1.32], [0.84, -0.7, 1.3], [0.9, -0.4, -2.1], [0.9, -0.4, 2.1], [0.86, 0.12, -2.05], [0.86, 0.22, 2], [0.64, 0.78, -0.25], [0.64, 0.78, 1.3]) },
  van: { lift: 0.7, half: [0.97, 1.05, 2.6], at: pairs([0.9, -0.7, -1.65], [0.9, -0.7, 1.6], [0.98, -0.35, -2.6], [0.98, -0.35, 2.6], [0.97, 0.35, -2.4], [0.88, 1.55, -0.95], [0.88, 1.55, 2.54]) },
  scooter: { lift: 0.5, half: [0.22, 0.55, 0.55], at: pairs([0.06, -0.5, -0.5], [0.06, -0.5, 0.45], [0.24, 0.55, -0.35]) },
  bike: { lift: 0.5, half: [0.28, 0.5, 0.85], at: pairs([0.05, -0.5, -0.55], [0.05, -0.5, 0.55], [0.28, 0.5, -0.35], [0.08, 0.45, 0.25]) },
};

/** The way out from a tram: `nx, nz` away from it, `vx, vz` how fast its side goes there, `gap` metres from its middle line. */
export interface Side { nx: number; nz: number; vx: number; vz: number; gap: number; x: number; z: number }
/** The nearest part of a tram. At an end the way out points past the rails, as on a plough: what is hit head on is carried along a little and then slides off. */
export function sideOf({ body, v, dx: fx, dz: fz }: Pick<TramView, 'body' | 'v' | 'dx' | 'dz'>, x: number, y: number, z: number): Side | undefined {
  let best: Side | undefined;
  for (let i = 0, last = Math.max(1, body.length - 1); i < last; i++) {
    const a = body[i], b = body[i + 1] ?? { x: a.x - fx, y: a.y, z: a.z - fz };
    if (y < a.y - 1.5 || y > a.y + ROOF) continue;
    let dx = a.x - b.x, dz = a.z - b.z;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const along = (x - b.x) * dx + (z - b.z) * dz, t = Math.max(0, Math.min(l, along)), cx = b.x + dx * t, cz = b.z + dz * t, ox = x - cx, oz = z - cz, gap = Math.hypot(ox, oz);
    if (best && gap >= best.gap) continue;
    const over = oz * dx - ox * dz, s = over < 0 ? -1 : 1, end = i === 0 && along > l ? 1 : i === last - 1 && along < 0 ? -1 : 0;
    let nx = -dz * s, nz = dx * s;
    if (end && Math.abs(over) < HALF) {
      const out = Math.max(Math.min(0.5, 0.9 / (Math.abs(v) || 1)), 0.1 + 0.2 * Math.abs(over / HALF)), on = Math.sqrt(1 - out * out) * end;
      nx = dx * on - dz * s * out; nz = dz * on + dx * s * out;
    }
    best = { nx, nz, vx: dx * v, vz: dz * v, gap, x: cx, z: cz };
  }
  return best;
}

export interface Placed { kind: Kind; x: number; y: number; z: number; yaw: number; pitch: number; roll: number; vx: number; vy: number; vz: number }

export class Tumble {
  private readonly shape: Shape;
  private readonly p = new Vector3(); private readonly v = new Vector3();
  private readonly q = new Quaternion(); private readonly w = new Vector3();
  /** One over how hard it is to turn, about its own axes, for each kilo. */
  private readonly ease = new Vector3();
  /** Since when nothing has been heard of it. */
  private quiet = 1;
  /** It has met the road since it was hit, and how fast it slides there now, m/s. */
  landed = false; slides = 0;

  constructor(o: Placed) {
    this.shape = SHAPES[o.kind];
    const [a, b, c] = this.shape.half;
    this.p.set(o.x, o.y + this.shape.lift, o.z); this.v.set(o.vx, o.vy, o.vz);
    this.q.setFromEuler(E.set(o.pitch, o.yaw, o.roll, 'YXZ'));
    this.ease.set(3 / (b * b + c * c), 3 / (a * a + c * c), 3 / (a * a + b * b));
  }
  get speed(): number { return this.v.length(); }
  get turning(): number { return this.w.length(); }

  /** A push for each kilo, at `r` from its middle. */
  private push(r: Vector3, j: Vector3): void { this.v.add(j); this.w.add(this.turned(R.crossVectors(r, j))); }
  /** What a twist does to how it turns, in place. */
  private turned(t: Vector3): Vector3 { return t.applyQuaternion(BACK.copy(this.q).invert()).multiply(this.ease).applyQuaternion(this.q); }
  /** How much the place `r` speeds up along `n` by a push of one. */
  private gives(r: Vector3, n: Vector3): number { return 1 + this.turned(R.crossVectors(r, n)).cross(r).dot(n); }
  /** Half of it along a level direction, the way it lies now. */
  private reach(nx: number, nz: number): number {
    const n = N.set(nx, 0, nz).applyQuaternion(BACK.copy(this.q).invert()), [a, b, c] = this.shape.half;
    return Math.abs(n.x) * a + Math.abs(n.y) * b + Math.abs(n.z) * c;
  }

  /** The blow itself. Returns how hard it was, m/s. */
  hit(s: Side): number {
    const reach = this.reach(s.nx, s.nz), n = new Vector3(s.nx, 0, s.nz);
    // Where the front meets it: a little above its middle, so that it goes over and not under, and no further out than the tram is wide.
    const across = Math.max(-1, Math.min(1, (s.x - this.p.x) * -s.nz + (s.z - this.p.z) * s.nx)), r = new Vector3(-s.nx * reach - s.nz * across, 0.3, -s.nz * reach + s.nx * across);
    const into = (s.vx - this.v.x) * s.nx + (s.vz - this.v.z) * s.nz, hard = Math.max(1.2, into);
    this.push(r, n.multiplyScalar((hard * (1 + SPRING)) / this.gives(r, n)));
    this.v.y += Math.min(3.4, 0.5 + hard * 0.15); // the front gets under it
    return hard;
  }

  /** `onLand` tells how hard it met the road, m/s. */
  step(dt: number, ground: (x: number, z: number, y: number) => number | undefined, trams: readonly TramView[], onLand: (hard: number) => void): void {
    this.quiet += dt; this.slides = 0;
    let hard = 0;
    for (const t of trams) this.lean(t, dt);
    for (let left = dt; left > 1e-6; left -= STEP) hard = Math.max(hard, this.move(Math.min(STEP, left), ground));
    if (hard > 1.6 && this.quiet > 0.14) { this.quiet = 0; onLand(hard); }
  }

  /** The tram is still against it: it is shoved out of the way and dragged along the side. */
  private lean(t: TramView, dt: number): void {
    if (Math.abs(t.body[0].x - this.p.x) > 130 || Math.abs(t.body[0].z - this.p.z) > 130) return;
    const s = sideOf(t, this.p.x, this.p.y, this.p.z);
    if (!s) return;
    const reach = this.reach(s.nx, s.nz), deep = HALF + reach - s.gap;
    if (deep <= 0) return;
    const out = Math.min(deep, (Math.abs(t.v) + 5) * dt), n = new Vector3(s.nx, 0, s.nz), r = new Vector3(-s.nx * reach, 0.1, -s.nz * reach);
    this.p.addScaledVector(n, out);
    const at = V.crossVectors(this.w, r).add(this.v), rx = s.vx - at.x, rz = s.vz - at.z, into = rx * s.nx + rz * s.nz;
    if (into <= 0) return;
    const j = into / this.gives(r, n), tx = rx - into * s.nx, tz = rz - into * s.nz, l = Math.hypot(tx, tz) || 1, k = Math.min(DRAG * j, l * 0.3) / l;
    this.push(r, n.multiplyScalar(j).add(V.set(tx * k, 0, tz * k)));
  }

  private move(dt: number, ground: (x: number, z: number, y: number) => number | undefined): number {
    const { p, v, q, w } = this;
    v.y -= G * dt;
    p.addScaledVector(v, dt);
    const l = w.length();
    if (l > MOST) w.multiplyScalar(MOST / l); // nothing this big spins like a top
    if (l > 1e-5) q.premultiply(TURN.setFromAxisAngle(R.copy(w).normalize(), w.length() * dt)).normalize();
    const floor = ground(p.x, p.z, p.y - this.shape.lift);
    if (floor === undefined || p.y > floor + 3.2) return 0;
    let deep = 0, hard = 0;
    for (const corner of this.shape.at) {
      const r = C.copy(corner).applyQuaternion(q), under = floor - p.y - r.y;
      if (under <= 0) continue;
      deep = Math.max(deep, under);
      const at = V.crossVectors(w, r).add(v), down = -at.y;
      if (down <= 0) continue;
      hard = Math.max(hard, down);
      const j = (down * (1 + (down > 1 ? BOUNCE : 0))) / this.gives(r, UP), slide = Math.hypot(at.x, at.z);
      this.slides = Math.max(this.slides, slide);
      J.set(0, j, 0);
      if (slide > 1e-3) { const n = N.set(-at.x / slide, 0, -at.z / slide), k = Math.min(GRIP * j, slide / this.gives(r, n)); J.x = n.x * k; J.z = n.z * k; }
      this.push(r, J);
    }
    if (deep) { this.landed = true; p.y += Math.min(deep, 0.02 + dt * 2); w.multiplyScalar(Math.exp(-dt * 0.8)); }
    return hard;
  }

  /** Puts something where this is now, to be drawn. */
  tell(o: Placed): void {
    E.setFromQuaternion(this.q, 'YXZ');
    o.x = this.p.x; o.y = this.p.y - this.shape.lift; o.z = this.p.z;
    o.vx = this.v.x; o.vy = this.v.y; o.vz = this.v.z;
    o.yaw = E.y; o.pitch = E.x; o.roll = E.z;
  }
}

const E = new Euler(), BACK = new Quaternion(), TURN = new Quaternion(), UP = new Vector3(0, 1, 0);
const R = new Vector3(), N = new Vector3(), V = new Vector3(), C = new Vector3(), J = new Vector3();
