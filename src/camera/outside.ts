/**
 * How far off the outside camera goes round a tram, as a share of the distance set with the mouse wheel. It goes round the middle, so a
 * train of six cars (109 m) needs well over twice the distance of one unit of three to have both its ends in the picture.
 */
export const farther = (length: number): number => 1 + Math.max(0, length - 55) / 40;

/** The lowest angle of the outside camera round a tram or a train, some 9 degrees down at any zoom. */
export const LOWEST = 0.16;

/** In a tunnel the camera behind the van, a bicycle or somebody on foot is no farther off than this, metres; so many seconds it takes to come in, waits after the tunnel, as there may be another one, and takes to go out again. */
const SNUG = 9, IN = 2.5, WAIT = 3, OUT = 4;
/** The one reason for which the distance changes by itself: once in and once out, and not at all where it would be by less than a tenth. */
export class Narrow {
  private k = 0; private out = 0; private fresh = true;
  rest(): void { this.fresh = true; }
  view(dt: number, under: boolean, dist: number): number {
    if (this.fresh) { this.fresh = false; this.k = under ? 1 : 0; this.out = WAIT; }
    if (under) { this.out = 0; this.k = Math.min(1, this.k + dt / IN); } else { this.out += dt; if (this.out > WAIT) this.k = Math.max(0, this.k - dt / OUT); }
    return SNUG > dist * 0.9 ? dist : dist + (SNUG - dist) * this.k * this.k * (3 - 2 * this.k);
  }
}

/** A value that is followed as on a spring that does not swing, so that where it jumps there is neither a step nor a jerk. */
class Eased {
  private at = 0; private v = 0; private was = 0;
  set(x: number): number { this.v = 0; return (this.at = this.was = x); }
  /** `quick` is how stiff the spring is, per second. It keeps up with something that moves on, and only a change of its speed is eased. */
  to(x: number, dt: number, quick: number): number {
    if (dt <= 0) return this.at;
    const pace = (x - this.was) / dt, off = this.at - this.was, v = this.v - pace, k = (v + quick * off) * dt, e = Math.exp(-quick * dt);
    this.was = x; this.v = pace + (v - quick * k) * e; return (this.at = x + (off + k) * e);
  }
}
/** Off the rails a tram pitches and comes down hard, one bogie after the other. This is how high it is for the outside camera, which sees every jerk of it from far off. */
export class Steady {
  private readonly height = new Eased(); private on = false; private y = 0;
  /** `away` is how far it has gone over to the view off the rails, 0 to 1: on the rails it is as it is. */
  view(dt: number, away: number, y: number): number {
    const fresh = !this.on || Math.abs(y - this.y) > 3; this.on = away > 0; this.y = y;
    if (fresh || !this.on) { this.height.set(y); return y; }
    return y + (this.height.to(y, dt, 6) - y) * away;
  }
}
