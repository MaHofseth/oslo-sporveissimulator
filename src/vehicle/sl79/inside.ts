/**
 * What only somebody on board sees of the SL79's saloon: the rainbow in the cloth, frames and catches of the windows, what hangs on
 * the poles and the walls, signs, seams and lids. What there is, and about where, is from the photographs named in room.ts and
 * others in traffic; the exact places of the smallest things are guessed, and there are maps and notices where some had posters.
 */
import * as THREE from 'three';
import { at, flat, type Mesher } from '../mesh';
import { Amber } from '../old/amber';
import type { Fittings } from '../old/saloon';
import { bell } from './buttons';
import { ROOM } from './model';
import { HOPPER, PANE } from './nose';
import { BOARDS, CEILING, DOORS, FLOOR, HALF, HINGE, PUFF, SL79, WALL } from './plan';
import { backAt, benchAt, benches, bent, C, cove, CUSHION, DISC, hood, LOW, LOWS, SIDES, stripes, topOf, WAY, wallAt, WINDOWS } from './room';

const RED = '#b8352a', GREEN = '#1f8a5a', INK = '#2b2f33', SEAM = '#77776d', BLACK = '#15181a';
type Zed = (d: number) => number;
/** The threads of the rainbow, along the cloth: colour and share of a turn. */
const RAINBOW = [['#b3243c', 0.3], ['#c27fae', 0.13], ['#cdb33a', 0.14], ['#3a9058', 0.15], ['#3a64ae', 0.15], ['#8a4788', 0.13]] as const, TURN = 0.092, LEAN = 0.62;
/** A shape in the cloth, cut off at both ends of it. */
function cut(ps: [s: number, t: number][], long: number): [number, number][] {
  for (const [end, side] of [[0, 1], [long, -1]] as const) ps = ps.flatMap((a, i) => { const b = ps[(i + 1) % ps.length], p = (a[1] - end) * side, q = (b[1] - end) * side, k = p / (p - q); return [...(p >= 0 ? [a] : []), ...(p * q < 0 ? [[a[0] + (b[0] - a[0]) * k, end] as [number, number]] : [])]; });
  return ps;
}
/** Slanting threads over a strip of cloth: `on` gives the place for metres across it, from 0 to `wide`, and along it, from 0 to `long`. */
function rainbow(m: Mesher, wide: number, long: number, on: (s: number, t: number) => THREE.Vector3, way: THREE.Vector3, start: number, turn = TURN): void {
  for (let t = -wide * LEAN - (((start % turn) + turn) % turn); t < long;) for (const [hex, share] of RAINBOW) {
    const a = t, b = t + share * turn; t = b; const ps = cut([[0, a], [wide, a + wide * LEAN], [wide, b + wide * LEAN], [0, b]], long); if (ps.length > 2) flat(m, ps.map(([s, k]) => on(s, k)), hex, way);
  }
  // Dark threads that run on past it into the grey.
  if (wide > 0.1) for (let t = -start; t < long; t += turn / 2) for (const s of [-0.03, wide]) { const ps = cut([[s, t + s * LEAN], [s + 0.03, t + (s + 0.03) * LEAN], [s + 0.03, t + (s + 0.03) * LEAN + 0.007], [s, t + s * LEAN + 0.007]], long); if (ps.length > 2) flat(m, ps.map(([u, k]) => on(u, k)), '#3b3a45', way); }
}
/** The frame of something flat on a slanting panel of the side `s`: `v` from its top to its foot, 0 to 1. */
function lies(shape: [number, number][], s: number, v: number, z: number, out: number): THREE.Matrix4 {
  const [[x0, y0], [x1, y1]] = shape, up = new THREE.Vector3(s * (x0 - x1), y0 - y1, 0).normalize(), n = new THREE.Vector3(s * (y1 - y0), x0 - x1, 0).normalize();
  return new THREE.Matrix4().makeBasis(up.clone().cross(n), up, n).setPosition(s * (x0 + (x1 - x0) * v) + n.x * out, y0 + (y1 - y0) * v + n.y * out, z);
}
const plate = (m: Mesher, M: THREE.Matrix4, w: number, h: number, hex: string, x = 0, y = 0, out = 0): void => void m.face(w, h, M.clone().multiply(at(x, y, out)), undefined, hex);
/** Lines of print, the first bolder. */
function print(m: Mesher, M: THREE.Matrix4, w: number, h: number, lines: number, hex: string = INK): void {
  for (let k = 0; k < lines; k++) { const long = w * (k ? 0.82 - (k % 3) * 0.12 : 0.6); plate(m, M, long, k ? h * 0.035 : h * 0.08, k ? '#7d8386' : hex, (long - w * 0.84) / 2, h * (0.36 - (k * 0.74) / lines), 0.002); }
}
/** The map of the lines, in strokes: no real map, only what one looks like from some way off. Size, colour, and place from its middle, in shares of it. */
const LINES: readonly (readonly [w: number, h: number, hex: string, x: number, y: number])[] = [
  [0.68, 0.02, '#d9532c', 0, 0.04], [0.023, 0.72, '#e08a2e', 0.136, 0.02], [0.5, 0.02, '#7a4fa0', -0.16, -0.1], [0.023, 0.4, '#3f9a5a', -0.34, 0.18], [0.023, 0.32, '#3a78b8', 0.318, -0.2], [0.36, 0.02, '#3f9a5a', -0.16, 0.38], [0.32, 0.02, '#3a78b8', 0.16, -0.36],
];
function map(m: Mesher, M: THREE.Matrix4, w: number, h: number): void { plate(m, M, w, h, C.card); for (const [a, b, hex, x, y] of LINES) plate(m, M, Math.max(0.006, a * w), Math.max(0.006, b * h), hex, x * w, y * h, 0.002); plate(m, M, w * 0.22, h * 0.06, '#27466f', -w * 0.34, h * 0.43, 0.002); }

function seats(m: Mesher, i: number): void {
  for (const b of benches(i)) {
    const M = benchAt(b), top = topOf(b), foot = 0.485, tall = top - foot, way = (y: number, z: number) => new THREE.Vector3(0, y, z).transformDirection(M), [[w0], [w1, v1], [w2, v2], [w3, v3]] = CUSHION, deep = w1 - w0;
    for (const [a, c] of stripes(b)) {
      const wide = c - a, turn = wide < 0.06 ? TURN * 0.8 : TURN;
      rainbow(m, wide, tall, (s, t) => new THREE.Vector3(a + s, top - t, backAt(top - t) + 0.003).applyMatrix4(M), way(0.12, 1), 0, turn);
      rainbow(m, wide, deep, (s, t) => new THREE.Vector3(a + s, 0.4815 + (0.009 * t) / deep, w0 + t).applyMatrix4(M), way(1, 0), 0.03, turn);
      rainbow(m, wide, 0.055, (s, t) => new THREE.Vector3(a + s, v1 + 0.002 + ((v2 - v1) * t) / 0.055, w1 + 0.002 + ((w2 - w1) * t) / 0.055).applyMatrix4(M), way(1, 0.5), 0.05, turn);
      rainbow(m, wide, 0.05, (s, t) => new THREE.Vector3(a + s, top + 0.003, backAt(top) - t).applyMatrix4(M), way(1, 0), 0.02, turn);
      rainbow(m, wide, 0.07, (s, t) => new THREE.Vector3(a + s, v2 + ((v3 - v2) * t) / 0.07, w2 + 0.003 + ((w3 - w2) * t) / 0.07).applyMatrix4(M), way(0, 1), 0.06, turn);
    }
  }
}
/** What shows of it on the seats along the side while they are tipped up: the top of the back, and the edge of the cushion before it. */
function tips(m: Mesher, i: number): void {
  for (const s of SL79.seats) if (s.section === i && s.tip) {
    const e = Math.sign(s.x), out = Math.abs(s.x) + 0.2 - 0.03, on = (x: number, y: number, k: number) => new THREE.Vector3(e * x, FLOOR + y, s.z - 0.09 + k);
    rainbow(m, 0.18, 0.1, (k, t) => on(out, 0.963 - t, k), new THREE.Vector3(-e, 0, 0), 0); rainbow(m, 0.18, 0.06, (k, t) => on(out - t, 0.865, k), new THREE.Vector3(0, 1, 0), 0.03); rainbow(m, 0.18, 0.05, (k, t) => on(out + 0.055 - t, 0.965, k), new THREE.Vector3(0, 1, 0), 0.05);
  }
}
function windows(m: Mesher, i: 0 | 1, z: Zed): void {
  const x = HALF - 0.028, wide = 0.045;
  for (const s of SIDES) for (const [a, b] of s > 0 ? WINDOWS[i].right : WINDOWS[i].left) {
    const long = b - a, mid = z((a + b) / 2), box = (h: number, l: number, y: number, d: number, hex: string = BLACK, deep = 0.05, off = 0) => m.box(deep, h, l, hex, s * (x - off), y, d);
    box(wide, long + 2 * wide, PANE[0] - wide / 2, mid); box(0.05, long, HOPPER, mid); for (const d of [a - wide / 2, b + wide / 2]) box(PANE[1] - PANE[0], wide, (PANE[0] + PANE[1]) / 2, z(d));
    // The corners at its foot are round, and an aluminium strip runs under it.
    for (const [d, e] of [[a, 1], [b, -1]] as const) flat(m, [[0, 0], [0.075, 0], [0.022, 0.022], [0, 0.075]].map(([u, v]) => new THREE.Vector3(s * (x - 0.025), PANE[0] + v, z(d + e * u))), BLACK, new THREE.Vector3(-s, 0, 0));
    box(0.022, long + 0.06, PANE[0] - wide - 0.02, mid, C.alu, 0.03, 0.01);
    for (const d of long > 1.4 ? [a + 0.3, b - 0.3] : [a + long / 2]) box(0.03, 0.13, HOPPER + 0.09, z(d), BLACK, 0.035, 0.015); // the catches of the pane that opens
  }
  // A duct along the foot of the walls, with a lid of aluminium.
  const right = i ? [[WAY.d[1], 14.2], [16.1, 20.3]] : [[1.95, 5.8], [7.7, WAY.d[0]]], left = i ? [[WAY.d[1], 20.3]] : [[WALL.back, WAY.d[0]]];
  for (const [s, runs] of [[1, right], [-1, left]] as const) for (const [a, b] of runs) { const mid = z((a + b) / 2), w = Math.min(wallAt(a), wallAt(b)); m.box(0.06, 0.17, b - a, '#4d504e', s * (w - 0.03), FLOOR + 0.085, mid).box(0.068, 0.012, b - a, C.alu, s * (w - 0.034), FLOOR + 0.176, mid); }
}
function overhead(m: Mesher, i: 0 | 1, z: Zed): void {
  // Seams between the panels, maps of the lines and notices on them, and loudspeakers down the middle of the ceiling.
  const side = cove(wallAt(9)), [a, b] = i ? [WAY.d[1], 20] : [2.6, WAY.d[0]], long = Math.hypot(side[1][0] - side[0][0], side[1][1] - side[0][1]), clear = (d: number, s: number, by: number) => s < 0 || !DOORS.some((q) => q.section === i && Math.abs(q.d - d) < q.leaf + 0.12 + by);
  for (let d = a + 0.55; d < b - 0.1; d += 1.62) { for (const s of SIDES) if (clear(d, s, 0)) plate(m, lies(side, s, 0.5, z(d), 0.002), 0.007, long - 0.02, SEAM); m.face(0.8, 0.005, at(0, CEILING - 0.002, z(d), Math.PI / 2), undefined, SEAM); }
  for (const [at0, s, d, maps] of [[0, -1, 4.55, 1], [0, 1, 4.6, 0], [0, 1, 9.05, 1], [0, -1, 8.9, 0], [1, -1, 13.05, 0], [1, 1, 13, 1], [1, -1, 16.6, 1], [1, 1, 17.6, 0], [1, 1, 19.2, 1], [1, -1, 19, 0]] as const) if (at0 === i) {
    const M = lies(side, s, 0.5, z(d), 0.004); if (maps) map(m, M, 0.95, 0.36); else { plate(m, M, 0.62, 0.32, C.card); print(m, M, 0.62, 0.32, 6, '#27466f'); }
  }
  for (const d of i ? [12.7, 14.9, 17.2, 19.5] : [3.4, 5.7, 8.7]) m.add(new THREE.CircleGeometry(0.088, 24), '#8d8f88', at(0, CEILING - 0.004, z(d), Math.PI / 2)).add(new THREE.CircleGeometry(0.068, 24), '#4b4e4b', at(0, CEILING - 0.006, z(d), Math.PI / 2));
  // On the box over each door: how to open it in an emergency, mind the step, a lamp that says it closes, and locks.
  for (const { section, d, leaf } of DOORS) if (section === i) {
    const M = lies(hood(wallAt(d)), 1, 0.62, z(d), 0.003), k = leaf < 0.5 ? 0.45 : 1; // x of it runs towards the nose
    plate(m, M, 0.13, 0.16, GREEN, 0.4 * k, 0.02, 0.012); print(m, M.clone().multiply(at(0.4 * k, 0.02, 0.012)), 0.13, 0.16, 4, C.card); plate(m, M, 0.13, 0.1, '#3f9c86', 0.4 * k + 0.15, 0.03); m.add(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 10), GREEN, M.clone().multiply(at(0.4 * k - 0.085, 0, 0.015, Math.PI / 2)));
    m.add(new THREE.BoxGeometry(0.24, 0.045, 0.03), BLACK, M.clone().multiply(at(-0.02, -0.12, 0.012))); plate(m, M, 0.19, 0.007, '#9da2a3', -0.02, -0.112, 0.029); plate(m, M, 0.15, 0.005, '#9da2a3', -0.02, -0.127, 0.029);
    m.add(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 12), RED, M.clone().multiply(at(-0.32 * k, 0, 0.008, Math.PI / 2))); for (const x of [-0.6, 0.62]) if (k === 1) m.add(new THREE.CylinderGeometry(0.01, 0.01, 0.008, 10), C.alu, M.clone().multiply(at(x, -0.14, 0.004, Math.PI / 2)));
  }
}
/** What hangs on the poles, and what they stand in. The one with the lit sign is in buttons.ts. */
function poles(m: Mesher, i: 0 | 1, z: Zed, late: boolean): void {
  for (const p of SL79.poles) if (p.section === i) {
    const q = z(p.d), lean = bent(p) ? Math.sign(p.x) * 0.06 : 0; m.add(new THREE.CylinderGeometry(0.0245, 0.0275, 0.085, 14), C.socket, at(p.x, FLOOR + 0.0425, q)).add(new THREE.CylinderGeometry(0.0265, 0.0265, 0.03, 14), BLACK, at(p.x - lean, CEILING - 0.015, q));
    if (p.x < 0.3) continue;
    if (!bent(p) || p.x > 0) bell(m, p.x, q);
    if (LOWS.some((l) => Math.abs(l.d - p.d) < 0.1)) m.box(0.06, 0.055, 0.075, C.yellow, p.x + 0.01, FLOOR + LOW.rail, q);
    if (p.d > 5 && p.d < 6 || bent(p) || p.d > 16 && p.d < 17) { // a handle for an emergency, in a case near the ceiling
      m.box(0.075, 0.12, 0.06, '#27326b', p.x, 2.66, q).box(0.05, 0.13, 0.064, RED, p.x + 0.045, 2.655, q).box(0.02, 0.035, 0.07, GREEN, p.x + 0.05, 2.7, q).add(new THREE.TorusGeometry(0.02, 0.005, 6, 14), RED, at(p.x + 0.045, 2.57, q));
    }
    if (p.d > 7 && p.d < 8 || p.d > 14 && p.d < 15 || bent(p)) for (const g of SIDES) { // a button for prams
      const M = at(p.x, FLOOR + 1.02, q + g * 0.024, 0, g > 0 ? 0 : Math.PI); m.add(new THREE.BoxGeometry(0.058, 0.12, 0.03), BLACK, M); plate(m, M, 0.046, 0.066, C.card, 0, 0.018, 0.017); plate(m, M, 0.022, 0.03, INK, 0, 0.02, 0.019); m.add(new THREE.CylinderGeometry(0.011, 0.012, 0.01, 12), C.socket, M.clone().multiply(at(0, -0.038, 0.018, Math.PI / 2)));
    }
  }
  // What tickets are held up to, on the poles by the open floor.
  if (late) for (const [at0, d] of [[0, 5.76], [1, 16.3]] as const) if (at0 === i) m.box(0.1, 0.24, 0.07, '#1b1e20', -0.36, FLOOR + 1.28, z(d)).box(0.07, 0.1, 0.074, '#3c4448', -0.36, FLOOR + 1.32, z(d));
}
/** The board between the window and its pole: a map of the lines, notices, a box for leaflets and a bin, all towards the open floor. */
function board(m: Mesher, d: number, to: number, z: Zed): void {
  const M = at(-0.72, FLOOR, z(d) + to * 0.041, 0, to > 0 ? 0 : Math.PI), on = (w: number, h: number, deep: number, hex: string, x: number, y: number, out = 0) => m.add(new THREE.BoxGeometry(w, h, deep), hex, M.clone().multiply(at(x, y, out + deep / 2)));
  map(m, M.clone().multiply(at(0, 1.665, 0.003)), 0.45, 0.42);
  for (const x of [-0.116, 0.116]) { const P = M.clone().multiply(at(x, 1.345, 0.003)); plate(m, P, 0.215, 0.18, C.card); plate(m, P, 0.215, 0.03, '#27466f', 0, 0.075, 0.002); print(m, P.clone().multiply(at(0, -0.012, 0)), 0.2, 0.15, 6); }
  { const P = M.clone().multiply(at(-0.116, 1.145, 0.003)); plate(m, P, 0.215, 0.19, C.card); plate(m, P, 0.09, 0.09, '#c8443a', 0, 0.02, 0.002); plate(m, P, 0.12, 0.02, INK, 0, -0.055, 0.002); }
  on(0.47, 0.2, 0.05, GREEN, 0, 0.925); on(0.43, 0.05, 0.004, '#166b45', 0, 0.99, 0.05);
  on(0.47, 0.42, 0.05, '#d8c62a', 0, 0.6); on(0.36, 0.055, 0.004, '#8b7f1d', 0, 0.765, 0.05); m.add(new THREE.CylinderGeometry(0.011, 0.011, 0.006, 12), C.alu, M.clone().multiply(at(0.19, 0.6, 0.053, Math.PI / 2)));
  m.box(0.5, 0.05, 0.004, GREEN, -0.72, FLOOR + 0.39, z(d) - to * 0.042); // the back of it is plain, with a green edge
  for (const y of [1.96, 0.3]) m.box(0.05, 0.06, 0.05, C.yellow, -0.41, FLOOR + y, z(d));
}
/** On the walls of the way through the joint: a seam, two lids, the number of the car and a notice, the next stop on a display before it, and lids in the plate of the floor. */
function joint(m: Mesher, screens: Mesher, i: 0 | 1, z: Zed, late: boolean): void {
  const f = i ? 1 : -1, d = WAY.d[i], M = at(0, 0, z(d) + f * 0.004, 0, f > 0 ? 0 : Math.PI), dark = '#6f7573', floor = FLOOR + 0.009;
  for (const s of SIDES) { plate(m, M, 0.5, 0.006, dark, s * 0.95, 1.97); plate(m, M, 0.09, 0.02, C.card, s * 1.0, 2.2, 0.002); plate(m, M, 0.006, 0.24, dark, s * 0.42, 2.85); }
  plate(m, M, 0.26, 0.042, C.card, 0, 2.822); for (let k = 0; k < 7; k++) if (k !== 4) plate(m, M, 0.017, 0.022, INK, -0.095 + k * 0.031, 2.822, 0.002);
  plate(m, M, 0.24, 0.032, C.card, 0, 2.775); plate(m, M, 0.2, 0.005, INK, 0, 2.781, 0.002); plate(m, M, 0.17, 0.005, INK, 0, 2.77, 0.002);
  if (late) { const q = z(d + f * 0.34); m.box(0.98, 0.13, 0.05, BLACK, 0, CEILING - 0.066, q); for (const g of SIDES) screens.face(0.92, 0.112, at(0, CEILING - 0.066, q + g * 0.0265, 0, g > 0 ? 0 : Math.PI), [0, 2 / 3, 1, 1]); }
  const line = (w: number, l: number, x: number, off: number) => m.face(w, l, at(x, floor, z(HINGE + f * off), -Math.PI / 2), undefined, '#33291f');
  m.add(new THREE.RingGeometry(DISC - 0.022, DISC, 28, 1, f > 0 ? Math.PI : 0, Math.PI), '#33291f', at(0, floor, z(HINGE), -Math.PI / 2)); line(0.014, DISC, 0, DISC / 2); line(DISC * 2 - 0.04, 0.012, 0, 0.012);
  for (const x of [-0.26, 0.26]) { line(0.09, 0.075, x, 0.3); m.face(0.075, 0.06, at(x, floor + 0.002, z(HINGE + f * 0.3), -Math.PI / 2), undefined, '#8a7c66'); }
}
function fittings(late: boolean): Fittings['own'] {
  return (m, screens, section, z) => {
    const i = section as 0 | 1; seats(m, i); tips(m, i); windows(m, i, z); overhead(m, i, z); poles(m, i, z, late); joint(m, screens, i, z, late);
    for (const b of BOARDS) if (b.section === i) board(m, b.d, b.to, z);
    // Screws along the edges of the low walls by the doors.
    for (const l of LOWS) if (l.section === i) for (const e of SIDES) for (const x of [0.7, 1.12]) for (const y of [0.08, LOW.high - 0.05]) m.add(new THREE.CircleGeometry(0.007, 8), C.alu, at(x, FLOOR + y, z(l.d) + e * 0.0165, 0, e > 0 ? 0 : Math.PI));
    if (i) { for (const s of SIDES) for (const x of [-0.16, 0.16]) m.add(new THREE.CylinderGeometry(0.011, 0.011, 0.008, 12), '#5c605e', at(s * 0.58 + x, FLOOR + 0.29, z(21.62 - 0.175), Math.PI / 2)); return; }
    { // The rainbow over the low box before the first seat.
      const { x, d, long, high } = PUFF, by = 0.022, a = z(d) - long / 2;
      rainbow(m, 0.2, long - 2 * by, (s, t) => new THREE.Vector3(x - 0.1 + s, FLOOR + high + 0.003, a + by + t), new THREE.Vector3(0, 1, 0), 0.03);
      for (const f of SIDES) rainbow(m, 0.2, 0.08, (s, t) => new THREE.Vector3(x - 0.1 + s, FLOOR + high - by - t, z(d) + f * (long / 2 + 0.003)), new THREE.Vector3(0, 0, f), 0.05);
    }
    // The wall behind the driver: a sheet of aluminium at its foot, two hatches with locks, notices, and a small box.
    const W = at(-0.52, FLOOR, z(WALL.back) + 0.004); plate(m, W, WALL.end + 1.14, 0.62, C.alu, WALL.end / 2 - 0.07, 0.31);
    for (const [x, y, w, h] of [[-0.18, 1.62, 0.7, 0.5], [-0.18, 0.98, 0.7, 0.62]] as const) { for (const e of SIDES) { plate(m, W, w, 0.005, '#122253', x, y + (e * h) / 2); plate(m, W, 0.005, h, '#122253', x + (e * w) / 2, y); } for (const e of SIDES) m.add(new THREE.CylinderGeometry(0.01, 0.01, 0.008, 12), C.alu, W.clone().multiply(at(x + w / 2 - 0.05, y + e * (h / 2 - 0.06), 0.003, Math.PI / 2))); }
    { const P = W.clone().multiply(at(-0.2, 1.66, 0.003)); plate(m, P, 0.32, 0.4, C.card); print(m, P, 0.32, 0.4, 9, '#27466f'); } { const P = W.clone().multiply(at(0.34, 1.36, 0.003)); plate(m, P, 0.15, 0.21, '#3458a8'); print(m, P, 0.15, 0.21, 5, C.card); }
    m.box(0.13, 0.17, 0.035, '#c8502a', -0.4, FLOOR + 1.03, z(WALL.back + 0.02)); plate(m, W, 0.09, 0.05, C.card, 0.12, 1.06, 0.037);
  };
}

/** As it is now, with displays before the joint and with what tickets are held up to. */
export const SL79_INSIDE: Fittings = { plan: SL79, room: ROOM, tips: { cloth: C.cloth, stripe: C.mean, shell: C.blue }, own: fittings(true), display: () => new Amber() };
/** As in 1982, without either. No photograph from then has been found, so the rest is as in later ones. */
export const SL79_FIRST_INSIDE: Fittings = { ...SL79_INSIDE, own: fittings(false) };
