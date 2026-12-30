/**
 * How far off the outside camera goes round a tram, as a share of the distance set with the mouse wheel. It goes round the middle, so a
 * train of six cars (109 m) needs well over twice the distance of one unit of three to have both its ends in the picture.
 */
export const farther = (length: number): number => 1 + Math.max(0, length - 55) / 40;

/** The steepest slope that counts for it. */
const STEEP = 0.08;
/** The lowest angle of the outside camera round a tram or a train, some 9 degrees down at any zoom, where the ground rises by `slope` from it to the camera. */
export const lowest = (slope = 0): number => Math.asin(Math.sin(0.16) + Math.max(-STEEP, Math.min(STEEP, slope)));
/** The angle off the rails: higher, clear of the houses, unless the player has turned the camera down (below 0.3, where it starts). `low` is the lowest it goes. */
export const lifted = (pitch: number, low: number): number => (pitch < 0.3 ? low + ((pitch - low) * (0.55 - low)) / (0.3 - low) : Math.max(0.55, pitch));

/** A value that is followed as on a spring that does not swing, so that where it jumps there is neither a step nor a jerk. */
class Eased {
  private at = 0; private v = 0; private was = 0;
  set(x: number): number { this.v = 0; return (this.at = this.was = x); }
  /** `quick` is how stiff the spring is, per second. With `along` it keeps up with something that moves on, and only a change of its speed is eased. */
  to(x: number, dt: number, quick: number, along: boolean): number {
    if (dt <= 0) return this.at;
    const pace = along ? (x - this.was) / dt : 0, off = this.at - (along ? this.was : x), v = this.v - pace, k = (v + quick * off) * dt, e = Math.exp(-quick * dt);
    this.was = x; this.v = pace + (v - quick * k) * e; return (this.at = x + (off + k) * e);
  }
}
/** Off the rails a tram pitches and comes down hard, one bogie after the other. This is how high it is and how steeply it stands for the outside camera, which sees every jerk of it from far off. */
export class Steady {
  private readonly height = new Eased(); private readonly slope = new Eased(); private on = false; private y = 0;
  /** `away` is how far it has gone over to the view off the rails, 0 to 1: on the rails both are as they are. */
  view(dt: number, away: number, y: number, slope: number): { y: number; slope: number } {
    if (away > 0) slope = Math.max(-STEEP, Math.min(STEEP, slope)); // before it is eased, or it would stop dead there
    const fresh = !this.on || Math.abs(y - this.y) > 3; this.on = away > 0; this.y = y;
    if (fresh || !this.on) { this.height.set(y); this.slope.set(slope); return { y, slope }; }
    return { y: y + (this.height.to(y, dt, 6, true) - y) * away, slope: slope + (this.slope.to(slope, dt, 3, false) - slope) * away };
  }
}
