/**
 * What is the matter with a tram, for the fault lamps in the cabs. Only what the game itself knows: which lamp that lights, and what it
 * is called, is up to each desk. No graphics here.
 */
import type { Tram } from './tram';

export interface Faults {
  /** No current: the arm is not up at the wire, or on its way. */
  readonly noWire: boolean;
  /** The main breakers are open, so the motors get nothing though the arm is up. */
  readonly breakers: boolean;
  /** It is off its rails now. */
  readonly derailed: boolean;
  /** It has been off its rails, and nobody has started it anew since: the breakers taken out and in again, or the tram put back. */
  readonly shaken: boolean;
  /** The red mushroom is down, and the far end of the controller is in use. */
  readonly emergency: boolean; readonly fullBrake: boolean;
  /** The wheels slip, sand is running, and a door is not shut. */
  readonly slipping: boolean; readonly sanding: boolean; readonly doorsOpen: boolean;
  /** It is asked to go while a door is open, and will not. */
  readonly startBlocked: boolean;
  /** It goes faster than it is made for, and the motors have let go. The limit of the line is another matter (`Shown.limit`). */
  readonly tooFast: boolean;
}

export function faultsOf(t: Tram): Faults {
  const doorsOpen = t.doorsOpen || t.doors > 0;
  return {
    noWire: !t.wired, breakers: t.cut, derailed: t.derailed, shaken: t.shaken, emergency: t.emergency, fullBrake: t.farebrems,
    slipping: t.slipping, sanding: t.sanding, doorsOpen, startBlocked: doorsOpen && !t.wild && t.notch > 0, tooFast: t.overspeed,
  };
}
/** Something is wrong that the driver must see to. Not what comes and goes as one drives: slipping, sanding, open doors and the speed. */
export const amiss = (f: Faults): boolean => f.noWire || f.breakers || f.derailed || f.shaken || f.emergency || f.fullBrake;
