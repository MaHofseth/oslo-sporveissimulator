/**
 * Another vehicle for the one that is out ("Change vehicle" in a pause): what goes on with the trip, and where it stands when it cannot be the
 * same place. Trams run on the trams' lines and trains on the metro's, so from one to the other, or from a van too far from its tram, one roams: a train from the nearest station, and a tram from a stop near by or else the nearest track. No graphics here.
 */
import type { Link, NetworkData, StopSite } from '../map';
import { carsOn, sixCall, type Cars } from './cars';
import { isMX, MX6, SL79 } from './drives';
import { metroBlocks } from './metroblocks';
import { isMetroLine } from './metrolines';
import type { Network } from './network';
import { buildTimetable, Service } from './service';
import type { Drive } from './tram';
import { exchange, spotOf, toPlace, type Spot } from './travel';

type Place = { x: number; z: number };
/** The fagleder takes over the tram they look after from this near it, metres. */
export const TAKEOVER = 60;
/** Metres to a stop for a tram to stand there and not anywhere along its track, and how many platforms are looked at. */
const AT_STOP = 300, PLATFORMS = 12;
/** Metres: from middle to middle where two trams would meet, what is kept free before and behind, and the track there has to be ahead. */
const TOUCH = 2.1, FREE = 12, AHEAD = 25;
/** Counts as so many metres further off: a tunnel, and facing the other way. */
const TUNNEL = 150, ROUND = 6, /** The same for a platform: more than from one platform of a stop to the other as a rule. */ FACING = 35;
/** How far apart the places tried are, in metres, how much further off than the nearest, and how many. */
const APART = 12, FURTHER = 600, TRIES = 80;

/** Whether the trip goes on with the other vehicle: a tram for a tram and a train for a train, or where both can roam, as on line 13's part of the metro. */
export function stays({ mode, loose, path, tram }: Service, train: boolean): boolean {
  if (isMX(tram.type) === train) return true;
  const e = path.network.edge(path.locate(tram.s));
  return mode.kind === 'free' && !loose && !!e.third && !!e.wire;
}

/**
 * The drive with another vehicle, standing still. `was` is the tram or train that is out, driven or looked after; without `near` it is too far
 * away to go on with, and one roams from the platform or the track nearest to `to`, clear of the `others`.
 */
export function change(was: Service, type: Drive, to: Spot, others: readonly Service[], near = true): Service {
  if (near && stays(was, isMX(type))) { onTime(was); return exchange(was, type); }
  const { network, tram, time } = was, service = new Service(network, { kind: 'free', depot: network.data.depots[0].id }, tram.weather, undefined, type);
  service.time = time; // the signals keep time by it
  if (!platform(service, to, others)) closest(service, to, others);
  return service;
}

/** Whether it is on a line that others of its network run on too, so that it can go on there by itself. */
export function suits({ mode, network: { data }, tram }: Service): boolean { return mode.kind === 'line' && isMetroLine(data, data.lines.find((l) => l.id === mode.line)!) === isMX(tram.type); }
/** The tram one gets out of, for the autopilot to go on with on its line. Nothing if it roams. */
export function leave(was: Service): Service | undefined {
  if (!suits(was)) return undefined;
  const service = exchange(was, was.tram.type);
  return service.mode.kind === 'line' ? service : undefined; // off its rails it may have been over others than the line's
}

/** How many cars the metro runs on a track. */
export const carsBy = (net: NetworkData, edge: number): Cars => (net.lines.some((l) => isMetroLine(net, l) && carsOn(net, l.id).cars === 6 && l.dirs.some((d) => d.path.some((p) => p.edge === edge))) ? 6 : 3);

/** Nobody has kept the times of a tram that was only looked after: it is on time where it is, and the stops behind it do not count. */
function onTime(service: Service): void {
  const { mode, network, tram, results, route } = service;
  if (mode.kind !== 'line' || service.timetable.length) return;
  service.score = service.rough = service.speeding = service.redsPassed = 0;
  results.length = 0;
  for (const { site } of route.slice(0, service.next)) results.push({ name: site.name, error: null, late: 0, points: 0, skipped: true });
  const plan = service.timetable = buildTimetable(network, mode, tram.weather, undefined, tram.type), next = Math.min(service.next, route.length - 1);
  const from = route[next - 1], done = from ? Math.max(0, Math.min(1, (tram.s - from.s) / (route[next].s - from.s || 1))) : 1, before = plan[next - 1] ?? 0;
  const shift = service.time - (before + (plan[next] - before) * done);
  service.timetable = plan.map((t) => t + shift); // times are shared between trips, so never change the list itself
}

/** The ways a tram's lines run, or a metro train's: never into a depot or against the traffic. */
function ways({ data }: Network, train: boolean): Link[] {
  const by = new Map<string, Link>();
  for (const l of data.lines) if (isMetroLine(data, l) === train) for (const d of l.dirs) for (const p of d.path) by.set(`${p.edge},${p.dir}`, p);
  return [...by.values()];
}

/** The platforms of the trams' lines or the metro's round a place, the nearest first, and of two at one station the one facing the same way. */
export function platforms(network: Network, to: Spot, train: boolean): { site: StopSite; off: number }[] {
  const { stops, lines } = network.data, called = new Set(lines.filter((l) => isMetroLine(network.data, l) === train).flatMap((l) => l.dirs.flatMap((d) => d.stops)));
  return [...called].map((i) => { const site = stops[i], p = spotOf(network, site), off = Math.hypot(p.x - to.x, p.z - to.z); return { site, off, cost: off + (1 - p.dx * to.dx - p.dz * to.dz) * FACING }; }).sort((a, b) => a.cost - b.cost);
}
/** Stands at the marker of the nearest platform where there is room, for the doors to be opened at once. False if there is none, or for a tram only one far off. */
function platform(service: Service, to: Spot, others: readonly Service[]): boolean {
  const { network, tram: { type } } = service, train = isMX(type), bodies = others.map((o) => body(o));
  // Six cars only where six call, and the SL79 has doors on its right alone.
  const near = platforms(network, to, train).filter(({ site, off }) => (train || off < AT_STOP) && (type !== MX6 || sixCall(network.data, site)) && (type !== SL79 || site.side > 0)).slice(0, PLATFORMS);
  const put = ({ site }: { site: StopSite }) => { toPlace(service, site); service.travelled = 0; return fits(service, train); }; // nobody has used fast travel
  return near.some((p) => put(p) && clear(service, bodies)) || (train && near.some(put)); // a train that stands at every one of them goes (Fleet.makeRoom)
}

/** Puts a tram that roams down on the track nearest to a place, with its middle there, where there is room for all of it. */
export function closest(service: Service, to: Spot, others: readonly Service[] = []): void {
  const { network, tram: { type: { length } } } = service, train = isMX(service.tram.type), spots: { link: Link; at: number; x: number; z: number; cost: number }[] = [];
  let least = Infinity;
  for (const link of ways(network, train)) {
    const { p, length: whole, tunnel } = network.edge(link), n = p.length / 2 - 1;
    for (let i = 0; i <= n; i++) {
      const x = p[i * 2], z = p[i * 2 + 1], off = Math.hypot(x - to.x, z - to.z) + (tunnel ? TUNNEL : 0);
      if (off > least + FURTHER) continue;
      const a = Math.min(i, n - 1) * 2, dx = (p[a + 2] - p[a]) * link.dir, dz = (p[a + 3] - p[a + 1]) * link.dir, cost = off + (1 - (dx * to.dx + dz * to.dz) / (Math.hypot(dx, dz) || 1)) * ROUND / 2;
      least = Math.min(least, cost);
      spots.push({ link, at: ((link.dir === 1 ? i : n - i) / n) * whole, x, z, cost });
    }
  }
  if (!spots.length) throw new Error('No track for this vehicle');
  spots.sort((a, b) => a.cost - b.cost);
  const bodies = others.map((o) => body(o)), tried: typeof spots = [];
  const put = ({ link, at }: { link: Link; at: number }) => service.relocate(link, at + length / 2);
  for (const s of spots) {
    if (tried.some((t) => t.link.dir === s.link.dir && Math.hypot(t.x - s.x, t.z - s.z) < APART && (t.link.edge === s.link.edge || t.cost + 1 < s.cost && Math.hypot(t.x - s.x, t.z - s.z) < 1))) continue;
    if (tried.push(s) > TRIES) break;
    put(s);
    if (fits(service, train) && clear(service, bodies)) return;
  }
  // Every place near by is taken: whoever stands at the nearest one that is long enough goes (Fleet.makeRoom).
  for (const s of tried) { put(s); if (fits(service, train)) return; }
  put(spots[0]);
}

/** Whether all of it stands on track of its own, with some more ahead. */
function fits({ path, tram, network }: Service, train: boolean): boolean {
  const { length } = tram.type;
  if (tram.s - length < path.begin || path.end - tram.s < AHEAD) return false;
  for (let back = -AHEAD; back <= length; back += 5) { const e = network.edge(path.locate(tram.s - back)); if (e.depot || (train ? !e.third : e.third && !e.wire)) return false; }
  return true;
}
/** Whether nobody stands there, or so near that one could not set off, and no metro train has been given that track. */
function clear(service: Service, others: readonly ReturnType<typeof body>[]): boolean {
  const mine = body(service, FREE);
  return !others.some((o) => o.some((b) => mine.some((m) => Math.hypot(m.x - b.x, m.z - b.z) < TOUCH && Math.abs(m.y - b.y) < 3))) && metroBlocks(service.network).mayAppear(service);
}
/** Places along the middle of a tram, and `more` metres before and behind it. */
function body({ path, tram }: Service, more = 0): (Place & { y: number })[] { const out = []; for (let back = -more; back <= tram.type.length + more; back += 2) out.push(path.pose(tram.s - back)); return out; }
