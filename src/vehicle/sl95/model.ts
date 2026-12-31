/**
 * Geometry of the SL95. Lengths, joints, bogies, doors and windows are measured off the maker's drawing (plan.ts), and the front,
 * its lamps and the section of the body in photographs (nose.ts); colours are judged. The rear end is the front one turned round, as on the real tram.
 */
import * as THREE from 'three';
import { atOnce, type Pieces } from '../../breath';
import type { Built, Model } from '../kinds';
import { Finish, finished } from '../finish';
import type { Lamps } from '../lights';
import { Mesher, at, flat } from '../mesh';
import { hang } from '../display';
import { SIGN } from '../signs';
import { band as strip, bellows, bogie, clear, decal, dot, face, fillets, finish, saloonOf, leaf, model, parts, plaque, spun, wall, weathered, widthAt, type Inside, type Parts, type Skin } from '../old/body';
import { emblem } from '../old/emblem';
import { shell } from '../old/shell';
import { DESK } from './desk';
import { bumper, cornerLamp } from './bumper';
import { ARMS, BESIDE, BUMPER, CAB, CORNER, DISPLAY, EDGE, FACE, HEAD, MIRROR, NAVY, NOSE, PANE, PANEL, ROWS, SCREEN, SIDE, SILL, TALL, outAt } from './nose';
import { panels } from './panels';
import { BOGIES, CEILING, DOORS, HALF, HIGH, LENGTH, LOW, PLINTH, ROOF, SECTIONS, SL95, SLOPE, STEPS, floorAt } from './plan';
import { C as ROOM_C, CLOTH, LAMPS as LIT, room } from './room';
import { saloonSide, tinted } from './cabwall';

const C = {
  blue: '#6ea3d6', navy: '#2b3d74', door: '#22346c', black: '#101315', rubber: '#15181a', roof: '#8e9aa3', seam: '#2c343b', fold: '#8d9296', groove: '#3c4043', amber: '#e98d25', red: '#b3261e', lamp: '#f2f1e6', chrome: '#8f9598',
  low: '#63696c', ceiling: '#e6e8e4', edge: '#f2c21c',
};
finished(Finish.Metal, C.chrome); finished(Finish.Paint, C.black);
const inside = (v: number, [a, b]: readonly [number, number], by = 0) => v > a - by && v < b + by;
const outside = (y: number, navy = true): string => (y < 0.3 ? C.rubber : navy && inside(y, NAVY) ? C.navy : C.blue);
/** From here back the navy band begins: at the first window of the saloon. By the doors of the end sections, and behind them, it ends at the foot of the windows. */
const BAND = 2.67, SHORT = 5.68, SMALL = [0.543, 0.379] as const, SPOT = 1.19, UP = new THREE.Vector3(0, 1, 0);

/** Up along the side of an end, a joint between its panels. */
function joint(to: Mesher, on: THREE.Matrix4, d: number, side: number, low: number, high: number): void {
  const ys = [low, ...ROWS.map(([y]) => y).filter((y, i) => i % 2 === 0 && y > low + 0.03 && y < high - 0.03), high], w = 0.006 * side;
  to.sheet(ys.map((y) => [d - w, d + w].map((q) => new THREE.Vector3(side * (outAt(q, y) + 0.003), y, q).applyMatrix4(on))), C.seam);
}
function end(p: Parts, on: THREE.Matrix4): void {
  const door = DOORS[0], hole = [NOSE.round(door.d - door.leaf), NOSE.round(door.d + door.leaf)] as const, last = NOSE.reach.at(-1)!, back = NOSE.round(BUMPER.back), seam = hole[0] - 0.02, [s0, s1] = SIDE.s, [foot, low, high, tip] = SIDE.y;
  // The rear edge of the side window at a height, and the columns moved so that they follow it.
  const rear = (y: number) => (y < low ? s0 + ((s1 - s0) * Math.max(0.01, y - foot)) / (low - foot) : y > high ? s0 + ((s1 - s0) * Math.max(0.01, tip - y)) / (tip - high) : s1);
  const moved = (s: number, y: number) => { const a = Math.abs(s); if (y < foot - 1e-6 || y > tip + 1e-6 || a <= s0 || a >= seam) return s; const r = rear(y); return Math.sign(s) * (a <= s1 ? s0 + ((a - s0) * (r - s0)) / (s1 - s0) : r + ((a - s1) * (seam - r)) / (seam - s1)); };
  const colour = (s: number, y: number): Skin => {
    const a = Math.abs(s);
    if (y < BUMPER.edge && a < back) return y > BUMPER.top ? C.rubber : 'hole'; // the bumper and its panels are there
    if (a < FACE.s && inside(y, FACE.y)) return a < SCREEN.s && inside(y, SCREEN.y) ? 'glass' : C.black;
    if (a < EDGE) return C.blue;
    if (inside(a, SIDE.s) && inside(y, [foot, tip])) return inside(a, CORNER.s) && inside(y, CORNER.y) ? 'glass' : C.black;
    if (s > 0 && inside(a, hole) && inside(y, [SILL, TALL])) return 'hole';
    if (s > 0 && inside(a, hole, 0.05) && a > hole[0] - 0.02 && y > 0.3 && y < TALL + 0.01) return C.rubber;
    if (s < 0 && inside(a, BESIDE.s) && inside(y, BESIDE.y)) return 'glass';
    if (s < 0 && inside(a, BESIDE.frame.s) && inside(y, BESIDE.frame.y)) return C.black;
    return outside(y, false);
  };
  const half = [0, SCREEN.s, FACE.s, ...NOSE.reach.slice(1), ...SIDE.s, ...CORNER.s, back, hole[0] - 0.02, ...hole, hole[1] + 0.05, ...BESIDE.s, ...BESIDE.frame.s].filter((s) => s <= last);
  face(p, NOSE, on, [...half, ...half.map((s) => -s)], colour, (s, y) => (s > 0 && y > HIGH && y < CEILING ? ROOM_C.low : undefined), 0, moved);
  bumper(p.paint, p.lit, on);
  const lies = (s: number, y: number, by: number) => on.clone().multiply(NOSE.frame(s, y, by));
  // The corners of the great pane are round.
  fillets(p.paint, (s, y) => NOSE.skin(s, y, 0.004).applyMatrix4(on), [-FACE.s, FACE.s], FACE.y, 0.085, C.blue, 4);
  // Joints: over the panels by the bumper, round the driver's window, and behind the door.
  for (const s of [1, -1]) {
    const edge = [BUMPER.back, 1.3].map((d) => [1.012, 1.022].map((y) => new THREE.Vector3(s * (outAt(d, y) + 0.003), y, d).applyMatrix4(on)));
    p.paint.sheet([0, 1].map((k) => (s > 0 ? edge : [...edge].reverse()).map((q) => q[k])), C.seam);
    joint(p.paint, on, 1.3, s, s > 0 ? TALL + 0.02 : 0.26, 3.53); joint(p.paint, on, 2.42, s, 0.26, 3.53);
  }
  p.paint.sheet([0.785, 0.795].map((y) => [2.36, 1.3].map((d) => new THREE.Vector3(-outAt(d, y) - 0.003, y, d).applyMatrix4(on))), C.seam);
  { const [a, b] = BESIDE.s, mid = (BESIDE.y[0] + BESIDE.y[1]) / 2 - 0.13, wide = b - a; // the bars across the driver's window
    p.paint.face(wide, 0.04, lies(-(a + b) / 2, mid, 0.004), undefined, C.black).face(0.03, BESIDE.y[1] - mid, lies(-(a + b) / 2, (mid + BESIDE.y[1]) / 2, 0.004), undefined, C.black); }
  flat(p.paint, ([[1.3, 0, TALL], [2.2, 0, TALL], [2.2, 0.09, 2.6], [1.3, 0.09, 2.6]] as const).map(([d, less, y]) => new THREE.Vector3(outAt(d, y) - less, y, d).applyMatrix4(on)), C.rubber, new THREE.Vector3(1, -1, 0).transformDirection(on)); // over the ceiling of the way in
  /** A bright ring standing out from the panel, with the lamp sunk in it. */
  const ring = (s: number, y: number, r: number) => spun(p.paint, lies(s, y, 0).multiply(at(0, 0, 0, Math.PI / 2)), [[r + 0.006, 0, C.chrome], [r + 0.002, 0.02], [r - 0.008, 0.01]], 14);
  // Round lamps in the black panel: two white ones each side, and three red or amber outside them. Over the pane, a red one and an amber one.
  for (const s of [-1, 1]) {
    for (const [a, hex] of [[SMALL[0], C.lamp], [SMALL[1], '#c5ccd0']] as const) { ring(s * a, SPOT, 0.058); dot(p.lit, NOSE, on, s * a, SPOT, 0.05, hex, 0.012); }
    for (const [a, y, hex] of [[0.698, 1.301, C.red], [0.866, 1.3, C.amber], [0.784, 1.181, C.red]] as const) { ring(s * a, y, 0.055); dot(p.paint, NOSE, on, s * a, y, 0.049, hex, 0.01, 14); }
    for (const [a, hex] of [[0.721, C.red], [0.827, C.amber]] as const) { spun(p.paint, lies(s * a, 3.326, -0.004).multiply(at(0, 0, 0, Math.PI / 2)), [[0.05, 0, C.black], [0.05, 0.028], [0.044, 0.028]], 12); dot(p.paint, NOSE, on, s * a, 3.326, 0.045, hex, 0.026, 12); }
  }
  // The number, between two joints, and the beam over it that carries the wipers.
  decal(p.signs, NOSE, on, [-0.33, 0.33], [1.108, 1.344], SIGN.fleet);
  for (const s of [-0.272, 0.272]) p.paint.face(0.006, 0.33, lies(s, 1.236, 0.004), undefined, '#33383b');
  strip(p.paint, NOSE, on, [-0.95, 0.95], [[PANEL[1], 0, '#23272a'], [PANEL[1] + 0.006, 0.022, '#1c2023'], [1.505, 0.022, '#2b3033'], [1.512, 0, C.black]]);
  hang(p, NOSE.skin, on, DISPLAY);
  const v = (s: number, y: number, out: number) => NOSE.skin(s, y, out).applyMatrix4(on).toArray() as [number, number, number];
  for (const [e, y] of [[1, 1.655], [-1, 1.6]] as const) { // both lie down towards the middle, one over the other
    spun(p.paint, lies(e * 0.726, 1.455, 0.02).multiply(at(0, 0, 0, Math.PI / 2)), [[0.034, 0, C.black], [0.03, 0.025], [0, 0.04]], 8);
    p.paint.rod(v(e * 0.726, 1.455, 0.05), v(e * 0.43, y, 0.055), 0.013, C.black, 5).rod(v(e * 0.43, y, 0.055), v(-e * 0.36, y + 0.01, 0.03), 0.009, C.black, 5);
  }
  // Big dark mirrors, on arms that come forwards from the edge of the roof.
  const w = (x: number, y: number, d: number) => new THREE.Vector3(x, y, d).applyMatrix4(on).toArray() as [number, number, number];
  for (const { x, y, d, w: wide, h } of MIRROR) {
    const s = Math.sign(x), top = y + h / 2 + 0.03, by = d - 0.06;
    p.paint.box(0.05, 0.17, 0.2, C.black, ...w(s * (ARMS.x - 0.1), ARMS.y - 0.01, ARMS.d)).rod(w(s * (ARMS.x - 0.09), ARMS.y, ARMS.d - 0.02), w(x, ARMS.y - 0.08, by + 0.02), 0.036, C.black, 8).rod(w(x, ARMS.y - 0.06, by + 0.01), w(x, top, by), 0.036, C.black, 8);
    plaque(p.paint, on.clone().multiply(at(x, y, d - 0.125, 0, Math.PI)), wide + 0.03, h + 0.06, 0.07, 0.12, C.black, 0.03); p.paint.face(wide, h, on.clone().multiply(at(x, y, d - 0.008)), undefined, '#39434a');
  }
}

const WINDOWS = { right: [[2.7, 4.0], [4.2, 5.5], [5.9, 7.2], [9.3, 10.6], [12.5, 13.8], [14.1, 15.3]], left: [[2.75, 4.0], [4.3, 5.6], [7.8, 9.1], [9.3, 10.6], [12.5, 13.8], [14.1, 15.3]] } as const;
/** The middle of the tram mirrored, so that each side has the other's windows from the far end. */
const panes = (side: number): (readonly [number, number])[] => { const [near, far] = side > 0 ? [WINDOWS.right, WINDOWS.left] : [WINDOWS.left, WINDOWS.right]; return [...near, ...far.map(([a, b]) => [LENGTH - b, LENGTH - a] as const)]; };

/** The old emblem: low on the navy post between the second window and the third or the door, once a side at either end of the tram. By side and metres back. */
export const EMBLEM = { at: [[1, 5.7], [-1, 5.86]], y: 1.6, r: 0.135 } as const;

function section(i: 0 | 1): Parts {
  const p = parts(), { from, to, centre } = SECTIONS[i], z = (d: number) => d - centre, doors = DOORS.filter((d) => d.section === i && !d.single);
  const at0 = (side: number) => doors.filter((d) => !d.side || d.side === side);
  wall(p, {
    rows: ROWS, half: HALF, z, from: i ? from : CAB, to, caps: i ? [from, to] : [to],
    marks: (side) => [...(i ? [STEPS.middle, LENGTH - STEPS.middle] : [BAND, SHORT, STEPS.end]), ...panes(side).flatMap(([a, b]) => [a - 0.03, a, b, b + 0.03]), ...at0(side).flatMap(({ d, leaf }) => [d - leaf - 0.05, d - leaf, d + leaf, d + leaf + 0.05])],
    colour: (side, d, y) => {
      const door = at0(side).find((q) => Math.abs(q.d - d) < q.leaf + 0.05);
      if (door && inside(y, [0.3, HEAD])) return Math.abs(door.d - d) < door.leaf && inside(y, [SILL, HEAD]) ? 'hole' : C.rubber;
      if (panes(side).some((q) => inside(d, q)) && inside(y, PANE)) return 'glass';
      if (panes(side).some((q) => inside(d, q, 0.03)) && inside(y, PANE, 0.03)) return C.rubber;
      { const e = Math.min(d, LENGTH - d); return outside(y, e > BAND && (i === 1 || e < SHORT || y > 1.4)); }
    },
    lining: (d, y) => (y < Math.max(floorAt(d), SL95.floor(1.2, d)) - 0.1 || y > CEILING ? undefined : ROOM_C.low),
  });
  if (!i) end(p, at(0, 0, z(0)));
  well(p.paint, z, i ? from : 1.12, to);
  for (const side of [1, -1]) { // the corners of the windows are a little round, and a gutter runs along the roof
    for (const q of panes(side)) if (q[0] > (i ? from : CAB) && q[1] < to) fillets(p.paint, (d, y) => new THREE.Vector3(side * (HALF * widthAt(ROWS, y) + 0.003), y, z(d)), side > 0 ? q : [q[1], q[0]], PANE, 0.06, C.rubber);
    for (const d of i ? [13.9, 14, 15.42, 17.7, 19.12, 19.22] : [4.16, 4.29, 5.65, 9.2]) if (at0(side).every((q) => Math.abs(q.d - d) > q.leaf + 0.1)) p.paint.sheet([0.84, 1.02, NAVY[0]].map((y) => [-1, 1].map((e) => new THREE.Vector3(side * (HALF * widthAt(ROWS, y) + 0.003), y, z(d) + e * side * 0.005))), '#35495a'); // joints between the panels
    p.paint.box(0.03, 0.022, to - (i ? from : CAB), '#8fb4d6', side * (HALF * widthAt(ROWS, 3.0) + 0.002), 3.0, z((to + (i ? from : CAB)) / 2)).face(to - (i ? from : CAB), 0.01, at(side * (HALF * widthAt(ROWS, 3.19) + 0.003), 3.19, z((to + (i ? from : CAB)) / 2), 0, side * (Math.PI / 2)), undefined, C.seam);
  }

  // Inside: the saloon, and beside the cab the floor and the ceiling up to its wall, as the driver sees only what is behind that (old/behind.ts).
  room(p.lit, i);
  if (!i) {
    for (const [a, b] of [[0.55, 1.3], [1.3, 2.42], [2.42, 2.5]]) flat(p.lit, [[a, -1], [b, -1], [b, 1], [a, 1]].map(([d, e]) => new THREE.Vector3(e * (outAt(d, HIGH) - 0.03), HIGH, z(d))), ROOM_C.floor, UP);
    // Over the driver it is as high as the cab's own, or it would hide the panels there from whoever stands in it.
    const out = HALF - 0.07, over = DESK.right + DESK.eye[0], long = DESK.back - 1.3, mid = z((1.3 + DESK.back) / 2);
    p.lit.box(out - over, 0.03, long, '#8d9296', (out + over) / 2, CEILING + 0.015, mid).box(over + out, 0.03, long, '#8d9296', (over - out) / 2, DESK.ceiling + 0.015, mid).box(0.02, DESK.ceiling - CEILING, long, '#8d9296', over, (DESK.ceiling + CEILING) / 2, mid);
    p.lit.box(0.14, 0.03, DESK.back - 1.9, '#ffffff', -0.62, DESK.ceiling - 0.014, z((1.9 + DESK.back) / 2));
  }
  if (!i) { // what stands round the cab, and the step inside the first door
    saloonSide(p.lit, at(0, 0, z(0)));
    p.lit.box(0.3, 0.02, 0.9, C.edge, 1.12, 0.46, z(1.75)).box(0.02, 0.2, 0.9, C.low, 0.97, 0.53, z(1.75));
  }
  // Nothing in there reaches out through the sides, which come in under the waist and towards the front.
  p.lit.bend((v) => { const d = v.z + centre, most = outAt(i || d > 5 ? 5 : Math.max(d, 0.4), v.y) - 0.02; if ((i || d > 0.5) && Math.abs(v.x) > most) v.x = Math.sign(v.x) * most; });

  // Underneath and on the roof.
  for (const b of BOGIES) if (b > from && b < to) { bogie(p.paint, z(b), 0.5); }
  panels(p.paint, i, 2.43);
  // The floor frame, low between the bogies and higher over them, from skirt to skirt so that nothing is seen in between.
  const over = BOGIES.filter((b) => b > from && b < to).map((b) => [Math.max(from + 0.06, b < LENGTH / 2 ? b - 1.5 : LENGTH - PLINTH.last), Math.min(to - 0.06, b < LENGTH / 2 && i ? PLINTH.last : b + 1.5)] as const), ends = [i ? from + 0.06 : 0.62, ...over.flat(), to - 0.06];
  for (const [a, b] of over) {
    if (!i) { p.paint.box(2.34, 0.1, b - a, C.rubber, 0, 0.55, z((a + b) / 2)); continue; }
    // Open in the middle where the aisle slopes down between the wheels, with a plate under that.
    const down = SLOPE[0] + 0.05, far = a > LENGTH / 2, [c, e] = far ? [LENGTH - down, b] : [a, down], [f, g] = far ? [a, c] : [e, b], x = PLINTH.x + 0.02;
    p.paint.box(2.34, 0.1, e - c, C.rubber, 0, 0.55, z((c + e) / 2)); for (const s of [1, -1]) p.paint.box(1.17 - x, 0.1, g - f, C.rubber, s * (1.17 + x) / 2, 0.55, z((f + g) / 2)); p.paint.box(x * 2, 0.02, g - f, C.rubber, 0, 0.385, z((f + g) / 2));
  }
  for (let k = 0; k < ends.length; k += 2) {
    const high = i || k ? LOW - 0.015 : 0.51; // under the floor, which is lower by the doors
    let a = ends[k]; const b = ends[k + 1];
    if (a < 1.3) { for (const [d, e] of [[0.37, 0.8], [0.8, 1.3], [1.3, 1.8], [1.8, 2.42]]) p.paint.box((outAt(d, 0.27) - 0.02) * 2, 0.24, e - d, C.rubber, 0, 0.39, z((d + e) / 2)); a = 2.42; } // drawn in with the nose
    if (b > a + 0.05) p.paint.box(2.296, high - 0.27, b - a, C.rubber, 0, (high + 0.27) / 2, z((a + b) / 2));
  }
  for (const [a, b, h] of i ? [[12.6, 15.4, 0.2], [16.0, 17.3, 0.14], [17.8, 20.6, 0.2]] : [[1.9, 3.3, 0.12], [5.6, 8.6, 0.2], [8.9, 10.5, 0.15]]) {
    // Each box has a lid with turned down edges and a seam across, louvres down its sides, and stands on two rails.
    const long = b - a, y = 3.36 + h, mid = z((a + b) / 2), lies = at(0, y + 0.012, mid, -Math.PI / 2);
    p.paint.box(1.6, h + 0.03, long, C.roof, 0, 3.345 + h / 2, mid); plaque(p.paint, lies, 1.64, long + 0.04, 0.05, 0.045, '#9aa5ad', 0.02, 1);
    for (let k = 1; k < Math.round(long / 0.9); k++) p.paint.face(1.6, 0.02, at(0, y + 0.015, z(a + (k * long) / Math.round(long / 0.9)), -Math.PI / 2), undefined, '#5e6870');
    for (const s of [1, -1]) { p.paint.box(0.05, 0.05, long + 0.16, C.rubber, s * 0.83, 3.345, mid); for (let k = 0; k < Math.floor(long / 0.5); k++) p.paint.face(0.34, h * 0.4, at(s * 0.803, 3.36 + h * 0.42, z(a + (long - Math.floor(long / 0.5) * 0.5) / 2 + 0.25 + k * 0.5), 0, s * (Math.PI / 2)), undefined, '#3d454b'); }
  }
  for (const s of [1, -1]) { // amber lamps along the sides, the emblem, and the number by the bogie
    for (const d of i ? [12.35, 20.77] : [2.55, 10.8]) p.paint.box(0.012, 0.1, 0.15, C.black, s * (HALF + 0.002), LOWER, z(d)).box(0.03, 0.07, 0.11, C.amber, s * (HALF + 0.01), LOWER, z(d));
    if (!i) for (const [e, d] of EMBLEM.at) if (e === s) emblem(p.paint, at(s * (HALF + 0.006), EMBLEM.y, z(d), 0, (s * Math.PI) / 2), EMBLEM.r, C.navy);
    if (!i) p.signs.face(0.95, 0.158, at(s * (HALF * widthAt(ROWS, 2.84) + 0.014), 2.84, z(s > 0 ? 4.1 : 3.4), 0, (s * Math.PI) / 2), SIGN.side);
  }
  return p;
}

/** On the roof the sides stand up round a floor of its own, on which everything lies. */
function well(to: Mesher, z: (d: number) => number, from: number, last: number): void {
  const y = 3.365, top = ROWS.at(-1)![0], ds = from < 2 ? [from, 2.42, last] : [from, last], v = (s: number, d: number, h: number) => new THREE.Vector3(s * outAt(d, top), h, z(d));
  for (let k = 1; k < ds.length; k++) { const [a, b] = [ds[k - 1], ds[k]]; flat(to, [v(-1, a, y), v(-1, b, y), v(1, b, y), v(1, a, y)], C.roof, UP); for (const s of [1, -1]) flat(to, [v(s, a, y), v(s, b, y), v(s, b, top), v(s, a, top)], '#7d8a94', new THREE.Vector3(-s, 0, 0)); }
  for (const [d, way] of [[from, 1], [last, -1]]) flat(to, [v(-1, d, y), v(1, d, y), v(1, d, top), v(-1, d, top)], '#7d8a94', new THREE.Vector3(0, 0, way));
}

/** How high the amber lamps along the sides are. */
const LOWER = 1.48;
const FRONT = new THREE.Matrix4(), REAR = at(0, 0, LENGTH, 0, Math.PI), amber = '#ffa21f';
const beam = (hex: string, r: number, ...at0: number[]) => (m: Mesher) => { for (const s of [-1, 1]) for (const a of at0) dot(m, NOSE, FRONT, s * a, SPOT, r, hex, 0.022); };
const turn = (on: THREE.Matrix4, s: number) => (m: Mesher) => { dot(m, NOSE, on, s * 0.866, 1.3, 0.05, amber, 0.022); dot(m, NOSE, on, s * 0.827, 3.326, 0.044, amber, 0.03); m.add(new THREE.BoxGeometry(0.1, 0.065, 0.006), amber, on.clone().multiply(cornerLamp(s, 0.008))); };
const side = (s: number, ...ds: number[]) => (m: Mesher) => { for (const d of ds) m.box(0.02, 0.075, 0.115, amber, s * (HALF + 0.022), LOWER, d); };
export const LAMPS: Lamps = {
  low: [[0, beam('#fff3cf', 0.05, SMALL[0])]], high: [[0, beam('#ffffff', 0.054, ...SMALL)]],
  brake: [[2, (m) => { for (const s of [-1, 1]) { dot(m, NOSE, REAR, s * 0.698, 1.301, 0.05, '#ff3a22', 0.022); dot(m, NOSE, REAR, s * 0.784, 1.181, 0.05, '#ff3a22', 0.022); dot(m, NOSE, REAR, s * 0.721, 3.326, 0.044, '#ff3a22', 0.03); } }]],
  turn: ([-1, 1] as const).map((s) => [
    [0, (m: Mesher) => { turn(FRONT, s)(m); side(s, 2.55, 10.8)(m); }], [1, side(s, 12.35, 20.77)], [2, (m: Mesher) => { turn(REAR, -s)(m); side(s, LENGTH - 2.55, LENGTH - 10.8)(m); }],
  ] as const) as unknown as Lamps['turn'],
};
export const flash = (): THREE.Matrix4[] => [-SMALL[0], SMALL[0]].map((s) => NOSE.frame(s, SPOT, 0.04));

/** For the light in its saloon. The room begins behind the nose, as one gets on beside the driver. */
const LEAF = { pane: [1.24, 2.36], rim: 0.1 } as const;
export const ROOM: Inside = { ceiling: ROOF, wall: HALF - 0.05, lamp: (LIT[0] + LIT[1]) / 2, door: LEAF, entry: 0.35, grain: CLOTH.grain };
const saloon = (i: 0 | 1) => ({ ...saloonOf(SL95, i, ROOM), thread: CLOTH.thread });
let made: Model | undefined;
export const build = (): Model => made ?? atOnce(soon());
/** The same, piece by piece. */
export function* soon(): Pieces<Model> {
  if (made) return made;
  const tint = new Mesher(); tinted(tint, at(0, 0, -SECTIONS[0].centre));
  const ends = yield* finish(section(0), (z) => z < CAB - SECTIONS[0].centre, weathered, saloon(0), tint), rear: Built = { ...ends, turned: true };
  const door = { sill: SILL + 0.01, head: HEAD - 0.01, ...LEAF, hex: C.door, edge: C.rubber, inner: C.door, knob: '#e8c22a', waist: 1.02 };
  const middle = yield* finish(section(1), undefined, weathered, saloon(1));
  yield; return made ??= { tint: clear(tint.build()), ...model([ends, middle, rear], bellows(SL95, [...ROWS, [3.545, 0, 0]], CEILING, { fold: C.fold, groove: C.groove, floor: ROOM_C.floor }), [leaf(-1, ROWS, HALF, door), leaf(1, ROWS, HALF, door), leaf(1, ROWS, HALF, { ...door, head: TALL - 0.01, pane: [1.235, 2.58] })], shell(DESK), weathered, DESK) };
}
