/**
 * How a tram or a train off its rails goes up and down. Each of its joints (the nose, the hinges and the tail) has its own height and its own speed upwards.
 * The ground carries it on springs, and only ever pushes: over a crest or off a ramp it leaves the ground with the speed it has upwards, and from there on it
 * falls freely. A stiff section in the air does just that with both its ends, so its nose dips no faster than something as heavy can. No graphics here.
 */
import type { Ground } from './physics';

export const RIDE = {
  g: 9.81,
  /** The springs under it: how quick they are, per second, how soon that dies out, how far they give, metres, and how much of a landing comes back up once they are all the way in. */
  quick: 14, damp: 0.6, squash: 0.14, back: 0.12,
  /** Metres of road that count for how steeply it goes up or down there: a kerb is no ramp. */ run: 2.5,
  /** Most that one section is askew to the next, up or down, as a slope, and how fast that takes the others along, m/s: over a step in a rock it gives more. */ bend: 0.3, pulls: 5,
  /** Metres: the ground this far below is over an edge (as FALL.drop). It flies on over one if it goes at least so fast, m/s, and comes down no harder than `lands`. */ drop: 1.5, flies: 8, lands: 9,
  /** Seconds in the air before coming down is a landing, and slower than this, m/s, it creeps down a step. */ air: 0.12, creeps: 4,
};
/** Its wheels are off the ground from this high over where it rests on its springs. */
const LIFT = RIDE.g / RIDE.quick ** 2;
/** A joint has come down: which one, and how hard, m/s. */
export interface Landing { joint: number; hard: number }

/** Seconds that something flies which goes `high` metres up and comes down as low as it started, and how high it is, 0 to 1, `t` of the way (0 to 1). */
export const airtime = (high: number): number => Math.sqrt((8 * high) / RIDE.g);
export const arc = (t: number): number => 4 * t * (1 - t);

/** How hard something comes down that is so much slower upwards than the ground under it: straight at the ground, which may slope. */
const square = (fast: number, slope: number): number => Math.max(0, fast) / Math.hypot(1, slope);
/**
 * Whether what goes over an edge there will come down on its wheels: fast enough not to tip over it, on dry ground, and not too hard. (vx, vz) is how it goes, `up` how fast it rises.
 */
export function clears(ground: Ground, x: number, y: number, z: number, vx: number, vz: number, up: number): boolean {
  const v = Math.hypot(vx, vz); if (v < RIDE.flies || !ground.floor) return false;
  let was: { h: number; low: number } | undefined;
  for (let t = 0; t < 3; t += 0.04) {
    const px = x + vx * t, pz = z + vz * t, h = y + up * t - (RIDE.g * t * t) / 2, low = ground.floor(px, pz, h + 0.3); if (low === undefined) return false;
    if (h <= low) {
      const wet = ground.water?.(px, pz), slope = was ? Math.max(-0.7, Math.min(0.7, (low - was.low) / (v * 0.04))) : 0, late = was ? (0.04 * (low - h)) / (low - h + was.h - was.low) : 0; // it was there a little before this step
      return (wet === undefined || low > wet - 0.4) && square(slope * v - (up - RIDE.g * (t - late)), slope) <= RIDE.lands;
    }
    was = { h, low };
  }
  return false;
}

export class Ride {
  /** At each joint: how high it is, and how fast it goes up, m/s. */
  y: number[]; up: number[];
  /** In the air, at each joint, and for how long. */
  readonly flies: boolean[]; private readonly since: number[];
  /** The ground that carries it, and what that was over the last metres. */
  private ground: number[]; private readonly past: { far: number; h: number }[][]; private far = 0;
  /** Over an edge: whether it flies on from there. Asked once for each time. */
  private readonly over: (boolean | undefined)[];

  constructor(y: readonly number[], private readonly joints: readonly number[]) {
    this.y = [...y]; this.ground = [...y]; this.up = y.map(() => 0); this.flies = y.map(() => false); this.since = y.map(() => 0); this.past = y.map((h) => [{ far: 0, h }]); this.over = y.map(() => undefined);
  }
  /** All of it is in the air. */
  get flying(): boolean { return this.flies.every(Boolean); }
  /** It rests on its springs. */
  get still(): boolean { return this.y.every((h, i) => !this.flies[i] && Math.abs(h - this.ground[i]) < 0.002 && Math.abs(this.up[i]) < 0.01); }
  /** Put down at rest. */
  put(y: readonly number[]): void { y.forEach((h, i) => { this.y[i] = this.ground[i] = h; this.up[i] = 0; this.flies[i] = false; this.since[i] = 0; this.past[i] = [{ far: this.far, h }]; this.over[i] = undefined; }); }
  /** How high it is and how fast it rises so many metres behind the nose. */
  at(back: number, of = this.y): number { const { joints: J } = this; let i = 0; while (i < J.length - 2 && back > J[i + 1]) i++; return of[i] + ((of[i + 1] - of[i]) * (back - J[i])) / (J[i + 1] - J[i]); }

  /** `under` is the height of the ground under each joint, if there is any, `ds` how far it has gone, and `jumps` whether a joint flies on over an edge. Tells what has come down. */
  step(under: readonly (number | undefined)[], ds: number, dt: number, jumps?: (joint: number) => boolean): Landing[] {
    const { y, up, ground, flies } = this, v = ds / dt, landed: Landing[] = [], { quick: w, damp } = RIDE; this.far += ds;
    for (let i = 0; i < y.length; i++) {
      const h = under[i] ?? (flies[i] ? -Infinity : ground[i]), deep = !!jumps && y[i] - h > RIDE.drop;
      if (!deep) this.over[i] = undefined;
      if (flies[i]) { if (!(Math.abs(h - ground[i]) < 0.05 + ds * 0.8)) this.past[i] = h > -Infinity ? [{ far: this.far, h }] : [{ far: this.far, h: y[i] }]; ground[i] = h; } // what is under it begins anew at a step or an edge
      // Over an edge it is held up by the wheels that still stand there, unless it goes fast enough to fly.
      else if (!deep || (this.over[i] ??= jumps!(i))) ground[i] += Math.max(-(0.02 + ds * 0.5), Math.min(0.02 + ds * 0.5, h - ground[i]));
      // How steep it is there, over the last metres.
      const past = this.past[i], last = past[past.length - 1]; if (this.far - last.far >= 0.25 && ground[i] > -Infinity) past.push({ far: this.far, h: ground[i] }); while (past.length > 2 && this.far - past[1].far >= RIDE.run) past.shift();
      const from = past[0], rise = v > 0.05 && this.far - from.far > 0.2 && ground[i] > -Infinity ? ((ground[i] - from.h) / Math.max(1, this.far - from.far)) * v : 0;
      const off = y[i] + rise * dt - ground[i], was = up[i]; // the ground has moved on already
      if (off >= LIFT) { up[i] -= RIDE.g * dt; if (!flies[i] && off > LIFT + 0.01 && v > RIDE.creeps) { flies[i] = true; this.since[i] = 0; } }
      else { const q = up[i] - rise; up[i] += Math.max(-RIDE.g * dt, (q - w * w * off * dt) / (1 + 2 * damp * w * dt + w * w * dt * dt) - q); }
      y[i] += up[i] * dt; if (flies[i]) this.since[i] += dt;
      const now = y[i] - ground[i];
      if (flies[i] && now < LIFT) {
        if (this.since[i] > RIDE.air) landed.push({ joint: i, hard: square(rise - was, v > 0.05 ? rise / v : 0) });
        flies[i] = false;
      }
      if (now < -RIDE.squash) { y[i] = ground[i] - RIDE.squash; if (up[i] < rise) up[i] = rise + (rise - up[i]) * RIDE.back; }
    }
    if (flies.some(Boolean)) this.hold(dt);
    return landed;
  }
  /** The hinges bend only so far up and down. What stands on the ground stays where it is. */
  private hold(dt: number): void {
    const { y, up, flies, joints: J } = this, most = RIDE.pulls * dt, from = [...y];
    for (let round = 0; round < 3; round++) for (let i = 1; i < y.length - 1; i++) {
      const a = 1 / (J[i] - J[i - 1]), b = 1 / (J[i + 1] - J[i]), k = [a, -(a + b), b], bent = (of: readonly number[]): number => of[i - 1] * k[0] + of[i] * k[1] + of[i + 1] * k[2], now = bent(y), much = Math.abs(now) - RIDE.bend; if (much <= 0) continue;
      const free = [0, 1, 2].map((n) => +flies[i - 1 + n]), sum = k.reduce((s, c, n) => s + c * c * free[n], 0); if (!sum) continue;
      // It only takes the others along: none of the three goes faster for it than the fastest of them did.
      const by = (Math.sign(now) * much) / sum, rate = bent(up), ease = rate * now > 0 ? rate / sum : 0, had = [up[i - 1], up[i], up[i + 1]], least = Math.min(...had), top = Math.max(...had);
      k.forEach((c, n) => { const j = i - 1 + n; if (free[n]) { y[j] = Math.max(from[j] - most, Math.min(from[j] + most, y[j] - c * by)); up[i - 1 + n] = Math.max(least, Math.min(top, up[i - 1 + n] - c * ease)); } });
    }
  }
}
