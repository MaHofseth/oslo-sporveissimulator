/**
 * How the fagleder's van moves. Built for fun and not for accuracy: it grips hard, slides when asked to, and always
 * lets itself be caught again. No graphics here, and nothing of the city but what `Ground` answers.
 */
import type { Weather } from '../sim/tram';

/** The van as three circles along its length, for bumping into things. */
export const HULL: Hull = { r: 0.97, at: [-1.6, 0, 1.6] };
export interface Hull { r: number; at: readonly number[] }
/** What one car has of its own. All of them are driven by what is below. */
export interface Build {
  length: number; width: number; height: number; wheelbase: number; track: number;
  /** m/s2, and W per kg: where speed starts to eat the acceleration. */ accel: number; power: number;
  /** m/s. */ top: number; reverse: number;
  boostAccel: number; boostTop: number;
  /** Boost and brake at once. */ superBrake: number;
  /** The handbrake bites harder the faster it goes, up to so many m/s, and then with this much of what holds it in a bend. */
  yankAt: number; yank: number;
  /** Front wheels at full lock, radians. */ lock: number;
  /** How well it holds the road in a bend, beside the van. */ hold: number;
  /** kg, for what it knocks over, and how much of a blow it takes. */ mass: number;
  hull: Hull;
}
export const CAR: Build = {
  length: 5.14, width: 1.92, height: 1.98, wheelbase: 3.2, track: 1.62,
  accel: 5.2, power: 200,
  top: 240 / 3.6, reverse: 30 / 3.6,
  boostAccel: 14, boostTop: 350 / 3.6, // the same joke as the tram's, but faster
  superBrake: 20,
  yankAt: 40, yank: 0.7,
  lock: 0.62,
  hold: 1, mass: 2500, hull: HULL,
};
/** Tyres on the road, with winter tyres in snow. */
export const GRIP: Record<Weather, number> = { clear: 1.0, rain: 0.7, snow: 0.32 };
/** What holds it sideways in a bend, as a share of gravity: far more than any van has, as in an arcade game, and the weather takes less of it than of the brakes. */
export const CORNER: Record<Weather, number> = { clear: 2.1, rain: 1.7, snow: 1.0 };
/**
 * In the air, where no van can be steered but this one: the quickest turn in rad/s and the most it bends its path in m/s2,
 * what gas and brake do in m/s2, how quickly it stops spinning and lies down along the road below, per second, and the most it tilts, radians.
 */
export const AIR = { turn: 1.3, side: 16, push: 3, brake: 9, calm: 5, level: 3, tilt: 0.3 };
/**
 * Sliding on purpose. The handbrake in a turn throws the tail out, and from then on the wheel and the gas decide how far, radians: `least` to `most` on
 * the handbrake and the gas, up to `power` on the gas alone, and right round without any gas. `swing` is how quickly the nose gets there, per second.
 */
export const DRIFT = { from: 5, least: 0.6, most: 1, power: 0.65, round: 1.45, swing: 4, gather: 5 };
/** The body on its springs: turns a second (as rad/s), how soon that dies out, how much of a blow it takes up, and how far it goes down and up, metres. */
const SPRING = { stiff: 12, damp: 0.35, blow: 0.08, down: -0.04, up: 0.07 };
const G = 9.81;
/** Bumps start this far above the road, so kerbs and steps are driven over. */
const BUMPER = 0.4;
/**
 * `at` going to `goal` softly, as on a spring that never swings past, with `by` how fast it goes now: the ground is flat triangles, and over the crease between
 * two of them not even the speed of it may jump. `quick` is as for a plain approach, per second. Exact, so it does the same at any frame rate.
 */
export function follow(at: number, by: number, goal: number, quick: number, dt: number): [at: number, by: number] {
  const w = quick * 2, off = at - goal, k = (by + w * off) * dt, d = Math.exp(-w * dt); return [goal + (off + k) * d, (by - w * k) * d];
}
const turned = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a)), within = (v: number, most: number): number => Math.max(-most, Math.min(most, v));

export interface Contact { /** Out of the wall, unit length. */ nx: number; nz: number; depth: number }
export interface Ground {
  /** The road under a place for something now at height y, or nothing if there is no way to be there. */
  height(x: number, z: number, y: number): number | undefined;
  /** What lies under a place for something that falls from the height y, whatever stands at the edge: the ground, a street, a bridge or the bottom of the water. */
  floor?(x: number, z: number, y: number): number | undefined;
  /** How high the water stands there, if there is any. */
  water?(x: number, z: number): number | undefined;
  /** Whether the railing of a bridge stands there beside something at the height y, and which way back from it. */
  railed?(x: number, z: number, y: number): { nx: number; nz: number } | undefined;
  /** The deepest wall in a circle, between two heights. */
  touch(x: number, z: number, r: number, low: number, high: number): Contact | undefined;
}
export interface Controls { /** -1 brake or reverse, 1 gas. */ gas: number; /** -1 left, 1 right. */ turn: number; handbrake: boolean; /** With the brake on, it brakes as hard instead. */ boost: boolean }
export const IDLE: Readonly<Controls> = { gas: 0, turn: 0, handbrake: false, boost: false };

export class Car {
  x = 0; y = 0; z = 0;
  /** As for everything else here: atan2(-dx, -dz). Pitch is up at the front, roll is down at the right. */
  yaw = 0; pitch = 0; roll = 0;
  vx = 0; vy = 0; vz = 0;
  spin = 0;
  /** Angle of the front wheels as they look, positive to the right: in a slide they point the way it goes. */
  steer = 0;
  /** What they do. */
  private wheel = 0;
  /** Sliding on purpose, with the nose to the left (1) or the right (-1) of the way it goes. */
  private side = 0;
  /** The body on its springs, metres up. */
  heave = 0;
  private bounce = 0;
  /** How the road rises ahead and to the right, metres for each metre. */
  private rise = 0; private cant = 0;
  /** How fast it pitches and rolls, rad/s. */
  private pitching = 0; private rolling = 0;
  /** Distance rolled, for the wheels. */
  rolled = 0;
  /** Acceleration along and to the right, for leaning. */
  ax = 0; ay = 0;
  /** How hard the tyres are sliding, 0 to 1. */
  slide = 0;
  airborne = false;
  /** The tail is out because the driver wants it so. */
  get drifting(): boolean { return !!this.side; }
  reversing = false;
  braking = false;
  /** Hit something, at so many m/s: `at` metres ahead of its middle, from the side that (nx, nz) points away from. Without that it was the road. */
  onBump: (speed: number, at?: number, nx?: number, nz?: number) => void = () => {};

  constructor(private readonly ground: Ground, public weather: Weather = 'clear', readonly build: Build = CAR) {}
  /** What holds it sideways, m/s2. */
  private get corner(): number { return CORNER[this.weather] * G * this.build.hold; }

  get dx(): number { return -Math.sin(this.yaw); }
  get dz(): number { return -Math.cos(this.yaw); }
  /** Forwards, m/s. */
  get along(): number { return this.vx * this.dx + this.vz * this.dz; }
  get speed(): number { return Math.hypot(this.vx, this.vz); }
  get kmh(): number { return this.speed * 3.6; }

  /** Puts it down at rest. */
  place(x: number, y: number, z: number, yaw: number): void {
    Object.assign(this, { x, y, z, yaw, vx: 0, vy: 0, vz: 0, spin: 0, steer: 0, wheel: 0, side: 0, heave: 0, bounce: 0, pitch: 0, roll: 0, pitching: 0, rolling: 0, ax: 0, ay: 0, slide: 0, airborne: false, reversing: false, braking: false });
    for (let i = 0; i < 4; i++) this.y = this.settle(1); // it has to lie on a slope before the upper wheels find it
  }

  /** Any length of time; fast driving is cut into short steps so that no wall is ever jumped over. */
  step(dt: number, c: Readonly<Controls>): void {
    const n = Math.max(1, Math.ceil(dt * 60), Math.ceil((this.speed * dt) / 0.35));
    for (let i = 0; i < n; i++) this.move(dt / n, c);
  }

  private move(dt: number, c: Readonly<Controls>): void {
    const { dx, dz } = this;
    const u = this.vx * dx + this.vz * dz, w = -this.vx * dz + this.vz * dx, grip = GRIP[this.weather] * G, corner = this.corner, fast = Math.abs(u), yank = c.handbrake ? Math.min(1, fast / this.build.yankAt) : 0;

    // The wheels never turn further than the tyres hold, so that steering alone never makes it slide, at any speed. The handbrake does.
    const lock = Math.min(this.build.lock, Math.atan((this.build.wheelbase * (c.handbrake ? grip * 2.2 + corner * yank * 0.8 : corner * 0.95)) / Math.max(1, u * u)));
    const want = Math.max(-1, Math.min(1, c.turn)) * lock, back = want === 0 || want * this.wheel < 0;
    const rate = Math.min(back ? 3.4 : 1.9, lock / (back ? 0.1 : 0.18)) * dt; // at speed the little there is of it still takes a moment, or it would twitch
    this.wheel = within(this.wheel + within(want - this.wheel, rate), this.build.lock);
    this.steer += (this.wheel - this.steer) * Math.min(1, dt * 25);

    if (this.airborne) this.fly(dt, c, u, w, this.wheel / lock);
    else if (this.sliding(c, u)) this.drift(dt, c);
    else {
      const brakes = c.handbrake || (c.gas < 0 && u > 0.4) || (c.gas > 0 && u < -0.4);
      let pull = 0, hold = (c.gas ? 0.12 + 0.018 * fast : 0.5 + 0.03 * fast) + 0.0006 * u * u; // rolling, the wind, and off the gas the motor
      if (c.gas > 0 && u >= -0.4) pull = u < this.build.top ? c.gas * Math.min(this.build.accel, grip * 0.62, this.build.power / Math.max(1, fast)) : 0;
      else if (c.gas < 0 && u <= 0.4) pull = u > -this.build.reverse ? c.gas * Math.min(3, grip * 0.5) - (u > -2 ? Math.max(0, -G * Math.sin(this.pitch)) : 0) : 0; // slowly it gets up any slope, or it would be stuck nose down against a wall
      if (brakes) { hold += c.handbrake ? grip * (c.gas < 0 ? 0.92 : 0.55) : grip * 1.2; hold += corner * this.build.yank * yank * (1 - 0.6 * Math.min(1, Math.abs(c.turn))); pull = 0; } // in a turn less of it, as there it throws the tail out
      if (c.boost && c.gas < 0) hold += u > 0.4 ? this.build.superBrake : 0;
      else if (c.boost && u < this.build.boostTop) { pull += this.build.boostAccel; hold = 0; }
      if (!pull && !brakes && fast < 0.6) hold += 4; // it holds itself on hills
      this.braking = brakes && fast > 0.2; this.reversing = u < -0.3 || (c.gas < 0 && u < 0.4);
      // Friction stops it, but never sends it the other way.
      let next = u + (pull - G * Math.sin(this.pitch)) * dt;
      next = Math.abs(next) <= hold * dt ? 0 : next - Math.sign(next) * hold * dt;

      // Sideways the tyres hold until they cannot: then it slides, and the more so with the handbrake on.
      const side = (c.handbrake && fast > 3 ? grip * 0.42 : corner * (brakes ? 0.9 : 1)) * dt, keep = Math.abs(w) <= side ? 0 : w - Math.sign(w) * side;
      this.slide += (Math.min(1, Math.abs(keep) / 3) - this.slide) * Math.min(1, dt * 10);
      this.ax = (next - u) / dt; this.ay = Math.max(-grip, Math.min(grip, -u * this.spin)); // it leans as before, or it would look about to tip over
      const turn = -(next * Math.tan(this.wheel)) / this.build.wheelbase * (c.handbrake && fast > 5 ? 1.5 + 0.7 * yank : 1);
      const tail = -Math.atan2(w, Math.max(4, fast)) * Math.sign(u || 1) * (c.handbrake ? 0.6 : 2.4); // the tail falls in behind
      this.spin += (turn + tail - this.spin) * Math.min(1, dt * (c.handbrake ? 5 : 14));
      if (next === 0 && keep === 0) this.spin = 0;
      this.vx = dx * next - dz * keep; this.vz = dz * next + dx * keep;
      this.rolled += next * dt;
    }
    this.yaw += this.spin * dt;

    const px = this.x, pz = this.z, py = this.y;
    this.x += this.vx * dt; this.z += this.vz * dt;
    if (this.ground.height(this.x, this.z, this.y) === undefined) { // an edge with no way on
      const hard = this.speed;
      this.x = px; this.z = pz;
      this.vx *= -0.25; this.vz *= -0.25; this.spin *= 0.5;
      if (hard > 1) this.onBump(hard);
    }
    this.bump();

    // Down: along with the road, or falling if that drops away.
    const road = this.settle(dt);
    const fell = this.vy;
    this.vy -= G * dt;
    this.y += this.vy * dt;
    if (this.y <= road + 0.01) {
      if (this.airborne && this.vy < -4) this.onBump(-this.vy * 0.6);
      this.airborne = false;
      // Up or down as steeply as the road under it. A kerb is no ramp, and neither is a wall that pushes it back up a slope.
      this.y = road; this.vy = Math.max(-12, Math.min(9, this.along * this.rise + (this.vz * this.dx - this.vx * this.dz) * this.cant));
      this.heave -= within(road - py - this.vy * dt, 0.03); // the wheels go up a kerb first
      this.bounce -= (this.vy - fell) * SPRING.blow;
    } else this.airborne = this.y > road + 0.12;
    this.bounce -= (SPRING.stiff * (this.heave - (this.airborne ? SPRING.up : 0)) + 2 * SPRING.damp * this.bounce) * SPRING.stiff * dt;
    const heave = this.heave + this.bounce * dt;
    this.heave = Math.max(SPRING.down, Math.min(SPRING.up, heave));
    if (this.heave !== heave) this.bounce = 0;
  }

  /** Whether the tail is out on purpose: it begins with the handbrake in a turn, and lasts until the nose points the way it goes again. */
  private sliding(c: Readonly<Controls>, u: number): boolean {
    const pulls = c.handbrake && Math.abs(c.turn) > 0.2;
    if (!this.side && !(pulls && u > DRIFT.from)) return false;
    if (pulls) this.side = -Math.sign(c.turn); // steered the other way on the handbrake it swings right over
    if (this.speed < 3 || Math.abs(this.out) > 2.2 || (this.out < 0.08 && !pulls && !(c.gas > 0 && c.turn * this.side < -0.2))) this.side = 0; // a tug is enough, if it is then steered into it on the gas
    return !!this.side;
  }
  /** How far the nose points further into the bend than it goes, radians. */
  private get out(): number { return this.side * turned(this.yaw - Math.atan2(-this.vx, -this.vz)); }

  /** The tail is out. The wheel says how far and how tight the bend is, the gas keeps it going, and without either the van gathers itself up and goes where it points. */
  private drift(dt: number, c: Readonly<Controls>): void {
    const { side, out } = this, was = this.speed, grip = GRIP[this.weather] * G, corner = this.corner;
    const into = -Math.max(-1, Math.min(1, c.turn)) * side, more = Math.max(0, into), gas = c.gas > 0 || (c.boost && c.gas >= 0);
    const want = !c.handbrake ? (gas ? DRIFT.power * more : 0) : gas ? DRIFT.least + (DRIFT.most - DRIFT.least) * more : DRIFT.round * more;
    // The path bends less than on wheels that hold, and as it gathers itself up it comes round to where the nose points.
    const bend = corner * (0.5 + 0.4 * into) * Math.max(0, Math.min(1, 0.5 + out / 0.6)) * (c.handbrake && !gas ? 0.6 : 1), back = c.handbrake ? 0 : 2.2 * Math.max(0, out - want);
    const rate = Math.min(2, bend / was + back, (corner * 1.1) / was);
    const nose = side * (rate + within((want - out) * (want > out ? DRIFT.swing : DRIFT.gather) * (0.6 + 0.4 * GRIP[this.weather]), 3));
    this.spin += (nose - this.spin) * Math.min(1, dt * 10);

    let pull = c.gas > 0 && was < this.build.top ? c.gas * Math.min(this.build.accel * 0.6, grip * 0.45, (this.build.power * 0.6) / was) : 0;
    if (c.boost && c.gas >= 0 && was < this.build.boostTop) pull += this.build.boostAccel * 0.7;
    const drag = grip * (c.gas < 0 ? 1 : c.handbrake ? (gas ? 0.3 : 0.75) : 0.12) + (c.boost && c.gas < 0 ? this.build.superBrake : 0) + 0.0006 * was * was;
    const v = Math.max(0, was + (pull - drag - G * this.rise * Math.cos(out)) * dt), way = Math.atan2(-this.vx, -this.vz) + side * rate * dt;
    this.vx = -Math.sin(way) * v; this.vz = -Math.cos(way) * v;

    this.slide += (Math.min(1, Math.max(0, out) / 0.5) - this.slide) * Math.min(1, dt * 10);
    this.ax = (v - was) / dt; this.ay = within(-side * rate * v, grip);
    this.braking = c.handbrake || c.gas < 0; this.reversing = false;
    this.rolled += v * Math.cos(out) * dt;
    this.steer += (within(side * out * 0.8 + this.wheel, this.build.lock) - this.steer) * Math.min(1, dt * 12);
  }

  /** In the air the keys do what they do on the road, only more gently. Left alone it flies straight on, and comes down level, nose ahead. */
  private fly(dt: number, c: Readonly<Controls>, u: number, w: number, wheel: number): void {
    this.ax = this.ay = 0; this.braking = this.reversing = false;
    const { speed } = this, back = u < -0.4;
    // Nose and path turn together. Only the wheel bends the path: thrown sideways by a tram, it still goes where it was thrown.
    const turn = -Math.max(-1, Math.min(1, wheel)) * Math.min(AIR.turn, AIR.side / Math.max(1, speed)) * (back ? -1 : 1);
    const tail = speed > 3 && Math.abs(w) < Math.abs(u) ? -Math.atan2(w, Math.abs(u)) * Math.sign(u) * 2.4 : 0; // so that it lands the way it goes
    this.spin += (turn + tail - this.spin) * Math.min(1, dt * AIR.calm);
    const cos = Math.cos(turn * dt), sin = Math.sin(turn * dt), { vx, vz } = this;
    this.vx = vx * cos + vz * sin; this.vz = vz * cos - vx * sin;
    if (c.handbrake || c.gas * u < 0) { const keep = Math.max(0, 1 - (AIR.brake * dt) / Math.max(1e-3, speed)); this.vx *= keep; this.vz *= keep; }
    else if (c.gas > 0 ? u < this.build.top : u > -this.build.reverse) { this.vx += this.dx * c.gas * AIR.push * dt; this.vz += this.dz * c.gas * AIR.push * dt; }
  }

  /** Turns the body to lie on the road under its wheels, slowly and not too far while in the air. Returns the height there. */
  private settle(dt: number): number {
    const { dx, dz } = this, a = this.build.wheelbase / 2, b = this.build.track / 2;
    // Each wheel looks for the road from its own height on the tilted body. From the middle's, the land under the upper wheels on a steep bank is out of reach, and threw the van up when it was found again.
    const up = Math.tan(this.pitch), over = Math.tan(this.roll);
    const at = (f: number, r: number) => {
      const x = this.x + dx * f - dz * r, z = this.z + dz * f + dx * r, y = this.y + up * f - over * r;
      return this.ground.height(x, z, y) ?? this.ground.height(x, z, this.y) ?? y;
    };
    const front = at(a, 0), rear = at(-a, 0), left = at(0, -b), right = at(0, b);
    this.rise = (front - rear) / this.build.wheelbase; this.cant = (right - left) / this.build.track;
    const most = this.airborne ? AIR.tilt : Math.PI, quick = this.airborne ? AIR.level : 14;
    const lie = (rise: number, over: number) => Math.max(-most, Math.min(most, Math.atan2(rise, over)));
    [this.pitch, this.pitching] = follow(this.pitch, this.pitching, lie(front - rear, this.build.wheelbase), quick, dt);
    [this.roll, this.rolling] = follow(this.roll, this.rolling, lie(left - right, this.build.track), quick, dt);
    return (front + rear + left + right) / 4;
  }

  private bump(): void {
    for (let again = 0; again < 2; again++) for (const f of this.build.hull.at) {
      const hit = this.ground.touch(this.x + this.dx * f, this.z + this.dz * f, this.build.hull.r, this.y + BUMPER, this.y + this.build.height);
      if (hit) this.shove(hit, f);
    }
  }

  /**
   * Pushed out of something that itself moves at (vx, vz), with `share` of the blow. `at` is how far ahead of the
   * middle it was hit. Returns how hard.
   */
  shove({ nx, nz, depth }: Contact, at: number, vx = 0, vz = 0, share = 1): number {
    this.x += nx * depth; this.z += nz * depth;
    const into = -((this.vx - vx) * nx + (this.vz - vz) * nz);
    if (into <= 0) return 0;
    const k = into * 1.2 * share;
    this.vx += nx * k; this.vz += nz * k;
    // Scraping along a wall costs some speed, and being hit off the middle turns it.
    const tx = -nz, tz = nx, slip = (this.vx - vx) * tx + (this.vz - vz) * tz, rub = Math.sign(slip) * Math.min(Math.abs(slip), into * 0.25 * share);
    this.vx -= tx * rub; this.vz -= tz * rub;
    this.spin += Math.max(-2.5, Math.min(2.5, (this.dz * nx - this.dx * nz) * at * into * 0.12 * share));
    this.onBump(into, at, nx, nz);
    return into;
  }
}

/** How deep a place is inside something as long as a tram, `room` metres to each side of its middle. */
export function inside(x: number, y: number, z: number, body: readonly { x: number; y: number; z: number }[], room: number): Contact | undefined {
  let best: Contact | undefined;
  for (let i = 1; i < body.length; i++) {
    const a = body[i - 1], b = body[i];
    if (Math.abs(a.y - y) > 3) continue;
    const ux = b.x - a.x, uz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz || 1))), ox = x - a.x - ux * t, oz = z - a.z - uz * t, d = Math.hypot(ox, oz), depth = room - d;
    if (depth > (best?.depth ?? 0)) best = d > 1e-3 ? { nx: ox / d, nz: oz / d, depth } : { nx: -uz, nz: ux, depth };
  }
  return best;
}
