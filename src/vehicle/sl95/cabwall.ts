/**
 * What stands round the driver of the SL95, after a photograph of 2016 taken from the first seats and one of 2009: behind them a wall
 * with a tinted window, that ends in a post; on the post hangs the door to the cab, all glass over and under a rail, which shuts at a
 * slant against the end of the ticket counter; to the right of both the way in from the front door, always open; and between that
 * door and the seats a low panel with a tinted pane over it. Sizes are scaled from the first photograph by the width of the car.
 *
 * Both sides are drawn: the saloon's in the light of its lamps, the cab's in that of its windows. In the frame of the nose.
 */
import * as THREE from 'three';
import { at, flat, type Mesher } from '../mesh';
import { CEILING, GANGWAY, GATE, HIGH } from './plan';

export const FRAME = '#555e65';
const DARK = '#3b4248', RUBBER = '#17191a', METAL = '#c3c7c6', YELLOW = '#f0b81c', STEP = 0.82, TOP = 2.74;
/** The window behind the driver, and the pane by the front door: from and to across, and from and to over the rail. */
export const WINDOW = { behind: [-1.12, -0.33], front: [GANGWAY.pole + 0.05, 1.2], y: [1.57, 2.5] } as const;
/** The wall across: its middle, on the saloon's side and on the cab's, and how thick each half is. */
const WALL = { saloon: 2.476, cab: 2.43, deep: 0.05, side: 1.255 } as const;
/** The leaf in its own frame, as if it stood across: its edges, its rail, and how much of its foot and top is frame. */
const { leaf: { x: [X0, X1], y: [Y0, Y1] }, swings, stands } = GATE, RAIL = [1.31, 1.4] as const, FOOT = Y0 + 0.09, HEAD = Y1 - 0.004, STILE = 0.045, MID = GANGWAY.hinge[1];
/** From that frame to the nose's. */
const HUNG = at(swings!.x, 0, swings!.d, 0, stands!).multiply(at(-swings!.x, 0, -swings!.d));

type Bar = (x0: number, x1: number, y0: number, y1: number, hex?: string, more?: number) => void;
const bars = (to: Mesher, on: THREE.Matrix4, d: number, deep: number): Bar => (x0, x1, y0, y1, hex = FRAME, more = 0) => void to.add(new THREE.BoxGeometry(x1 - x0, y1 - y0, deep + more), hex, on.clone().multiply(at((x0 + x1) / 2, (y0 + y1) / 2, d)));

/** The wall with its window. */
function wall(bar: Bar, low: number, high: number): void {
  const [a, b] = WINDOW.behind, [sill, top] = WINDOW.y, end = GANGWAY.post;
  bar(-WALL.side, end, low, sill); bar(-WALL.side, end, top, high); bar(-WALL.side, a, sill, top); bar(b, end, sill, top);
  for (const y of [sill, top]) bar(a - 0.014, b + 0.014, y - 0.014, y + 0.014, RUBBER, 0.008);
  for (const x of [a, b]) bar(x - 0.014, x + 0.014, sill, top, RUBBER, 0.008);
}
/** One half of the leaf: `side` 1 is the way in, -1 the driver's. Over the rail the glass has no frame at its far edge. */
function door(to: Mesher, on: THREE.Matrix4, side: 1 | -1): void {
  const bar = bars(to, on.clone().multiply(HUNG), MID + side * 0.008, 0.015), a = X0 + 0.008, b = X1 - 0.008;
  bar(a, a + STILE, Y0 + 0.006, HEAD, DARK); bar(b - 0.035, b, Y0 + 0.006, RAIL[1] + 0.12); bar(a + STILE, b - 0.035, Y0 + 0.006, FOOT); bar(a + STILE, b - 0.035, ...RAIL); bar(a + STILE, b, HEAD - 0.012, HEAD, RUBBER);
  bar(b - 0.03, b - 0.008, 1.2, 1.29, RUBBER, 0.02); bar(b - 0.026, b - 0.012, 1.235, 1.255, METAL, 0.04); // the lock
}
/** The end of the counter that the door shuts against, and the side of it that runs on towards the windscreen. `side` as above. */
function counter(to: Mesher, on: THREE.Matrix4, side: 1 | -1, low: number): void {
  const [x0, x1, d] = GANGWAY.counter, [xe, de] = GANGWAY.ahead, long = Math.hypot(xe - x1, de - d), high = GANGWAY.high;
  bars(to, on, d + side * 0.0125, 0.025)(x0, x1, low, high);
  const m = on.clone().multiply(at((x1 + xe) / 2, (low + high) / 2, (d + de) / 2, 0, Math.atan2(xe - x1, de - d)));
  to.add(new THREE.BoxGeometry(0.02, high - low, long), FRAME, m.clone().multiply(at(-side * 0.01, 0, 0)));
  if (side > 0) to.add(new THREE.BoxGeometry(0.06, 0.02, long + 0.02), DARK, m.clone().multiply(at(0, (high - low) / 2 + 0.01, 0)));
}
/** What the driver has round them, and their floor, a step over that of the way in. For DeskPlan.beside. */
export function cabSide(to: Mesher, on: THREE.Matrix4): void {
  const bar = bars(to, on, WALL.cab, 0.04), [hx, hd] = GANGWAY.hinge, [cx, cx1, cd] = GANGWAY.counter, [ax, ad] = GANGWAY.ahead;
  wall(bar, STEP - 0.03, TOP); door(to, on, -1); counter(to, on, -1, STEP - 0.03);
  // Over the door, up to the cab's ceiling, which is higher than that of the way in, and on across that.
  bars(to, on.clone().multiply(HUNG), MID - 0.008, 0.015)(X0, X1, Y1 + 0.002, TOP, DARK);
  bar(GANGWAY.post, WALL.side, CEILING + 0.004, TOP);
  const n = new THREE.Vector3(0, 1, 0).transformDirection(on), p = (x: number, y: number, d: number) => new THREE.Vector3(x, y, d).applyMatrix4(on), ahead = new THREE.Vector3(1, 0, 0.5).transformDirection(on);
  const edge = [[hx - 0.03, hd - 0.03], [cx - 0.035, cd - 0.01]] as const; // just inside the door
  flat(to, [[-WALL.side, 0.98], [ax, 0.98], [ax, ad], [cx1, cd], edge[1], edge[0], [edge[0][0], WALL.cab], [-WALL.side, WALL.cab]].map(([x, d]) => p(x, STEP, d)), '#3a3d3f', n);
  flat(to, [p(edge[0][0], HIGH, edge[0][1]), p(edge[1][0], HIGH, edge[1][1]), p(edge[1][0], STEP, edge[1][1]), p(edge[0][0], STEP, edge[0][1])], RUBBER, ahead);
  { const [[a, b], [c, e]] = edge, w = 0.035; flat(to, [p(a, STEP + 0.002, b), p(c, STEP + 0.002, e), p(c - w, STEP + 0.002, e - w / 2), p(a - w, STEP + 0.002, b - w / 2)], YELLOW, n); }
  // The bent rail to hold on to when getting in.
  { const x = cx - 0.02, d = cd - 0.16, v = (y: number, by: number) => p(x + by, y, d).toArray() as [number, number, number]; to.rod(v(1.0, 0), v(1.46, 0), 0.013, YELLOW, 8).rod(v(1.46, 0), v(1.49, 0.07), 0.013, YELLOW, 8).rod(v(1.0, 0), v(0.97, 0.07), 0.013, YELLOW, 8); }
}
/** The same from the saloon, with what hangs on it there. `on` takes the nose's frame to that of the section. */
export function saloonSide(to: Mesher, on: THREE.Matrix4): void {
  const bar = bars(to, on, WALL.saloon, WALL.deep), face = WALL.saloon + WALL.deep / 2, [sill, top] = WINDOW.y, [a, b] = WINDOW.front, pole = GANGWAY.pole;
  const put = (w: number, h: number, hex: string, x: number, y: number, out = 0.002) => void to.face(w, h, on.clone().multiply(at(x, y, face + out)), undefined, hex);
  const p = (x: number, y: number, d: number) => new THREE.Vector3(x, y, d).applyMatrix4(on).toArray() as [number, number, number];
  wall(bar, HIGH, CEILING); door(to, on, 1); counter(to, on, 1, HIGH);
  // By the front door: a panel, the frame of the pane, and the clamps that hold both to the pole.
  bar(pole + 0.02, WALL.side, HIGH + 0.04, sill); bar(b, WALL.side, sill, CEILING); bar(a, b, top, CEILING);
  bar(a, b, sill - 0.012, sill + 0.012, RUBBER, 0.006); bar(b - 0.012, b + 0.012, sill, top, RUBBER, 0.006); bar(a - 0.006, a + 0.006, sill, top, RUBBER);
  for (const y of [1.66, 2.05]) bar(pole - 0.025, a + 0.05, y - 0.02, y + 0.02, YELLOW);
  bar(pole - 0.025, pole + 0.025, 1.76, 1.88, RUBBER); bar(pole - 0.013, pole + 0.013, 1.8, 1.84, '#b8352a', 0.014);
  for (const [y0, y1] of [[1.07, 1.42], [1.44, 1.54]]) bar(pole - 0.03, pole + 0.03, y0, y1, '#6c747a', 0.016); // the grey boxes on the pole
  // Signs for the fire extinguisher and the first aid on the post, an arrow under each.
  const x = (WINDOW.behind[1] + GANGWAY.post) / 2 + 0.01;
  for (const [y, hex] of [[2.17, '#a92a35'], [2.02, '#1e8a50']] as const) { put(0.075, 0.145, hex, x, y); put(0.01, 0.026, '#e8e9e6', x, y - 0.032, 0.004); put(0.024, 0.007, '#e8e9e6', x, y - 0.045, 0.004); }
  put(0.018, 0.042, '#e8e9e6', x - 0.006, 2.2, 0.004); put(0.02, 0.008, '#e8e9e6', x + 0.004, 2.224, 0.004); put(0.013, 0.042, '#e8e9e6', x, 2.055, 0.004); put(0.042, 0.013, '#e8e9e6', x, 2.055, 0.0045);
  put(0.075, 0.035, '#d9dad6', a + 0.09, 2.0, -0.018); put(0.022, 0.022, '#b8352a', a + 0.066, 2.0, -0.016); // no way out here
  put(0.24, 0.06, '#a7a595', 0.1, 2.7); // the tram's number over the way in
  // The rail under the window, with the reader for tickets on a pole.
  const y = sill - 0.1, d = face + 0.055; to.rod(p(-1.22, y, d), p(GANGWAY.post - 0.05, y, d), 0.016, YELLOW, 8).rod(p(GANGWAY.post - 0.05, y, d), p(GANGWAY.post - 0.05, y, face), 0.016, YELLOW, 8);
  const r = GANGWAY.reader; to.rod(p(r, HIGH, d), p(r, CEILING + 0.1, d), 0.0165, YELLOW, 8);
  to.add(new THREE.BoxGeometry(0.13, 0.22, 0.05), '#8d9396', on.clone().multiply(at(r + 0.03, 1.72, d + 0.035))).add(new THREE.BoxGeometry(0.1, 0.07, 0.004), '#0e1316', on.clone().multiply(at(r + 0.03, 1.775, d + 0.062)));
}
/** The tinted panes: behind the driver, by the front door, and the two in the leaf. Seen from both sides. */
export function tinted(to: Mesher, on: THREE.Matrix4): void {
  const leaf = on.clone().multiply(HUNG), [y0, y1] = WINDOW.y, x0 = X0 + 0.008 + STILE, x1 = X1 - 0.008;
  for (const [m, a, b, low, high, d] of [[on, ...WINDOW.behind, y0, y1, 2.452], [on, ...WINDOW.front, y0, y1, 2.468], [leaf, x0, x1, RAIL[1], HEAD, MID], [leaf, x0, x1 - 0.035, FOOT, RAIL[0], MID]] as const)
    for (const turn of [0, Math.PI]) to.face(b - a, high - low, m.clone().multiply(at((a + b) / 2, (low + high) / 2, d, 0, turn)), undefined, '#fff');
}
