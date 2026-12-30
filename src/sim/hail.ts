/**
 * Somebody on foot waves at a tram, and its driver lets them on: whether it can stop for them, where, which door opens, and how long it waits.
 * A tram that stands opens where it is. One on its way calls at its stop, if that is just ahead, or stops beside them, but only gently and never
 * where a tram has no business standing: among points, across a street, in a tunnel, just past a signal, or too near another tram. No graphics here.
 */
import { opens, type DoorPlan } from '../vehicle/plan';
import { braking, type Traffic } from './autopilot';
import { STOP_MARGIN, STOP_WINDOW, type Service } from './service';

export interface Place { readonly x: number; readonly y: number; readonly z: number }
/** A street as the map tiles have it, as far as a tram has to keep off it. */
export interface Lane { p: readonly number[]; low?: 1 }
export interface Hail {
  readonly who: Place;
  /** Where its front is to stand. Without it, it calls at its stop, or stands already. */ readonly at?: number;
  readonly side: 1 | -1; /** Of the plan's doors. */ readonly door: number; /** Metres behind the nose. */ readonly back: number;
  /** The doors stand open for them. */ open: boolean;
  /** They are on board, and find their way about. */ aboard?: boolean;
  /** Seconds it has been on its way or has waited in vain, and all in all. */ waited: number; all: number;
  /** How far off they were. */ far: number;
}

/** Metres: how far from the track somebody can be, how far along it a door may be from them, and the same where it calls at its stop. */
const ASIDE = 14, ALONG = 10, WALKS = 45;
/** Metres: how far ahead it looks for a place, what stays free before and behind it, and how near another track is not to be. */
const LOOKS = 90, SPARE = 2, TOUCH = 2.7;
/** Metres after a signal that belong to what it guards. */
const GUARDS = 25;
/** Seconds: a driver takes to see it, waits, waits at the most while they come nearer or stand at the door, and tries to get there. */
const NOTICES = 0.6, WAITS = 20, MOST = 45, TRIES = 120;
/** On board, the driver also waits for somebody who is on the way to the cab. */
const MOST_ABOARD = 75;
/** At the door, metres. */
const DOOR = 4;

/** Whether the driver stops for them, and how. `room` is how far it may go for other trams, and `streets` those round a place. */
export function hailed(service: Service, who: Place, doors: readonly DoorPlan[], room = Infinity, streets?: (x: number, z: number) => readonly Lane[]): Hail | undefined {
  const { tram, path, network } = service, { s, v, type: { length } } = tram;
  if (service.loose || tram.backing || tram.emergency || tram.rear) return undefined;
  const me = beside(service, who); if (!me) return undefined;
  const nearest = (front: number, side: 1 | -1) => { let door = -1, off = Infinity; doors.forEach((d, i) => { const far = Math.abs(front - d.d - me.s); if (opens(d, side) && far < off) { off = far; door = i; } }); return { door, off, side }; };
  const on = (front: number, side: 1 | -1) => { const own = nearest(front, side); return own.door < 0 ? nearest(front, -side as 1 | -1) : own; }; // some have doors on one side only
  const make = ({ door, side }: { door: number; side: 1 | -1 }, open: boolean, at?: number): Hail | undefined => (door < 0 ? undefined : { who, at, side, door, back: doors[door].d, open, waited: 0, all: 0, far: Infinity });

  const here = path.stops.find((a) => Math.abs(a.s - s) <= STOP_WINDOW), train = !!network.edge(path.locate(s)).third;
  if (v === 0 && tram.doorsOpen) return make(on(s, here?.site.side ?? me.side), true);
  if (v === 0) {
    const to = on(s, service.atStop ? service.current!.site.side : here?.site.side ?? me.side);
    if (here ? to.off < WALKS : !train && to.off <= ALONG && !network.edge(path.locate(s)).tunnel) return make(to, false, s);
  }

  // Its stop, if it would come to that first, or very soon after.
  const front = me.s + doors[on(s, me.side).door].d, stop = service.current;
  if (stop && service.toStop > -SPARE && stop.s < front + STOP_MARGIN) { const to = on(stop.s, stop.site.side); return to.off < WALKS ? make(to, false) : undefined; }
  if (train || (network.edge(path.locate(s)).metro && !stop)) return undefined;

  const signal = service.nextSignal, least = v ? s + v * NOTICES + (v * v) / (2 * braking(service)) + 1 : s + 1;
  const most = Math.min(s + LOOKS, s + room, path.end - 5, signal && signal.aspect !== 'go' ? signal.s - 2 : Infinity, me.off < TOUCH ? me.s - 3 : Infinity, stop ? stop.s - STOP_MARGIN - 1 : Infinity); // nearer to its stop the doors would open for that
  if (least > most) return undefined;
  const bad = standing(service, least - length - SPARE, most + SPARE, streets); let best: { cost: number; at: number; to: ReturnType<typeof on> } | undefined;
  for (let at = least; at <= most; at++) {
    const to = on(at, me.side), cost = to.off + doors[to.door].d * 0.1;
    if (to.off <= ALONG && (!best || cost < best.cost) && !bad(at - length - SPARE, at + SPARE) && !path.signals.some((g) => g.s < at && g.s > at - length - GUARDS)) best = { cost, at, to };
  }
  return best && make(best.to, false, best.at);
}

/** Where along its track somebody is, how far from it, and on which side: 1 right, -1 left. Nothing if they are too far off, or on another level. */
function beside({ tram, path }: Service, who: Place): { s: number; off: number; side: 1 | -1 } | undefined {
  let off = Infinity, at = 0;
  for (let s = tram.s - tram.type.length; s <= Math.min(path.end, tram.s + LOOKS); s++) { const p = path.pose(s), d = Math.hypot(p.x - who.x, p.z - who.z); if (d < off && Math.abs(p.y - who.y) < 4) { off = d; at = s; } }
  if (off > ASIDE) return undefined;
  const p = path.pose(at); return { s: at, off, side: (who.x - p.x) * -p.dz + (who.z - p.z) * p.dx < 0 ? -1 : 1 };
}

/** Where on its way it must not stand, between two places on the odometer: asks whether there is such a place in a stretch of it. */
function standing({ path, network }: Service, from: number, to: number, streets?: (x: number, z: number) => readonly Lane[]): (a: number, b: number) => boolean {
  const own = new Set(path.edgesOn(from - 60, to - from + 120)), at: { s: number; bad: boolean }[] = [], mid = path.pose((from + to) / 2), reach = (to - from) / 2 + 10;
  const others = network.data.edges.filter((e, i) => { if (own.has(i)) return false; for (let k = 0; k < e.p.length; k += 2) if (Math.hypot(e.p[k] - mid.x, e.p[k + 1] - mid.z) < reach) return true; return false; });
  const lanes = new Set<Lane>(); if (streets) for (let s = from; s <= to; s += 20) { const p = path.pose(s); for (const l of streets(p.x, p.z)) if (!l.low) lanes.add(l); }
  for (let s = Math.max(from, path.begin); s <= to; s++) {
    const e = network.edge(path.locate(s)), p = path.pose(s), q = path.pose(s + 1);
    let bad = !!(e.tunnel || e.depot || e.third);
    for (const { p: o, y } of others) for (let k = 0; !bad && k < o.length; k += 2) if (Math.abs(o[k] - p.x) < TOUCH && Math.abs(o[k + 1] - p.z) < TOUCH && Math.abs(y[k / 2] - p.y) < 3) bad = Math.hypot(o[k] - p.x, o[k + 1] - p.z) < TOUCH;
    for (const { p: o } of lanes) for (let k = 0; !bad && k + 3 < o.length; k += 2) bad = crosses(p.x, p.z, q.x, q.z, o[k], o[k + 1], o[k + 2], o[k + 3]);
    at.push({ s, bad });
  }
  return (a, b) => at.some((o) => o.bad && o.s >= a && o.s <= b);
}
/** Whether two short lines cross each other, and not nearly side by side, as a street does that the track lies in. */
function crosses(ax: number, az: number, bx: number, bz: number, cx: number, cz: number, dx: number, dz: number): boolean {
  const ux = bx - ax, uz = bz - az, vx = dx - cx, vz = dz - cz, over = ux * vz - uz * vx;
  if (Math.abs(over) < 0.5 * Math.hypot(ux, uz) * Math.hypot(vx, vz)) return false;
  const t = ((cx - ax) * vz - (cz - az) * vx) / over, w = ((cx - ax) * uz - (cz - az) * ux) / over;
  return t >= 0 && t <= 1 && w >= 0 && w <= 1;
}

/** One step of it: how far the tram has left to go for them, and whether it stays. Nothing once it is over and the driver goes on. `apart`: the doors have been opened away from a stop. */
export function waits(h: Hail, service: Service, dt: number, apart: (side: 1 | -1) => void): Traffic | undefined {
  const { tram, path } = service; h.waited += dt; h.all += dt;
  if (!h.open) {
    if (h.waited > TRIES) return undefined;
    if (tram.doorsOpen) h.open = true;
    else if (h.at !== undefined) {
      if (tram.v > 0 || h.at - tram.s > 2) return { room: h.at - tram.s, wait: true };
      const { side } = h; service.workDoors(side, h.door);
      if (!tram.doorsOpen) return undefined;
      if (!service.current || Math.abs(service.toStop) > STOP_WINDOW) apart(side);
      h.open = true;
    } else return { room: Infinity, wait: true };
    h.waited = h.all = 0;
  }
  if (!tram.doorsOpen) return undefined;
  const p = path.pose(tram.s - h.back), far = Math.hypot(p.x - h.who.x, p.z - h.who.z);
  if (!h.aboard && h.all < MOST && (far < DOOR || far < h.far - 0.5 * dt)) h.waited = Math.min(h.waited, WAITS - 4);
  h.far = far;
  if (h.waited > WAITS || h.all > MOST_ABOARD) return undefined;
  tram.doorSwitch?.hold(h.door);
  return { room: 0, wait: true };
}
/** Whoever is on board does something that the driver waits for, be it on the way to the cab or at a door. */
export function stays(h: Hail): void { h.waited = Math.min(h.waited, WAITS - 6); }
