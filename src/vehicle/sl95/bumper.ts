/**
 * What stands round the foot of the SL95's front: the bumper, a thick light grey block well out from the body; at either side of it a
 * panel of the same grey that carries the side on forwards, held by four bolts; and the plate that hangs under it. Places are
 * measured (nose.ts), as [x, height, metres back from the foremost point]; the roundings are judged from the same photographs.
 */
import * as THREE from 'three';
import { at, flat, type Mesher } from '../mesh';
import { BUMPER, NOSE, leanAt, outAt } from './nose';

const GREY = '#c9cbc8', PLATE = '#bdbfbb', DARK = '#15181a', BOLT = '#585c5b', AMBER = '#e98d25';
/** The bumper from above, its middle to its end, and its face from the foot up: how far back from that line, and how far in towards the middle along it. */
const LINE = [[0, 0], [0.3, 0.01], [0.56, 0.036], [0.74, 0.066], [0.83, 0.092], [0.88, 0.122], [0.905, 0.165], [0.912, 0.24]] as const;
const RISE = [[0.612, 0.07], [0.622, 0.032], [0.65, 0.01], [0.7, 0.004], [0.9, 0], [0.94, 0.01], [0.964, 0.036], [0.976, 0.085], [0.985, 0.31]] as const;
/** The lamps at its corners: where, and how they are turned. */
const LAMP = { x: 0.749, y: 0.753, d: 0.071, turn: 0.16 } as const;
export const cornerLamp = (side: number, out: number): THREE.Matrix4 => at(side * LAMP.x, LAMP.y, LAMP.d, 0, Math.PI - side * LAMP.turn).multiply(at(0, 0, out));
/** The front edge of the panels beside it, which slants back towards the foot. */
const lead = (y: number): number => 0.375 - (y - 0.247) * 0.285 + (y > 0.94 ? (y - 0.94) * 0.7 : 0);
const BOLTS = [[0.926, 0.356], [0.923, 0.643], [0.611, 0.654], [0.299, 0.665]] as const;

export function bumper(paint: Mesher, lit: Mesher, on: THREE.Matrix4): void {
  const v = (x: number, y: number, d: number) => new THREE.Vector3(x, y, d).applyMatrix4(on);
  const line = [...LINE.slice(1).map(([x, d]) => [-x, d] as const).reverse(), ...LINE];
  // Lower down it is narrower, as the sides are.
  paint.sheet(RISE.map(([y, back]) => line.map(([x, d]) => v(x * (1 - leanAt(y) / 0.95), y, back > 0.3 ? Math.max(back, d) : Math.min(0.31, d + back)))), GREY);
  for (const s of [1, -1]) {
    const lamp = on.clone().multiply(cornerLamp(s, 0));
    paint.face(0.125, 0.1, lamp.clone().multiply(at(0, 0, 0.004)), undefined, DARK); lit.face(0.09, 0.06, lamp.clone().multiply(at(0, 0, 0.006)), undefined, AMBER);
    // The panel, with its edge turned in.
    const grid = [0.24, 0.3, 0.61, 0.79, 0.94, BUMPER.top].map((y) => { const d = lead(y), row = [[d + 0.012, 0.06], [d, 0.034], [d + 0.018, 0.012], [d + 0.06, 0], [BUMPER.back, 0]].map(([q, less]) => v(s * (outAt(q, y) - less), y, q)); return s > 0 ? row : row.reverse(); });
    paint.sheet(grid, GREY);
    const top = (d: number, less: number) => v(s * (outAt(d, BUMPER.top) - less), BUMPER.top, d); flat(paint, [top(lead(BUMPER.top) + 0.012, 0.06), top(lead(BUMPER.top) + 0.06, 0), top(BUMPER.back, 0), top(BUMPER.back, 0.06)], GREY, new THREE.Vector3(0, 1, 0));
    for (const [y, d] of BOLTS) paint.add(new THREE.CircleGeometry(0.012, 6), BOLT, on.clone().multiply(NOSE.frame(s * NOSE.round(d), y, 0.003)));
  }
  // The plate under it leans back, and has two holes at either end.
  const ends = [[0.595, 0.215, 0.862], [0.3, 0.335, 0.795], [0.29, 0.36, 0.79]] as const;
  paint.sheet([...ends].reverse().map(([y, d, x]) => [-x, 0, x].map((q) => v(q, y, d))), PLATE);
  flat(paint, [-1, 1].flatMap((s) => [v(s * 0.862, 0.595, 0.215), v(s * 0.862, 0.595, 0.3)]).map((_, i, all) => all[[0, 1, 3, 2][i]]), PLATE, new THREE.Vector3(0, 1, 0));
  const tilt = Math.atan2(0.12, 0.295); for (const s of [1, -1]) for (const [x, y] of [[0.814, 0.517], [0.777, 0.323]]) paint.add(new THREE.CircleGeometry(0.015, 6), DARK, on.clone().multiply(at(s * x, y, 0.215 + ((0.595 - y) * 0.12) / 0.295 - 0.004, 0, Math.PI)).multiply(at(0, 0, 0, tilt)));
  // Dark behind all of it.
  flat(paint, [v(-0.86, 0.45, 0.3), v(0.86, 0.45, 0.3), v(0.93, 1.03, 0.315), v(-0.93, 1.03, 0.315)], DARK, new THREE.Vector3(0, 0, -1).transformDirection(on));
}
