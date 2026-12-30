/**
 * The cabs of the other tram that is nearest to the player on foot: a real desk in each instead of the plain shell, for whoever walks up to it.
 * It is that of the cab at the other end of one's own tram (farcab.ts): the shapes of a desk that lies ready (desks.ts), with stills on its
 * screens. One tram at a time has it, and it is put there in small steps, one in a picture. A tram the player may board has a desk of its own.
 */
import { deskSoon } from './desks';
import { FarCab } from './farcab';
import type { Controls } from './kinds';
import type { Tram } from '../sim/tram';
import type { Vehicle } from '../vehicle';

/** Metres from the nearest end of a tram: from where its desk is made, is put in, and is taken away again; and how much nearer another one must be to get it. */
const MAKES = 90, SHOWS = 40, LEAVES = 50, NEARER = 5;
/** Milliseconds of a picture that go to making one. */
const PIECE = 2;

export interface Next { vehicle: Vehicle; tram: Tram; limit: number }

export class NextCab {
  private at?: Vehicle;
  private twins?: { of: Controls; cabs: FarCab[] };
  /** The tram whose cabs have it. */
  get shown(): Vehicle | undefined { return this.at; }

  /** Before every picture. `who` is the player, if they are on foot outside. */
  update(who: { x: number; z: number } | undefined, trams: Iterable<Next>): void {
    let next: Next | undefined, least = MAKES, still = false;
    if (who) for (const t of trams) {
      if (t.vehicle.fitted) continue;
      const { lie } = t.vehicle, away = Math.min(...[lie[0], lie[lie.length - 1]].map((p) => Math.hypot(p.x - who.x, p.z - who.z))), mine = t.vehicle === this.at; if (mine) still = away < LEAVES;
      if (away - (mine ? NEARER : 0) < least) { least = away - (mine ? NEARER : 0); next = t; }
    }
    if (this.at && (!still || next?.vehicle !== this.at)) this.leave();
    if (!next) return;
    if (this.at) { for (const c of this.twins!.cabs) c.show(true); return; }
    const { vehicle, tram, limit } = next, desk = deskSoon(vehicle.kind, PIECE); if (!desk || least > SHOWS) return;
    if (this.twins?.of !== desk) {
      this.twins?.cabs.forEach((c) => c.dispose());
      const { plan } = vehicle.kind; this.twins = { of: desk, cabs: [true, ...(plan.oneWay ? [] : [false])].map((front) => new FarCab(desk, plan, front)) }; return;
    }
    vehicle.paint(desk, tram, limit); vehicle.lend(this.twins.cabs); this.at = vehicle;
    for (const c of this.twins.cabs) { c.take(); c.show(true); }
  }
  private leave(): void { for (const { group } of this.twins?.cabs ?? []) group.removeFromParent(); this.at = undefined; }
}
