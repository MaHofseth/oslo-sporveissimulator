/** What the player needs a button for just now, on a touch screen. No page here. */
export type Need = 'open' | 'close' | 'ends' | 'seat';

export interface Moment {
  /** Metres a second. */ v: number;
  doorsOpen: boolean;
  /** How far open they are, 0 to 1. */ doors: number;
  /** It stands where opening the doors serves a stop, or where they were open last. */ stop: boolean;
  /** Metres of track left in front, if it ends there. */ end?: number;
  /** Seconds it has stood. */ stood: number;
}
/** Closer than this to the end of the track there is no way on. */
const ENDS = 25;
/** Nobody gets up at every red light, s. */
const WAITS = 2.5;

export function need({ v, doorsOpen, stop, end, stood }: Moment): Need | undefined {
  if (doorsOpen) return 'close';
  if (v > 0) return undefined;
  return stop ? 'open' : end !== undefined && end < ENDS ? 'ends' : stood > WAITS ? 'seat' : undefined;
}

/** A button that has just changed its meaning is not pressed by a tap that was meant for the old one, ms. */
export const SETTLES = 450;
