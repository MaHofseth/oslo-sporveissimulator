/** What the SL79's desk does that the others do not: after the drivers' manual, by the numbers of its buttons and lamps. */
import * as THREE from 'three';
import type { Tram } from '../../sim/tram';
import { amiss, faultsOf } from '../../sim/faults';
import { shut, type Shown } from '../cab/screens';
import { Desk } from '../old/controls';
import { FOOT } from './cab';

/** A mirror takes this long to go in or out, by a spring or by compressed air, in seconds, and turns in towards the side by so much. */
const FOLD = 1.4, IN = 1.15;
/** How far round the motor selector stands from 0: for 0, 1, 2 and both, as it does in service. */
const MOTORS = [0, 0.95, 2.15, Math.PI] as const;
/** Buttons that stay in, and what the game has no other use for. */
const KEEPS = ['halfFan', 'warmth', 'halfLight', 'warmSteps', 'extraHeat1', 'extraHeat2'] as const;

export class Sl79Desk extends Desk {
  private readonly has = { left: false, right: false, roofFan: 0, seen: false, tray: false, motors: 3 };
  private readonly keeps = new Set<string>(['warmth']);

  /** The mirrors that are folded in, left and right: nothing is seen in them. On the real tram they are in until the driver puts them out. */
  get folded(): readonly [left: boolean, right: boolean] { return [this.has.left, this.has.right]; }

  /** Its screen says all that there is to know of the next stop. */
  override get tells(): boolean { return true; }

  protected override does(name: string): boolean {
    const { has, set, keeps } = this;
    if (name === 'fold:left') has.left = !has.left;
    else if (name === 'fold:right') has.right = !has.right;
    else if (name === 'roofFan') has.roofFan = (has.roofFan + 1) % 4;
    else if (name === 'motors') has.motors = (has.motors + 1) % MOTORS.length;
    else if (name === 'warn') has.seen = true;
    else if (name === 'steps') has.tray = !has.tray;
    else if (KEEPS.some((k) => k === name)) { if (!keeps.delete(name)) keeps.add(name); }
    // A button for each side: with both in, all four flash as hazard lights.
    else if (name === 'turn:left' || name === 'turn:right') {
      const to = name === 'turn:left' ? -1 : 1; this.clock = 0;
      if (set.hazard) { set.hazard = false; set.turn = -to; } else if (set.turn === -to) set.hazard = true; else set.turn = set.turn === to ? 0 : to;
    } else return false;
    return true;
  }

  protected override lamps(tram: Tram, shown: Shown): Record<string, boolean> {
    const { has, set, keeps, down } = this, f = faultsOf(tram), blocked = f.startBlocked && !tram.creeps, fault = amiss(f) || blocked, slow = this.clock % 0.8 < 0.4, sw = tram.doorSwitch;
    if (!fault) has.seen = false;
    const free = !!shown.points && !shown.points.locked;
    return {
      dead: f.noWire, converter: f.noWire, breaker: f.breakers || !tram.armUp, power: !tram.armUp, foldLeft: !has.left, light: set.light,
      warn: fault && (has.seen || slow), release: (tram.holding ?? tram.v === 0) && !tram.released, pram: !!sw && sw.mode === 'all' && tram.doorsOpen, shut: down.has('doors:close'), ready: shut(tram), released: tram.doorsOpen && !sw?.alone, force: tram.doorsOpen && !sw?.alone && sw?.mode === 'all', door1: !!sw?.open(0, tram.doorsOpen),
      // The faults, by the numbers in the manual. It has no lamp there for the emergency brake, which only 14 on the desk tells of.
      fault1: f.shaken, fault4: f.shaken, fault8: blocked, fault12: f.derailed, fault15: f.breakers, fault17: f.noWire,
      steps: has.tray || tram.doorsOpen, flash: this.beam === 2, pointsLeft: free, pointsRight: free, outside: down.has('announce:out'),
      // Over the driver: the yellow ones and the heaters are lit while what they are for is not in use.
      armDown: tram.armUp, wire: !f.noWire, breakerOut: !f.breakers, converterOut: !f.noWire, fan: !set.fan, warmth: !keeps.has('warmth'), halfFan: keeps.has('halfFan'), halfLight: keeps.has('halfLight'), warmSteps: keeps.has('warmSteps'), extraHeat1: keeps.has('extraHeat1'), extraHeat2: keeps.has('extraHeat2'), defrost: set.defrost, saloon: set.saloon > 0, foldRight: !has.right,
    };
  }
  protected override turned(): Record<string, number> {
    // The handle of the light switch lies to the left when the headlights are off.
    return { roofFan: -1.2 + this.has.roofFan * 0.8, lights: [-1.35, -0.6, 0.2][this.set.lights], wiper: [-0.6, 0, 0.7, 1.4][this.glass.mode], motors: MOTORS[this.has.motors] };
  }

  protected override moves(tram: Tram, dt: number, asleep: boolean): void {
    const { knobs, mirror } = this.parts, move = new THREE.Matrix4();
    for (const { id, action } of FOOT) if (this.ease(id, !asleep && (this.down.has(action) || id === 'pedalSand' && !!tram.sanding) ? 1 : 0, dt * 18)) knobs.place(id, move.makeRotationX(-0.14 * this.at.get(id)!));
    for (const [i, folded] of this.folded.entries()) {
      const id = `mirror${i}`, now = this.at.get(id), goal = folded ? 1 : 0, to = now === undefined ? goal : now + Math.max(-dt / FOLD, Math.min(dt / FOLD, goal - now)); if (to === now) continue;
      this.at.set(id, to); move.makeRotationY((i ? 1 : -1) * IN * to); knobs.place(id, move); mirror.place(id, move);
    }
  }
}
