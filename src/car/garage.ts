/**
 * The vehicles that the player got from the menu: how many there are, which of them somebody drives, and what has become of the others. Each that
 * stands about is one of the traffic's parked things (world/traffic/drivers.ts), so trams, shots, explosions and other cars find it there. No graphics
 * here: a car brings its own looks.
 */
import type { Drivers, Made, Thing, TramView } from '../world/traffic/drivers';
import type { Standing } from './around';
import type { Fagleder } from './fagleder';
import type { Make } from './makes';
import { IDLE, type Controls } from './physics';
import type { From, Stand } from './spawn';
import type { Walker } from './walker';

/** So many at once. Of more than that the one goes that has been left alone the longest, out of sight before in sight. */
export const LIMIT = 6;
/** From so near its side somebody can get in, metres. */
const REACH = 1.7;
const MOVED = 2;
const STANDING: Controls = { ...IDLE, handbrake: true };

export type Motor = Pick<Fagleder, 'car' | 'model' | 'hull' | 'mass' | 'horn' | 'beacon' | 'out' | 'step' | 'recover' | 'alight' | 'setWeather' | 'x' | 'y' | 'z' | 'dx' | 'dz' | 'vx' | 'vz' | 'shove'>;
export interface Lot {
  drivers: Pick<Drivers, 'parked' | 'wrecks' | 'leave' | 'take'>;
  /** A place for it by the player, or none. */
  place(to: From, make: Make): Stand | undefined;
  /** One to drive, with its looks, and what becomes of it when it is not needed any more. */
  car(make: Make, color: number): Motor;
  back(car: Motor, make: Make): void;
  /** What the player rides just now. */
  riding(): Thing | undefined;
  /** Whether it would be seen to go. */
  sees(x: number, y: number, z: number): boolean;
}
export interface Slot { readonly make: Make; readonly made: Made; readonly color: number; readonly car?: Motor; /** When it was last used. */ since: number; thing?: Thing; /** Seconds for which it still has to be drawn again, as it has moved. */ fresh: number }

export class Garage {
  readonly slots: Slot[] = [];
  /** The one the player drives. */
  private driven?: Slot;
  /** Those that nobody drives any more but that still roll. */
  private rolling: Slot[] = [];
  private clock = 0;

  constructor(private readonly lot: Lot) {}

  /** The car the player sits in. */
  get on(): Motor | undefined { return this.driven?.car; }
  get at(): Slot | undefined { return this.driven; }
  /** All that move by themselves, for the traffic to mind. */
  get moving(): Motor[] { return this.driven || this.rolling.length ? [...(this.driven ? [this.driven] : []), ...this.rolling].map((s) => s.car!) : NONE; }
  /** What one walks round. */
  get standing(): readonly Standing[] { return this.slots.length ? this.slots.filter((s) => s.car && s !== this.driven && !(s.thing && this.thrown(s.thing))).map((s) => s.car!) : NONE; }
  private thrown(t: Thing): boolean { return (this.lot.drivers.wrecks as readonly Thing[]).includes(t); }

  /** One more, beside the player. Nothing if there is no room for it. */
  spawn(make: Make, to: From, color = Math.random()): Stand | undefined {
    const { lot, slots } = this, at = lot.place(to, make); if (!at) return undefined;
    while (slots.length >= LIMIT) { const goes = this.spare(); if (!goes) return undefined; this.drop(goes); }
    const car = make.build && lot.car(make, color), made: Made = car ? { size: { reach: car.hull.at, r: car.hull.r } } : {}, { x, z, yaw } = at;
    if (car) { car.car.place(x, at.y, z, yaw); car.horn = car.beacon = false; car.out = true; }
    const slot: Slot = { make, made, color, car, since: ++this.clock, fresh: MOVED }; slots.push(slot);
    lot.drivers.leave({ kind: make.kind, color, city: make.id === 'citybike' || undefined, x, y: car?.car.y ?? at.y, z, yaw, pitch: at.pitch ?? 0, roll: car || make.id === 'citybike' ? 0 : 0.12, made });
    this.look();
    return at;
  }
  private spare(): Slot | undefined {
    const used = this.lot.riding()?.made, free = this.slots.filter((s) => s !== this.driven && s.made !== used), seen = (s: Slot) => { const p = s.car ?? s.thing; return p && this.lot.sees(p.x, p.y, p.z) ? 1 : 0; };
    return free.map((s) => ({ s, seen: seen(s) })).sort((a, b) => a.seen - b.seen || a.s.since - b.s.since)[0]?.s;
  }
  private drop(s: Slot): void {
    const { slots, lot } = this, { drivers } = lot; slots.splice(slots.indexOf(s), 1); this.rolling = this.rolling.filter((o) => o !== s); if (this.driven === s) this.driven = undefined;
    for (const list of [drivers.parked, drivers.wrecks] as Thing[][]) { const i = list.findIndex((t) => t.made === s.made); if (i >= 0) list.splice(i, 1); }
    if (s.car) lot.back(s.car, s.make);
  }
  /** Nothing of them is left. */
  clear(): void { while (this.slots.length) this.drop(this.slots[0]); }

  /** A car that somebody who stands there can get into, and how far off it is. */
  near(w: { x: number; y: number; z: number }): { slot: Slot; away: number } | undefined {
    let best: { slot: Slot; away: number } | undefined;
    for (const slot of this.slots) {
      const { car, thing } = slot; if (!car || slot === this.driven || Math.abs(car.y - w.y) > 2 || car.car.speed > 1 || (thing && this.thrown(thing))) continue;
      const { hull, dx, dz } = car, far = hull.at.at(-1)!, ox = w.x - car.x, oz = w.z - car.z, t = Math.max(-far, Math.min(far, ox * dx + oz * dz)), away = Math.hypot(ox - dx * t, oz - dz * t) - hull.r;
      if (away < (best?.away ?? REACH)) best = { slot, away };
    }
    return best;
  }
  enter(slot: Slot): Motor { this.look(); const car = slot.car!; this.lot.drivers.take(slot.thing ?? NOTHING); slot.thing = undefined; slot.since = ++this.clock; this.rolling = this.rolling.filter((s) => s !== slot); this.driven = slot; car.out = false; return car; }
  /** Out of it, beside it, and it brakes by itself. False if there is no room to. */
  leave(w: Walker): boolean { const { driven } = this; if (!driven?.car!.alight(w)) return false; this.end(); return true; }
  /** The player is somewhere else at once. */
  end(): void { const { driven } = this; if (!driven) return; driven.car!.out = true; driven.car!.horn = false; driven.since = ++this.clock; this.rolling.push(driven); this.driven = undefined; }

  /** One short step. `solid` is what gives way to nobody, as the van while it waits. */
  step(dt: number, c: Readonly<Controls>, trams: readonly TramView[], solid: readonly Standing[]): void {
    const { driven, rolling } = this; if (!driven && !rolling.length) return;
    for (const s of driven ? [driven, ...rolling] : rolling) { const { car } = s; car!.step(dt, s === driven ? c : STANDING, ...trams); for (const o of solid) this.clash(car!, o); s.fresh = MOVED; }
    if (rolling.length) this.rolling = rolling.filter((s) => { const { car } = s.car!; if (car.speed > 0.05 || car.airborne) return true; this.rest(s); return false; });
  }
  private rest(s: Slot): void {
    const { x, y, z, yaw } = s.car!.car; this.lot.drivers.leave({ kind: s.make.kind, color: s.color, x, y, z, yaw, pitch: 0, roll: 0, made: s.made }); this.look();
  }
  private clash(car: Motor, o: Standing): void {
    if (Math.abs(o.x - car.x) > 7 || Math.abs(o.z - car.z) > 7 || Math.abs(o.y - car.y) > 2) return;
    let deep = 0, nx = 0, nz = 0, at = 0;
    for (const a of car.hull.at) for (const b of o.hull.at) { const ox = car.x + car.dx * a - o.x - o.dx * b, oz = car.z + car.dz * a - o.z - o.dz * b, d = Math.hypot(ox, oz) || 1e-3, depth = car.hull.r + o.hull.r - d; if (depth > deep) { deep = depth; nx = ox / d; nz = oz / d; at = a; } }
    if (deep) car.shove({ nx, nz, depth: deep }, at);
  }

  /** Every picture, before they are drawn: which are still there, and whether anything has shoved them. */
  look(): void {
    const { slots, lot } = this, { drivers } = lot; if (!slots.length) return;
    const ridden = lot.riding();
    for (const s of [...slots]) {
      if (s === this.driven || this.rolling.includes(s)) continue;
      s.thing = drivers.parked.find((t) => t.made === s.made) ?? drivers.wrecks.find((t) => t.made === s.made) ?? (ridden?.made === s.made ? ridden : undefined);
      const { thing, car } = s; if (!thing) { this.drop(s); continue; } // it has gone up in flames
      if (ridden === thing) s.since = ++this.clock;
      if (!car || this.thrown(thing) || Math.hypot(thing.x - car.x, thing.z - car.z) < 1e-3) continue;
      car.car.place(thing.x, thing.y, thing.z, thing.yaw); car.car.step(1 / 60, STANDING); // walls are in its way, too
      ({ x: thing.x, y: thing.y, z: thing.z } = car.car); s.fresh = MOVED;
    }
  }
}
const NONE: never[] = [], NOTHING = {} as Thing;
