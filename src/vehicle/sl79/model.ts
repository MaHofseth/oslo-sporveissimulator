/**
 * Geometry of the SL79. The published sizes and the plan are in plan.ts; heights of windows, doors and bands, the shape of
 * the ends and all colours are judged from photographs. The left side has no doors: this tram always turned round in loops.
 *
 * It comes in two coats of paint: the light blue it ended in, and the one the first 25 had when new in 1982, with a dark strip
 * round the windows between cream bands, square headlamps, and blinds for signs.
 */
import * as THREE from 'three';
import { atOnce, type Pieces } from '../../breath';
import type { Model } from '../kinds';
import { Finish, finished } from '../finish';
import type { Lamps } from '../lights';
import { Mesher, at } from '../mesh';
import { SIGN } from '../signs';
import { lampLit } from '../sl18';
import { band, bellows, bogie, clear, decal, dot, face, fillets, finish, saloonOf, model, parts, plaque, poles, seat, spun, stick, tipUp, wall, weathered, widthAt, type Inside, type Parts, type Skin } from '../old/body';
import { emblem } from '../old/emblem';
import { shell } from '../old/shell';
import { buttons } from './buttons';
import { LEAF, panel } from './door';
import { GAP, guard } from './guard';
import { BOGIES, CEILING, DOORS, FLOOR, HALF, HINGE, LENGTH, OUTER, SECTIONS, SL79, STEP, TAPER, TOP_STEP, TREADS, sideAt } from './plan';
import { DESK } from './desk';
import { pane, saloonSide } from './screen';
import { BAND, BESIDE, CAB, HEAD, HOPPER, MIRROR, NAVY, NOSE, PANE, RAIL, ROWS, SCREEN, SILL } from './nose';

const LATE = {
  first: false, arm: '#e2e6e9', roofs: '#a3a9ab', strip: '#5fa3da',
  blue: '#5fa3da', skirt: '#4f93cc', white: '#e2e6e9', navy: '#173a86', door: '#23417e', black: '#101315', rubber: '#16191b', roof: '#a3a9ab', grid: '#6b7173', bumper: '#dfe2e1', lamp: '#fffbea', chrome: '#b9bec0',
  sill: '#8fa9b8', amber: '#f08a1f', red: '#d0281c', tail: '#ff2a1c', low: '#c9ccc6', wall: '#e6e4da', post: '#6d5a48', ceiling: '#efede4', floor: '#8f9a8c', tread: '#6f776c', edge: '#e9c32a', cloth: '#51688c', shell: '#2c5fae', stripe: '#c46a57', panel: '#3b4650',
};
type Coat = typeof LATE;
finished(Finish.Metal, LATE.chrome); finished(Finish.Paint, LATE.black);
const FIRST: Coat = { ...LATE, first: true, arm: '#2b2f33', blue: '#3a8fd6', skirt: '#414a57', white: '#ece8d8', door: '#3a8fd6', strip: '#3a4350', roofs: '#3a8fd6', bumper: '#ece8d8' };
/** The cream line under the windows of the first coat. */
export const LINE = [1.56, 1.7] as const;
/** The old emblem on the later coat: only on the side with the doors, on a piece of the band between two windows. The left was plain. */
export const EMBLEM = { at: [3.775, 18.275], y: 1.34, r: 0.16 } as const;
/** On the later coat, after a photograph of 131: the round headlamps, the indicators, and the number midway between the panel and the rubber of the glass. */
const ROUND = { s: 0.625, y: 1.1, r: 0.085 }, BLINK = { s: 0.72, y: 1.325 };
export const FLEET = { s: [-0.29, 0.29], y: [1.237, 1.507] } as const;
/** The headlamps of the first coat, and the same with red in them at the back. */
const SQUARE = { s: 0.6, y: 1.12, w: 0.3, h: 0.17 };
const CORNER = NOSE.round(TAPER.to), END = NOSE.reach.at(-1)!;

const inside = (v: number, [a, b]: readonly [number, number], by = 0) => v > a - by && v < b + by;
/** The front, or with `tail` the rear; there the door is on the other side, seen from behind. */
function end(p: Parts, on: THREE.Matrix4, tail: boolean, C: Coat): void {
  const door = tail ? DOORS[3] : DOORS[0], e = tail ? LENGTH - door.d : door.d, side = tail ? -1 : 1, hole = [NOSE.round(e - door.leaf), NOSE.round(e + door.leaf)] as const;
  const quarter = [NOSE.round(0.35), NOSE.round(0.66)] as const, screen = C.first && tail ? [LINE[1], SCREEN.y[1]] as const : SCREEN.y;
  const colour = (s: number, y: number): Skin => {
    const a = Math.abs(s), there = s * side > 0;
    if ((a < GAP.s && y < GAP.top) || (a < CORNER && y < GAP.foot)) return 'hole'; // open below the bumper, down between the corners
    if (a < SCREEN.s && inside(y, screen)) return 'glass';
    if (a < SCREEN.s + 0.05 && inside(y, screen, 0.04)) return C.rubber;
    if (there && inside(a, hole) && inside(y, [SILL, HEAD])) return 'hole';
    if (there && inside(a, hole, 0.05) && y < HEAD + 0.09 && y > 0.24) return y < SILL ? C.sill : C.rubber;
    const pane = !there && !tail ? BESIDE.s : tail && there ? quarter : undefined;
    if (pane && inside(a, pane) && inside(y, PANE)) return 'glass';
    if (pane && inside(a, pane, 0.04) && inside(y, PANE, 0.05)) return C.rubber;
    if (C.first && !tail && a < CORNER && inside(y, LINE)) return C.strip; // it ends where the front begins
    return outside(C, there ? 1 : -1, y, a > hole[1] || (tail && a > CORNER + 0.1 && a < hole[0]));
  };
  const half = [0, 0.22, 0.45, 0.66, GAP.s, SCREEN.s, SCREEN.s + 0.05, NOSE.reach[3], NOSE.reach[4], CORNER, CORNER + 0.1, NOSE.round(TAPER.from), hole[0] - 0.05, ...hole, hole[1] + 0.05, ...(tail ? quarter : BESIDE.s).flatMap((v) => [v - 0.04, v, v + 0.04]), END].filter((s) => s <= END);
  face(p, NOSE, on, [...half, ...half.map((s) => -s)], colour, (_, y) => (tail && y > FLOOR && y < CEILING ? (y < 1.7 ? C.low : C.wall) : undefined));
  const skin = (s: number, y: number) => NOSE.skin(s, y, 0.003).applyMatrix4(on);
  fillets(p.paint, skin, [-SCREEN.s, SCREEN.s], screen, 0.09, C.rubber, 4);
  if (tail) fillets(p.paint, skin, [-quarter[1], -quarter[0]], PANE, 0.05, C.rubber); else fillets(p.paint, skin, [-BESIDE.s[1], -BESIDE.s[0]], PANE, 0.07, C.rubber);
  // Bumper with its two small lamps, and what is under it. The first one is hardly more than a band.
  const [foot, top, out] = C.first ? [0.735, 0.905, 0.03] : [0.725, 0.875, 0.08], bent = [0, 0.3, 0.6, NOSE.reach[2], 0.86, 0.94];
  band(p.paint, NOSE, on, [...bent.slice(1).map((s) => -s).reverse(), ...bent], [[foot, -0.02, '#8f9494'], [foot + 0.004, out - 0.012, C.bumper], [foot + 0.018, out, C.bumper], [top - 0.02, out, C.bumper], [top - 0.002, out - 0.016, C.bumper], [top, -0.01, C.bumper]]);
  if (!C.first) for (const s of [-0.7, 0.7]) { // each lamp in a recess of the body's blue
    const place = (by: number) => on.clone().multiply(NOSE.frame(s, 0.8, out + by));
    plaque(p.paint, place(0.004), 0.17, 0.09, 0.02, 0.02, C.blue, 0, 2); spun(p.paint, place(-0.01).multiply(at(0, 0, 0, Math.PI / 2)), [[0.036, 0, C.black], [0.036, 0.026], [0.026, 0.026]], 12); dot(p.lit, NOSE, on, s, 0.8, 0.028, tail ? C.red : '#9fb0bb', out + 0.012);
  }
  guard(p.paint, on, tail, C.skirt);
  // The round-cornered black box of the display above the glass.
  plaque(p.paint, on.clone().multiply(at(0, 3.055, 0.226, 0, Math.PI)), 1.3, 0.31, 0.065, 0.09, C.black, 0.012, 4);
  p.signs.face(1.17, 0.242, on.clone().multiply(at(0, 3.055, 0.2225, 0, Math.PI)), SIGN.front);
  decal(p.signs, NOSE, on, C.first ? [-0.29, 0.29] : FLEET.s, C.first ? [1.17, 1.44] : FLEET.y, SIGN.fleet);
  if (C.first) for (const e of [-1, 1]) {
    const { s, y, w, h } = SQUARE, far = e * (s + w / 2 - 0.035);
    stick(p.paint, NOSE, on, e * s, y, [w + 0.05, h + 0.05, 0.03], C.chrome, 0.012); stick(p.paint, NOSE, on, e * s, y, [w + 0.01, h + 0.01, 0.012], C.black, 0.024);
    stick(p.lit, NOSE, on, e * s, y, [w, h, 0.004], tail ? '#b7bdc0' : '#dfe6ea', 0.032);
    stick(p.paint, NOSE, on, far, y, [0.07, h, 0.006], tail ? C.red : C.amber, 0.033);
  } else if (!tail) {
    // A dark panel in three pieces with a round lamp at each end, and the indicators over them, as high as the number.
    const lies = (s: number, y: number, by: number) => on.clone().multiply(NOSE.frame(s, y, by));
    stick(p.paint, NOSE, on, 0, ROUND.y, [0.934, 0.25, 0.02], C.panel, 0.004);
    for (const e of [-1, 1]) {
      stick(p.paint, NOSE, on, e * ROUND.s, ROUND.y, [0.31, 0.25, 0.02], C.panel, 0.004);
      for (const [a, b] of [[-0.14, 0.11], [0.14, 0.11], [-0.14, -0.11], [0.14, -0.11]]) dot(p.paint, NOSE, on, e * ROUND.s + a, ROUND.y + b, 0.007, C.chrome, 0.0155, 6); // screws
      // The lamp: a bright ring, a dark one sunk in it, and the glass, whose rim is darker.
      spun(p.paint, lies(e * ROUND.s, ROUND.y, 0.01).multiply(at(0, 0, 0, Math.PI / 2)), [[ROUND.r + 0.02, 0, C.chrome], [ROUND.r + 0.014, 0.028], [ROUND.r + 0.002, 0.03, C.black], [ROUND.r - 0.008, 0.022]], 24);
      dot(p.lit, NOSE, on, e * ROUND.s, ROUND.y, ROUND.r - 0.004, '#b9c3c8', 0.0335, 24); dot(p.lit, NOSE, on, e * ROUND.s, ROUND.y, ROUND.r - 0.02, C.lamp, 0.037, 20);
      plaque(p.paint, lies(e * BLINK.s, BLINK.y, 0.012), 0.145, 0.155, 0.02, 0.02, C.black, 0, 2); plaque(p.paint, lies(e * BLINK.s, BLINK.y, 0.045), 0.12, 0.13, 0.018, 0.04, C.amber, 0.01, 2);
    }
    // The air intake under the driver's window.
    stick(p.paint, NOSE, on, -NOSE.round(1.1), 1.148, [0.34, 0.41, 0.012], '#4f93cc', 0);
    for (let k = 0; k < 9; k++) stick(p.paint, NOSE, on, -NOSE.round(1.1), 0.98 + k * 0.042, [0.3, 0.018, 0.012], '#3a74a6', 0.004);
  } else for (const s of [-0.8, 0.8]) {
    const lies = (y: number, by: number) => on.clone().multiply(NOSE.frame(s, y, by));
    plaque(p.paint, lies(1.18, 0.014), 0.17, 0.46, 0.03, 0.02, C.black, 0.006, 2);
    for (const [y, hex] of [[1.33, C.amber], [1.18, C.red], [1.03, C.red]] as const) plaque(p.paint, lies(y, 0.04), 0.125, 0.125, 0.015, 0.035, hex, 0.008, 2);
    stick(p.lit, NOSE, on, s, 1.18, [0.1, 0.1, 0.005], C.tail, 0.043);
  }
  // Wipers at rest, hinged at the foot of the glass. The cab has its own that move.
  const v = (s: number, y: number, out: number) => NOSE.skin(s, y, out).applyMatrix4(on).toArray() as [number, number, number];
  const spindle = (s: number, y: number) => spun(p.paint, on.clone().multiply(NOSE.frame(s, y)).multiply(at(0, 0, 0, Math.PI / 2)), [[0.038, 0, C.black], [0.034, 0.03], [0.02, 0.058], [0, 0.06]], 10);
  if (!C.first && !tail) { // one stands along the edge of the glass, and the other lies along its foot
    p.paint.rod(v(0.6, 1.49, 0.045), v(0.79, 1.76, 0.055), 0.013, C.black, 5).rod(v(0.79, 1.7, 0.05), v(0.82, 2.46, 0.04), 0.011, C.black, 5);
    p.paint.rod(v(-0.6, 1.49, 0.045), v(-0.22, 1.61, 0.055), 0.013, C.black, 5).rod(v(-0.24, 1.61, 0.055), v(0.62, 1.59, 0.045), 0.011, C.black, 5);
    for (const s of [-0.6, 0.6]) spindle(s, 1.49);
  } else for (const [a, b] of tail ? [[0.05, 0.62]] : [[0, -0.7], [0.75, 0.05]]) {
    spindle(a, 1.54);
    p.paint.rod(v(a, 1.54, 0.04), v((a + b) / 2, 1.6, 0.05), 0.011, C.black, 5).rod(v((a + b) / 2, 1.6, 0.05), v(b, 1.7, 0.04), 0.011, C.black, 5);
  }
}
const outside = (C: Coat, side: number, y: number, along = true): string =>
  C.first ? (y < 0.34 ? C.rubber : y < RAIL[0] ? C.skirt : inside(y, RAIL) || inside(y, LINE) || (y > BAND && y < 3.2) ? C.white : y < LINE[0] || y > 3.2 ? C.blue : C.strip)
  : y < 0.34 ? C.rubber : inside(y, RAIL) ? C.white : y > BAND && y < 3.2 ? C.white : y > 3.2 ? (y > 3.31 ? C.roofs : C.blue) : side > 0 && along && inside(y, NAVY) ? C.navy : y < RAIL[0] ? C.skirt : C.blue;

/** The windows along each side of a section. */
const WINDOWS: Record<number, { right: [number, number][]; left: [number, number][] }> = {
  0: { right: [[2.3, 3.65], [3.9, 5.6], [8.0, 9.8]], left: [[2.3, 3.9], [4.15, 5.85], [6.1, 7.8], [8.05, 9.75]] },
  1: { right: [[12.05, 13.95], [16.35, 18.1], [18.45, 20.1]], left: [[12.05, 13.75], [14.0, 15.7], [15.95, 17.65], [17.9, 19.6]] },
};
function section(i: 0 | 1, C: Coat): Parts {
  const p = parts(), { from, to, centre } = SECTIONS[i], z = (d: number) => d - centre, w = WINDOWS[i], door = DOORS[i + 1];
  const a = i ? from : CAB, b = i ? LENGTH - CAB : to, on = i ? at(0, 0, z(LENGTH), 0, Math.PI) : at(0, 0, z(0));
  const hole = [door.d - door.leaf, door.d + door.leaf] as const;
  wall(p, {
    rows: ROWS, half: HALF, z, from: a, to: b, caps: [i ? from : to],
    marks: (side) => [...(side > 0 ? w.right : w.left).flatMap(([c, d]) => [c - 0.04, c, d, d + 0.04]), ...(side > 0 ? [hole[0] - 0.05, ...hole, hole[1] + 0.05] : [])],
    colour: (side, d, y) => {
      const panes = side > 0 ? w.right : w.left;
      if (side > 0 && inside(d, hole) && inside(y, [SILL, HEAD])) return 'hole';
      if (side > 0 && inside(d, hole, 0.05) && y > 0.26 && y < HEAD + 0.09) return y < SILL ? C.sill : C.rubber;
      if (panes.some((q) => inside(d, q)) && inside(y, PANE)) return inside(y, [HOPPER - 0.02, HOPPER + 0.02]) ? C.rubber : 'glass';
      if (panes.some((q) => inside(d, q, 0.04)) && inside(y, PANE, 0.04)) return C.rubber;
      return outside(C, side, y);
    },
    lining: (_, y) => (y < FLOOR || y > CEILING ? undefined : y < 1.7 ? C.low : inside(y, PANE) ? C.post : C.wall),
  });
  end(p, on, i === 1, C);
  // The corners of the windows are round. A gutter runs along the roof, and a rail along the side, broken by the doors.
  const wide = (y: number) => HALF * widthAt(ROWS, y), strip = (side: number, [c, d]: readonly [number, number], y: number, h: number, hex: string, out: number) => p.paint.box(0.03, h, d - c, hex, side * (wide(y) + out - 0.015), y, z((c + d) / 2));
  for (const side of [1, -1]) {
    for (const q of side > 0 ? w.right : w.left) fillets(p.paint, (d, y) => new THREE.Vector3(side * (wide(y) + 0.003), y, z(d)), side > 0 ? q : [q[1], q[0]], PANE, 0.07, C.rubber);
    for (const d of i ? [13.95, 17.85, 19.7] : [3.98, 5.95, 7.95]) for (const [y0, y1] of side > 0 ? [[0.35, RAIL[0]]] : [[0.35, RAIL[0]], [RAIL[1], PANE[0] - 0.05]]) if (side < 0 || Math.abs(d - door.d) > door.leaf + 0.05) p.paint.face(0.012, y1 - y0, at(side * (wide((y0 + y1) / 2) + 0.004), (y0 + y1) / 2, z(d), 0, side * (Math.PI / 2)), undefined, C.first && y0 < 0.5 ? '#2a323c' : '#38719f'); // joints between the panels
    strip(side, [a, b], 3.19, 0.022, '#c3c8ca', 0.014);
    for (const q of side > 0 ? [[a, hole[0] - 0.05], [hole[1] + 0.05, b]] as const : [[a, b]] as const) strip(side, q, (RAIL[0] + RAIL[1]) / 2, RAIL[1] - RAIL[0], C.white, 0.012);
  }

  // Inside: floor, ceiling with its two lines of light, the steps and the walls beside them.
  const first = i ? from : 2.15, last = i ? LENGTH - 0.38 : to;
  const doors = DOORS.filter((d) => d.section === i), end0 = i ? from : 0.36, cuts = [...new Set([end0, first, last, ...[0.7, 1.2, 1.85].map((e) => (i ? LENGTH - e : e)), ...doors.flatMap(({ d, leaf }) => [d - leaf - 0.1, d + leaf + 0.1])])].filter((d) => d >= end0 && d <= last).sort((x, y) => x - y);
  for (let k = 1; k < cuts.length; k++) {
    const c = cuts[k - 1], d = cuts[k], well = doors.some((q) => Math.abs(q.d - (c + d) / 2) < q.leaf), side = sideAt(Math.min(c, LENGTH - d)) - 0.05, right = well ? Math.min(side, TOP_STEP) : side, left = !i && c < 2.1 ? 0.14 : -side;
    p.lit.box(right - left, 0.03, d - c, C.floor, (right + left) / 2, FLOOR - 0.015, z((c + d) / 2)).box(side * 2, 0.03, d - c, C.ceiling, 0, CEILING + 0.015, z((c + d) / 2));
  }
  for (const { d, leaf, skew } of doors) {
    const out = skew ? sideAt(0.36) - 0.05 : OUTER, // straight steps stay clear of the side where it leans in
       deep = 0.18, long = leaf * 2 + (skew ? 0.06 : 0.16), mid = z(d) + (skew ? (i ? -0.05 : 0.05) : 0); // and end before the corner of the body
    for (let k = 0; k < 3; k++) {
      const y = FLOOR - ((k + 1) * (FLOOR - STEP)) / 3, from = TOP_STEP + (out - TOP_STEP) * TREADS[k], wide = (out - TOP_STEP) * (TREADS[k + 1] - TREADS[k]), x = from + wide / 2;
      p.lit.box(wide, 0.03, long, C.tread, x, y - 0.015, mid).box(0.03, deep, long, C.low, from, y + deep / 2 - 0.01, mid).box(0.03, 0.006, long, C.edge, x + wide / 2 - 0.02, y + 0.004, mid);
    }
    if (skew) p.lit.box(0.14, 0.03, long, C.tread, skew.x - 0.14, STEP - 0.015, mid, 0, skew.yaw);
    for (const e of [-1, 1]) {
      {
        const far = skew && (i ? e > 0 : e < 0) ? out - 0.1 : out + 0.02; // Less far out at the bottom, where the side goes in: its end stood out through it there.
        for (const [y0, y1, x] of [[0.3, 0.64, Math.min(far, OUTER - 0.04)], [0.64, FLOOR, far]] as const) p.lit.box(x - TOP_STEP + 0.02, y1 - y0, 0.03, C.low, (x + TOP_STEP - 0.02) / 2, (y0 + y1) / 2, z(d + e * (leaf + 0.09)));
      }
      if (skew && (i ? e > 0 : e < 0)) continue; // there the end of the body closes it
      p.lit.box(0.56, 0.86, 0.04, C.shell, 0.92, FLOOR + 0.45, z(d + e * (leaf + 0.11))).rod([0.64, FLOOR + 0.95, z(d + e * (leaf + 0.11))], [1.18, FLOOR + 0.95, z(d + e * (leaf + 0.11))], 0.018, C.edge, 6);
    }
  }
  const mid = z((first + last) / 2), long = last - first;
  for (const s of [1, -1]) p.lit.box(0.16, 0.03, long - 0.4, '#ffffff', s * 0.5, CEILING - 0.015, mid).rod([s * 0.3, 2.72, z(first + 0.5)], [s * 0.3, 2.72, z(last - 0.6)], 0.016, C.edge, 6);
  for (const s of SL79.seats) if (s.section === i) (s.tip ? tipUp : seat)(p.lit, s, FLOOR, C.cloth, C.shell, C.stripe);
  poles(p.lit, SL79, i, CEILING);
  if (!i) saloonSide(p.lit, z); // the wall behind the driver

  // Underneath and on the roof: resistors in their grids, and cables over the joint.
  const under = [i ? from + 0.8 : 4.9, i ? 17.3 : to - 0.8] as const;
  if (!i) p.paint.box(1.0, 0.09, 1.5, C.rubber, 0, 0.665, z(10.75)); else p.paint.box(0.9, 0.08, 1.4, C.rubber, 0, 0.8, z(11.6)); // both halves reach out over the bogie they share
  p.paint.box(1.68, 0.5, under[1] - under[0], C.rubber, -0.25, 0.56, z((under[0] + under[1]) / 2)).box(1.6, 0.14, to - from - 0.9, C.rubber, -0.21, 0.78, z((from + to) / 2));
  bogie(p.paint, z(BOGIES[i * 2]), 0.71);
  if (!i) { bogie(p.paint, z(HINGE), 0.62); spun(p.paint, at(0, 0.7, z(HINGE)), [[0.36, 0, C.rubber], [0.36, 0.06]], 12); }
  for (const { d, leaf, skew } of doors) wells(p.paint, z, d, leaf, i === 1 && !!skew, !!skew);
  for (const [c, d, h] of i ? [[12.1, 15.2, 0.16], [15.5, 17.2, 0.12]] : [[5.0, 8.2, 0.17], [8.5, 10.3, 0.14]]) {
    p.paint.box(1.3, h, d - c, C.grid, 0, 3.38 + h / 2 - 0.02, z((c + d) / 2));
    for (let k = 0; k < Math.floor((d - c) / 0.28); k++) p.paint.box(1.34, 0.02, 0.05, C.roof, 0, 3.38 + h - 0.014, z(c + 0.14 + k * 0.28));
    for (const s of [1, -1]) { p.paint.box(0.05, 0.05, d - c + 0.1, C.rubber, s * 0.68, 3.365, z((c + d) / 2)); for (let k = 0; k < Math.floor((d - c) / 0.56); k++) p.paint.face(0.36, h * 0.5, at(s * 0.6515, 3.37 + h * 0.5, z(c + 0.28 + k * 0.56), 0, s * (Math.PI / 2)), undefined, C.rubber); } // louvres down its sides, and what it stands on
  }
  for (const s of [1, -1]) p.paint.rod([s * 0.5, 3.4, z(i ? from + 0.5 : to - 0.5)], [s * 0.42, 3.5, z(HINGE)], 0.025, C.black, 6);
  if (!i) { // what the pantograph stands on, the numbers above the doors, and the mirrors on their white arms
    for (const x of [-0.42, 0.42]) { p.paint.box(0.07, 0.06, 1.3, C.grid, x, 3.45, z(3.3)); for (const d of [2.8, 3.8]) spun(p.paint, at(x, 3.35, z(d)), [[0.055, 0, '#7b3b2c'], [0.035, 0.04], [0.055, 0.045], [0.035, 0.085]], 8); }
    for (const d of [2.8, 3.3, 3.8]) p.paint.box(0.9, 0.05, 0.07, C.grid, 0, 3.45, z(d));
    // In front of it the aerials, as on 131: a whip, and two white stubs by the brow.
    p.paint.rod([0.05, 3.35, z(1.55)], [0.05, 3.72, z(1.6)], 0.008, C.white, 5); for (const x of [-0.3, 0.32]) spun(p.paint, at(x, 3.32, z(1.15)), [[0.045, 0, C.white], [0.03, 0.05], [0.026, 0.13], [0, 0.145]], 8);
    p.signs.face(0.95, 0.155, at(HALF * widthAt(ROWS, 3.05) + 0.012, 3.05, z(2.6), 0, Math.PI / 2), SIGN.side);
    mirrors(p.paint, on, C);
  } else p.signs.face(0.95, 0.155, at(-HALF * widthAt(ROWS, 3.05) - 0.012, 3.05, z(13), 0, -Math.PI / 2), SIGN.side);
  buttons(p.paint, i, z, C.first);
  if (C.first) extras(p, i, z, C);
  else {
    const d = EMBLEM.at[i], on = (dx: number, out: number) => at(HALF + out, EMBLEM.y, z(d) - dx, 0, Math.PI / 2);
    emblem(p.paint, on(0, 0.006), EMBLEM.r, C.navy);
    for (const e of [-1, 1]) p.paint.face(0.03, NAVY[1] - NAVY[0], on(e * 0.21, 0.004), undefined, C.blue); // it has a panel to itself
  }
  for (const s of [1, -1]) for (const d of i ? [12, 19.9] : [2, 10.2]) { const e = d > 15 ? BEHIND(s) : d; p.paint.box(0.012, 0.16, 0.1, C.black, s * (HALF + 0.002), 1.9, z(e)).box(0.03, 0.12, 0.07, d < 5 || d > 15 ? C.amber : C.red, s * (HALF + 0.01), 1.9, z(e)); }
  return p;
}
/** The last lamp along the side: on the right it goes on the post behind the last window. */
const BEHIND = (s: number): number => (s > 0 ? 20.33 : 19.9);
/** What is seen from below of the steps inside a door: a dark casing round them, closed underneath. */
function wells(to: Mesher, z: (d: number) => number, d: number, leaf: number, tail: boolean, skew: boolean): void {
  const wide = leaf * 2 + 0.24;
  for (const e of [-1, 1]) {
    const c = d + e * (leaf + 0.115), side = Math.min(HALF, sideAt(Math.min(c, LENGTH - c))) - 0.075;
    if (!skew || (tail ? e < 0 : e > 0)) to.box(side - 0.6, 0.45, 0.02, '#26292c', (side + 0.6) / 2, 0.525, z(c));
  }
  const most = skew ? Math.min(sideAt(Math.min(d - leaf, LENGTH - d - leaf)), HALF) - 0.09 : HALF - 0.09;
  to.box(most - 0.6, 0.02, wide, '#26292c', (most + 0.6) / 2, 0.292, z(d)); if (!skew) to.box(0.02, 0.45, wide, '#26292c', 0.6, 0.525, z(d));
}
/** Side and metres back, by section. */
export const FIRST_EMBLEM = [[[1, 4.6], [-1, 8.9]], [[1, 17.6], [-1, 16.8]]] as const;
/** What else the first coat had on its sides: the company's round emblem on both sides, the number behind the joint, and an air intake below the driver's window. */
function extras(p: Parts, i: 0 | 1, z: (d: number) => number, C: Coat): void {
  for (const [side, d] of FIRST_EMBLEM[i]) emblem(p.paint, at(side * (HALF + 0.006), 1.22, z(d), 0, side * (Math.PI / 2)), 0.21, '#2b72b8', C.white);
  if (i) p.signs.face(0.3, 0.19, at(-HALF * widthAt(ROWS, 2.3) - 0.008, 2.3, z(11.76), 0, -Math.PI / 2), SIGN.fleet);
  else for (let k = 0; k < 7; k++) p.paint.box(0.012, 0.016, 0.42, C.strip, -HALF - 0.002, 1.04 + k * 0.045, z(2.75));
}
function mirrors(to: Mesher, on: THREE.Matrix4, C: Coat): void {
  const v = (x: number, y: number, d: number) => new THREE.Vector3(x, y, d).applyMatrix4(on).toArray() as [number, number, number];
  for (const { x, y, d, w, h } of MIRROR) {
    const s = Math.sign(x);
    // Two thin arms from a bracket at the brow, bent down to the ball that the mirror hangs by. Its housing is round all over.
    const elbow = y + h / 2 + 0.16, back = d - 0.045;
    to.add(new THREE.BoxGeometry(0.1, 0.13, 0.09), C.arm, on.clone().multiply(at(s * 0.945, 3.0, 0.3)));
    for (const k of [0, 1]) to.rod(v(s * 0.96, 3.04 - k * 0.08, 0.3), v(x - s * k * 0.03, elbow + 0.04 - k * 0.08, back), 0.012, C.arm, 6);
    to.rod(v(x, elbow + 0.05, back), v(x, y + h / 2 - 0.04, back), 0.014, C.arm, 6);
    spun(to, on.clone().multiply(at(x, y + h / 2, back)), [[0.034, 0, C.black], [0.034, 0.03], [0.016, 0.07]], 8);
    plaque(to, on.clone().multiply(at(x, y, d - 0.085, 0, Math.PI)), w + 0.04, h + 0.04, 0.06, 0.085, C.black, 0.025);
  }
}

/** Lamps that go on and off, by section, in metres back from the nose. */
const FRONT = new THREE.Matrix4(), REAR = at(0, 0, LENGTH, 0, Math.PI);
const beams = (hex: string) => (m: Mesher) => { for (const s of [-ROUND.s, ROUND.s]) dot(m, NOSE, FRONT, s, ROUND.y, ROUND.r, hex, 0.043); };
const amber = '#ffa21f', side = (s: number, d: number) => (m: Mesher) => void m.box(0.02, 0.13, 0.08, amber, s * (HALF + 0.022), 1.9, d);
export const LAMPS: Lamps = {
  low: [[0, beams('#fff3cf')]], high: [[0, beams('#ffffff')]],
  brake: [[1, (m) => { for (const s of [-0.8, 0.8]) for (const y of [1.18, 1.03]) stick(m, NOSE, REAR, s, y, [0.125, 0.125, 0.005], '#ff3a22', 0.047); }]],
  turn: ([-1, 1] as const).map((s) => [
    [0, (m: Mesher) => { stick(m, NOSE, FRONT, s * BLINK.s, BLINK.y, [0.125, 0.135, 0.004], amber, 0.047); side(s, 2)(m); }],
    [1, (m: Mesher) => { stick(m, NOSE, REAR, -s * 0.8, 1.33, [0.125, 0.125, 0.004], amber, 0.047); side(s, BEHIND(s))(m); }],
  ] as const) as unknown as Lamps['turn'],
};
const square = (m: Mesher, on: THREE.Matrix4, s: number, hex: string, out: number, narrow?: number) => stick(m, NOSE, on, s, SQUARE.y, [narrow ?? SQUARE.w - 0.07, SQUARE.h, 0.004], hex, out);
const outer = SQUARE.s + SQUARE.w / 2 - 0.035, both = (on: THREE.Matrix4, s: number, hex: string, narrow?: number) => (m: Mesher) => { for (const e of [-s, s]) square(m, on, e, hex, 0.037, narrow); };
export const FIRST_LAMPS: Lamps = {
  low: [[0, both(FRONT, SQUARE.s - 0.035, '#fff3cf', 0.15)]], high: [[0, both(FRONT, SQUARE.s - 0.035, '#ffffff')]], brake: [[1, both(REAR, outer, '#ff3a22', 0.07)]],
  turn: ([-1, 1] as const).map((s) => [
    [0, (m: Mesher) => { square(m, FRONT, s * outer, amber, 0.04, 0.07); side(s, 2)(m); }],
    [1, (m: Mesher) => { square(m, REAR, -s * (SQUARE.s - 0.12), amber, 0.04, 0.06); side(s, BEHIND(s))(m); }],
  ] as const) as unknown as Lamps['turn'],
};
export const firstFlash = (): THREE.Matrix4[] => [-SQUARE.s, SQUARE.s].map((s) => NOSE.frame(s, SQUARE.y, 0.05));
export const flash = (): THREE.Matrix4[] => [-ROUND.s, ROUND.s].map((s) => NOSE.frame(s, ROUND.y, 0.05));

/** Its lamplight, by photographs: old tubes behind yellowed lenses, warm, and well short of the light in the newer trams. The lenses themselves are pure white here (roomlight.ts) and get this colour. */
export const LIGHT = new THREE.Color('#ffdcb0').multiplyScalar(0.7);
/** For the light in its saloon. The room begins behind the nose, as one gets on beside the driver. */
export const ROOM: Inside = { ceiling: CEILING, wall: HALF - 0.04, lamp: 0.5, door: LEAF, entry: 0.35, light: LIGHT, stern: 0.02, steps: { out: TOP_STEP, low: STEP - 0.1 } };
let warm: ReturnType<typeof lampLit> | undefined;
/** How much of the tint of a window the screen beside the driver has. */
const CLEAR = 0.3;
const made = new Map<Coat, Model>();
const paint = (C: Coat): Model => made.get(C) ?? atOnce(painting(C));
function* painting(C: Coat): Pieces<Model> {
  const known = made.get(C);
  if (known) return known;
  const screen = new Mesher(); pane(screen, (d) => d - SECTIONS[0].centre);
  const front = yield* finish(section(0, C), (z) => z < CAB - SECTIONS[0].centre, weathered, saloonOf(SL79, 0, ROOM), screen, CLEAR); yield;
  const rear = yield* finish(section(1, C), undefined, weathered, saloonOf(SL79, 1, ROOM)); yield;
  const m = made.get(C) ?? model([front, rear], bellows(SL79, ROWS, CEILING, { fold: '#4a5054', groove: '#15181a', floor: C.floor }, 11),
    [panel(0, -1, C), panel(0, 1, C), panel(1, -1, C), panel(1, 1, C)], shell(DESK), weathered, DESK);
  m.tint ??= clear(screen.build(), undefined, 0, CLEAR); Object.assign(m.material, (warm ??= lampLit(LIGHT)));
  made.set(C, m); return m;
}
export const build = (): Model => paint(LATE);
export const soon = (): Pieces<Model> => painting(LATE);
/** As it was when new. */
export const buildFirst = (): Model => paint(FIRST);
export const firstSoon = (): Pieces<Model> => painting(FIRST);
