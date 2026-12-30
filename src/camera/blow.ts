/** What the player feels of a blow: one nod forward and back, as from a spring, and then the view is exactly where it was. */
const QUICK = 15, SOFT = 0.5, PEAK = 0.5466, FAR = 1.3; // how fast it swings, how soon it dies away, how far a push of 1 gets with these two, and how far it ever goes
export class Blow {
  /** How far forward, about 1 at the most after a blow of 1, and a little below 0 on the way back. */
  at = 0;
  private v = 0;
  /** `hard` from 0 to 1. The harder of two at once is the one that is felt. */
  hit(hard: number): void { this.v = Math.max(this.v, (hard * QUICK) / PEAK); }
  stop(): void { this.at = this.v = 0; }
  step(dt: number): void {
    if (!this.at && !this.v) return;
    for (let left = dt; left > 1e-6; left -= 1 / 240) {
      const t = Math.min(1 / 240, left);
      this.v -= (QUICK * QUICK * this.at + 2 * SOFT * QUICK * this.v) * t;
      this.at += this.v * t;
      if (this.at > FAR) { this.at = FAR; this.v = 0; } // a whole row of cars, one after another
    }
    if (Math.abs(this.at) < 0.002 && Math.abs(this.v) < 0.05) this.stop();
  }
}
