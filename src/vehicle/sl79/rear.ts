/**
 * The small desk at the back of the SL79, for shunting it back from there: the rear end has no cab, only this, in a low black box in
 * the middle under the rear window, behind the last bench. Locked, it is a box with a flat lid. Whoever takes over there flips the
 * lid up, and it stays so until the tram is driven from the front again. After a photograph of number 112, which shows the box shut,
 * and the drivers' handbook, which draws the desk and tells to unlock it and make the lid fast. How the lid folds is guessed.
 *
 * Two panels side by side: on the left one a key and the controller, a big black knob in an upright slot, power away from the driver
 * and brake towards; on the right one a speedometer in a square frame with a column of buttons beside it, and four more columns with
 * a microphone at the foot. The buttons are the handbook's, by its numbers. What the game needs and the real desk has not is on the
 * two that were not in use.
 *
 * Everything is in the frame of this desk, as in desk.ts: x to the right and y up for whoever stands here looking out of the rear
 * window, and z back from there. The rear end has the same shape as the front, so the same nose serves for its window.
 */
import * as THREE from 'three';
import { SITS } from '../../body/seated';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Tram } from '../../sim/tram';
import { at, type Mesher } from '../mesh';
import { Desk } from '../old/controls';
import { lamp, plate, put, spot, turn, type DeskPlan } from '../old/desk';
import { LINE } from './model';
import { NOSE, PANE, SCREEN } from './nose';
import { CEILING, FLOOR, LENGTH, SHUNT } from './plan';

const METAL = '#c3c7c6', BLACK = '#141617', SHELL = '#1c1f21', INNER = '#2b2f32';
/** The eye, as the nose has it. */
const EYE = [-SHUNT[0], LENGTH - SHUNT[1]] as const;
/** The box, in metres from the end of the tram: its back, the hinge of its lid, and its front. How high its foot and its top are, and half its width at both. */
export const BOX = { back: 0.19, hinge: 0.225, front: 0.387, y: [1.57, 1.787], half: [0.385, 0.34] } as const;
const { y: [FOOT, TOP] } = BOX, z = (e: number): number => e - EYE[1], MID = z((BOX.back + BOX.front) / 2), LONG = BOX.front - BOX.back;
/** Both panels slope back so far from upright. */
const BACK = 0.9, PLACE = [1.684, z(0.3)] as const;
/** Columns and rows of the buttons on the right panel, in shares of it, and their size. */
const COL = [0.085, 0.57, 0.682, 0.799, 0.919], ROW = [0.14, 0.325, 0.505, 0.685, 0.865], W = 0.036, H = 0.022;
const lever = plate(-0.206, ...PLACE, BACK, 0, 0.175, 0.188, [640, 0, 268, 288]);
/** The lid turns on its back edge, and its front folds in under it once it is up. In radians. */
const LID = { up: Math.PI / 2, in: 1.5, seconds: 1.1 } as const;
const HINGE = at(0, TOP, z(BOX.hinge)), EDGE = at(0, TOP, z(BOX.front) - 0.006), DEEP = BOX.front - BOX.hinge, FLAP = 0.15;

export const SHUNT_DESK: DeskPlan = {
  sits: SITS.shunt, nose: NOSE, eye: EYE, floor: FLOOR, ledge: 1.5, ceiling: CEILING, back: 2.2, right: 0, bare: true,
  // The rear window, and the small one beside the door.
  panes: [{ s: [-SCREEN.s, SCREEN.s], y: SCREEN.y }, { s: [-NOSE.round(0.66), -NOSE.round(0.35)], y: PANE }],
  // The rear window's wiper does not move in the game, though it has its button.
  wipers: [], swing: [-1, 1], mirrors: [],
  faces: { lever, panel: { ...plate(0.0935, ...PLACE, BACK, 0, 0.4, 0.18, [0, 0, 640, 288]), outline: [[0, 0], [0.4, 0], [0.4, 0.18], [0.198, 0.18], [0.198, 0.151], [0, 0.151]] } },
  items: [
    turn('lever', 'key', 0.23, 0.33, 0),
    put('panel', 'power', COL[0], ROW[0], 'red'), lamp('panel', 'dead', COL[0], ROW[1], 'red', W, H), put('panel', 'doorsClose', COL[0], ROW[2], 'white'), put('panel', 'turnLeft', COL[0], ROW[3], 'blue'),
    put('panel', 'flash', COL[1], ROW[0], 'blue'), put('panel', 'lights', COL[1], ROW[1], 'blue'), put('panel', 'bell', COL[1], ROW[2], 'white'), put('panel', 'turnRight', COL[1], ROW[3], 'blue'),
    put('panel', 'hazard', COL[2], ROW[0], 'red'), lamp('panel', 'tcu', COL[2], ROW[1], 'white', W, H), lamp('panel', 'brake', COL[2], ROW[2], 'red', W, H), put('panel', 'horn', COL[2], ROW[3], 'white'),
    lamp('panel', 'stop', COL[3], ROW[0], 'yellow', W, H), lamp('panel', 'doorsLit', COL[3], ROW[1], 'yellow', W, H), put('panel', 'doorsOpen', COL[3], ROW[2], 'yellow'), lamp('panel', 'traction', COL[3], ROW[3], 'green', W, H), put('panel', 'doorsLeft', COL[3], ROW[4], 'yellow'),
    put('panel', 'wiper', COL[4], ROW[0], 'white'), put('panel', 'defrost', COL[4], ROW[1], 'blue'), put('panel', 'pa', COL[4], ROW[2], 'white'),
  ],
  gauges: [{ show: 'speed', look: 'dial', face: 'panel', u: 0.326, v: 0.415, w: 0.112, h: 0.112 }],
  sticks: [],
  // The controller stands out of its panel, so it leans as the panel does.
  pivot: new THREE.Vector3().setFromMatrixPosition(spot(lever, 0.63, 0.55, -0.02)), tilt: [Math.PI / 2 - BACK, 0], knob: { r: 0.026, reach: 0.052 },
  neutral: { face: 'lever', u: 0.9, v: 0.55 }, stop: { face: 'lever', u: 0.23, v: 0.8, r: 0.017 },
  // What the box stands on, behind the bench.
  stands: [[0.76, 0.05, 0.13, SHELL, 0, FOOT - 0.01, z(0.262)]],
  print(on, c, word) {
    { // the slot, with power at the far end and brake at the near one
      const [x, y, px] = on('lever', 0.63, 0.55); c.fillStyle = '#060707'; c.fillRect(x - 0.008 * px, y - 0.062 * px, 0.016 * px, 0.124 * px);
      c.fillStyle = '#d9dcda'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + 0.02 * px, y + s * 0.012 * px); c.lineTo(x + 0.02 * px, y + s * 0.055 * px); c.lineTo(x + 0.036 * px, y + s * 0.055 * px); c.fill(); } // more of each the further it goes
      for (const [t, d] of [['KJØR', -0.071], ['0', 0], ['BREMS', 0.073]] as const) word(t, x + (d ? 0.026 : 0.034) * px, y + d * px, 0.012 * px);
    }
    { const [x, y, px] = on('lever', 0.23, 0.33); c.fillStyle = METAL; c.beginPath(); c.arc(x, y, 0.021 * px, 0, 7); c.fill(); }
  },
  furnish(to, p) {
    // The microphone in its clip, on a cord.
    const mic = (out: number) => spot(p.faces.panel, COL[4], ROW[4], out);
    to.add(new THREE.TorusGeometry(0.0145, 0.003, 6, 20), BLACK, mic(0.002)).add(new THREE.CylinderGeometry(0.0125, 0.0135, 0.022, 16), BLACK, mic(0.011).multiply(at(0, 0, 0, Math.PI / 2)));
    for (const [x, y] of [[0, 0], [0.006, 0], [-0.006, 0], [0, 0.006], [0, -0.006], [0.0042, 0.0042], [-0.0042, 0.0042], [0.0042, -0.0042], [-0.0042, -0.0042]]) to.add(new THREE.CircleGeometry(0.0016, 6), '#7c8488', mic(0.0225).multiply(at(x, y, 0)));
    to.tube([[0.014, 0, 0.008], [0.03, -0.006, 0.014], [0.036, 0.02, 0.008], [0.034, 0.06, -0.002]].map(([x, y, d]) => new THREE.Vector3().setFromMatrixPosition(mic(0).multiply(at(x, y, d)))), 0.0028, BLACK, 6);
    // The box: its back under the glass, a lip along the front, and the two ends, which lean in towards the top.
    const tall = TOP - FOOT, [low, high] = BOX.half, lean = Math.atan2(low - high, tall);
    to.box(high * 2, 0.17, 0.008, SHELL, 0, TOP - 0.09, z(BOX.back) + 0.004).box(low * 2 - 0.02, 0.012, 0.03, SHELL, 0, FOOT + 0.05, z(BOX.front) - 0.03);
    for (const s of [-1, 1]) to.add(new THREE.BoxGeometry(0.01, tall / Math.cos(lean), LONG), SHELL, at(s * (low + high) / 2, (FOOT + TOP) / 2 - 0.004, MID, 0, 0, s * lean));
    to.box(high * 2 + 0.01, 0.01, BOX.hinge - BOX.back, SHELL, 0, TOP - 0.006, z((BOX.back + BOX.hinge) / 2)); // the strip that the lid is hinged to
    for (const x of [-0.24, 0.24]) to.add(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 8).rotateZ(Math.PI / 2), METAL, at(x, TOP + 0.001, z(BOX.hinge) - 0.004));
  },
  shapes: {
    lid: { m: HINGE, build(to: Mesher, m) {
      const on = (x: number, y: number, d: number) => m.clone().multiply(at(x, y, d));
      to.add(new RoundedBoxGeometry(BOX.half[1] * 2 + 0.02, 0.01, DEEP + 0.004, 1, 0.004), SHELL, on(0, -0.004, DEEP / 2 + 0.002)).add(new THREE.BoxGeometry(BOX.half[1] * 2 - 0.02, 0.002, DEEP - 0.02), INNER, on(0, -0.0105, DEEP / 2));
      to.add(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 16), METAL, on(0, 0.002, DEEP - 0.03)).add(new THREE.BoxGeometry(0.003, 0.001, 0.011), BLACK, on(0, 0.0045, DEEP - 0.03)); // its lock
    } },
    flap: { m: EDGE, build(to: Mesher, m) {
      const on = (x: number, y: number, d: number) => m.clone().multiply(at(x, y, d)), wide = BOX.half[1] * 2 - 0.03;
      to.add(new THREE.BoxGeometry(wide, FLAP, 0.006), SHELL, on(0, -FLAP / 2 - 0.012, 0)).add(new THREE.BoxGeometry(0.15, 0.07, 0.003), INNER, on(-0.1, -0.075, 0.004));
    } },
  },
  colours: { panel: '#2a2f32', plastic: '#1d2022', lining: '#d8d8cf', low: '#23272a', ceiling: '#e9e7de', frame: '#dfe3e4', seat: '#9d1f2c', cushion: '#6e6763', knob: '#0e0f10', floor: '#3c3f3c', ink: '#d9dcda' },
  button: [W, H], rocks: false, scale: 40,
};
/** The first coat had a smaller rear window, above its cream line. */
export const SHUNT_DESK_FIRST: DeskPlan = { ...SHUNT_DESK, panes: [{ s: [-SCREEN.s, SCREEN.s], y: [LINE[1], SCREEN.y[1]] }, SHUNT_DESK.panes[1]] };

const soft = (t: number): number => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
/** The two parts of the lid when it is so far up, 0 to 1, each moved in its own frame: first it rises, then its front folds in under it. */
export function lidAt(up: number): { lid: THREE.Matrix4; flap: THREE.Matrix4 } {
  const lid = new THREE.Matrix4().makeRotationX(-LID.up * soft(up / 0.7)), on = EDGE.clone().invert().multiply(HINGE);
  return { lid, flap: on.clone().multiply(lid).multiply(on.invert()).multiply(new THREE.Matrix4().makeRotationX(LID.in * soft((up - 0.45) / 0.55))) };
}
/** That desk with its lid: up while the tram is driven from there, and down when it is not. */
export class RearDesk extends Desk {
  /** How far up the lid is, 0 to 1. */
  up = 0;
  private raise(by: number): void {
    const to = Math.min(1, Math.max(0, this.up + by / LID.seconds)); if (to === this.up) return;
    this.up = to; const { lid, flap } = lidAt(to); this.parts.knobs.place('lid', lid); this.parts.knobs.place('flap', flap);
  }
  protected override moves(_tram: Tram, dt: number, asleep: boolean): void { if (!asleep) this.raise(dt); }
  override rest(dt = 0): void { super.rest(); this.raise(-dt); }
}
