/**
 * The tram off its rails. One end is driven like a car in an arcade game, the front when going ahead and the rear when
 * backing: quick, glued to the street and easy to drift. `Helm` is that part, and drives the metro train (train.ts) too. Nothing real about it, but the rest is: stiff sections with hinges
 * between them, wheels under some, and those only roll the way they point. So it bends through corners, and never stretches or comes apart whatever it runs into. No graphics here.
 */
import { TRAM, type Weather } from '../sim/tram';
import type { Pose } from '../sim/types';
import { SL18, type Plan } from '../vehicle/plan';
import { Fall, FALL, gone, wheels } from './fall';
import { type Contact, type Controls, type Ground } from './physics';
import { airtime, arc, clears, Ride } from './ride';

const G = 9.81, STEP = 0.25;
/** Metres behind the nose: nose, hinges and tail of an SL18, and the middle of each bogie. */
export const JOINTS = [0, ...SL18.pivots, SL18.length], AXLES = SL18.axles.map(([, d]) => d);
export const LOOSE = {
  accel: 8, power: 160, top: 150 / 3.6, reverse: 50 / 3.6, back: 0.7, brake: 15, /** Sideways in a bend, m/s2: about 2.4 g. */ side: 24, radius: 10, /** The tightest bend with wheels under the hinge: any tighter, and its two halves would be folded into each other. */ hinged: 13, /** Most a hinge bends. */ hinge: 0.85,
  /** How fast it answers the wheel, and its tail the handbrake, per second. How far the tail comes out in a drift, radians, and how much of that the driven end does. */
  quick: 15, sway: 8, tail: 0.6, nose: 0.35, /** Whether it drifts backwards, too. */ both: true,
};
/** What the weather leaves of that. Enough to notice, never enough to be stuck or helpless. */
export const HOLD: Record<Weather, number> = { clear: 1, rain: 0.88, snow: 0.72 };
/** And how far the tail runs wide in a fast bend without the handbrake, radians. */
const WIDE: Record<Weather, number> = { clear: 0.04, rain: 0.09, snow: 0.16 };
const HALF = 1.3, NOSE = 1.2, SHORE = 0.25, RIB = 1.5, CLOSE = 0.7; // metres: half its width, how far in from an end it touches things, where the fjord begins, and how close together the places along its sides are that are pushed away from things, and those that stop it
/** How high it hops on leaving the rails, metres, one section after the other, and over what it is wedged in. */
const HOP = 0.58, OVER = 2;
/** Most it goes on turning in the air, rad/s, and how soon its sections turn together, per second. */
const TURNS = 0.5, TOGETHER = 3;
const middle = (l: readonly number[]): number => l.reduce((s, v) => s + v, 0) / l.length;
const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v: number, most: number) => Math.max(-most, Math.min(most, v));
const lean = (from: number, to: number) => from + clamp(turned(to - from), LOOSE.hinge);
/** The directions of the sections, rearwards, from their hinges and ends. */
const turns = (x: readonly number[], z: readonly number[]) => x.slice(1).map((v, i) => Math.atan2(v - x[i], z[i + 1] - z[i]));
/** A spring let go for `dt`: exact, so that it does the same at any frame rate. `w` is how quick it is, `z` below 1 lets it swing past a little. */
function spring(x: number, u: number, goal: number, w: number, z: number, dt: number): [number, number] {
  const a = x - goal, d = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * dt), c = Math.cos(d * dt), s = Math.sin(d * dt);
  return [goal + e * (a * c + ((u + z * w * a) / d) * s), e * (u * c - ((z * w * u + w * w * a) / d) * s)];
}

/** What is felt at the controls: gas, brakes, steering and drifting. It knows nothing of hinges and walls. */
export class Helm {
  /** Which way the driven end turns, 1/m, positive to the right. */
  bend = 0;
  /** How far askew the far end slides, radians, positive to the right: so it is negative in a turn to the right. */
  tail = 0;
  /** In a drift. The handbrake and the wheel start it; it goes on with the handbrake and the gas, or with the gas and the wheel. */
  drifting = false;
  /** Out of a drift, until its tail has swung in behind it. */
  private swings = false;
  private lock = 0; private turning = 0; private sweep = 0; private pull = 0; private bite = 0;
  constructor(private readonly f: Omit<typeof LOOSE, 'hinge' | 'hinged'>) {}

  /** The speed after `dt`. `slope` is how much it climbs. */
  step(v: number, dt: number, c: Readonly<Controls>, slope: number, weather: Weather): number {
    const { f } = this, hold = HOLD[weather], fast = Math.abs(v), turn = clamp(c.turn, 1), way = fast > 0.3 ? Math.sign(v) : Math.sign(c.gas) || 1, on = c.gas * way > 0;
    const round = Math.abs(this.tail) > 0.05 ? -Math.sign(this.tail) : 0; // the way it is drifting round
    this.drifting = (f.both || way > 0) && (on || fast > 1.5) && (c.handbrake ? !!turn && (on || fast > 4 || this.drifting) || (this.drifting && on && !!round) : this.drifting && on && turn * round > 0);

    // With the wheels straight the handbrake stops it. In a drift it hardly brakes.
    const brakes = (c.handbrake && !this.drifting) || c.gas * v < 0 && fast > 0.3;
    let pull = 0;
    if (c.gas && !brakes) pull = way > 0 ? (v < f.top ? c.gas * Math.min(f.accel, f.power / Math.max(1, fast)) : 0) : v > -f.reverse ? c.gas * f.accel * f.back : 0;
    pull *= 0.4 + 0.6 * hold;
    // Both take a moment to build up: it is heavy.
    this.pull = this.pull * pull < 0 || (!pull && Math.abs(this.pull) < 0.1) ? 0 : pull + (this.pull - pull) * Math.exp(-dt * 12); this.bite += (+brakes - this.bite) * (1 - Math.exp(-dt * 14));
    const share = Math.min(1, (Math.abs(this.bend) * v * v) / f.side), askew = Math.min(1, Math.abs(this.tail) / f.tail);
    let drag = c.gas && !brakes ? 0.2 : 0.9 + 0.035 * fast;
    drag += fast * (0.2 * share * share * (1 - askew) + 0.3 * askew * hold); // hard bends and drifts cost some speed
    drag += f.brake * hold * this.bite * (brakes ? Math.min(1, 0.4 + fast / 4) : 1);
    pull = this.pull;
    if (c.boost && c.gas < 0) drag += v > 0.3 ? TRAM.superBrake : 0;
    else if (c.boost && v < TRAM.boostTop) { pull += TRAM.boostAccel; drag = 0; }
    if (!pull && fast < 0.6) drag += 4; // it holds itself on hills
    // Hills are only felt when rolling: on the gas, the motors make up for them.
    const next = v + (pull - (pull * slope > 0 ? 0 : G * 0.5 * slope)) * dt;

    // It sticks to the street far better than any wheels could. The steering answers at once, and swells and settles.
    const most = Math.min(1 / f.radius, (f.side * hold * (1 + 0.35 * askew)) / Math.max(1, v * v));
    [this.lock, this.turning] = spring(this.lock, this.turning, this.drifting && c.handbrake ? clamp(turn * 0.85 + round * 0.25, 1) : turn, f.quick, 0.9, dt);
    this.bend = this.lock * most;
    // The tail: out in a drift, less far at a crawl and at great speed, and back in line with a sweep.
    const full = f.tail * (1.35 - 0.35 * hold) * Math.min(1, fast / 6) / (1 + Math.max(0, fast - 18) / 30);
    const goal = this.drifting ? -full * (c.handbrake ? turn || round * 0.55 : turn * 0.65) : -Math.sign(this.bend) * share * WIDE[weather];
    this.swings = !this.drifting && (this.swings ? Math.abs(this.tail - goal) + Math.abs(this.sweep) * 0.2 > 0.03 : Math.abs(this.tail) > 0.2);
    [this.tail, this.sweep] = spring(this.tail, this.sweep, goal, f.sway * (this.drifting ? 1 : 0.8) * hold, this.swings ? 0.42 : 0.8, dt);
    return Math.abs(next) <= drag * dt ? 0 : next - Math.sign(next) * drag * dt;
  }
  /** A wall is in the way of the tail. */
  held(dt: number): void { const k = Math.exp(-dt * 12); this.tail *= k; this.sweep *= k; }
  /** All at rest. */
  still(): void { this.bend = this.tail = this.lock = this.turning = this.sweep = this.pull = this.bite = 0; this.drifting = this.swings = false; }
}

/** Places from one to another and no further apart than `step`, without the ends. */
const between = (a: number, b: number, step: number): number[] => { const n = Math.ceil((b - a) / step); return Array.from({ length: Math.max(0, n - 1) }, (_, k) => a + ((b - a) * (k + 1)) / n); };
/** A place that no wall gets through: `f` of the way from joint `i` to joint `next`, how near a wall it may come, and by how much it may lean on it. */
interface Edge { i: number; next: number; f: number; r: number; slack: number }
interface Bogie { x: number; z: number; /** Of the section on it, forwards. */ yaw: number }

export class Loose {
  /** Forwards, m/s. */
  v: number;
  readonly helm: Helm;
  /** Seconds in the water. */
  wet = 0;
  /** Ran into something, at so many m/s. */
  onBump: (speed: number) => void = () => {};
  /** Goes into a wall at so many m/s: the speed it goes on with if that gives way. */
  breaks?: (at: { x: number; y: number; z: number; nx: number; nz: number }, speed: number) => number | undefined;
  /** Over an edge: from then on this moves it, and it does not come back. */
  fall?: Fall;
  onFall: (f: Fall) => void = () => {};
  /** Comes down on its wheels after a jump: where, how hard, m/s, and how many metres behind its nose. */
  onLand: (b: { x: number; y: number; z: number; hard: number; back: number }) => void = () => {};
  /** Goes through the railing of a bridge at so many m/s. */
  onRail: (at: { x: number; y: number; z: number; nx: number; nz: number }, speed: number) => void = () => {};
  private readonly rolling: readonly number[]; private railed = -9;
  private bogies: Bogie[];
  /** The nose, the hinges and the tail, and the last of them; the section each bogie carries; and the bogie under each section, or -1 where it hangs. */
  private readonly joints: readonly number[]; private readonly tail: number;
  private readonly axles: readonly number[]; private readonly under: readonly number[]; private readonly over: readonly number[];
  private readonly length: number;
  /** Whether the hinge rolls on wheels of its own, and the tightest bend, metres. */
  private readonly rolls: boolean; private readonly tight: number;
  /** The hinges and ends, and all along between them. */
  private readonly edges: readonly Edge[];
  /** Along the section on each bogie, metres behind the middle of that. */
  private readonly ribs: readonly (readonly number[])[];
  /** At each of the joints. */
  private x: number[]; private z: number[];
  private readonly ride: Ride;
  /** In the air: how its middle goes, m/s, and how fast each section turns, rad/s. And what tells that as it leaves the ground. */
  private air?: { vx: number; vz: number; turns: number[] }; private left?: { x: number; z: number; yaws: number[]; dt: number };
  private age = 0; private bumped = -1; private hardest = 0;
  private steer = 0;
  /** Seconds on the gas without getting anywhere, and the hop that frees it. */
  private idle = 0;
  private hop?: { t: number; x: number; z: number; yaws: number[]; toX: number; toZ: number; yaw: number };

  /** `from` is the tram on its rails, by metres behind the nose. */
  constructor(private readonly ground: Ground, from: (back: number) => Pose, v: number, public weather: Weather = 'clear', private readonly plan: Plan = SL18) {
    this.rolling = wheels(plan); this.rolls = !!plan.rollsAtHinge; this.tight = this.rolls ? LOOSE.hinged : LOOSE.radius; this.helm = new Helm({ ...LOOSE, radius: this.tight });
    this.length = plan.length; this.joints = [0, ...plan.pivots, plan.length]; this.tail = plan.pivots.length + 1;
    this.axles = plan.axles.map(([, d]) => d); this.under = plan.axles.map(([i]) => i); this.over = plan.sections.map((_, i) => this.under.indexOf(i));
    this.edges = [...this.joints.map((_, i) => this.corner(i)), ...plan.sections.flatMap((_, i) => { const [a, b] = [this.joints[i], this.joints[i + 1]]; return between(a, b, CLOSE).filter((d) => d > NOSE && d < plan.length - NOSE).map((d) => ({ i, next: i + 1, f: (d - a) / (b - a), r: 0.6, slack: 0.42 })); })];
    this.ribs = this.axles.map((d, k) => between(this.joints[this.under[k]], this.joints[this.under[k] + 1], RIB).filter((at) => at > NOSE && at < plan.length - NOSE).map((at) => at - d));
    const { joints: J, under } = this, at = J.map((d) => { const { x, y, z } = from(d); return { x, y, z }; });
    this.ride = new Ride(at.map((p) => p.y), J); this.x = at.map((p) => p.x); this.z = at.map((p) => p.z);
    this.bogies = this.axles.map((d, k) => { const i = under[k], a = at[i], b = at[i + 1], f = (d - J[i]) / (J[i + 1] - J[i]); return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, yaw: Math.atan2(b.x - a.x, b.z - a.z) }; });
    this.v = v;
    this.follow(1, 0); // in a curve the track is a little longer than the tram
    this.lie();
  }
  /** The height at each of the joints. */
  private get y(): readonly number[] { return this.ride.y; }
  /** All of it is in the air: nothing that the driver does moves it there. */
  get flying(): boolean { return this.ride.flying; }

  /** A place on the tram by metres behind its nose, or ahead of it if negative. */
  pose(back: number): Pose {
    if (this.fall) return this.fall.pose(back);
    const { x, z, joints: J } = this;
    let i = 0;
    while (i < this.tail - 1 && back > J[i + 1]) i++;
    const f = (back - J[i]) / (J[i + 1] - J[i]), dx = x[i] - x[i + 1], dz = z[i] - z[i + 1], l = Math.hypot(dx, dz) || 1, up = this.high(i);
    return { x: x[i] - dx * f, y: up + (this.high(i + 1) - up) * f, z: z[i] - dz * f, dx: dx / l, dz: dz / l };
  }
  private high(i: number): number { const t = (this.age - this.joints[i] * 0.012) / airtime(HOP); return this.ride.y[i] + (this.hop ? arc(this.hop.t) * OVER : 0) + (t > 0 && t < 1 ? arc(t) * HOP : 0); }

  /** The joint nearest the middle. */
  private get mid(): number { return this.tail >> 1; }
  /** How near a wall a hinge may come, and by how much it may lean on it. The ends are round, so there it is the middle of that round that counts: `f` of the way to the `next` hinge. */
  private corner(i: number): Edge { const { joints: J, tail } = this, round = i === 0 || i === tail, next = i === 0 ? 1 : tail - 1; return { i, next, f: round ? NOSE / Math.abs(J[i] - J[next]) : 0, r: round ? HALF - 0.1 : 0.6, slack: round ? 0.12 : 0.42 }; }

  /** In the air, on its way out of a corner it was wedged in. */
  get hopping(): boolean { return !!this.hop; }

  /** When each of its bogies comes down after the hop off the rails, seconds after that. */
  get drops(): number[] { return this.axles.map((d) => airtime(HOP) + d * 0.012); }
  /** It was off the rails already, so there is no hop off them. */
  landed(): void { this.age = 9; }

  step(dt: number, c: Readonly<Controls>): void {
    this.age += dt;
    if (this.fall) { this.fall.step(dt, c); this.v = this.fall.v; return; }
    if (this.hop) return this.fly(dt);
    const { x, z } = this;
    const n = Math.max(1, Math.ceil(dt * 60), Math.ceil((Math.abs(this.v) * dt) / STEP));
    for (let i = 0; i < n; i++) { this.move(dt / n, c); if (this.adrift()) return this.tip(); }
    this.wet = this.y[this.v < 0 ? this.tail : 0] < SHORE ? this.wet + dt : 0;
    // Folded up between two walls there may be no way out but up. Straight on against one, it can still back away.
    this.idle = c.gas && Math.hypot(this.x[this.mid] - x[this.mid], this.z[this.mid] - z[this.mid]) < dt ? this.idle + dt : Math.max(0, this.idle - dt * 2);
    const yaws = turns(this.x, this.z);
    if (this.idle > (yaws.some((a, i) => i && Math.abs(turned(a - yaws[i - 1])) > 0.4) ? 1 : 3)) { this.idle = 0; this.free(yaws); }
  }

  /** Whether any of its wheels have nothing under them. */
  private adrift(): boolean { return !!this.ground.floor && this.rolling.some((d, i) => { const { x, y, z, dx, dz } = this.pose(d), over = gone(this.ground, x, y, z); if (!over) this.jumps[i] = undefined; return over && !(this.jumps[i] ??= clears(this.ground, x, y, z, dx * this.v, dz * this.v, this.ride.at(d, this.ride.up))); }); }
  /** For each of its wheels over an edge: whether that is a jump, and it comes down on them. */
  private readonly jumps: (boolean | undefined)[] = [];
  private tip(): void { const f = new Fall(this.ground, (d) => this.pose(d), this.v, this.plan, false, (d) => this.ride.at(d, this.ride.up)); f.breaks = this.breaks; this.helm.still(); this.fall = f; this.v = f.v; this.onFall(f); }
  /** Whether the end that goes first may go on to where it is now: not off the edge of the world, and through the railing of a bridge only at speed. */
  private way(end: number): boolean {
    const { ground } = this, x = this.x[end], y = this.y[end], z = this.z[end], h = ground.height(x, z, y); if (!ground.floor) return h !== undefined;
    const low = ground.floor(x, z, y + 0.3); if (low === undefined || y - low <= FALL.drop) return h !== undefined; const by = ground.railed?.(x, z, y); if (!by) return h !== undefined || !!ground.railed;
    if (this.age - this.railed < 1.5) { this.railed = this.age; return true; } const p = this.pose(end ? this.length : 0), way = end ? -1 : 1, into = Math.abs(this.v) * Math.max(0, -(p.dx * by.nx + p.dz * by.nz) * way); if (Math.max(into, Math.abs(this.v) * 0.4) < FALL.rail) return false;
    this.railed = this.age; this.onRail({ x, y, z, nx: by.nx, nz: by.nz }, into); this.v *= 0.92; return true;
  }
  /** Looks for the nearest place to lie stretched out, and hops there. */
  private free(yaws: number[]): void {
    const { x, z, y, tail, mid, length: LENGTH } = this, mx = (x[mid] + x[tail - mid]) / 2, mz = (z[mid] + z[tail - mid]) / 2, along = Math.atan2(x[tail] - x[0], z[tail] - z[0]), h = y[mid];
    const open = (px: number, pz: number, r: number) => !this.ground.touch(px, pz, r, h + 0.6, h + 3.2) && this.ground.height(px, pz, h) !== undefined;
    for (let away = 0; away <= 16; away++) for (let k = 0; k < (away ? 12 : 1); k++) {
      const a = (k * Math.PI) / 6, cx = mx + Math.sin(a) * away, cz = mz + Math.cos(a) * away;
      if (!open(cx, cz, HALF)) continue;
      let through = false; // never to the far side of a wall
      for (let d = 0.2; d < away && !through; d += 0.2) through = !open(mx + Math.sin(a) * d, mz + Math.cos(a) * d, 0.12);
      if (through) continue;
      for (let n = 0; n < 24; n++) {
        const yaw = along + Math.ceil(n / 2) * (n % 2 ? 1 : -1) * (Math.PI / 24), at = (d: number) => [cx + Math.sin(yaw) * d, cz + Math.cos(yaw) * d] as const;
        let room = true;
        for (let d = -LENGTH / 2; d <= LENGTH / 2 && room; d += LENGTH / 24) room = open(...at(d), HALF + 0.1);
        if (!room) continue;
        const [toX, toZ] = at(-LENGTH / 2);
        this.hop = { t: 0, x: x[0], z: z[0], yaws, toX, toZ, yaw };
        this.v = 0; this.helm.still();
        return;
      }
    }
  }
  private fly(dt: number): void {
    const h = this.hop!, t = (h.t = Math.min(1, h.t + dt / airtime(OVER))), k = t * t * (3 - 2 * t);
    this.lay(h.yaws.map((a) => a + turned(h.yaw - a) * k), 0, h.x + (h.toX - h.x) * k, h.z + (h.toZ - h.z) * k);
    this.ride.put(this.y.map((y, i) => this.ground.height(this.x[i], this.z[i], y) ?? y)); this.air = this.left = undefined;
    if (t === 1) this.hop = undefined;
  }

  private move(dt: number, c: Readonly<Controls>): void {
    const { y, helm } = this, was = helm.tail; let { v } = this;
    this.steer = clamp(c.turn, 1);
    const { x, z } = this, mx = middle(x), mz = middle(z), flying = this.ride.flying && !!this.left;
    if (flying) { helm.step(v, dt, { ...c, gas: 0, boost: false }, 0, this.weather); this.glide(dt); }
    else {
      if (this.air) { const p = this.pose(this.length / 2), on = this.air.vx * p.dx + this.air.vz * p.dz; this.v = v = Math.sign(v) * Math.min(Math.abs(v), Math.abs(on)); this.air = undefined; } // it goes on the way it points
      this.v = helm.step(v, dt, c, (y[0] - y[this.tail]) / this.length, this.weather);
      if (this.v) this.drive(((v + this.v) / 2 || this.v) * dt, dt, (helm.tail - was) * LOOSE.nose);
    }
    const nx = middle(this.x), nz = middle(this.z); if (!flying) this.left = { x: (nx - mx) / dt, z: (nz - mz) / dt, yaws: turns(x, z), dt };
    this.rise(Math.hypot(nx - mx, nz - mz), dt);
  }
  /** Up and down, over whatever is under it now. */
  private rise(ds: number, dt: number): void {
    if (!ds && this.ride.still) return;
    const { ground, x, z, ride, v } = this, l = this.pose(0), under = x.map((px, i) => ground.height(px, z[i], ride.y[i]) ?? (ride.flies[i] ? ground.floor?.(px, z[i], ride.y[i]) : undefined));
    const down = ride.step(under, ds, dt, ground.floor && ((i) => clears(ground, x[i], ride.y[i], z[i], l.dx * v, l.dz * v, ride.up[i])));
    for (const { joint: i, hard } of down) this.onLand({ x: x[i], y: ride.y[i], z: z[i], hard, back: this.joints[i] });
  }
  /** In the air it goes on as it left the ground, and turns as it did. A wall is there all the same. */
  private glide(dt: number): void {
    const { x, z, bogies: was, v } = this, yaws = turns(x, z), left = this.left!;
    const a = (this.air ??= { vx: left.x, vz: left.z, turns: yaws.map((yaw, i) => clamp(turned(yaw - left.yaws[i]) / left.dt, TURNS)) }), all = middle(a.turns), k = Math.exp(-dt * TOGETHER); a.turns = a.turns.map((r) => all + (r - all) * k);
    this.bogies = was.map((b) => ({ ...b })); this.lay(yaws.map((yaw, i) => yaw + a.turns[i] * dt), 0, x[0], z[0]);
    const ox = middle(x) + a.vx * dt - middle(this.x), oz = middle(z) + a.vz * dt - middle(this.z); for (const b of this.bogies) { b.x += ox; b.z += oz; } this.lie();
    if (this.way(v < 0 ? this.tail : 0) && !this.edges.some((e) => this.jammed(e, x, z))) return;
    const goes = this.breaks && this.smash(x, z, dt); this.bogies = was; this.x = x; this.z = z;
    if (goes !== undefined) { const part = goes / (Math.abs(v) || 1); a.vx *= part; a.vz *= part; this.v = v < 0 ? -goes : goes; return; }
    this.air = undefined; this.drive(v * dt, dt, 0); this.left = { ...left, x: (middle(this.x) - middle(x)) / dt, z: (middle(this.z) - middle(z)) / dt, yaws };
  }

  /** Moves the driven end, and lets the rest follow. If that would put any of it in a wall, it goes less wildly, or not at all. */
  private drive(ds: number, dt: number, swing: number): void {
    const was = this.bogies, { x, z, v, helm: { bend, tail } } = this, end = ds < 0 ? this.tail : 0; let asked = !this.breaks;
    for (const [turn, slip] of [[bend, tail], [bend, 0], [0, 0], [-bend, 0], [1 / this.tight, 0], [-1 / this.tight, 0]]) {
      this.bogies = was.map((b) => ({ ...b })); this.v = v;
      this.pull(ds, dt, turn, slip, slip && swing);
      const far = Math.max(...this.x.map((_, i) => Math.hypot(this.x[i] - x[i], this.z[i] - z[i]))), most = 0.03 + Math.abs(ds) * 2.5;
      if (far > most) this.ease(ds, most / far, x, z);
      if (this.way(end) && !this.edges.some((e) => this.jammed(e, x, z))) {
        return;
      }
      const left = asked ? undefined : this.smash(x, z, dt); asked = true;
      if (left !== undefined) { this.bogies = was; this.x = x; this.z = z; this.v = v < 0 ? -left : left; return; }
      this.helm.held(dt);
    }
    this.bogies = was; this.x = x; this.z = z;
    this.v = v * -0.25;
    this.bump(Math.abs(v));
  }
  /** Whatever of it is on its way into a wall may break that. */
  private smash(wasX: readonly number[], wasZ: readonly number[], dt: number): number | undefined {
    for (const e of this.edges) {
      if (!this.jammed(e, wasX, wasZ)) continue;
      const { i, next, f, r } = e, on = (a: readonly number[]) => a[i] + (a[next] - a[i]) * f, x = on(this.x), y = on(this.y), z = on(this.z), hit = this.ground.touch(x, z, r, y + 0.6, y + 3.2); if (!hit) continue;
      const left = this.breaks!({ x: x - hit.nx * (r - hit.depth), y, z: z - hit.nz * (r - hit.depth), nx: hit.nx, nz: hit.nz }, -((x - on(wasX)) * hit.nx + (z - on(wasZ)) * hit.nz) / dt);
      if (left !== undefined) return left;
    }
    return undefined;
  }
  /** A blow is heard once, unless a harder one follows. */
  private bump(hard: number): void {
    if (hard < 1 || (this.age - this.bumped < 0.4 && hard < this.hardest * 1.5)) return;
    this.bumped = this.age; this.hardest = hard; this.onBump(hard);
  }
  /** `slip` is how far askew the far end slides, and `swing` how much the driven end turns in with it. */
  private pull(ds: number, dt: number, bend: number, slip: number, swing: number): void {
    const way = ds < 0 ? -1 : 1, far = Math.abs(ds), k = way > 0 ? 0 : this.bogies.length - 1, lead = this.bogies[k], wide = Math.tan(slip * LOOSE.nose) * far;
    // The driven bogie is the one that turns into the bend. Wheels under the hinge only roll the way the section points, so the section turns about them, like a car about its rear wheels.
    const to = this.rolls ? this.arm(k, -way) * way : 0, roll = ds * Math.sqrt(Math.max(0, 1 - (bend * to) ** 2));
    lead.yaw += swing * way;
    lead.x += Math.sin(lead.yaw) * to; lead.z += Math.cos(lead.yaw) * to;
    lead.yaw -= bend * ds / 2;
    lead.x += Math.cos(lead.yaw) * wide - Math.sin(lead.yaw) * roll; lead.z -= Math.sin(lead.yaw) * wide + Math.cos(lead.yaw) * roll;
    lead.yaw -= bend * ds / 2;
    lead.x -= Math.sin(lead.yaw) * to; lead.z -= Math.cos(lead.yaw) * to;
    this.steerClear(lead, way, far, dt);
    this.follow(way, far, Math.tan(slip) * far);
    this.lie();
  }
  /** A small push from a wall can swing the far end of a section a long way. This does only a part of the turning, so that it takes a moment. */
  private ease(ds: number, part: number, wasX: readonly number[], wasZ: readonly number[]): void {
    const now = turns(this.x, this.z), end = ds < 0 ? this.tail : 0, rear = this.bogies.length - 1;
    const yaws = turns(wasX, wasZ).map((a, i) => a + turned(now[i] - a) * part), b = this.bogies[ds < 0 ? rear : 0], off = ds < 0 ? this.arm(rear, -1) : -this.arm(0, 1);
    const a = yaws[ds < 0 ? this.tail - 1 : 0];
    this.lay(yaws, end, b.x + Math.sin(a) * off, b.z + Math.cos(a) * off); // the driven end stays where it got to
  }
  /** Puts the stiff sections down one after the other from an end, 0 for the nose or the last for the tail, each in its own direction. */
  private lay(yaws: number[], end: number, x: number, z: number): void {
    const n = yaws.length, { joints: J } = this;
    if (end) for (let k = n - 2; k >= 0; k--) yaws[k] = lean(yaws[k + 1], yaws[k]); else for (let k = 1; k < n; k++) yaws[k] = lean(yaws[k - 1], yaws[k]);
    const steps = yaws.map((a, i) => { const l = (J[i + 1] - J[i]) * this.flat(i); return { x: Math.sin(a) * l, z: Math.cos(a) * l }; });
    if (end) for (const s of steps) { x -= s.x; z -= s.z; }
    yaws.forEach((yaw, i) => {
      const k = this.over[i];
      if (k >= 0) { const front = this.arm(k, 1); this.bogies[k] = { x: x + Math.sin(yaw) * front, z: z + Math.cos(yaw) * front, yaw }; }
      x += steps[i].x; z += steps[i].z;
    });
    this.lie();
  }
  /** Whether a hinge, an end or a side is getting into a wall or through it. It may lean on one a little, or it would wedge itself, and coming out is always allowed. */
  private jammed({ i, next, f, r, slack }: Edge, wasX: readonly number[], wasZ: readonly number[]): boolean {
    const y = this.y[i] + (this.y[next] - this.y[i]) * f;
    const ax = wasX[i] + (wasX[next] - wasX[i]) * f, az = wasZ[i] + (wasZ[next] - wasZ[i]) * f, dx = this.x[i] + (this.x[next] - this.x[i]) * f - ax, dz = this.z[i] + (this.z[next] - this.z[i]) * f - az;
    let before = Infinity;
    for (let k = 0, n = Math.ceil((Math.hypot(dx, dz) / r) * 4); k <= n; k++) {
      const now = this.ground.touch(ax + (n && (dx * k) / n), az + (n && (dz * k) / n), r, y + 0.6, y + 3.2)?.depth ?? 0;
      if (now > slack && now > before + 1e-6) return true;
      before = now;
    }
    return false;
  }

  /** How long a piece of the tram is seen from above, on a hill. */
  private flat(i: number): number { const l = this.joints[i + 1] - this.joints[i]; return Math.sqrt(Math.max(0.5, 1 - ((this.y[i] - this.y[i + 1]) / l) ** 2)); }
  /** From the middle of a bogie to its hinge, or its end: the front one, or the rear one. */
  private arm(k: number, way: number): number { const { axles, joints: J } = this, i = this.under[k]; return (way > 0 ? axles[k] - J[i] : J[i + 1] - axles[k]) * this.flat(i); }

  /** Pulls the sections along by their hinges, from the driven end on. `slip` is how far the last one slides sideways. */
  private follow(way: 1 | -1, ds: number, slip = 0): void {
    const { joints: J, under } = this, n = this.bogies.length;
    for (let i = way > 0 ? 1 : n - 2; i >= 0 && i < n; i += way) {
      // Between two that have wheels there may hang one that has none, or they share a hinge.
      const ahead = this.bogies[i - way], b = this.bogies[i], back = this.arm(i - way, -way) * way, near = this.arm(i, way) * way, hung = under[i] - way, l = this.over[hung] < 0 ? (J[hung + 1] - J[hung]) * this.flat(hung) * way : 0, middle = i > 0 && i < n - 1;
      const hx = ahead.x + Math.sin(ahead.yaw) * back, hz = ahead.z + Math.cos(ahead.yaw) * back;
      // The piece without wheels hangs between two hinges: it only needs to reach.
      let nx = b.x - Math.sin(b.yaw) * near, nz = b.z - Math.cos(b.yaw) * near;
      const push = ds && l && this.wall((hx + nx) / 2, (hz + nz) / 2, i, ds);
      if (push) { nx += push.nx * push.depth * 2; nz += push.nz * push.depth * 2; }
      const yaw = l ? lean(ahead.yaw, Math.atan2((nx - hx) * way, (nz - hz) * way)) : ahead.yaw;
      nx = hx + Math.sin(yaw) * l; nz = hz + Math.cos(yaw) * l;
      // And the wheels roll towards where that hinge now is, if they do not slide.
      const far = middle ? 0.35 : 1;
      let x = b.x + Math.cos(b.yaw) * slip * far, z = b.z - Math.sin(b.yaw) * slip * far;
      if (ds) for (const reach of [0, (this.arm(i, -way) - (middle ? 0 : NOSE)) * way, ...this.ribs[i]]) { // its wheels, its far end, and all along its sides
        const hit = this.wall(x + Math.sin(b.yaw) * reach, z + Math.cos(b.yaw) * reach, i, ds);
        if (hit) { x += hit.nx * hit.depth; z += hit.nz * hit.depth; }
      }
      b.yaw = lean(yaw, Math.atan2((x - nx) * way, (z - nz) * way));
      b.x = nx + Math.sin(b.yaw) * near; b.z = nz + Math.cos(b.yaw) * near;
    }
  }
  /** Where that puts the nose, the hinges and the tail. */
  private lie(): void {
    const x: number[] = [], z: number[] = [];
    this.bogies.forEach((b, k) => {
      const i = this.under[k], front = this.arm(k, 1), rear = -this.arm(k, -1);
      x[i] = b.x - Math.sin(b.yaw) * front; z[i] = b.z - Math.cos(b.yaw) * front;
      x[i + 1] = b.x - Math.sin(b.yaw) * rear; z[i + 1] = b.z - Math.cos(b.yaw) * rear;
    });
    this.x = x; this.z = z;
  }

  /** A wall beside one of the sections, and the way out: only little by little, or it would jump. */
  private wall(x: number, z: number, i: number, ds: number): Contact | undefined {
    const k = this.under[i], y = (this.y[k] + this.y[k + 1]) / 2, hit = this.ground.touch(x, z, HALF, y + 0.6, y + 3.2);
    return hit && { ...hit, depth: Math.min(hit.depth + 1e-3, 0.05 + ds * 1.5) };
  }
  /** Walls stop the driven end head on, and turn it along them otherwise. */
  private steerClear(b: Bogie, way: 1 | -1, ds: number, dt: number): void {
    const i = way > 0 ? 0 : this.bogies.length - 1, reach = this.arm(i, way) - NOSE;
    for (const at of [reach, reach, 0]) {
      const hx = -Math.sin(b.yaw) * way, hz = -Math.cos(b.yaw) * way, hit = this.wall(b.x + hx * at, b.z + hz * at, i, ds);
      if (!hit) continue;
      const into = -(hx * hit.nx + hz * hit.nz), left = into > 0 && at ? this.breaks?.({ x: b.x + hx * at - hit.nx * NOSE, y: this.y[this.under[i]], z: b.z + hz * at - hit.nz * NOSE, nx: hit.nx, nz: hit.nz }, Math.abs(this.v) * into) : undefined;
      if (left !== undefined) { this.v = left * way; continue; } // it gives way
      b.x += hit.nx * hit.depth; b.z += hit.nz * hit.depth;
      if (into <= 0 || !at) continue;
      const hard = Math.abs(this.v) * into;
      this.bump(hard);
      if (into > 0.985 && !this.steer) { this.v *= hard > 3 ? -0.3 : 0; return; } // straight on: it bounces off
      // Otherwise it swings along the wall and goes on, to the side with open air, or the one steered to if there is nothing in it.
      b.yaw += (into > 0.985 && this.steer ? -Math.sign(this.steer) * way : Math.sign(hz * hit.nx - hx * hit.nz)) * Math.min(Math.asin(Math.min(1, into)) * 0.5, dt * 1.6);
      this.v *= 1 - into * Math.min(0.08, ds * 0.12);
    }
    // The rest of its sides only slide along what they touch.
    for (const at of this.ribs[i]) { const hit = this.wall(b.x + Math.sin(b.yaw) * at, b.z + Math.cos(b.yaw) * at, i, ds); if (hit) { b.x += hit.nx * hit.depth; b.z += hit.nz * hit.depth; } }
  }
}
