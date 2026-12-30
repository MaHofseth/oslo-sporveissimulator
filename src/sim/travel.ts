import type { DepotData, EdgeData, Link, StopSite, NetworkData } from '../map';
import type { Network } from './network';
import { RailPath } from './railpath';
import { STOP_MARGIN, Service } from './service';
import type { Drive } from './tram';
import type { Street } from '../world/traffic/drivers';

/** A place and the way to face there. */
export interface Spot { x: number; z: number; dx: number; dz: number; /** Its height, where there may be tracks on several levels. */ y?: number }
/** One platform of a stop: where its trams go, or nothing if they end here. */
export interface Platform { site: StopSite; towards: string[]; /** First stop that way. */ next?: string; lines: string[] }
/** Somewhere to travel to: a named stop with all its platforms, or a depot. */
export interface Place { name: string; x: number; z: number; platforms: Platform[]; depot?: DepotData }

const front = (network: Network, at: { edge: number; dir: 1 | -1; s: number }) => (at.dir === 1 ? at.s : network.edge(at).length - at.s);
export const spotOf = (network: Network, at: { edge: number; dir: 1 | -1; s: number }): Spot => network.pose(at.edge, at.s, at.dir);

/** Every stop by name, then the depots. `keep` leaves some platforms out, as the start menu's tram and metro maps do. */
export function places(network: Network, keep: (site: StopSite) => boolean = () => true): Place[] {
  const { stops, lines, depots } = network.data, by = new Map<string, StopSite[]>();
  /** Which lines call at each platform, and where they go on to from it the first time. */
  const calling = new Map<StopSite, { id: string; to: string; next?: StopSite }[]>();
  for (const l of lines) for (const d of l.dirs) {
    const met = new Set<StopSite>();
    d.stops.forEach((i, k) => { const site = stops[i]; if (met.has(site)) return; met.add(site); const to = { id: l.id, to: d.to, next: stops[d.stops[k + 1]] }, list = calling.get(site); if (list) list.push(to); else calling.set(site, [to]); });
  }
  for (const site of stops) if (keep(site)) by.set(site.name, [...(by.get(site.name) ?? []), site]);
  const out: Place[] = [...by].sort(([a], [b]) => a.localeCompare(b, 'nb')).map(([name, sites]) => {
    const at = sites.map((site) => spotOf(network, site)), mean = (k: 'x' | 'z') => at.reduce((sum, p) => sum + p[k], 0) / at.length;
    return { name, ...onTrack(mean('x'), mean('z'), sites[0]), platforms: sites.map((site) => platform(site)) };
  });
  return out.concat(depots.map((depot) => ({ name: depot.name, ...spotOf(network, depot.start), platforms: [], depot })));

  /** The middle of a stop may be beside the rails, if its platforms are in several streets. */
  function onTrack(x: number, z: number, site: StopSite): { x: number; z: number } {
    // Any sample within five metres keeps the mean. Most stops have one on their own track.
    const local = network.data.edges[site.edge].p;
    for (let i = 0; i < local.length; i += 2) {
      if ((local[i] - x) ** 2 + (local[i + 1] - z) ** 2 < 25) return { x, z };
    }
    let best = Infinity, at = { x, z };
    for (const { p } of network.data.edges) for (let i = 0; i < p.length; i += 2) { const d = (p[i] - x) ** 2 + (p[i + 1] - z) ** 2; if (d < best) { best = d; at = { x: p[i], z: p[i + 1] }; } }
    return best < 25 ? { x, z } : at;
  }
  function platform(site: StopSite): Platform {
    const calls = calling.get(site) ?? [], onward = calls.filter((c) => c.next);
    if (calls.length) return { site, lines: [...new Set(calls.map((c) => c.id))], next: onward[0]?.next!.name, towards: [...new Set(onward.map((c) => c.to))] };
    let found = false, lead: string | undefined; // following the track takes a while, and the menu asks for few of them
    const led = () => { if (!found) { found = true; lead = after(site); } return lead; };
    return { site, lines: [], get next() { return led(); }, get towards() { const to = led(); return to ? [to] : []; } };
  }
  /** Where the track leads from a platform no line calls at. */
  function after(site: StopSite): string | undefined {
    const at = front(network, site);
    return new RailPath(network, site, at).stops.find((a) => a.s > at + 1 && a.site.name !== site.name)?.site.name;
  }
}

/** Roaming: stand at a platform, or where trams wait at a depot. */
export function toPlace(service: Service, at: StopSite | DepotData): void {
  if (service.mode.kind === 'line') throw new Error('A tram on a line stays on its route');
  const spot = 'start' in at ? at.start : at;
  service.travelled++;
  const shift = 'start' in at ? 0 : service.shiftAt(at);
  service.relocate({ edge: spot.edge, dir: spot.dir }, front(service.network, spot) + shift);
}

/**
 * On a line: stand at stop `index` of the route, on time. Stops jumped over count neither way. Going back undoes
 * what was earned from there on, so nothing can be earned twice.
 */
export function toStop(service: Service, index: number): void {
  const { mode, route, results, timetable } = service, stop = route[index];
  if (mode.kind !== 'line' || !stop) throw new Error('There is no such stop on this trip');
  for (const r of results.splice(index)) service.score -= r.points;
  while (results.length < index) results.push({ name: route[results.length].site.name, error: null, late: 0, points: 0, skipped: true });
  service.next = index; service.finished = false;
  const path = service.path.laidOut;
  service.travelled++;
  service.relocate(path[0], stop.s, path);
  // Times are shared between trips, so never change the list itself.
  const shift = service.time - timetable[index];
  service.timetable = timetable.map((t) => t + shift);
}

/** Another type of tram for the one that is out, in the same place and on the same trip: it stands there with the doors shut, and the score, the stops and the times are as they were. */
export function exchange(was: Service, type: Drive): Service {
  const { network, mode, tram, path, loose } = was, service = new Service(network, mode, tram.weather, undefined, type), at = path.locate(tram.s);
  const { next, score, time, timetable, speeding, rough, redsPassed, travelled } = was;
  Object.assign(service, { next, score, time, timetable, speeding, rough, redsPassed, travelled });
  service.results.push(...was.results);
  if (mode.kind === 'line') for (const r of service.results.splice(next)) service.score -= r.points; // a stop it was serving is served again
  service.tram.passengers = Math.min(tram.passengers, type.capacity);
  if (loose) toTrack(service, (back) => loose.pose(back));
  else if (mode.kind === 'line') service.relocate(service.path.laidOut[0], tram.s, service.path.laidOut);
  else service.relocate({ edge: at.edge, dir: at.dir }, front(network, at));
  return service;
}

/** Rails this close beside the middle of the tram are under it, metres. The other track of a street is some 3.5 m away. */
const OVER = 2.5;

/**
 * Back on the rails from wherever it has been driven. `pose` gives the tram as it stands, by metres behind its nose.
 * Over rails it goes down on those, where it is and facing as it does; if they are not the line's own, it leaves the line.
 * Away from any, a tram on a line goes to the nearest place along it, and one that roams to the nearest track.
 */
export function toTrack(service: Service, pose: (back: number) => Spot): void {
  const { mode, network, route, results } = service, to = pose(0), { length } = service.tram.type;
  const path = mode.kind === 'line' ? service.path.laidOut : [];
  const first = route[0]?.s ?? 0, last = route.at(-1)?.s ?? 0;

  // Any part of the tram may be over the rails, but the nose counts most: halfway over to the next track, that is the one meant.
  // Rails that run its way come before those it only lies across.
  const under = { own: { cost: Infinity, link: path[0], at: 0 }, any: { cost: Infinity, link: path[0], at: 0 } };
  for (let back = 0; back <= length; back += 2) {
    const from = pose(back);
    const look = (l: Link, start: number, best: { cost: number; link: Link; at: number }, oneWay: boolean) => {
      if (beyond(network, l.edge, from) > OVER) return;
      const hit = nearest(network, l.edge, from);
      if (hit.off > OVER) return;
      const p = network.pose(l.edge, hit.s, l.dir), along = p.dx * from.dx + p.dz * from.dz;
      if (oneWay && along < 0) return;
      if (from.y !== undefined && Math.abs(p.y - from.y) > 3) return; // on another level, in a tunnel below or on a bridge above
      const cost = hit.off + (1 - Math.abs(along)) * 6 + back * 0.3, dir = along < 0 ? (-l.dir as 1 | -1) : l.dir;
      if (cost < best.cost) Object.assign(best, { cost, link: { edge: l.edge, dir }, at: start + (dir === 1 ? hit.s : network.edge(l).length - hit.s) + back });
    };
    network.data.edges.forEach((e, edge) => { if (!e.tunnel || to.y !== undefined) look({ edge, dir: 1 }, 0, under.any, false); });
    let start = 0;
    for (const l of path) { look(l, start, under.own, true); start += network.edge(l).length; }
  }
  const { own, any } = under, onLine = own.cost < Infinity && own.cost <= any.cost + 0.7 && own.at > first - length && own.at < last + length;
  if (mode.kind === 'line' && (onLine || any.cost === Infinity)) {
    let at = own.at;
    if (!onLine) {
      let best = Infinity, start = 0;
      for (const l of path) {
        // Only the part of it between the first stop and the last, which may begin or end halfway along it.
        const whole = network.edge(l).length, a = first - start, b = last - start, { off, s } = l.dir === 1 ? nearest(network, l.edge, to, a, b) : nearest(network, l.edge, to, whole - b, whole - a);
        if (off < best) { best = off; at = start + (l.dir === 1 ? s : whole - s); }
        start += whole;
      }
    }
    at = Math.max(first, Math.min(last, at));
    const ahead = route.findIndex((r) => r.s > at + 3);
    let index = ahead < 0 ? route.length - 1 : ahead;
    if (index < route.length - 1 && results[index]?.error != null && route[index].s - at < STOP_MARGIN) index++; // served a little short of its marker
    for (const r of results.splice(index)) service.score -= r.points;
    while (results.length < index) results.push({ name: route[results.length].site.name, error: null, late: 0, points: 0, skipped: true });
    service.next = index;
    return service.relocate(path[0], at, path);
  }
  if (any.cost === Infinity) {
    let best = Infinity;
    network.data.edges.forEach((e, edge) => {
      if (e.depot || e.tunnel || beyond(network, edge, to) >= best) return;
      const { off, s } = nearest(network, edge, to);
      if (off >= best) return;
      const p = network.pose(edge, s), dir = p.dx * to.dx + p.dz * to.dz >= 0 ? 1 : -1;
      best = off; any.link = { edge, dir }; any.at = dir === 1 ? s : e.length - s;
    });
  }
  if (mode.kind === 'line') service.leaveLine();
  service.relocate(any.link, any.at);
  if (service.path.end < any.at) service.relocate(any.link, service.path.end - 1); // its nose was past the buffers
}

/** The corners of the box round each edge, by network. */
const boxes = new WeakMap<Network, Float64Array>();
/** How far a place is outside the box round a track at least: so most tracks need no closer look. */
function beyond(network: Network, edge: number, to: { x: number; z: number }): number {
  let b = boxes.get(network);
  if (!b) {
    boxes.set(network, b = new Float64Array(network.data.edges.length * 4));
    for (const [i, { p }] of network.data.edges.entries()) { let x = Infinity, z = Infinity, X = -Infinity, Z = -Infinity; for (let k = 0; k < p.length; k += 2) { x = Math.min(x, p[k]); X = Math.max(X, p[k]); z = Math.min(z, p[k + 1]); Z = Math.max(Z, p[k + 1]); } b.set([x, z, X, Z], i * 4); }
  }
  const i = edge * 4;
  return Math.hypot(Math.max(0, b[i] - to.x, to.x - b[i + 2]), Math.max(0, b[i + 1] - to.z, to.z - b[i + 3]));
}
/** How far a place is from a track, and where along it that is, from node a. Looks only between `from` and `until`, if given: infinitely far if that is none of it. */
function nearest(network: Network, edge: number, to: { x: number; z: number }, from = 0, until = Infinity): { off: number; s: number } {
  const { p, length } = network.data.edges[edge], n = p.length / 2 - 1;
  let best = Infinity, s = 0;
  for (let i = 0; i < n; i++) {
    const x = p[i * 2], z = p[i * 2 + 1], dx = p[i * 2 + 2] - x, dz = p[i * 2 + 3] - z;
    const low = Math.max(0, (from / length) * n - i), high = Math.min(1, (until / length) * n - i);
    if (low > high) continue;
    const t = Math.max(low, Math.min(high, ((to.x - x) * dx + (to.z - z) * dz) / (dx * dx + dz * dz || 1)));
    const off = Math.hypot(x + dx * t - to.x, z + dz * t - to.z);
    if (off < best) { best = off; s = ((i + t) / n) * length; }
  }
  return { off: best, s };
}

type Streets = (x: number, z: number) => readonly Street[];
/** How high a street lies at a place. */
type Level = (at: Spot) => number | undefined;
/** Counts as so many metres further off: a street on a bridge over the place, or under it, is near on the map only. */
const climb = (to: Spot, at: Spot, level?: Level): number => { const y = to.y === undefined ? undefined : level?.(at); return y === undefined ? 0 : Math.max(0, Math.abs(y - to.y!) - 2) * 15; };
/** Those in the map tiles at a place and round it. */
export function streetsNear(streets: Streets, to: { x: number; z: number }): Set<Street> {
  const near = new Set<Street>();
  for (const x of [-200, 0, 200]) for (const z of [-200, 0, 200]) for (const street of streets(to.x + x, to.z + z)) if (!street.low) near.add(street); // it may be in the next tile
  return near;
}

/** Counts as so many metres further off: by a zebra crossing or the mouth of another street, where nobody parks. That is within 5 m of its edge, and a van is some 5 m long. */
const CORNER = 15, CLEAR = 7.5;
/** The most that a street higher up or lower down counts as further off: enough to stay off a bridge over the stop, and on a hillside, as at Holmenkollen, the near one still wins. */
const OTHER = 25;
/**
 * For a car to wait: by the right-hand edge of a street, as near as can be to any of the places `by`, where nothing is `taken`. Which way it
 * faces, and how near `to` it is, settle only what is much the same otherwise. Further off only where nothing nearer will do, as at Sognsvann,
 * where the station lies among paths. `mouths` are the zebra crossings and driveways.
 */
export function besideStreet(streets: Streets, to: Spot, taken: (at: Spot) => boolean, level?: Level, by: readonly { x: number; z: number }[] = [to], mouths: Streets = () => []): Spot | undefined {
  const near = streetsNear(streets, to), others = [...near, ...streetsNear(mouths, to)], spots: { cost: number; far: number; street: Street; at: Spot }[] = [];
  for (const street of near) for (let i = 0, { p, w, o } = street; i + 3 < p.length; i += 2) {
    const length = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]), ux = (p[i + 2] - p[i]) / length, uz = (p[i + 3] - p[i + 1]) / length;
    for (let t = 4; t <= length - 4; t += 3) for (const k of o ? [1] : [1, -1]) {
      const dx = ux * k, dz = uz * k, side = Math.max(w / 4, w / 2 - 1.3), x = p[i] + ux * t - dz * side, z = p[i + 1] + uz * t + dx * side;
      let off = Infinity;
      for (const b of by) off = Math.min(off, Math.hypot(x - b.x, z - b.z));
      const along = dx * to.dx + dz * to.dz;
      if (off < 260) spots.push({ cost: off + (1 - Math.abs(along)) * 5 + (along < 0 ? 3 : 0) + Math.hypot(x - to.x, z - to.z) * 0.02 + Math.min(OTHER, climb(to, { x, z, dx, dz }, level)), far: Number(off >= 150), street, at: { x, z, dx, dz } });
    }
  }
  let best: (typeof spots)[number] | undefined, least = Infinity;
  for (const s of spots.sort((a, b) => a.far - b.far || a.cost - b.cost)) {
    if (best && (s.far > best.far || s.cost >= least)) break;
    if (taken(s.at)) continue;
    const cost = s.cost + (corner(others, s.street, s.at) ? CORNER : 0);
    if (cost < least) { best = s; least = cost; }
  }
  return best?.at;
}
/** Whether a place on one street is too near where another, or a zebra crossing, crosses it or runs into it. */
export function corner(streets: Iterable<Street>, own: Street, { x, z, dx, dz }: Spot): boolean {
  for (const street of streets) if (street !== own) for (let i = 0, { p, w } = street; i + 3 < p.length; i += 2) {
    const ux = p[i + 2] - p[i], uz = p[i + 3] - p[i + 1], l = Math.hypot(ux, uz) || 1;
    if (Math.abs(ux * dx + uz * dz) > 0.8 * l) continue; // the same street going on, or the other half of it
    const t = Math.max(0, Math.min(1, ((x - p[i]) * ux + (z - p[i + 1]) * uz) / (l * l)));
    if (Math.hypot(p[i] + ux * t - x, p[i + 1] + uz * t - z) < w / 2 + CLEAR) return true;
  }
  return false;
}

/** Places along the middle of every track about, 2 m apart. Those in tunnels are in nobody's way. */
export function railsNear(edges: readonly EdgeData[], to: { x: number; z: number }): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [];
  for (const { p, tunnel } of edges) if (!tunnel) for (let i = 0; i < p.length; i += 2) if (Math.abs(p[i] - to.x) < 400 && Math.abs(p[i + 1] - to.z) < 400) out.push({ x: p[i], z: p[i + 1] });
  return out;
}

/** For a car: the nearest street, on the right-hand side of it, facing about the same way where the street allows. */
export function nearestStreet(streets: Streets, to: Spot, level?: Level): Spot | undefined {
  let best = Infinity, spot: Spot | undefined;
  for (const { p, w, o } of streetsNear(streets, to)) for (let i = 0; i + 3 < p.length; i += 2) {
    let dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1];
    const length = Math.hypot(dx, dz);
    if (length < 8) continue; // room to stand straight
    dx /= length; dz /= length;
    const t = Math.max(4, Math.min(length - 4, (to.x - p[i]) * dx + (to.z - p[i + 1]) * dz)), x = p[i] + dx * t, z = p[i + 1] + dz * t; let d = Math.hypot(x - to.x, z - to.z);
    if (d >= best || (d += climb(to, { x, z, dx, dz }, level)) >= best) continue;
    best = d;
    const k = !o && dx * to.dx + dz * to.dz < 0 ? -1 : 1, side = o ? 0 : w / 4;
    dx *= k; dz *= k;
    spot = { x: x - dz * side, z: z + dx * side, dx, dz };
  }
  return spot;
}

/** Letters people without a Norwegian keyboard can type: "ostbane" finds "Østbanehallen". */
export const fold = (text: string): string => text.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/aa/g, 'a').replace(/[^a-z0-9]+/g, ' ').trim();

/** The very name first, then names where every word of the query starts a word, then those that only contain it somewhere. Keeps their order otherwise. */
export function search<T extends { name: string }>(list: readonly T[], query: string): T[] {
  const words = fold(query).split(' ').filter(Boolean);
  if (!words.length) return [...list];
  const rank = (name: string) => {
    const text = ` ${fold(name)}`;
    if (!words.every((w) => text.includes(w))) return 9;
    if (text === ` ${words.join(' ')}`) return -1;
    return text.startsWith(` ${words[0]}`) ? 0 : words.every((w) => text.includes(` ${w}`)) ? 1 : 2;
  };
  return list.map((item) => ({ item, at: rank(item.name) })).filter((r) => r.at < 9).sort((a, b) => a.at - b.at).map((r) => r.item);
}

/** The square all the track lies in, and some way round it: how far the map can be moved. */
export function extent({ edges }: NetworkData, round = 400): [x0: number, z0: number, x1: number, z1: number] {
  const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { p } of edges) for (let i = 0; i < p.length; i += 2) { box[0] = Math.min(box[0], p[i]); box[1] = Math.min(box[1], p[i + 1]); box[2] = Math.max(box[2], p[i]); box[3] = Math.max(box[3], p[i + 1]); }
  return [box[0] - round, box[1] - round, box[2] + round, box[3] + round];
}
