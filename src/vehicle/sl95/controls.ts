/** What the SL95's desk does that the others do not: after the drivers' manual, by the numbers of its switches and lamps. */
import * as THREE from 'three';
import { dark } from '../../shade/dark';
import { DoorHandles } from '../../sim/doors';
import { amiss, faultsOf } from '../../sim/faults';
import type { Tram } from '../../sim/tram';
import type { Shown } from '../cab/screens';
import { at } from '../mesh';
import { Desk } from '../old/controls';
import type { Item } from '../old/desk';
import { ALARMS, FUSES, HEATS, litBy, TURNS, type Fuse, type Turn } from './above';
import { AIM, FOOT, SLIDE } from './cab';
import { SIDES } from './desk';

/** How far the footboard goes up and down from where it is at first, metres, and how fast. */
const RAISE = 0.05, LIFT = 0.025;
/** A mirror takes this long to fold, in seconds; it turns in towards the side by so much. The glass can be aimed this far to each side, in radians, and so fast. */
const FOLD = 1.6, IN = 1.15, AIMED = 0.25, TURN = 0.09;
/** Seconds between two strokes of the wipers in each of the two steps of interval. */
const PAUSES = [9, 4];

const handles = (tram: Tram): DoorHandles | undefined => (tram.doorSwitch instanceof DoorHandles ? tram.doorSwitch : undefined);

export class Sl95Desk extends Desk {
  /** Switches of its own. `climate` is ventilation, on or off; `steps` the light over the counter: on, by itself in the dark, or off. */
  private readonly has = { left: false, right: false, climate: 1, warmMirrors: false, warmFoot: false, steps: 1, seen: false };
  /** The glass of the mirrors: how far it is turned out and down. */
  readonly aim = { out: 0, down: 0 };
  private foot = 0;
  /** Over the driver (above.ts): the breakers that are out, the switches that have been turned, those that spring back and which way they go, and the heating. */
  private readonly up = { out: new Set<Fuse>(FUSES.filter((f) => 'out' in f).map((f) => f.id)), turned: new Set<Turn>(), way: { automat: 1, arm: 1 }, test: false, front: false, degrees: 2, heating: 2 };
  /** The faults that were there when the driver last looked, by the lamps that were lit. */
  private known = '';

  /** The mirrors that are folded in, left and right: nothing is seen in them. */
  get folded(): readonly [left: boolean, right: boolean] { return [this.has.left, this.has.right]; }

  override get turning(): number { return this.up.test ? this.blink && 2 : super.turning; }
  override get beam(): number { return this.up.out.has('heads') ? 0 : super.beam; }

  private overhead(name: string): boolean {
    const { up } = this, [what, id] = name.split(':');
    if (what === 'fuse') { const f = id as Fuse; if (!up.out.delete(f)) up.out.add(f); }
    else if (what === 'turn' && id in TURNS) { const t = id as Turn; if (!up.turned.delete(t)) up.turned.add(t); }
    else if (name === 'startTest') { up.test = !up.test; this.clock = 0; }
    else if (name === 'front') up.front = !up.front;
    else if (name === 'degrees') up.degrees = (up.degrees + 1) % 4;
    else if (name === 'heating') up.heating = (up.heating + 1) % 5;
    else return false;
    return true;
  }

  protected override does(name: string): boolean {
    if (this.overhead(name)) return true;
    const { has, set, glass } = this;
    if (name === 'lights') set.lights = set.lights ? 0 : 1;
    else if (name === 'high') set.lights = set.lights === 2 ? 1 : 2;
    else if (name === 'fold:left') has.left = !has.left;
    else if (name === 'fold:right') has.right = !has.right;
    // Interval: long pauses, short ones, off. The other: slow, fast, off.
    else if (name === 'interval') { const short = glass.mode === 1 && glass.pause !== PAUSES[1]; [glass.mode, glass.pause] = glass.mode === 1 && !short ? [0, undefined] : [1, PAUSES[short ? 1 : 0]]; }
    else if (name === 'wiper') glass.mode = glass.mode < 2 ? 2 : glass.mode === 2 ? 3 : 0;
    else if (name === 'climate' || name === 'steps') has[name] = (has[name] + 1) % 3;
    else if (name === 'warmMirrors' || name === 'warmFoot') has[name] = !has[name];
    else if (name === 'warn') has.seen = true;
    else return false;
    return true;
  }

  protected override lamps(tram: Tram, shown: Shown): Record<string, boolean> {
    const { has, set, down, up } = this, sw = handles(tram), open = (i: number) => !!sw?.isAjar(i), slow = this.clock % 0.8 < 0.4, matter = faultsOf(tram);
    const above = litBy(matter, { fuse: (f) => !up.out.has(f), turned: (t) => up.turned.has(t), warm: { foot: has.warmFoot, mirrors: has.warmMirrors, panes: set.defrost }, frost: tram.weather === 'snow' });
    // Seen, the warning lamp stays lit until there is nothing left, and flashes again for something new.
    const now = ALARMS.filter((id) => above[id]), fault = now.length > 0 || amiss(matter);
    if (!fault || now.some((id) => !this.known.includes(id))) has.seen = false;
    this.known = now.join();
    const by: Record<string, boolean> = {
      // The rockers: over while what they are for is on.
      head: set.lights > 0, beam: set.lights === 2, foldLeft: has.left, foldRight: has.right, climate: has.climate !== 1, power: !tram.armUp, intercom: down.has('cab:intercom'), warmMirrors: has.warmMirrors, warmFoot: has.warmFoot, interval: this.glass.mode === 1, wiper: this.glass.mode > 1, steps: has.steps === 0,
      lock: !!sw?.unlocked, forceLeft: !!sw?.forced && sw.side < 0, forceRight: !!sw?.forced && sw.side > 0, release: tram.released,
      // The lamps.
      ready: tram.doors === 0 && !tram.doorsOpen, brake: tram.holding && !tram.released, warn: fault && (has.seen || slow), sos: tram.emergency, doorSignal: !up.out.has('doorSignal'), dead: matter.noWire, wheelchair: false, pram: !!sw && sw.mode === 'all' && tram.doorsOpen,
      doorsLeft: !!sw && tram.doorsOpen && !sw.alone && sw.side < 0, doorsRight: !!sw && tram.doorsOpen && !sw.alone && sw.side > 0, pointsHere: !!shown.points && !shown.points.locked, pointsToo: !!shown.points && !shown.points.locked, door1: open(SIDES.right[0]),
    };
    // Over the driver. A breaker that is out has its lever down.
    Object.assign(by, above, { battery: true, startTest: up.test, front: up.front }); for (const { id } of FUSES) by[`fuse:${id}`] = up.out.has(id);
    // The middle door goes by one number on both sides, so a lamp also asks which side is in use.
    SIDES.left.forEach((door, i) => { by[`openLeft${i + 1}`] = open(door) && sw!.side < 0; }); SIDES.right.forEach((door, i) => { by[`openRight${i + 1}`] = open(door) && sw!.side > 0; if (i) by[`door${i + 1}`] = by[`outRight${i + 1}`] = !!sw?.manual.has(door); });
    return by;
  }
  protected override tilted(k: Item, on: boolean): number {
    if (this.inward(k.action)) return 1.25; if (k.low && this.inward(k.low.action)) return -1.25;
    if (k.id === 'forceLeft' || k.id === 'forceRight') return on ? 1.1 : k.rest ?? 0; // held over to "open" until it is taken back
    if (k.id.startsWith('fuse:')) return on ? -1 : 1;
    return super.tilted(k, on);
  }
  protected override turned(tram: Tram): Record<string, number> {
    const { up } = this, step = (i: number, n: number) => HEATS[0] + ((HEATS[1] - HEATS[0]) * i) / (n - 1);
    // Two spring back: they go to the side that asks for what is not so now.
    for (const [id, on] of [['automat', !tram.cut], ['arm', tram.armUp]] as const) if (!this.inward(`cab:${id}`)) up.way[id] = on ? 1 : -1;
    return {
      sound: this.inward('KeyM') ? 0.9 : 0, automat: this.inward('cab:automat') ? 0.75 * up.way.automat : 0, arm: this.inward('cab:arm') ? 0.75 * up.way.arm : 0, degrees: step(up.degrees, 4), heating: step(up.heating, 5),
      ...Object.fromEntries(Object.entries(TURNS).map(([id, { rest, to }]) => [`turn:${id}`, up.turned.has(id as Turn) ? to : rest])),
    };
  }
  /** Each handle shows its own side; the other one is up. */
  protected override stands(id: string, tram: Tram): number {
    const sw = handles(tram), side = id === 'handleLeft' ? -1 : 1;
    return !sw || sw.side !== side || !tram.doorsOpen || sw.alone || sw.forced ? -1 : sw.mode === 'all' ? 1 : 0;
  }

  protected override moves(tram: Tram, dt: number, asleep: boolean): void {
    const { up } = this; if (up.test && (tram.v > 0 || tram.derailed)) up.test = false;
    // What a breaker feeds stops when it is out.
    if (up.out.has('wipers')) this.glass.mode = 0; if (up.out.has('cabLight')) this.set.light = false;
    const { knobs, mirror } = this.parts, { down, has, aim } = this, move = new THREE.Matrix4(), near = (id: string, goal: number, by: number) => { const now = this.at.get(id) ?? goal, to = now + Math.max(-by, Math.min(by, goal - now)), first = !this.at.has(id); this.at.set(id, to); return first || to !== now; };
    if (this.ease('slide', asleep ? SLIDE.off : -SLIDE.ahead, dt * 10)) knobs.place('slide', move.makeTranslation(0, 0, this.at.get('slide')!));
    // The footboard and its pedals.
    const lift = (down.has('cab:foot:up') ? 1 : 0) - (down.has('cab:foot:down') ? 1 : 0), was = this.foot; this.foot = Math.max(-RAISE, Math.min(RAISE, was + lift * LIFT * dt));
    const moved = this.foot !== was; if (moved) knobs.place('board', move.makeTranslation(0, this.foot, 0));
    for (const { id, action } of FOOT) if (this.ease(id, down.has(action) || id === 'pedalDead' && !asleep || id === 'pedalSand' && tram.sanding ? 1 : 0, dt * 18) || moved) knobs.place(id, move.makeRotationX(0.1 * this.at.get(id)!).setPosition(0, this.foot, 0));
    // The mirrors, by compressed air; and the glass in them, while the pad is pressed.
    for (const [i, out] of [has.left, has.right].entries()) if (near(`mirror${i}`, out ? 1 : 0, dt / FOLD)) { move.makeRotationY((i ? 1 : -1) * IN * this.at.get(`mirror${i}`)!); knobs.place(`mirror${i}`, move); mirror.place(`mirror${i}`, move); }
    const pressed = AIM.find(([way]) => down.has(`cab:aim:${way}`));
    if (pressed) { aim.out = Math.max(-AIMED, Math.min(AIMED, aim.out + pressed[1] * TURN * dt)); aim.down = Math.max(-AIMED, Math.min(AIMED, aim.down + pressed[2] * TURN * dt)); }
    if (this.ease('aim', pressed ? AIM.indexOf(pressed) + 1 : 0, 1)) knobs.place('aim', pressed ? at(0, 0, 0, pressed[2] * 0.22, pressed[1] * 0.22) : move.identity());
    this.shine(knobs, 'trayLamp', !asleep && (has.steps === 0 || has.steps === 1 && dark.value > 0.4) ? 1.5 : 0.5);
  }
}
