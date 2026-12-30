/**
 * The motors of the SL95 as they are heard on board, measured in a film taken by a passenger (three starts, two stops). Everything goes by
 * one tone that climbs evenly with the speed. How fast the tram went is not told, so that this is 150 Hz for each m/s is judged from how
 * quickly it gets away, good to a tenth or so. Above it sing the inverters, which change step as a car changes gear: first a tone locked
 * to the motors that rises quickly, then for about a second one held at 2000 Hz, and from there tones that climb to about 2070 Hz, drop
 * and climb again, with fewer pulses to a turn each time. All that but the first has a tone on either side, a sixth of the main one away.
 */
import type { Tone } from '../voice';

/** The main tone for each m/s, and where the inverters change step, by the main tone: pulling away and braking. */
const MAIN = 150, HELD = 2000, FULL = 2070, PULSE = 0.52, FROM = { pull: 385, brake: 450 }, FREE = 560;
const part = (x: number, from: number, to: number): number => Math.max(0, Math.min(1, (x - from) / (to - from)));

/** What its floor adds to the rolling, in the same film: a deep rumble, and a soft rush over it. */
export const UNDER = [{ hz: 140, q: 3, level: 1 }, { hz: 800, q: 0.7, level: 0.07 }] as const;

/** Its converters, which hum whether it stands or goes. */
export const HUM: readonly Tone[] = [[275, 0.008], [695, 0.0055], [1187, 0.0018]];

/** What the inverters sing at a main tone: the middle of it, how far away the tones beside it are, and which step it is: 0 at first, 1 held, then 2 and up. */
export function inverters(main: number, braking = false): { pitch: number; aside: number; step: number } {
  const from = braking ? FROM.brake : FROM.pull, aside = main / 6;
  // The last of the first step goes up to the held tone in one sweep.
  if (main < from) { const locked = (braking ? 3.2 : 4.1) * main, sweep = part(main, from - 50, from); return { pitch: locked + (HELD - locked) * sweep * sweep, aside, step: 0 }; }
  if (main < FREE) return { pitch: HELD, aside, step: 1 };
  const pulses = Math.max(1, Math.min(6, Math.floor(FULL / (PULSE * main))));
  return { pitch: PULSE * pulses * main, aside, step: 8 - pulses };
}

/** All its tones at a speed. `live` is how much current there is, 0 to 1. */
export function tonesOf(v: number, live: number, braking: boolean): readonly Tone[] {
  const main = MAIN * v, { pitch, aside, step } = inverters(main, braking), first = step === 0, on = live * part(main, 60, 150), turning = part(v, 0.3, 2);
  // Pulling away it is the loudest thing on board; past about 9 km/h it sinks into the rolling, and the one at half its pitch comes up.
  const strong = 1 - 0.86 * part(main, 300, 430), sing = first ? 0.0055 : step === 1 ? 0.0036 : 0.0033;
  return [
    [main, on * 0.0455 * strong + turning * 0.004], [main / 2, turning * (0.003 + 0.009 * live * part(main, 380, 560))],
    [(main < 255 ? 2 : 1.5) * main, first ? on * 0.009 : 0],
    [pitch, on * sing], [first ? pitch * 0.68 : pitch - aside, on * sing * (first ? 0.8 : 0.6)], [pitch + aside, first ? 0 : on * sing * 0.6],
    // The gears.
    [38 * v, 0.014 * turning],
  ];
}
