import { say } from '../words';
import type { Link, StopSite } from '../map';
import { autopilot } from './autopilot';
import { markerShift } from './cars';
import { DoorHandles, type DoorSwitch, SHUTS, SL95_DOORS, switchFor, type DoorMode } from './doors';
import { isMX, MX6 } from './drives';
import { metroBlocks, type MetroAspect } from './metroblocks';
import { startingAt } from './berths';
import { key, same, type Network } from './network';
import { RailPath, type Facing } from './railpath';
import { SHUNTING, Tram, TRAM, type Drive, type Weather } from './tram';
import type { Mode, PointsAhead, Pose, StopAhead } from './types';

/** Signal 1088: S, S with a dash (go is next), a bar, and a dash alone (stop is next: pass only if too close to stop). */
export type Aspect = 'stop' | 'ready' | 'go' | 'ending';
/** Only what went wrong is shown on the screen (src/hud.ts), and what `must` be. */
export interface Notice { text: string; tone: 'good' | 'bad' | 'info'; must?: true }
export interface StopResult { name: string; error: number | null; late: number; points: number; /** Passed over by fast travel: neither served nor missed. */ skipped?: true }

const PERIOD = 46, GREEN = 20, READY = 3;
/** A tram this close to a signal calls it, and gets "go" after CALL_WAIT seconds at most. */
const CALL_RANGE = 130, CALL_WAIT = 7;
/** Within this distance of the marker the whole tram is at the platform. */
export const STOP_WINDOW = 8;
/** Opening the doors this far from the marker still counts as serving the stop, for fewer points. */
export const STOP_MARGIN = 40;
/**
 * Points are offered from POINTS_RANGE out. They lock this many seconds before the tram is on them, but at the most at the
 * road marking where drivers check the signal, and at the least close enough to set every one of a depot's points in turn.
 */
const POINTS_RANGE = 400, LOCK_TIME = 4, LOCK_MIN = 12, LOCK_MAX = 25, POINTS_LADDER = 40;
/** Above this, m/s2, standing passengers lose their footing. Full service braking on level track stays below. */
const ROUGH = 2.4;
/** The metro's curves are banked, by 100 mm on 1.5 m between the wheels (CANT in tools/railway.mjs): that much of the swing outwards nobody feels. */
const BANKED = (9.81 * 0.1) / 1.5;

/** Points for stopping accuracy: 50 on the marker, 30 at the platform's edge, 10 at the outer margin. */
export function precisionPoints(error: number): number {
  const d = Math.abs(error);
  if (d > STOP_MARGIN) return 0;
  if (d <= STOP_WINDOW) return Math.round(50 - 20 * Math.max(0, (d - 0.5) / (STOP_WINDOW - 0.5)));
  return Math.round(30 - 20 * ((d - STOP_WINDOW) / (STOP_MARGIN - STOP_WINDOW)));
}

/** Where along a line a trip starts, as an index into its `stops`. The first, if there is no such stop, or nowhere left to go from it. */
export const startOf = ({ from = 0 }: { from?: number }, stops: number): number => (Number.isInteger(from) && from > 0 && from < stops - 1 ? from : 0);

/** A driving shift, on a line or roaming: signals, points, stops, passengers, timetable and score around one tram. */
export class Service {
  readonly path: RailPath;
  readonly tram: Tram;
  /** The stops of this trip, from the one it starts at to the end of the line; empty in free mode. */
  readonly route: StopAhead[] = [];
  /** Line mode: index in `route` of the stop to serve next. */
  next = 0;
  time = 0;
  boarding = 0;
  score = 0;
  results: StopResult[] = [];
  finished = false;
  /** Where the tram is while off its rails (src/car/loose.ts), by metres behind its nose. The odometer then stands still. */
  loose?: { pose(back: number): Pose };
  /** Driven for its times only (buildTimetable), with no other train about: the metro's signals are clear, and nobody else hears of it. */
  alone = false;
  /** The player drives: the driver's buttons and the keys then open the doors at any speed. The autopilot and the other trams never do. */
  bold = false;
  /** Seconds spent clearly over the limit, and the count of rough moments. */
  speeding = 0;
  rough = 0;
  redsPassed = 0;
  /** How often fast travel was used. */
  travelled = 0;
  onNotice: (n: Notice) => void = () => {};
  onDoors: (open: boolean) => void = () => {};
  /** `index` is the place in `route`, or -1 in free mode. */
  onStop: (event: 'arrived' | 'departed', index: number, stop: StopAhead) => void = () => {};
  /** Somebody on board has asked for the next stop. */
  onStopRequest: () => void = () => {};
  /** The driver moved a set of points. */
  onPoints: (points: PointsAhead) => void = () => {};
  /** The tram ran off its line over points set another way. The shift goes on in free mode. */
  onLeftLine: () => void = () => {};
  /** The ends were changed while it rolled, and now it stands: the odometer runs the other way. `at` is what it says there. */
  onTurned: (at: number) => void = () => {};

  private schedule?: number[];
  private speedingFor = 0;
  /** From a super boost or brake until the tram is back under the limit, or gets power to keep its speed, nobody counts speeding or rough driving. */
  private boosted = false;
  private roughCooldown = 0;
  private served = false;
  /** Somebody on board has pressed stop for the next stop. */
  stopRequested = false;
  /** The share of those on board who get off at the next stop, and how far before it one of them presses. */
  private alighting = { share: 0, ahead: 0 };
  /** Free mode: stops up to here on the odometer are dealt with. */
  private doneTo = -Infinity;
  /** Signals the tram has called: seconds since, and the aspect shown. */
  private called = new Map<number, { for: number; aspect: Aspect }>();
  /** The metro's signals ahead, as last seen before the front passed them. */
  private seen = new Map<number, MetroAspect>();
  /** Passengers a stop has when full, when it was last emptied, and how many were shut out then. */
  private crowds = new Map<number, { full: number; since: number; left: number }>();
  /** Everybody who got on and off so far, for whoever draws them. */
  readonly flow = { on: 0, off: 0 };
  /** How many got on at the stop being served. */
  private boarded = 0;
  /** The stop last served, for opening the doors there again: where the tram stood, and the seconds of boarding that were left. */
  private halt?: { stop: StopAhead; index: number; at: number; boarding: number };

  constructor(readonly network: Network, public mode: Mode, weather: Weather = 'clear', private readonly random: () => number = Math.random, type: Drive = TRAM) {
    const { data } = network;
    let start: Link & { s: number }, route: Link[] | undefined, sites: StopSite[] = [], from = 0;
    if (mode.kind === 'line') {
      const dir = data.lines.find((l) => l.id === mode.line)?.dirs[mode.dir];
      if (!dir) throw new Error(`No line ${mode.line}`);
      // It may leave from the other track at the buffers (berths.ts).
      const berth = mode.berth === undefined ? undefined : data.stops[mode.berth], way = (berth && startingAt(network, dir, berth)) ?? dir;
      route = way.path;
      sites = way.stops.map((i) => data.stops[i]);
      from = startOf(mode, sites.length);
      start = { ...route[0], s: 0 };
    } else {
      const depot = data.depots.find((d) => d.id === mode.depot);
      if (!depot) throw new Error(`No depot ${mode.depot}`);
      start = data.stops.find((s) => s.id === mode.site) ?? depot.start;
    }
    // A six-car train stops a little further on at a platform that is short behind its marker (cars.ts).
    const shift = type === MX6 ? (site: StopSite) => markerShift(data, site, type) : undefined, ahead = shift && 'name' in start ? shift(start as StopSite) * start.dir : 0;
    const front = start.dir === 1 ? start.s + ahead : network.edge(start).length - start.s - ahead;
    this.path = new RailPath(network, start, route ? 0 : front, route, shift, isMX(type));
    // A line may pass a platform twice, so match its stops to the path in order.
    let k = 0;
    const along = this.path.stops.filter((a) => a.s >= 0);
    for (const site of sites) {
      while (k < along.length && along[k].site !== site) k++;
      if (k === along.length) throw new Error(`Line ${mode.kind === 'line' && mode.line}: ${site.name} (${site.id}) is not on its path`);
      this.route.push(along[k++]);
    }
    this.route.splice(0, from); // what lies before was never part of this trip
    this.tram = new Tram(this.path, weather, type);
    this.tram.doorSwitch = switchFor(type);
    this.tram.s = this.room(route ? this.route[0].s : front);
    if (!route) this.stands(front, this.tram.s);
    // Whoever is on board by now: people have got on and off at every stop before, as they will from here on.
    for (let i = 0; i < from; i++) this.tram.passengers = Math.min(type.capacity, Math.round(this.tram.passengers * (1 - this.whoGetsOff().share)) + this.crowd());
    this.alighting = this.whoGetsOff();
  }

  /** Where a train that is to stand at `at` really stands: further on where the track behind it ends at buffers before its tail (the MX3000 at Bekkestua). */
  private room(at: number): number { const { path, tram } = this, short = tram.type.length + 1.5 - (at - path.begin); return short > 0 && path.blunt ? Math.max(at, Math.min(at + short, path.end)) : at; }

  /** Scheduled arrival at each stop of the route, seconds from the start. Worked out when first asked for, for the weather then. */
  get timetable(): number[] { return this.schedule ??= buildTimetable(this.network, this.mode, this.tram.weather, undefined, this.tram.type); }
  set timetable(times: number[]) { this.schedule = times; }

  get current(): StopAhead | undefined {
    const { detour } = this.path;
    if (this.loose) return undefined;
    if (this.mode.kind === 'line') return detour && this.route[this.next]?.s > detour.s ? undefined : this.route[this.next];
    const from = this.tram.s - STOP_MARGIN;
    return this.path.stops.find((a) => a.s >= from && a.s > this.doneTo && !this.passes(a.site));
  }
  /** Where somebody has asked to get off. */
  private wanted?: StopSite;
  /** The platform it was set down at. */
  private placed?: StopSite;
  private place(front: number): void { this.placed = this.path.stops.find((a) => Math.abs(a.s - front) <= STOP_MARGIN)?.site; }
  /** Roaming where line 13 runs along the metro, a tram calls where 13 does, at the trams' own platforms at Jar, and not at the metro's, but for the one the player chose to begin at. */
  private passes(site: StopSite): boolean { return site !== this.placed && !this.path.train && !!this.network.edge(site).wire && !this.network.tramsCall(site); }
  /** Positive = the marker is still ahead. With no stop ahead, the distance to the end of the path. */
  get toStop(): number { return (this.current?.s ?? this.path.end) - this.tram.s; }
  /** What the track allows. */
  private get allowed(): number { return this.path.limitOver(this.tram.s - this.tram.type.length, this.tram.s); }
  get limit(): number { const l = this.allowed; return this.tram.rear ? Math.min(l, Math.round(SHUNTING * 3.6)) : l; }
  /** Seconds behind (+) or ahead (-) of the timetable, judged at the next stop. */
  get delay(): number {
    const due = this.mode.kind === 'line' ? this.timetable[this.next] : undefined;
    if (due === undefined) return 0;
    if (this.served) return this.results.at(-1)?.late ?? 0;
    const from = this.next > 0 ? this.timetable[this.next - 1] : 0;
    const a = this.next > 0 ? this.route[this.next - 1].s : 0;
    const done = Math.max(0, Math.min(1, (this.tram.s - a) / (this.route[this.next].s - a || 1)));
    return this.time - (from + (due - from) * done);
  }
  /** The next signal ahead. On the metro its `index` is below nought: -1 is the first of metroBlocks(network).signals. */
  get nextSignal(): { s: number; aspect: Aspect; index: number } | undefined {
    if (this.loose) return undefined;
    const g = this.path.signals.find((x) => x.s >= this.tram.s - 0.5), m = this.path.metro.find((x) => x.s > this.tram.s); // once past, its block holds this train itself
    if (m && (!g || m.s < g.s)) return { s: m.s, index: -1 - m.index, aspect: metroBlocks(this.network).seenBy(this, m.index) === 'stop' ? 'stop' : 'go' };
    return g && { s: g.s, index: g.index, aspect: this.signalAspect(g.index) };
  }
  /** Opening the doors here and now would serve the next stop. */
  get atStop(): boolean { return this.tram.v === 0 && !this.served && !!this.current && Math.abs(this.toStop) <= STOP_MARGIN; }

  /** How many wait at a stop where no tram has been for a while. */
  private crowd(): number { return 4 + Math.floor(this.random() * 18); }
  /** Passengers at a stop. A platform fills up again after a tram has called. */
  waiting(site: number): number {
    let w = this.crowds.get(site);
    if (!w) this.crowds.set(site, w = { full: this.crowd(), since: -Infinity, left: 0 });
    return Math.min(w.full, w.left + Math.floor((this.time - w.since) / 20));
  }

  /** The player goes over from one tram to another: the same people wait at the stops. */
  meets(was: Service): void { this.crowds = was.crowds; }
  /** Nobody is told of what it does any more. */
  hush(): void { this.onNotice = this.onDoors = this.onStop = this.onStopRequest = this.onPoints = this.onLeftLine = this.onTurned = () => {}; this.bold = false; if (this.tram.doorSwitch) this.tram.doorSwitch.away = false; }
  /** One of those at a stop is gone: from those who wait, or from those of them who have been counted as on board as the doors are open. */
  lose(site: number, counted = false): void {
    const { tram } = this;
    if (counted && tram.passengers > 0) {
      tram.passengers--; this.flow.on--;
      if (this.toBoard > 0) { this.boarded--; this.boarding = Math.max(0, this.boarding - 2 * tram.type.boardTime); }
    } else { const left = Math.max(0, this.waiting(site) - 1); Object.assign(this.crowds.get(site)!, { left, since: this.time }); }
  }

  // --- points ---

  /** A standing tram can still have them moved, like a driver who gets out with a points iron, until it is on them. */
  private locks(f: Facing): boolean {
    const ahead = f.s - this.tram.s;
    return ahead < 0 || (this.tram.v > 0 && ahead < Math.max(LOCK_MIN, Math.min(LOCK_MAX, this.tram.v * LOCK_TIME)));
  }
  private get facing(): Facing | undefined {
    if (this.loose) return undefined;
    const ahead = this.path.facing.filter((f) => f.s > this.tram.s && f.s - this.tram.s <= POINTS_RANGE && !this.path.signalled(f) && !(this.mode.kind === 'line' && !this.path.train && this.network.edge(this.path.arriving(f)).metro)); // those the signals set are not the driver's, nor for a tram on its line the metro's crossovers
    // In a depot's ladder the points are closer together than the locking distance, so move on to the next
    // set as soon as the nearest is locked. Otherwise the far tracks could never be chosen.
    const open = this.mode.kind === 'free' ? ahead.find((f) => !this.locks(f)) : undefined;
    return open && open.s - ahead[0].s < POINTS_LADDER ? open : ahead[0];
  }
  get points(): PointsAhead | undefined {
    const f = this.facing;
    if (!f) return undefined;
    const options = this.path.options(f), chosen = this.path.chosen(f);
    const line = this.mode.kind === 'line', rest = this.path.detour?.rest[0];
    const plan = !line ? undefined : rest ? options.findIndex((o) => same(o, rest)) : chosen;
    const stop = line && this.route.find((r) => r.s > f.s);
    return {
      s: f.s, chosen, plan, locked: this.locks(f),
      // On a line the way ahead is known beyond the next points too.
      options: stop ? options.map((o, i) => (i === plan ? { ...o, towards: stop.site.name } : o)) : options,
    };
  }
  setPoints(option: number): void {
    const f = this.facing, now = this.points;
    if (!f || !now || option === now.chosen || !now.options[option]) return;
    if (now.locked) {
      this.onNotice({ text: say('Too close: the points are locked'), tone: 'info' });
      return;
    }
    this.path.choose(f, option, this.tram.s);
    for (const index of this.called.keys()) if (!this.path.signals.some((g) => g.index === index)) this.called.delete(index);
    this.onPoints(this.points!);
  }
  /** What the signal before a set of points shows a tram coming along `approach`. */
  pointsState(approach: Link): { right: boolean; locked: boolean } {
    const { path, tram } = this;
    const f = path.facing.find((x) => x.s > tram.s - tram.type.length && same(path.arriving(x), approach));
    return f ? { right: path.chosen(f) > 0, locked: this.locks(f) } : { right: path.lie(approach) > 0, locked: false };
  }
  /** What the signals before points show, by the track that leads there: as `pointsState` of whoever is about to pass or still on them, this tram before the `others`. The rest show how this one has them. */
  pointsShown(others: readonly Service[], reach = 45): (approach: Link) => { right: boolean; locked: boolean } {
    const by = new Map<number, Service>();
    for (const o of [...others.filter((x) => x.tram.v > 0), this]) for (const f of o.path.facing) {
      if (f.s >= o.tram.s + reach) break;
      if (f.s > o.tram.s - o.tram.type.length) by.set(key(o.path.arriving(f)), o);
    }
    return (approach) => (by.get(key(approach)) ?? this).pointsState(approach);
  }
  nudgePoints(by: -1 | 1): void {
    const now = this.points;
    if (now) this.setPoints(now.chosen + by);
  }

  /** Drive from the other cab. Closes the doors. A line is driven one way, so there it does nothing, unless the line may be left (`leave`): then it goes on in free mode. */
  changeEnds(leave = false): boolean {
    const { tram } = this, line = this.mode.kind === 'line';
    if (tram.v > 0 || (line && !leave)) return false;
    if (tram.doorsOpen) this.toggleDoors();
    if (line) this.leaveLine();
    this.turnPath();
    tram.setNotch(-5);
    return true;
  }
  /** What was the tail of the tram leads from here. */
  private turnPath(): void {
    this.halt = undefined;
    this.path.reverse(this.tram.s, this.tram.type.length);
    this.called.clear(); this.seen.clear();
    this.doneTo = -Infinity;
  }
  /** The player goes to the other cab. Standing, that is changing ends. While it rolls it rolls on, and only when it has come to a stand does the track run the other way (`step`); back in the first cab before that, nothing has changed, but a line is left. */
  changeCab(): boolean {
    const { tram } = this;
    if (!tram.v || this.loose || this.finished) return this.changeEnds(true);
    if (tram.boards) this.toggleDoors(); // but not those the driver has opened on the move
    else if (tram.doorsOpen && tram.doorSwitch instanceof DoorHandles) tram.doorSwitch.flip();
    if (this.mode.kind === 'line') this.leaveLine();
    this.halt = undefined;
    tram.changeCab();
    return true;
  }

  /** For after changing ends: the track it came along belongs to those that come the other way, so the points ahead are set for its own. */
  ownTrack(): void {
    const f = this.facing;
    if (f) return this.setPoints(this.network.prefer(this.path.arriving(f)));
    // Further off, as from the end of the track at Jar back to Øraker: the first points ahead, all the same.
    const far = this.path.facing.find((x) => x.s > this.tram.s && !this.path.signalled(x)), way = far && this.network.prefer(this.path.arriving(far));
    if (far && way !== this.path.chosen(far)) this.path.choose(far, way!, this.tram.s);
  }

  /** Fast travel (travel.ts): the tram now stands with its front at `front` on a path laid out afresh, or further on if its tail needs the room, doors shut. */
  relocate(start: Link, front: number, route?: Link[]): void {
    const { tram } = this;
    if (tram.doorsOpen) { tram.doorsOpen = false; this.onDoors(false); }
    this.loose = undefined;
    this.path.place(start, front, route);
    const at = this.room(front);
    tram.park(at);
    this.called.clear(); this.seen.clear();
    this.halt = undefined;
    this.boarding = this.speedingFor = 0;
    this.roughCooldown = 5;
    this.served = this.boosted = this.stopRequested = false;
    this.alighting = this.whoGetsOff();
    this.stands(front, at);
  }
  /** Put down with its front `at` a place, though it was meant to be at `front`: that stop counts if it is near enough, but not one just behind it. */
  private stands(front: number, at: number): void { this.doneTo = (at - front <= STOP_MARGIN ? front : at) - 1; this.place(at); }

  /** Off the rails, with the doors shut, but for those the driver has opened on the move. `relocate` puts it back. */
  derail(loose: NonNullable<Service['loose']>): void {
    const { tram } = this;
    if (tram.boards) this.toggleDoors();
    tram.emergency = tram.farebrems = tram.backing = this.stopRequested = false;
    tram.setNotch(0); tram.cruise = undefined; tram.derailed = tram.shaken = true;
    this.called.clear(); this.seen.clear();
    this.loose = loose;
    this.path.elsewhere = (s) => loose.pose(tram.s - s);
  }

  /** Back on the rails after it has driven onto them by itself, at the speed it has. Stops it came past or could not stop at any more count as skipped. */
  regain(v: number): void {
    const { tram, path, route, results } = this;
    this.loose = path.elsewhere = undefined;
    tram.v = v; tram.a = tram.effort = 0; tram.boost = tram.superbrake = tram.derailed = false;
    tram.setNotch(v ? 0 : -5);
    path.advance(tram.s);
    if (this.mode.kind === 'line') while (this.next < route.length - 1 && route[this.next].s < tram.s - STOP_MARGIN + (v * v) / 3) results.push({ name: route[this.next++].site.name, error: null, late: 0, points: 0, skipped: true });
    for (const { index, s } of path.signals) if (s > tram.s && s < tram.s + 2 + (v * v) / 3) this.called.set(index, { for: CALL_WAIT, aspect: 'go' }); // too close to stop for them
    this.roughCooldown = 5; this.boosted = true; // it may be faster than allowed there
    this.stands(tram.s, tram.s);
  }

  /** A moment off the rails instead of `step`: the clock and the doors go on, and the instruments show how it is driven. */
  drift(dt: number, v: number, effort: number): void {
    const { tram } = this;
    if (!dt) return;
    this.time += dt; this.boarding = 0;
    tram.moveDoors(dt);
    tram.a = (v - tram.v) / dt; tram.v = v; tram.effort = effort;
  }

  /** Goes on in free mode, with the score as it is. */
  leaveLine(): void {
    const line = this.mode.kind === 'line' && this.mode.line;
    this.path.leaveRoute();
    this.halt = undefined;
    this.mode = { kind: 'free', depot: this.network.data.depots[0]?.id ?? 'grefsen' };
    this.onNotice({ text: say('Off line {}: you are in free roam now', String(line)), tone: 'info' });
    this.onLeftLine();
  }

  // --- doors and stops ---

  private whoGetsOff() { return { share: 0.1 + this.random() * 0.25, ahead: 120 + this.random() * 280 }; }
  /** How many get off at the next stop. */
  get gettingOff(): number {
    const { passengers } = this.tram, last = this.mode.kind === 'line' && this.next === this.route.length - 1;
    return last ? passengers : Math.round(passengers * this.alighting.share);
  }

  /** Opens only at a standstill, but for a player who drives, and then anywhere; closing always works. */
  private get refuses(): boolean { return this.tram.v > 0 && !this.bold; }
  /** The side they were opened on, on the move, as seen the way it rolls. */
  private opened?: 1 | -1;
  toggleDoors(): void {
    const { tram } = this;
    if (tram.doorsOpen) {
      tram.doorsOpen = false; this.opened = undefined;
      if (tram.doorSwitch && (tram.doorSwitch instanceof DoorHandles || (this.pulled && tram.doorSwitch.mode === 'all'))) tram.doorSwitch.mode = 'asked';
      this.pulled = false;
      return this.leaveStop(() => this.onDoors(false));
    }
    if (this.refuses) return this.onNotice({ text: say('Stop before opening the doors'), tone: 'info' });
    if (tram.doorSwitch?.mode === 'off') return this.onNotice({ text: say('The door switch is up: the doors are switched off'), tone: 'info' });
    if (tram.doorSwitch instanceof DoorHandles && this.atStop) tram.doorSwitch.side = this.current!.site.side;
    if (!this.openUp()) this.onNotice({ text: say('Doors open, but there is no stop here'), tone: 'info' });
  }
  /** Opens the doors, and lets people on and off if there is a stop here. Says whether there is. */
  private openUp(): boolean {
    const { tram, halt } = this;
    tram.doorsOpen = true; tram.wild = tram.v > 0;
    this.onDoors(true);
    if (tram.wild) return true; // whoever gets off now does not wait for a stop (riders.ts)
    const there = halt && !this.loose && Math.abs(halt.stop.s - tram.s) <= STOP_MARGIN;
    if (there && (!this.atStop || halt.at === tram.s)) this.resume(halt);
    else if (this.atStop) this.arrive(this.current!);
    else return false;
    return true;
  }
  /** Done with the stop being served, if any: nobody more gets on. `shut` is told in between. */
  private leaveStop(shut: () => void): void {
    const { tram, current: stop } = this;
    if (!this.served || !stop) return shut();
    if (this.boarding > 0) {
      const left = Math.min(this.boarded, this.toBoard);
      tram.passengers -= left; this.flow.on -= left;
      if (left) {
        this.crowds.get(stop.site.id)!.left = left;
        this.onNotice({ text: say('Doors closed early, {} left behind', left), tone: 'bad' });
      }
    }
    this.served = false;
    this.doneTo = stop.s;
    const index = this.mode.kind === 'line' ? this.next++ : -1;
    this.halt = { stop, index, at: tram.s, boarding: this.boarding };
    this.boarding = 0;
    shut();
    this.onStop('departed', index, stop);
  }
  /** It has rolled with its doors open, by the button for that: 40 m on it has left the stop, and where it comes to rest at one people get on and off. */
  private crept = false;
  private creep(): void {
    const { tram } = this;
    if (!tram.doorsOpen) { this.crept = false; return; }
    if (tram.v > 0) { this.crept = true; if (Math.abs(this.toStop) > STOP_MARGIN) this.leaveStop(() => undefined); }
    else if (this.crept && !tram.backing) { this.crept = false; const { doorSwitch: sw } = tram, side = sw instanceof DoorHandles ? sw.side : this.opened; if (this.atStop && (side ?? this.current!.site.side) === this.current!.site.side) this.arrive(this.current!); }
  }
  /** The driver opens or shuts the front door of the SL79 by itself, whatever the door switch says. It stays as it is until then. */
  workFront(): void {
    const { tram } = this, sw = tram.doorSwitch;
    if (!sw || sw instanceof DoorHandles || this.loose) return;
    const to = !sw.open(0, tram.doorsOpen);
    if (to && this.refuses) return;
    if (to && !tram.doorsOpen) { sw.alone = sw.front = true; this.openUp(); return; }
    sw.front = to; if (!to) { sw.calls[0] = 0; sw.letGo(); }
    if (sw.alone && !to) this.toggleDoors();
  }
  /** The other doors are released, too, after the driver has opened only the front one: by the button, and then what opens stays open, or by the switch. */
  releaseRest(byDriver = false): void {
    const { tram } = this, sw = tram.doorSwitch;
    if (!sw || sw instanceof DoorHandles || !sw.alone || sw.mode === 'off') return;
    sw.alone = false;
    if (this.served) this.callDoors(this.toBoard, true);
    if (byDriver) this.keepOpen(sw);
  }

  /**
   * The driver, or the player at a door, opens the doors or shuts them. Unlike those the passengers open, what opens then stays open:
   * the doors somebody wants, and `door`, if it was opened there; and if that is none, all of them on that `side`. How long the stop takes is the same.
   */
  workDoors(side: 1 | -1, door?: number): void {
    const { tram } = this, sw = tram.doorSwitch, shut = !tram.doorsOpen;
    if (sw instanceof DoorHandles && shut && !this.refuses) sw.side = side;
    if (sw && shut && sw.mode === 'off') sw.mode = 'asked'; // the lever was up
    this.toggleDoors();
    if (shut && tram.wild) this.opened = tram.backing ? (side > 0 ? -1 : 1) : side;
    if (!sw || !shut || !tram.doorsOpen) return;
    this.keepOpen(sw, door);
  }
  /**
   * The same with the lever on the desk, on the trams that have one: down for open, so all doors on that side open and stay open, and up for shut.
   * On the SL79 it stays up until it is used again, or until a door is opened in another way.
   */
  pullDoors(side: 1 | -1): void {
    const { tram } = this, sw = tram.doorSwitch, shut = !tram.doorsOpen;
    if (sw && shut && !this.refuses) sw.mode = 'all';
    this.workDoors(side);
    if (!sw || sw instanceof DoorHandles) return;
    if (shut) this.pulled = tram.doorsOpen; else sw.mode = 'off';
  }
  /** The SL79's lever is down only because the doors were opened by it: when they are shut in another way it goes back to the middle. */
  private pulled = false;
  /**
   * The button beside a door is pressed by the player, who is the driver of this tram, too: that door opens, whatever is set at the desk, or it stays
   * open. `stop` says whether this is the side where people get on and off; on the other nobody does. Says whether the doors are open.
   */
  openDoor(side: 1 | -1, door: number, stop = true, outside = false): boolean {
    const { tram } = this, sw = tram.doorSwitch, own = sw instanceof DoorHandles;
    if (!tram.doorsOpen && this.refuses) { this.toggleDoors(); return false; }
    if (sw && !own && sw.mode === 'off') sw.mode = 'asked';
    if (!tram.doorsOpen && stop) this.workDoors(side, door);
    else if (!tram.doorsOpen) {
      if (own) sw.side = side;
      tram.doorsOpen = true; tram.wild = tram.v > 0; this.opened = tram.backing ? (side > 0 ? -1 : 1) : side; this.onDoors(true);
      if (sw) this.keepOpen(sw, door);
    }
    if (!sw) return tram.doorsOpen;
    if (!own && door) this.releaseRest(); else if (!own && sw.front === false) sw.front = true;
    sw.hold(door, Math.max(3, sw.after), outside);
    if (own && !sw.open(door, true)) sw.work(door, true); // one that only the driver opens
    return true;
  }
  private keepOpen(sw: DoorSwitch, door?: number): void {
    sw.kept = true;
    if (door !== undefined) sw.hold(door);
    if (!sw.usable.some((i) => i !== (sw.front ? 0 : -1) && sw.open(i, true))) for (const i of sw.usable) sw.hold(i);
  }

  /** Everybody is on board already and the doors are shut: for setting out from a platform on the side without doors (the SL79 at Bekkestua). */
  embark(): void { this.toggleDoors(); this.boarding = 0; this.toggleDoors(); }

  /** Doors opened again at the stop just served: boarding carries on. What the stop gave was settled on arrival. */
  private resume({ stop, index, boarding }: NonNullable<Service['halt']>): void {
    if (index >= 0) this.next = index;
    this.doneTo = stop.s - 1;
    this.served = true;
    const last = index >= 0 && index === this.route.length - 1;
    this.boarded = last ? 0 : this.board(stop.site.id);
    this.boarding = Math.max(boarding, this.boarded * 2 * this.tram.type.boardTime);
    this.callDoors(this.toBoard, true);
  }
  /** With a door switch, those getting on and off press at the doors (doors.ts). In the middle position the busiest door sets how long the stop takes. */
  private callDoors(people: number, again = false, on = people): void {
    const sw = this.tram.doorSwitch;
    if (!sw) return;
    const longest = sw.ask(people, this.tram.type.boardTime * sw.usable.length, this.random, on);
    if (sw.mode === 'asked' || (!(sw instanceof DoorHandles) && sw.alone)) this.boarding = again ? Math.max(this.boarding, longest) : longest;
  }
  get doorMode(): DoorMode | undefined { const { doorSwitch: sw, doorsOpen } = this.tram; return sw instanceof DoorHandles && (!doorsOpen || sw.alone || sw.forced) ? 'off' : sw?.mode; }
  /** The door switch is moved: up closes the doors, and down opens all of them, at a standstill. */
  setDoorMode(mode: DoorMode): void {
    const { tram } = this, sw = tram.doorSwitch;
    if (!sw || this.doorMode === mode) return;
    const all = tram.doorsOpen && sw.mode === 'all'; sw.kept = false; sw.letGo(); // from here on by the switch
    if (sw instanceof DoorHandles) return this.handleDoors(sw, mode);
    sw.mode = mode;
    if (mode === 'off') { if (tram.doorsOpen && !sw.front) this.toggleDoors(); else sw.alone = tram.doorsOpen; } // the front door is the driver's
    else if (sw.alone) this.releaseRest();
    else if (all) for (const i of sw.usable) sw.hold(i); // they shut a little later, those that nobody uses
    else if (mode === 'all' && !tram.doorsOpen && !this.loose) this.toggleDoors();
  }
  /** The SL95's door handle for the side in use is moved: here the middle position opens, too, as far as anybody wants. */
  private handleDoors(sw: DoorHandles, mode: DoorMode): void {
    const { tram } = this;
    if (mode === 'off' || sw.forced) { if (tram.doorsOpen) this.toggleDoors(); if (mode === 'off') return; }
    if (this.refuses || this.loose) { if (this.refuses) this.onNotice({ text: say('Stop before opening the doors'), tone: 'info' }); return; }
    if (tram.doorsOpen && !sw.alone) { sw.mode = mode; for (const i of sw.usable) sw.hold(i, SHUTS); return; } // in the middle those not in use shut by themselves
    sw.mode = mode; sw.alone = tram.doorsOpen = false;
    this.toggleDoors();
  }
  /** Forces all doors of the side in use open, where they stay, or shuts them. */
  forceDoors(open: boolean): void {
    const { tram } = this, sw = tram.doorSwitch;
    if (!(sw instanceof DoorHandles) || !open || sw.forced) { if (tram.doorsOpen) this.toggleDoors(); return; }
    if (this.doorMode !== 'all') this.setDoorMode('all');
    sw.forced = tram.doorsOpen;
  }
  /** The driver opens or shuts one door on the right of the SL95, 1 to 4. All but the front door are then the driver's until given back. */
  workDoor(n: number): void {
    const { tram } = this, sw = tram.doorSwitch, door = SL95_DOORS.right[n - 1];
    if (!(sw instanceof DoorHandles)) return this.toggleDoors();
    if (this.refuses) return this.onNotice({ text: say('Stop before opening the doors'), tone: 'info' });
    if (tram.doorsOpen && sw.side < 0) return this.onNotice({ text: say('The doors on the left are in use: shut them first'), tone: 'info' });
    if (n > 1) sw.manual.add(door);
    if (!tram.doorsOpen) { sw.side = 1; sw.alone = true; tram.doorsOpen = true; tram.wild = tram.v > 0; sw.work(door, true); return this.onDoors(true); }
    sw.work(door, true);
    if (sw.alone && !sw.worked) this.toggleDoors();
  }
  /** How much further on than a platform's marker this train stops (cars.ts): only six cars at a short one. */
  shiftAt(site: StopSite): number { return markerShift(this.network.data, site, this.tram.type); }
  /** How many are still to get on, by the time boarding has left. */
  get toBoard(): number { return Math.ceil(this.boarding / (2 * this.tram.type.boardTime)); }
  /** Lets on everyone waiting whom there is room for. */
  private board(site: number): number {
    const { tram } = this, waiting = this.waiting(site), on = Math.min(waiting, tram.type.capacity - tram.passengers);
    tram.passengers += on; this.flow.on += on;
    Object.assign(this.crowds.get(site)!, { since: this.time, left: waiting - on });
    return on;
  }

  private arrive(stop: StopAhead): void {
    const { tram } = this, { id, name } = stop.site;
    const line = this.mode.kind === 'line', i = line ? this.next : -1, last = line && i === this.route.length - 1;
    tram.emergency = false;
    this.served = true;
    const off = this.gettingOff;
    this.stopRequested = false;
    this.alighting = this.whoGetsOff();
    tram.passengers -= off; this.flow.off += off;
    const on = this.boarded = last ? 0 : this.board(id);
    this.boarding = 5 + (on + off) * tram.type.boardTime;
    this.callDoors(on + off, false, on);

    const error = this.toStop, late = line ? this.time - (this.timetable[i] ?? this.time) : 0;
    let points = 0;
    if (i !== 0) { // the first stop of a line is where the tram already stands
      points = precisionPoints(error);
      // Being early costs nothing up to a minute; being late only has 20 s of grace.
      const outside = late > 0 ? Math.max(0, late - 20) : Math.max(0, -late - 60);
      if (line) points += Math.round(50 * Math.max(0, 1 - outside / 100));
      this.onNotice({ text: say('{}: {} m from the marker', name, Math.abs(error).toFixed(1)), tone: points >= (line ? 60 : 35) ? 'good' : 'info' });
    }
    this.score += points;
    this.results.push({ name, error, late, points });
    this.onStop('arrived', i, stop);
    if (last) this.finished = true;
  }

  /** Somebody who wants off at the next stop asks for it, once it is near. */
  ring(): void {
    if (this.stopRequested || !this.current || this.served || this.toStop >= this.alighting.ahead || this.gettingOff <= 0) return;
    this.request();
  }
  /** One of the buttons on board is pressed on the way: the driver sees and hears it, once until the next stop. */
  request(): void {
    if (this.stopRequested || !this.current || this.served) return;
    this.stopRequested = true; this.wanted = this.current.site;
    this.onStopRequest();
  }

  private penalty(text: string, points: number): void {
    this.score -= points;
    this.onNotice({ text, tone: 'bad' });
  }

  step(dt: number): void {
    if (this.finished) { metroBlocks(this.network).call(this); return; } // it still stands there
    const { tram, path } = this, from = tram.s;
    this.time += dt;
    this.boarding = tram.doorsOpen ? Math.max(0, this.boarding - (tram.barred ? 0 : dt)) : 0;
    tram.step(dt); this.creep();
    path.advance(tram.s);
    path.release(from - tram.type.length, tram.s - tram.type.length, tram.s);
    if (path.detour && tram.s > path.detour.s) this.leaveLine();
    this.stepSignals(dt, from);
    this.stepMetro(from);
    if (tram.backing && !tram.v) {
      tram.turned(); this.turnPath(); if (this.opened) this.opened = this.opened > 0 ? -1 : 1;
      if (path.train) this.ownTrack(); // the metro's points lead a train that has turned out along its own track
      return this.onTurned(tram.s);
    }

    // Only a line has stops that must be made; roaming past one is free.
    const stop = this.current;
    if (this.mode.kind === 'line' && stop && !tram.boards && this.toStop < -STOP_MARGIN) {
      const { name } = stop.site, last = this.next === this.route.length - 1;
      this.results.push({ name, error: null, late: 0, points: 0 });
      this.penalty(`${last ? say('Overran') : say('Missed')} ${name}`, 60);
      if (last) { this.finished = true; return; } // the shift still has to end
      this.next++;
      this.doneTo = stop.s;
    }

    // Whoever wanted off at a stop that was passed rings again for the next.
    if (this.stopRequested && !tram.boards && this.current?.site !== this.wanted) { this.stopRequested = false; this.alighting = this.whoGetsOff(); }
    this.ring();

    const limit = tram.backing ? this.allowed : this.limit; // it takes a while to be as slow as the desk at the back wants it
    this.roughCooldown -= dt;
    if (tram.boost || tram.superbrake) this.boosted = true;
    else if (tram.kmh <= limit + 4 || tram.notch > 0) this.boosted = false;
    if (this.boosted) { this.speedingFor = 0; return; }
    if (tram.kmh > limit + 4) {
      this.speeding += dt;
      this.speedingFor += dt;
      if (this.speedingFor > 2) { this.penalty(say('Speeding in a {} zone', limit), 10); this.speedingFor = -4; }
    } else this.speedingFor = Math.min(0, this.speedingFor + dt);

    // Standing passengers feel forward/backward force and cornering together. Gravity does part of the
    // braking uphill, but it pulls on them as much as on the tram, so they do not feel that part.
    // Downhill the brakes work harder for the same stop, which the driver can do nothing about, so the lesser one counts.
    const swing = Math.abs(tram.v * tram.v * path.curvature(tram.s)), side = this.network.edge(path.locate(tram.s)).third ? Math.max(0, swing - BANKED) : swing, felt = tram.a + 9.81 * path.grade(tram.s - tram.type.length / 2);
    if (Math.hypot(Math.min(Math.abs(felt), Math.abs(tram.a)), side) > ROUGH && this.roughCooldown <= 0) {
      this.rough++;
      this.roughCooldown = 5;
      this.penalty(say('Passengers thrown about'), 8);
    }
  }

  // --- signals ---

  /** Aspect of any signal, by index into NetworkData.signals. Those no tram has called just run their cycle. */
  signalAspect(index: number): Aspect {
    const called = this.called.get(index);
    if (called) return called.aspect;
    const phase = (this.time + (index * 17) % PERIOD) % PERIOD;
    return phase < GREEN - READY ? 'go' : phase < GREEN ? 'ending' : phase > PERIOD - READY ? 'ready' : 'stop';
  }

  /** The aspect of a signal this tram has called, if it has. */
  calledAspect(index: number): Aspect | undefined { return this.called.get(index)?.aspect; }

  /**
   * The metro's signals: one passed at stop costs as much as a tram signal, and the train protection stops the train
   * with every brake there is. What counts is the aspect last seen before the front got there.
   */
  private stepMetro(from: number): void {
    const { tram, seen } = this, blocks = metroBlocks(this.network), berth = blocks.call(this);
    if (berth) this.berth(berth);
    for (const { index, s } of this.path.metro) {
      if (s < from - 0.5) continue;
      const ahead = s - tram.s;
      if (ahead > CALL_RANGE) break;
      if (ahead < -0.5) {
        if ((seen.get(index) ?? blocks.seenBy(this, index)) === 'stop') {
          this.redsPassed++;
          this.penalty(say('Passed a signal at stop'), 50);
          tram.emergency = true;
        }
        seen.delete(index);
      } else if (ahead > 0) seen.set(index, blocks.seenBy(this, index));
    }
  }

  /** Led onto one of the tracks at the buffers: the last stop of a line is then at the platform there. */
  private berth(link: Link): void {
    const { path, tram, route } = this, f = path.facing.find((x) => x.s > tram.s && this.network.berths(path.arriving(x)));
    if (!f || same(this.network.exits(path.arriving(f))[path.chosen(f)], link)) return;
    path.berth(f, link, tram.s);
    const last = route.at(-1), there = last && last.s > f.s - 1 && path.stops.find((a) => a.s > f.s && a.site.name === last.site.name);
    if (there) route[route.length - 1] = there;
  }

  private stepSignals(dt: number, from: number): void {
    const { tram, called } = this, stop = this.current;
    for (const { index, s } of this.path.signals) {
      if (s < from - 0.5) continue;
      const ahead = s - tram.s;
      if (ahead > CALL_RANGE) break;
      const state = called.get(index);
      if (ahead < -0.5) { // passed in this step
        if (this.signalAspect(index) === 'stop') { this.redsPassed++; this.penalty(say('Passed a signal at stop'), 50); }
        called.delete(index);
        continue;
      }
      // Trams get priority, but not while there is still a stop to make before the signal.
      if (tram.boards || (stop && stop.s < s && stop.s > tram.s + 0.5)) { called.delete(index); continue; }
      const now = this.signalAspect(index), t = state ? state.for + dt : 0;
      called.delete(index);
      const own = this.signalAspect(index);
      called.set(index, {
        for: t,
        aspect: t >= CALL_WAIT ? 'go' : t >= CALL_WAIT - READY && own === 'stop' ? 'ready'
          // Never snatch "go" away from a tram that is too close to stop.
          : now === 'go' && ahead < 60 ? 'go' : own,
      });
    }
  }
}

const timetables = new WeakMap<Network, Map<string, number[]>>();
const timesKey = (line: string, dir: number, weather: Weather, slack: number, type: Drive) => `${line}/${dir}/${weather}/${slack}/${type.length}`, SLACK = 1.04;
/** Times that `buildTimetable` has worked out for this map before, when the game was built (src/timepack.ts). */
export function knownTimes(network: Network, line: string, dir: 0 | 1, type: Drive, times: number[]): void {
  let known = timetables.get(network);
  if (!known) timetables.set(network, known = new Map());
  known.set(timesKey(line, dir, 'clear', SLACK, type), times);
}

/** An achievable timetable for a trip: the autopilot drives the whole line, with a little slack added. Kept per line, weather and type of tram, whatever stop a trip starts at. */
export function buildTimetable(network: Network, mode: Mode, weather: Weather = 'clear', slack = SLACK, type: Drive = TRAM): number[] {
  if (mode.kind === 'free') return [];
  let known = timetables.get(network);
  if (!known) timetables.set(network, known = new Map());
  const key = timesKey(mode.line, mode.dir, weather, slack, type), times: number[] = known.get(key) ?? [], at = () => { const i = startOf(mode, times.length); return i ? times.slice(i).map((t) => t - times[i]) : times; };
  if (times.length) return at();
  const service = new Service(network, { ...mode, from: 0 }, weather, () => 0.5, type);
  service.timetable = []; service.alone = true;
  service.onStop = (event, i) => { if (event === 'arrived') times[i] = Math.round(service.time * slack); };
  while (!service.finished && service.time < 3 * 3600) { autopilot(service); service.step(1 / 20); }
  known.set(key, times);
  return at();
}
