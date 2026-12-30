/**
 * The few seconds before a drive on a line: the tram comes in to the stop it starts from, and the player takes over once it stands there.
 * It only rolls along its track: the clock of the trip, the signals and the score wait until then. No graphics here.
 */
import type { Service } from './service';
import { SHUNTING } from './tram';

/** How fast it comes in where the limit allows it, m/s, and how it brakes, m/s2. */
const TOP = 6, BRAKE = 2;
/** Seconds: the least it is on its way, and how long it is seen standing before the player is in the cab. */
const ROLLS = 3, STANDS = 0.4;
/** No tram comes from further off than this, metres. */
const REACH = 30;

export class Arrival {
  done = false;
  private t = 0;
  private readonly stop: number;
  /** 1 when it comes along its own way. At the buffers there is no track behind it, so there it comes in from the line, -1, as trains do before they turn. */
  private readonly way: 1 | -1;
  private readonly v: number;
  /** Seconds before it brakes, and how many metres off it begins. */
  private readonly cruise: number;
  private readonly far: number;

  /** `oneWay`: it has a cab at one end only, so where it cannot come forwards it is backed in. */
  constructor(private readonly service: Service, oneWay = false) {
    const { tram, path } = service, { length } = tram.type, stop = this.stop = tram.s;
    const coming = (limit: number) => { const v = Math.min(TOP, limit / 3.6), cruise = Math.max(0, ROLLS - v / BRAKE); return { v, cruise, far: v * cruise + (v * v) / (2 * BRAKE) }; };
    const own = coming(path.limitOver(stop - length - REACH, stop)), fits = !path.blunt || stop - length - own.far >= path.begin;
    this.way = fits ? 1 : -1;
    const limit = path.limitOver(stop - length, stop + REACH);
    ({ v: this.v, cruise: this.cruise, far: this.far } = fits ? own : coming(oneWay ? Math.min(limit, SHUNTING * 3.6) : limit));
    // The cab at its other end is the first to come, so the tram is seen the other way round until it stands.
    if (!fits && !oneWay) path.elsewhere = (s) => {
      const turned = path.elsewhere; path.elsewhere = undefined;
      const p = path.ride(2 * tram.s - length - s); path.elsewhere = turned;
      return { ...p, dx: -p.dx, dz: -p.dz };
    };
    this.place();
  }

  step(dt: number): void {
    if (this.done) return;
    this.t += dt;
    this.service.ring();
    if (this.t < this.cruise + this.v / BRAKE + STANDS) return this.place();
    this.done = true;
    this.service.path.elsewhere = undefined;
    this.service.tram.park(this.stop);
  }
  /** It stands there at once, as if it had come all the way. */
  skip(): void { this.t = Infinity; this.step(0); }

  private place(): void {
    const { tram } = this.service, braking = this.t - this.cruise, v = Math.max(0, this.v - BRAKE * Math.max(0, braking));
    tram.s = this.stop - this.way * (braking > 0 ? (v * v) / (2 * BRAKE) : this.far - this.v * this.t);
    tram.v = v;
    tram.a = tram.effort = braking > 0 && v > 0 ? -BRAKE : 0; // for the sound
    tram.setNotch(v === 0 ? -5 : braking > 0 ? -4 : 0); // for the brake lights
  }
}
