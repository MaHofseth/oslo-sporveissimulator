/**
 * Geometry of the SL95. Lengths, joints, bogies, doors and windows are measured off the maker's drawing (plan.ts); slopes,
 * corners, lamps and colours are judged from photographs. The rear end is the front one turned round, as on the real tram.
 */
import * as THREE from 'three';
import { atOnce, type Pieces } from '../../breath';
import type { Built, Model } from '../kinds';
import { Finish, finished } from '../finish';
import type { Lamps } from '../lights';
import { Mesher, at } from '../mesh';
import { hang } from '../display';
import { SIGN } from '../signs';
import { band as strip, bellows, bogie, clear, decal, dot, face, fillets, finish, saloonOf, floor, leaf, model, parts, plaque, spun, stick, wall, weathered, widthAt, type Inside, type Parts, type Skin } from '../old/body';
import { emblem } from '../old/emblem';
import { shell } from '../old/shell';
import { DESK } from './desk';
import { BESIDE, CAB, CORNER, DISPLAY, HEAD, MIRROR, NAVY, NOSE, PANE, PANEL, ROWS, SCREEN, SILL } from './nose';
import { BOGIES, CEILING, DOORS, HALF, HIGH, LENGTH, LOW, PLINTH, ROOF, SECTIONS, SL95, SLOPE, floorAt } from './plan';
import { C as ROOM_C, CLOTH, LAMPS as LIT, room } from './room';
import { saloonSide, tinted } from './cabwall';

const C = {
  blue: '#6ea3d6', navy: '#2b3d74', door: '#22346c', black: '#101315', rubber: '#15181a', roof: '#8e9aa3', bumper: '#a9aaa6', gap: '#6a6c69', cover: '#649ac9', fold: '#8d9296', groove: '#3c4043', amber: '#e98d25', red: '#b3261e', lamp: '#f2f1e6', chrome: '#8f9598',
  low: '#63696c', ceiling: '#e6e8e4', edge: '#f2c21c',
};
finished(Finish.Metal, C.bumper, C.chrome); finished(Finish.Paint, C.black);
const inside = (v: number, [a, b]: readonly [number, number], by = 0) => v > a - by && v < b + by;
const outside = (y: number, navy = true): string => (y < 0.3 ? C.rubber : navy && inside(y, NAVY) ? C.navy : y > 3.32 ? C.roof : C.blue);

function end(p: Parts, on: THREE.Matrix4): void {
  const door = DOORS[0], hole = [NOSE.round(door.d - door.leaf), NOSE.round(door.d + door.leaf)] as const, last = NOSE.reach.at(-1)!, band = NOSE.round(1.22);
  const frame = SCREEN.s + 0.07, slant = (a: number) => 1 + 0.53 * Math.max(0, Math.min(1, (a - CORNER.s[0]) / (CORNER.s[1] - CORNER.s[0]))); // the foot of the dark pane, which rises to the back
  const colour = (s: number, y: number): Skin => {
    const a = Math.abs(s);
    if (a < SCREEN.s && inside(y, SCREEN.y)) return 'glass';
    if (a < SCREEN.s && inside(y, [PANEL[0], SCREEN.y[0]])) return C.black;
    if (a < frame && y > 0.95) return C.blue;
    if (y < 0.9 && y > 0.3 && a < NOSE.round(0.5)) return y < 0.54 ? C.gap : C.bumper;
    if (inside(a, CORNER.s) && inside(y, CORNER.y)) return 'glass';
    if (a < CORNER.s[1] + 0.05 && a > frame && y < NAVY[1] + 0.12 && y > 0.95) return C.black;
    if (s > 0 && inside(a, hole) && inside(y, [SILL, HEAD])) return 'hole';
    if (s > 0 && inside(a, hole, 0.05) && y > 0.3 && y < HEAD + 0.17) return C.rubber;
    if (s < 0 && inside(a, BESIDE.s) && inside(y, BESIDE.y)) return 'glass';
    if (s < 0 && inside(a, BESIDE.s, 0.05) && inside(y, BESIDE.y, 0.06)) return C.rubber;
    return outside(y, a > band && a > (s > 0 ? hole[1] : BESIDE.s[0]));
  };
  const half = [0, 0.25, 0.5, 0.68, SCREEN.s, frame, ...NOSE.reach.slice(3), CORNER.s[0], (CORNER.s[0] + CORNER.s[1]) / 2, CORNER.s[1], CORNER.s[1] + 0.05, band, hole[0] - 0.05, ...hole, hole[1] + 0.05, ...BESIDE.s.flatMap((v) => [v - 0.05, v, v + 0.05])].filter((s) => s <= last);
  face(p, NOSE, on, [...half, ...half.map((s) => -s)], colour, (s, y) => (s > 0 && y > HIGH && y < CEILING ? ROOM_C.low : undefined));
  for (const s of [1, -1]) for (const [low, high, hex, out] of [[-1, 0, C.blue, 0.006], [0, 0.045, C.black, 0.008]] as const) { // the body below that foot, and the rubber along it
    const round = [CORNER.s[0] - 0.03, ...half.filter((a) => a >= CORNER.s[0] && a <= CORNER.s[1]), CORNER.s[1] + (low < 0 ? 0.053 : 0.05)].sort((a, b) => a - b).map((a) => a * s); if (s < 0) round.reverse();
    p.paint.sheet((low < 0 ? [0, 0.25, 0.5, 0.75, 1] : [low, high]).map((y) => round.map((a) => NOSE.skin(a, low < 0 ? 0.995 + (slant(Math.abs(a)) - 0.995) * y : slant(Math.abs(a)) + y, out).applyMatrix4(on))), hex);
  }
  // The bumper stands out from the body, in two pieces with the coupler's lid between, and an amber lamp at either corner.
  const lies = (s: number, y: number, by: number) => on.clone().multiply(NOSE.frame(s, y, by));
  const bent = [0, 0.3, 0.55, NOSE.reach[2], NOSE.reach[3], 0.97, NOSE.reach[4], 1.18];
  strip(p.paint, NOSE, on, [...bent.slice(1).map((s) => -s).reverse(), ...bent], [[0.33, 0, C.gap], [0.345, 0.05, C.gap], [0.53, 0.055, C.black], [0.54, 0.02, C.black], [0.555, 0.02, C.bumper], [0.565, 0.075, C.bumper], [0.59, 0.09, C.bumper], [0.84, 0.09, C.bumper], [0.875, 0.07, C.bumper], [0.89, 0, C.bumper]], (s) => Math.min(1, (1.18 - Math.abs(s)) / 0.2));
  for (const e of [-1, 1]) { plaque(p.paint, lies(e * 0.68, 0.7, 0.097), 0.17, 0.11, 0.02, 0.02, C.black, 0, 2); stick(p.lit, NOSE, on, e * 0.68, 0.7, [0.13, 0.075, 0.012], C.amber, 0.096); }
  /** A bright ring standing out from the panel, with the lamp sunk in it. */
  const ring = (s: number, y: number, r: number) => spun(p.paint, lies(s, y, 0).multiply(at(0, 0, 0, Math.PI / 2)), [[r + 0.006, 0, C.chrome], [r + 0.002, 0.02], [r - 0.008, 0.01]], 14);
  // Round lamps in the black panel: two white ones each side, and three red or amber outside them.
  for (const s of [-1, 1]) {
    for (const [a, hex] of [[0.36, C.lamp], [0.49, '#c5ccd0']] as const) { ring(s * a, 1.13, 0.058); dot(p.lit, NOSE, on, s * a, 1.13, 0.05, hex, 0.012); }
    for (const [a, y, hex] of [[0.62, 1.22, C.red], [0.74, 1.22, C.amber], [0.68, 1.1, C.red]] as const) { ring(s * a, y, 0.055); dot(p.paint, NOSE, on, s * a, y, 0.049, hex, 0.01, 14); }
    for (const [a, hex] of [[0.62, C.amber], [0.74, C.red]] as const) { stick(p.paint, NOSE, on, s * a, 3.09, [0.11, 0.09, 0.05], C.black, 0.01); dot(p.paint, NOSE, on, s * a, 3.09, 0.04, hex, 0.04); }
  }
  decal(p.signs, NOSE, on, [-0.21, 0.21], [1.03, 1.26], SIGN.fleet);
  hang(p, NOSE.skin, on, DISPLAY);
  const v = (s: number, y: number, out: number) => NOSE.skin(s, y, out).applyMatrix4(on).toArray() as [number, number, number];
  for (const a of [0.06, 0.74]) spun(p.paint, lies(a, 1.36, 0).multiply(at(0, 0, 0, Math.PI / 2)), [[0.034, 0, C.black], [0.03, 0.025], [0, 0.045]], 8);
  for (const [a, b] of [[0.06, -0.62], [0.74, 0.1]]) p.paint.rod(v(a, 1.36, 0.03), v((a + b) / 2, 1.44, 0.05), 0.011, C.black, 5).rod(v((a + b) / 2, 1.44, 0.05), v(b, 1.56, 0.035), 0.011, C.black, 5);
  // Big dark mirrors on arms from the top of the pillars.
  const w = (x: number, y: number, d: number) => new THREE.Vector3(x, y, d).applyMatrix4(on).toArray() as [number, number, number];
  for (const { x, y, d, w: wide, h } of MIRROR) {
    const s = Math.sign(x);
    p.paint.rod(w(s * 1.0, 2.86, 0.98), w(x, y + h / 2 + 0.1, d - 0.04), 0.035, C.black, 8).rod(w(x, y + h / 2 + 0.11, d - 0.04), w(x, y, d - 0.04), 0.035, C.black, 8);
    plaque(p.paint, on.clone().multiply(at(x, y, d - 0.115, 0, Math.PI)), wide + 0.05, h + 0.05, 0.07, 0.11, C.black, 0.03);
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
    marks: (side) => [...panes(side).flatMap(([a, b]) => [a - 0.03, a, b, b + 0.03]), ...at0(side).flatMap(({ d, leaf }) => [d - leaf - 0.05, d - leaf, d + leaf, d + leaf + 0.05])],
    colour: (side, d, y) => {
      const door = at0(side).find((q) => Math.abs(q.d - d) < q.leaf + 0.05);
      if (door && inside(y, [0.3, HEAD + 0.1])) return Math.abs(door.d - d) < door.leaf && inside(y, [SILL, HEAD]) ? 'hole' : C.rubber;
      if (panes(side).some((q) => inside(d, q)) && inside(y, PANE)) return 'glass';
      if (panes(side).some((q) => inside(d, q, 0.03)) && inside(y, PANE, 0.03)) return C.rubber;
      return outside(y);
    },
    lining: (d, y) => (y < floorAt(d) - 0.1 || y > CEILING ? undefined : ROOM_C.low),
  });
  if (!i) end(p, at(0, 0, z(0)));
  for (const side of [1, -1]) { // the corners of the windows are a little round, and a gutter runs along the roof
    for (const q of panes(side)) if (q[0] > (i ? from : CAB) && q[1] < to) fillets(p.paint, (d, y) => new THREE.Vector3(side * (HALF * widthAt(ROWS, y) + 0.003), y, z(d)), side > 0 ? q : [q[1], q[0]], PANE, 0.06, C.rubber);
    for (const d of i ? [13.95, 15.42, 17.7, 19.17] : [4.1, 5.7, 9.2]) if (at0(side).every((q) => Math.abs(q.d - d) > q.leaf + 0.1)) p.paint.face(0.012, NAVY[0] - 0.66, at(side * (HALF + 0.003), (NAVY[0] + 0.66) / 2, z(d), 0, side * (Math.PI / 2)), undefined, '#4c7fae'); // joints between the panels
    p.paint.box(0.03, 0.022, to - (i ? from : CAB), '#8fb4d6', side * (HALF * widthAt(ROWS, 3.1) + 0.002), 3.1, z((to + (i ? from : CAB)) / 2));
  }

  // Inside: the saloon, and beside the cab the floor and the ceiling up to its wall, as the driver sees only what is behind that (old/behind.ts).
  room(p.lit, i);
  if (!i) {
    for (const [a, b, half] of [[0.55, 1.4, 0.95], [1.4, 2.5, HALF - 0.05]]) floor(p.lit, z, half, [a, HIGH], [b, HIGH], ROOM_C.floor);
    // Over the driver it is as high as the cab's own, or it would hide the panels there from whoever stands in it.
    const out = HALF - 0.07, over = DESK.right + DESK.eye[0], long = DESK.back - 1.3, mid = z((1.3 + DESK.back) / 2);
    p.lit.box(out - over, 0.03, long, '#8d9296', (out + over) / 2, CEILING + 0.015, mid).box(over + out, 0.03, long, '#8d9296', (over - out) / 2, DESK.ceiling + 0.015, mid).box(0.02, DESK.ceiling - CEILING, long, '#8d9296', over, (DESK.ceiling + CEILING) / 2, mid);
    p.lit.box(0.14, 0.03, DESK.back - 1.9, '#ffffff', -0.62, DESK.ceiling - 0.014, z((1.9 + DESK.back) / 2));
  }
  if (!i) { // what stands round the cab, and the step inside the first door
    saloonSide(p.lit, at(0, 0, z(0)));
    p.lit.box(0.3, 0.02, 0.9, C.edge, 1.12, 0.46, z(1.75)).box(0.02, 0.2, 0.9, C.low, 0.97, 0.53, z(1.75));
  }

  // Underneath and on the roof.
  for (const b of BOGIES) if (b > from && b < to) bogie(p.paint, z(b), 0.5, {  half: HALF, hex: C.cover });
  // The floor frame, low between the bogies and higher over them, from skirt to skirt so that nothing is seen in between.
  const over = BOGIES.filter((b) => b > from && b < to).map((b) => [Math.max(from + 0.06, b < LENGTH / 2 ? b - 1.5 : LENGTH - PLINTH.last), Math.min(to - 0.06, b < LENGTH / 2 && i ? PLINTH.last : b + 1.5)] as const), ends = [i ? from + 0.06 : 0.62, ...over.flat(), to - 0.06];
  for (const [a, b] of over) {
    if (!i) { p.paint.box(2.54, 0.1, b - a, C.rubber, 0, 0.55, z((a + b) / 2)); continue; }
    // Open in the middle where the aisle slopes down between the wheels, with a plate under that.
    const down = SLOPE[0] + 0.05, far = a > LENGTH / 2, [c, e] = far ? [LENGTH - down, b] : [a, down], [f, g] = far ? [a, c] : [e, b], x = PLINTH.x + 0.02;
    p.paint.box(2.54, 0.1, e - c, C.rubber, 0, 0.55, z((c + e) / 2)); for (const s of [1, -1]) p.paint.box(1.27 - x, 0.1, g - f, C.rubber, s * (1.27 + x) / 2, 0.55, z((f + g) / 2)); p.paint.box(x * 2, 0.02, g - f, C.rubber, 0, 0.385, z((f + g) / 2));
  }
  for (let k = 0; k < ends.length; k += 2) {
    const high = i || k ? LOW - 0.015 : 0.51; // under the floor, which is lower by the doors
    let a = ends[k]; const b = ends[k + 1];
    if (a < 1.3) { for (const [d, e, half] of [[0.32, 0.62, 0.86], [0.62, 0.95, 0.99], [0.95, 1.3, 1.1]]) p.paint.box(half * 2, 0.24, e - d, C.rubber, 0, 0.39, z((d + e) / 2)); a = 1.3; } // drawn in with the nose
    if (b > a + 0.05) p.paint.box(2.52, high - 0.27, b - a, C.rubber, 0, (high + 0.27) / 2, z((a + b) / 2));
  }
  for (const [a, b, h] of i ? [[12.6, 15.4, 0.2], [16.0, 17.3, 0.14], [17.8, 20.6, 0.2]] : [[1.9, 3.3, 0.12], [5.6, 8.6, 0.2], [8.9, 10.5, 0.15]]) {
    // Each box has a lid with turned down edges and a seam across, louvres down its sides, and stands on two rails.
    const long = b - a, y = 3.36 + h, mid = z((a + b) / 2), lies = at(0, y + 0.012, mid, -Math.PI / 2);
    p.paint.box(1.6, h + 0.03, long, C.roof, 0, 3.345 + h / 2, mid); plaque(p.paint, lies, 1.64, long + 0.04, 0.05, 0.045, '#9aa5ad', 0.02, 1);
    for (let k = 1; k < Math.round(long / 0.9); k++) p.paint.face(1.6, 0.02, at(0, y + 0.015, z(a + (k * long) / Math.round(long / 0.9)), -Math.PI / 2), undefined, '#5e6870');
    for (const s of [1, -1]) { p.paint.box(0.05, 0.05, long + 0.16, C.rubber, s * 0.83, 3.345, mid); for (let k = 0; k < Math.floor(long / 0.5); k++) p.paint.face(0.34, h * 0.4, at(s * 0.803, 3.36 + h * 0.42, z(a + (long - Math.floor(long / 0.5) * 0.5) / 2 + 0.25 + k * 0.5), 0, s * (Math.PI / 2)), undefined, '#3d454b'); }
  }
  for (const s of [1, -1]) { // amber lamps along the sides, the emblem, and the number by the bogie
    for (const d of i ? [12.35, 20.77] : [2.58, 10.8]) p.paint.box(0.012, 0.1, 0.15, C.black, s * (HALF + 0.002), 1.22, z(d)).box(0.03, 0.07, 0.11, C.amber, s * (HALF + 0.01), 1.22, z(d));
    if (!i) for (const [e, d] of EMBLEM.at) if (e === s) emblem(p.paint, at(s * (HALF + 0.006), EMBLEM.y, z(d), 0, (s * Math.PI) / 2), EMBLEM.r, C.navy);
    if (!i) p.signs.face(0.95, 0.158, at(s * (HALF * widthAt(ROWS, 2.84) + 0.014), 2.84, z(s > 0 ? 4.1 : 3.4), 0, (s * Math.PI) / 2), SIGN.side);
  }
  return p;
}

const FRONT = new THREE.Matrix4(), REAR = at(0, 0, LENGTH, 0, Math.PI), amber = '#ffa21f';
const beam = (hex: string, r: number, ...at0: number[]) => (m: Mesher) => { for (const s of [-1, 1]) for (const a of at0) dot(m, NOSE, FRONT, s * a, 1.13, r, hex, 0.022); };
const turn = (on: THREE.Matrix4, s: number) => (m: Mesher) => { dot(m, NOSE, on, s * 0.74, 1.22, 0.05, amber, 0.022); dot(m, NOSE, on, s * 0.62, 3.09, 0.044, amber, 0.046); stick(m, NOSE, on, s * 0.7, 0.66, [0.12, 0.07, 0.01], amber, 0.102); };
const side = (s: number, ...ds: number[]) => (m: Mesher) => { for (const d of ds) m.box(0.02, 0.075, 0.115, amber, s * (HALF + 0.022), 1.22, d); };
export const LAMPS: Lamps = {
  low: [[0, beam('#fff3cf', 0.05, 0.36)]], high: [[0, beam('#ffffff', 0.054, 0.36, 0.49)]],
  brake: [[2, (m) => { for (const s of [-1, 1]) { dot(m, NOSE, REAR, s * 0.62, 1.22, 0.05, '#ff3a22', 0.022); dot(m, NOSE, REAR, s * 0.68, 1.1, 0.05, '#ff3a22', 0.022); dot(m, NOSE, REAR, s * 0.74, 3.09, 0.044, '#ff3a22', 0.046); } }]],
  turn: ([-1, 1] as const).map((s) => [
    [0, (m: Mesher) => { turn(FRONT, s)(m); side(s, 2.58, 10.8)(m); }], [1, side(s, 12.35, 20.77)], [2, (m: Mesher) => { turn(REAR, -s)(m); side(s, LENGTH - 2.58, LENGTH - 10.8)(m); }],
  ] as const) as unknown as Lamps['turn'],
};
export const flash = (): THREE.Matrix4[] => [-0.36, 0.36].map((s) => NOSE.frame(s, 1.13, 0.04));

/** For the light in its saloon. The room begins behind the nose, as one gets on beside the driver. */
const LEAF = { pane: [0.62, 2.42], rim: 0.1 } as const;
export const ROOM: Inside = { ceiling: ROOF, wall: HALF - 0.05, lamp: (LIT[0] + LIT[1]) / 2, door: LEAF, entry: 0.35, grain: CLOTH.grain };
const saloon = (i: 0 | 1) => ({ ...saloonOf(SL95, i, ROOM), thread: CLOTH.thread });
let made: Model | undefined;
export const build = (): Model => made ?? atOnce(soon());
/** The same, piece by piece. */
export function* soon(): Pieces<Model> {
  if (made) return made;
  const tint = new Mesher(); tinted(tint, at(0, 0, -SECTIONS[0].centre));
  const ends = yield* finish(section(0), (z) => z < CAB - SECTIONS[0].centre, weathered, saloon(0), tint), rear: Built = { ...ends, turned: true };
  const door = { sill: SILL + 0.01, head: HEAD - 0.01, ...LEAF, hex: C.door, edge: C.rubber, inner: C.door, knob: '#e8c22a' };
  const middle = yield* finish(section(1), undefined, weathered, saloon(1));
  yield; return made ??= { tint: clear(tint.build()), ...model([ends, middle, rear], bellows(SL95, ROWS, CEILING, { fold: C.fold, groove: C.groove, floor: ROOM_C.floor }), [leaf(-1, ROWS, HALF, door), leaf(1, ROWS, HALF, door)], shell(DESK), weathered, DESK) };
}
