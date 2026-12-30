import { fault } from './blackbox';

/** So many seconds of pictures that go wrong, one after the other, and something is done about it. */
const LONG = 1;
/** After so many seconds without a fault it is as if nothing had happened. */
const WELL = 5;

/**
 * Keeps the game going when something for a picture goes wrong. What is left of that part is skipped, and the next picture is tried. An
 * error that comes with every picture would still leave the player standing for ever, so after a while the `remedies` are used, one at a
 * time and the mildest first.
 */
export class CarryOn {
  /** Seconds of it lately, how many of the remedies have been used, and how long all has been well. */
  private bad = 0; private used = 0; private well = 0;
  private wrong = false;
  constructor(private readonly remedies: readonly (() => void)[], private readonly tell: (e: unknown) => void = fault) {}

  /** Does a part of what a picture needs, and says whether it went well. */
  part(does: () => void): boolean {
    try { does(); return true; } catch (e) { this.wrong = true; this.tell(e); return false; }
  }
  /** Does what the drive can go on without, such as the mirrors: nothing is done about it when that goes wrong. */
  spare(does: () => void): void { try { does(); } catch (e) { this.tell(e); } }
  /** After every picture, `dt` seconds after the last one. */
  done(dt: number): void {
    const { wrong } = this; this.wrong = false;
    if (!wrong) { this.bad = Math.max(0, this.bad - dt / 4); this.well += dt; if (this.well > WELL) this.used = 0; return; }
    this.well = 0; this.bad += dt;
    if (this.bad < LONG || this.used >= this.remedies.length) return;
    this.bad = 0; this.part(this.remedies[this.used++]); this.wrong = false;
  }
}

/** Stops short of drawing something that is nowhere: it would not come right by itself, and whatever is reckoned from it goes the same way. */
export function placed(what: string, ...at: number[]): void {
  if (!at.every(Number.isFinite)) throw new Error(`The ${what} is nowhere: ${at.join(', ')}`);
}
