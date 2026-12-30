import type { Service } from './service';
import { ADHESION, traction } from './tram';

/** Acceleration and braking the autopilot aims for, m/s2. */
const GENTLE = 0.9;

/** What other trams mean for this one: metres until it must stand still, and whether to stay at the stop for now. */
export interface Traffic { room: number; wait: boolean }
const FREE: Traffic = { room: Infinity, wait: false };

/**
 * What it brakes with, m/s2. Gentler than the tram can do, so that the timetable built from this leaves a person room. Downhill in snow
 * there is hardly any braking to spare, so look at the steepest part just ahead.
 */
export function braking({ tram, path }: Service): number {
  const { type } = tram, down = 9.81 * Math.min(0, ...[-type.length / 2, 0, 30, 60].map((d) => path.grade(tram.s + d)));
  return Math.max(0.1, Math.min(GENTLE, Math.min(0.85 * type.maxBrake, 0.7 * ADHESION[tram.weather] * 9.81) + down));
}

/**
 * Drives a Service through the same controls a person has. On a line it drives the timetable; roaming, it
 * follows the points as they lie, calls at stops, and changes ends at the buffers.
 */
export function autopilot(service: Service, traffic: Traffic = FREE): void {
  const { tram, path } = service, { type } = tram;
  if (tram.emergency && tram.v === 0) tram.emergency = false; // stopped by the train protection: on again once the way is clear
  if (tram.backing) return tram.setNotch(-3); // it stands first, and then drives the way it looks
  if (tram.doorsOpen) {
    tram.setNotch(-5);
    if (service.boarding === 0 && !traffic.wait) service.toggleDoors();
    return;
  }
  // Already a little past the marker is as good as it gets, so serve the stop from there.
  if (service.atStop && service.toStop < 2.5) { if (service.doorMode === 'off') service.setDoorMode('asked'); if (!tram.doorsOpen) service.toggleDoors(); return; } // a switched-off door switch goes to the middle first, which on the SL95 opens them
  const buffers = path.deadEnd && path.end - tram.s - 0.2; // close up to them: at Gaustadalléen the rear is only just off the points then
  if (buffers !== false && tram.v === 0 && buffers < 2.5 && service.changeEnds()) return service.ownTrack();

  const brake = braking(service);
  /** Fastest speed now that still allows slowing to `v` in `d` metres. */
  const reach = (d: number, v: number) => Math.sqrt(v * v + 2 * brake * Math.max(0, d));

  let target = service.limit / 3.6 - 0.4;
  for (let l = path.nextLimit(tram.s); l && l.s < tram.s + 600; l = path.nextLimit(l.s)) target = Math.min(target, reach(l.s - tram.s - 3, l.v / 3.6 - 0.4));
  const holds: number[] = [];
  if (service.current) holds.push(service.toStop);
  if (buffers !== false) holds.push(buffers);
  if (traffic.room < Infinity) holds.push(traffic.room);
  const signal = service.nextSignal;
  if (signal && signal.aspect !== 'go') holds.push(signal.s - tram.s - 2);
  for (const d of holds) target = Math.min(target, d > 0.4 ? Math.max(0.35, reach(d - 1, 0)) : 0);

  if (target === 0) { tram.setNotch(-5); return; }
  const want = Math.max(-type.maxBrake, Math.min(GENTLE, (target - tram.v) * 1.2)); // the tram sees to the slope itself
  if (want < 0) tram.setNotch((want / type.maxBrake) * 5);
  else tram.setNotch(Math.min(Math.round((want / type.maxAccel) * 5), Math.floor((traction(tram.weather, tram.v, type) / type.maxAccel) * 5)), true); // no wheelspin
}
