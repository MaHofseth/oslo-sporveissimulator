/**
 * On foot into somebody else's tram: one stops for a wave (sim/hail.ts), the player gets on through its open door, and may take the driver's seat.
 * From the moment they get on, that tram is the one that is out: its service, its model and its inside change places with the player's own, which stands
 * among the fleet's as it was left. So whatever works in one's own tram works in there, and nothing is put anywhere or made twice. Getting off again,
 * everything goes back; in the seat, the tram is theirs, and the other one goes on by itself.
 */
import type { Livery } from '../livery';
import type { Traffic } from '../sim/autopilot';
import { isMX } from '../sim/drives';
import { stays } from '../sim/hail';
import type { Fleet, Runner } from '../sim/fleet';
import { STOP_MARGIN, type Service } from '../sim/service';
import type { Vehicle } from '../vehicle';
import type { Kind } from '../vehicle/kinds';
import type { Trams } from '../world/trams';
import { Aboard } from './aboard';
import type { Company } from './company';
import type { Walker } from './walker';

/** Which tram is out, and whether it is driven or, by a fagleder, looked after. */
export interface Out { service: Service; vehicle: Vehicle; saloon: Aboard; worn: Livery; driving: boolean; company?: Company }
export interface LiftHost {
  readonly fleet: Fleet; readonly trams: Trams;
  out(): Out;
  /** That one is out from here on. */ put(o: Out): void;
}
/** Everyday paint, as all of the fleet's have. */
const PLAIN: Record<Kind, Livery> = { sl18: 'standard', sl95: 'sl95', sl79: 'sl79', mx3000: 'mx3000' };
/** Metres: from how near one gets on, and from how far behind the nose one is taken to be on the way to the cab. */
const NEAR = 3, FRONT = 7;
/** Its doors are open far enough. */
const AJAR = 0.7;

/** Its doors are open where people get on and off, and not somewhere on its way. */
const atStop = (s: Service): boolean => !!s.current && Math.abs(s.toStop) <= STOP_MARGIN;
/** It has come to the end of its trip, which may be before that of the line. */
const ended = ({ service: s, trip, skip = 0 }: Runner): boolean => s.finished || (s.mode.kind === 'line' && s.tram.doorsOpen && s.next + skip - trip.from >= trip.at.length - 1);

export class Lift {
  /** The one that stops for the player, its inside, and what is still to be made of it, one thing in a picture. */
  private called?: { runner: Runner; saloon: Aboard; todo: ((v: Vehicle) => void)[] };
  /** The one they are on, and what they had. */
  private guest?: { runner: Runner; mine: Runner; own: Out };
  constructor(private readonly host: LiftHost) {}

  /** The player is on board a tram that somebody else drives. */
  get on(): boolean { return !!this.guest; }

  /** They came out of the van, which waits for them. */
  get fromVan(): boolean { return !!this.guest?.own.driving; }

  /** The player has waved, and these drivers have seen it: the nearest who can stops. */
  wave(seen: readonly Runner[], who: Walker): void {
    const { fleet, trams } = this.host;
    for (const runner of seen) {
      const plan = trams.drawn(runner)?.kind.plan; if (!plan || !fleet.hail(runner, who, plan.doors)) continue;
      if (this.called?.runner !== runner) { this.forget(); this.called = { runner, saloon: new Aboard(plan), todo: [(v) => v.fitOut(), (v) => v.furnish(true)] }; }
      return;
    }
  }
  private forget(): void { if (this.called && !this.guest) this.host.trams.drawn(this.called.runner)?.furnish(false); this.called = undefined; }

  /** Every picture: the cab and the finer inside are made while it comes, and it is known where its doors are. */
  look(): void {
    const { called, host: { fleet, trams } } = this; if (!called || this.guest) return;
    const { runner, saloon, todo } = called, { tram, path } = runner.service, v = trams.drawn(runner);
    if (!v || !fleet.runners.includes(runner) || (!runner.hail && !tram.doorsOpen)) return this.forget();
    todo.shift()?.(v);
    saloon.stand((back) => path.pose(tram.s - back), v.side, tram.v === 0 && tram.doorsOpen ? tram.doors : 0);
  }
  /** What E does beside its open doors, if they are nearer than `than` metres. */
  offer(w: Walker, than = Infinity): { key: string; label: string; use(): void } | undefined {
    const { called } = this; if (!called || this.guest) return undefined;
    const { saloon } = called; if (saloon.gap < AJAR || !saloon.close(w, NEAR)) return undefined;
    const door = saloon.door(w); if (door.away > than || door.side !== saloon.side) return undefined;
    return { key: 'lift', label: `Get in the ${isMX(called.runner.service.tram.type) ? 'metro' : 'tram'}`, use: () => { this.board(); saloon.climb(w, door); } };
  }
  /** Whether a place is in it. */
  covers(x: number, y: number, z: number): boolean { return !this.guest && !!this.called?.saloon.covers(x, y, z); }
  /** One step on foot outside: true if that has taken them in at one of its doors. */
  enter(w: Walker, dt: number): boolean {
    const { called } = this; if (!called || this.guest || w.tram?.inside || !called.saloon.step(w, w.pace.x * dt, w.pace.z * dt)) return false;
    this.board(); return true;
  }

  private board(): void {
    const { host, called } = this, { fleet, trams } = host, { runner, saloon } = called!, own = host.out(), mine = fleet.runner(own.service, own.vehicle.doorSide < 0 ? -1 : 1);
    const vehicle = trams.trade(own.vehicle, mine, runner); // while that is still the fleet's
    fleet.trade(mine, runner);
    vehicle.riders.wake(runner.service); runner.service.timetable = fleet.times(runner);
    if (runner.hail) { runner.hail.aboard = true; runner.hail.waited = runner.hail.all = 0; }
    this.guest = { runner, mine, own }; this.called = undefined;
    host.put({ service: runner.service, vehicle, saloon, worn: PLAIN[vehicle.kind.kind], driving: false });
    if (own.driving) fleet.release(mine); // the one a fagleder looks after drives itself
  }
  /** Off again: the tram is the fleet's, and the player has what they had. */
  leave(): void {
    const { guest, host } = this; if (!guest) return;
    const { fleet, trams } = host, { runner, mine, own } = guest, { vehicle, saloon } = host.out(), { tram } = runner.service;
    this.guest = undefined;
    own.vehicle = trams.trade(vehicle, runner, mine, own.vehicle.kind); own.vehicle.setLivery(own.worn);
    fleet.trade(runner, mine); runner.parked = false; runner.service.hush();
    if (tram.doorsOpen && !atStop(runner.service)) runner.side = vehicle.doorSide < 0 ? -1 : 1;
    if (runner.hail) { runner.hail.aboard = false; stays(runner.hail); }
    if (own.company) own.company.service = mine.service;
    host.put({ ...own, service: mine.service });
    this.called = { runner, saloon, todo: [(v) => v.furnish(true)] }; // while its doors are open they may think again
  }

  /** What its driver goes by while the player is on board. Whoever is on the way to the cab is waited for. */
  drive(dt: number): Traffic {
    const { runner } = this.guest!, { hail } = runner, { saloon } = this.host.out();
    if (hail && saloon.back < saloon.plan.cab + FRONT) stays(hail);
    const to = this.host.fleet.guide(runner, dt);
    return ended(runner) ? { ...to, wait: true } : to; // there it stays
  }
  /** The driver, unless they have just made room. */
  draw(dt: number): void { const { service, vehicle } = this.host.out(); vehicle.driven(service.tram, dt); }
  /** The player has worked a door: it is not shut again at once. */
  pushed(door: number): void {
    const { guest } = this; if (!guest) return;
    const { runner } = guest, { service: s } = runner, { saloon, vehicle } = this.host.out(), side = vehicle.doorSide < 0 ? -1 : 1;
    if (!s.tram.doorsOpen) { runner.hail = undefined; return; }
    if (!atStop(s)) runner.side = side;
    runner.hail ??= { who: { x: 0, y: 0, z: 0 }, side, door, back: saloon.back, open: true, aboard: true, waited: 0, all: 0, far: Infinity };
  }

  /** The player sits in the driver's seat: the tram is theirs, on the trip it was on and as late as it was, and nothing it did before counts. Gives where its signs say it goes. */
  take(): string | undefined {
    const { guest, host } = this; if (!guest) return undefined;
    const { runner, mine, own } = guest, { service: s, trip } = runner, { route, results, tram } = s;
    const over = ended(runner); this.guest = undefined; if (!own.driving) host.fleet.release(mine);
    runner.hail = undefined;
    s.score = s.rough = s.speeding = s.redsPassed = s.travelled = 0;
    const served = results.at(-1), here = tram.doorsOpen && !s.atStop && served?.name === route[s.next]?.site.name;
    results.length = 0;
    if (over) { s.finished = false; s.leaveLine(); return undefined; } // it goes on out of service
    for (const { site } of route.slice(0, s.next)) results.push({ name: site.name, error: null, late: 0, points: 0, skipped: true });
    if (here && served) results.push({ ...served, points: 0 });
    if (s.mode.kind !== 'line') return undefined;
    route.length = Math.min(route.length, trip.from + trip.at.length - (runner.skip ?? 0)); s.timetable = s.timetable.slice(0, route.length); // some trips end before the line does
    tram.setNotch(tram.notch); // the driver's first notch pulls, the player's holds the speed
    return runner.to;
  }
}
