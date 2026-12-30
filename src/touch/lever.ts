/**
 * The lever on a touch screen, as the thumb moves it. It works the tram's own controller, so it has the same steps: 5 of power, of which the first
 * holds the speed, the middle, 5 of brake, and at the very bottom the emergency brake. Places are counted upwards from the middle, in lengths of a step.
 * No page and no graphics here.
 */
export const TOP = 5, FULL = -5, END = -6;
/** From the middle to the first step either way, which is longer, so that the middle is easy to find; and from full brake to the very end. */
const FIRST = 1.5, GAP = 3;
/** How far it goes up, and down to full brake; and down to the end. */
export const UP = FIRST + TOP - 1, DOWN = UP + GAP;
/** How far beyond full brake the thumb goes before the lever does: it sticks there first. And how far back up before it leaves the end. */
const INTO = 2, OUT = 2;
/** The thumb goes this much further than half way before a step changes, so that it does not flicker between two. */
const PLAY = 0.15;

export const placeOf = (step: number): number => (step === END ? -DOWN : step === 0 ? 0 : Math.sign(step) * (FIRST + Math.abs(step) - 1));

/** The step for a place, when it stood at `was`. */
export function stepAt(place: number, was: number): number {
  if (place <= (was === END ? OUT - DOWN : -UP - INTO)) return END;
  let best = 0;
  for (let n = FULL; n <= TOP; n++) if (Math.abs(place - placeOf(n)) < Math.abs(place - placeOf(best))) best = n;
  return was !== END && Math.abs(place - placeOf(was)) - Math.abs(place - placeOf(best)) < 2 * PLAY ? was : best;
}

/** Slower than this it has hardly set off, m/s. */
export const CREEPING = 0.4;
/**
 * Where the lever goes when the thumb lets go. It stays, as a real one does, but never on power: that lasts as long as the push, and then it goes
 * back to the first step, which holds the speed there is. After a short tap the tram has hardly moved, and stands again.
 */
export const rests = (step: number, v: number): number => (step <= 0 ? step : v < CREEPING ? -1 : 1);

/** One thumb on the lever, from when it comes down until it leaves. */
export class Hold {
  private off: number;
  /** Where the thumb has the lever now. */
  place: number;
  /** `up`: pixels above the middle where it came down. On the handle, that is within `near` pixels, the lever does not jump; else it comes to the thumb. */
  constructor(up: number, public step: number, private readonly unit: number, near: number) {
    const from = up - placeOf(step) * unit;
    this.off = Math.abs(from) <= near ? from : 0;
    this.place = placeOf(step);
    if (!this.off) this.move(up);
  }
  /** The thumb is there now. Gives the step. Past an end it takes the lever along again as soon as it turns back. */
  move(up: number): number {
    const place = (up - this.off) / this.unit;
    this.place = Math.max(-DOWN, Math.min(UP, place));
    this.off += (place - this.place) * this.unit;
    return (this.step = stepAt(this.place, this.step));
  }
  /** Where the handle is drawn: under the thumb, but stuck at full brake until it goes to the end. */
  get handle(): number { return this.step === END ? -DOWN : Math.max(-UP, this.place); }
}
