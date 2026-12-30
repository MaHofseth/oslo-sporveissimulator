/**
 * The SL79's saloon as all of them have it, seen through the windows too; what only somebody on board gets to see is in inside.ts.
 * After photographs of number 112 at the museum, taken from every end of it, and of 105 and others in traffic: dark brown panels round
 * windows with black rubber, a shiny ceiling between two lines of lamps, light panels that slant from there down to the windows, a
 * box over each door, blue benches in grey cloth with a rainbow down the middle, and a way through the joint with eight corners.
 * Shapes, colours and what stands where are from those; sizes are judged by eye against the published ones.
 *
 * In a section's own frame: x to the right, y up from the rail, and `z(d)` for metres back from the nose.
 */
import * as THREE from 'three';
import { DOTS, grainTexture } from '../../shade/cabin';
import { at, flat, woven, type Mesher } from '../mesh';
import { tipUp } from '../old/body';
import { SEAT_DEPTH, type Seat } from '../plan';
import { BOARDS, CEILING, DOORS, FLOOR, HALF, HINGE, LENGTH, OUTER, PUFF, SECTIONS, SL79, STEP, TAPER, TOP_STEP, TREADS, WALL, sideAt } from './plan';
import { PANE } from './nose';
import { saloonSide } from './screen';

export const C = {
  ceiling: '#b9bbb3', cove: '#c9c6b8', lens: '#ffffff', brass: '#a9945c', joint: '#7d6c40', steel: '#a2a7a5', metal: '#8e9493', rubber: '#15181a', wood: '#66584c', floor: '#8a887d', cloth: '#64636f', mean: '#944a60',
  blue: '#1d469f', rail: '#264d9e', navy: '#1f3576', yellow: '#f0c01c', socket: '#c5c8c4', foot: '#2f2b28', heater: '#1b1d1f', tread: '#666b66', well: '#243f7c', disc: '#665848', alu: '#a9adab', card: '#dcdcd4',
} as const;
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), DOWN = V(0, -1, 0);
export const SIDES = [1, -1] as const;
type Zed = (d: number) => number;

let drawn: THREE.DataTexture | undefined;
/** What its floor and seats are made of, joined up on all sides: fine speckles for the floor, and for the cloth a grey of short threads, some lighter and some darker, up and down. */
export function heather(): Uint8Array {
  let seed = 5; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, n = DOTS, data = new Uint8Array(n * n * 4), thread = 16;
  const dots = Float32Array.from({ length: (n / 2) ** 2 }, () => 1 + (rand() > 0.8 ? 0.2 : rand() < 0.25 ? -0.16 : 0)), start = Array.from({ length: n }, () => Math.floor(rand() * thread)), tone = Float32Array.from({ length: n * (n / thread) }, () => 1 + 0.42 * (rand() - 0.5));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4; data[i] = 127.5 * dots[(y >> 1) * (n / 2) + (x >> 1)]; data[i + 1] = 127.5 * tone[x * (n / thread) + Math.floor(((y + start[x]) % n) / thread)] * (0.95 + 0.1 * rand()); data[i + 3] = 255;
  }
  return data;
}
export const cloth = (): THREE.DataTexture => (drawn ??= grainTexture(heather()));

/** The windows along each side of a section. */
export const WINDOWS: Record<number, { right: [number, number][]; left: [number, number][] }> = {
  0: { right: [[2.3, 3.65], [3.9, 5.6], [8.0, 9.8]], left: [[2.3, 3.9], [4.15, 5.85], [6.1, 7.8], [8.05, 9.75]] },
  1: { right: [[12.05, 13.95], [16.35, 18.1], [18.45, 20.1]], left: [[12.05, 13.75], [14.0, 15.7], [15.95, 17.65], [17.9, 19.6]] },
};
/** The inner face of the side, so far from the nose. */
export const wallAt = (d: number): number => sideAt(Math.min(d, LENGTH - d)) - 0.04;

// ---------- overhead ----------

/** The lenses under the ceiling, out from the middle, and how far they hang down. */
export const LENS = { from: 0.42, to: 0.58, low: 0.03 } as const;
const EDGE = 0.62;
/** Outline of the panels from the lamps down to the side: over windows, and the box over a door, which stays in from where the leaves fold. */
export const cove = (wall: number): [number, number][] => [[EDGE, CEILING - 0.012], [wall - 0.08, 2.735], [wall - 0.004, PANE[1] + 0.012]];
export const hood = (wall: number): [number, number][] => [[EDGE, CEILING - 0.012], [wall - 0.35, 2.64], [wall - 0.3, 2.64], [wall - 0.3, PANE[1] + 0.02], [wall - 0.004, PANE[1] + 0.02]];
/** From where to where the box over a door goes. */
export const hoodOf = ({ d, leaf }: { d: number; leaf: number }): [number, number] => [d - leaf - 0.1, d + leaf + 0.1];
function panels(to: Mesher, z: Zed, s: 1 | -1, from: number, last: number, shape: typeof cove): void {
  const cuts = [from, TAPER.from, LENGTH - TAPER.from, last].filter((d, i, all) => d >= from && d <= last && all.indexOf(d) === i).sort((a, b) => a - b);
  for (let k = 1; k < cuts.length; k++) {
    const [a, b] = [cuts[k - 1], cuts[k]], [pa, pb] = [a, b].map((d) => shape(wallAt(d)));
    for (let q = 1; q < pa.length; q++) { const p = (l: [number, number][], i: number, d: number) => V(s * l[i][0], l[i][1], z(d)), [dx, dy] = [pa[q][0] - pa[q - 1][0], pa[q][1] - pa[q - 1][1]]; flat(to, [p(pa, q - 1, a), p(pb, q - 1, b), p(pb, q, b), p(pa, q, a)], C.cove, V(s * dy, -dx, 0)); }
  }
  // Closed at both ends up to the ceiling, seen from outside the panel.
  for (const [d, e] of [[from, -1], [last, 1]] as const) { const wall = wallAt(d), l = shape(wall); flat(to, [...l.slice(0, l.length > 3 ? 4 : 3), [l.length > 3 ? wall - 0.3 : wall - 0.004, CEILING - 0.012]].map(([x, y]) => V(s * x, y, z(d))), C.cove, V(0, 0, e)); }
}
function overhead(to: Mesher, z: Zed, i: 0 | 1): void {
  const doors = DOORS.filter((d) => d.section === i), ends = i ? [WAY.d[1], LENGTH - 0.42] : [0.42, WAY.d[0]];
  let from = ends[0]; for (const door of doors) { const [a, b] = hoodOf(door), a0 = Math.max(a, ends[0]), b0 = Math.min(b, ends[1]); if (a0 - from > 0.05) panels(to, z, 1, from, a0, cove); panels(to, z, 1, a0, b0, hood); from = b0; }
  if (ends[1] - from > 0.05) panels(to, z, 1, from, ends[1], cove);
  panels(to, z, -1, i ? ends[0] : WALL.back, ends[1], cove);
  const [a, b]: readonly number[] = LIT[i], pieces = Math.round((b - a) / 1.22), long = (b - a) / pieces, low = CEILING - LENS.low;
  for (const s of SIDES) {
    const band = (x0: number, y0: number, x1: number, y1: number, hex: string, way: THREE.Vector3, c = a, d = b) => flat(to, [V(s * x0, y0, z(c)), V(s * x0, y0, z(d)), V(s * x1, y1, z(d)), V(s * x1, y1, z(c))], hex, way);
    band(LENS.from - 0.018, CEILING - 0.001, LENS.from, low, C.brass, V(-s, -0.6, 0)); band(LENS.to, low, EDGE, CEILING - 0.012, C.brass, V(s, -1, 0));
    for (let k = 0; k < pieces; k++) { const c = a + k * long; band(LENS.from, low, LENS.to, low, C.lens, DOWN, c + 0.012, c + long - 0.012); band(LENS.from, low, LENS.to, low, C.joint, DOWN, c - (k ? 0.012 : 0), c + 0.012); }
    band(LENS.from, low, LENS.to, low, C.joint, DOWN, b - 0.012, b);
    for (const [d, e] of [[a, -1], [b, 1]] as const) flat(to, [V(s * (LENS.from - 0.018), CEILING, z(d)), V(s * LENS.from, low, z(d)), V(s * LENS.to, low, z(d)), V(s * EDGE, CEILING, z(d))], C.brass, V(0, 0, e));
  }
}
/** From where to where the lamps burn, by section. */
export const LIT = [[2.45, 10.32], [11.88, 21.2]] as const;

// ---------- the way through the joint ----------

/** Its two walls, how near the hinge the metal round the opening goes, and the right half of its outline, from the floor to the top. */
export const WAY = { d: [HINGE - 0.6, HINGE + 0.6], near: 0.05, edge: [[0.54, FLOOR], [0.54, FLOOR + 0.12], [0.66, FLOOR + 0.42], [0.66, 2.48], [0.42, 2.72], [0, 2.72]] as [number, number][] } as const;
/** The round plate in the floor. */
export const DISC = 0.72;
function way(to: Mesher, z: Zed, i: 0 | 1): void {
  const d = WAY.d[i], f = i ? 1 : -1, wall = HALF - 0.03, E = WAY.edge, near = HINGE + f * WAY.near;
  for (const s of SIDES) {
    to.gloss(() => {
      for (const p of [[E[0], [wall, E[0][1]], [wall, E[2][1]], E[2], E[1]], [E[2], [wall, E[2][1]], [wall, E[3][1]], E[3]], [E[3], [wall, E[3][1]], [wall, CEILING], [E[4][0], CEILING], E[4]], [E[4], [E[4][0], CEILING], [0, CEILING], E[5]]] as [number, number][][]) flat(to, p.map(([x, y]) => V(s * x, y, z(d))), C.steel, V(0, 0, f));
      for (let k = 1; k < E.length; k++) { const [[x0, y0], [x1, y1]] = [E[k - 1], E[k]]; flat(to, [V(s * x0, y0, z(d)), V(s * x1, y1, z(d)), V(s * x1, y1, z(near)), V(s * x0, y0, z(near))], C.metal, V(-s * (y1 - y0), x1 - x0, 0)); }
    });
    // Black rubber round the opening on this side, and a band of it where the two halves meet.
    for (let k = 1; k < E.length; k++) {
      const [[x0, y0], [x1, y1]] = [E[k - 1], E[k]], out = ([x, y]: readonly [number, number]): [number, number] => [x ? x + 0.03 : 0, y > 2 ? y + 0.03 : y];
      const [a, b] = [out([x0, y0]), out([x1, y1])]; flat(to, [V(s * x0, y0, z(d) + f * 0.006), V(s * x1, y1, z(d) + f * 0.006), V(s * b[0], b[1], z(d) + f * 0.006), V(s * a[0], a[1], z(d) + f * 0.006)], C.rubber, V(0, 0, f));
      const m = V(-s * (y1 - y0), x1 - x0, 0).normalize().multiplyScalar(0.004); flat(to, [V(s * x0, y0, z(near)), V(s * x1, y1, z(near)), V(s * x1, y1, z(near + f * 0.05)), V(s * x0, y0, z(near + f * 0.05))].map((p) => p.add(m)), C.rubber, m);
    }
    const bar = (y: number, off: number) => V(s * 0.735, y, z(d) + f * off); to.tube([bar(1.3, 0), bar(1.31, 0.03), bar(1.34, 0.045), bar(2.26, 0.045), bar(2.29, 0.03), bar(2.3, 0)], 0.014, C.yellow, 6);
  }
  flat(to, Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * Math.PI; return V(Math.cos(a) * DISC, FLOOR + 0.006, z(HINGE + f * Math.sin(a) * DISC)); }), C.disc, UP);
}

// ---------- seats ----------

/** One or two seats on one frame: the middle of it and half its width, and which way along it the aisle is, for whoever sits there facing +z of its frame. */
export interface Bench { x: number; half: number; z: number; facing: 1 | -1; aisle: 1 | -1; low: boolean }
export function benches(section: number): Bench[] {
  const by = new Map<string, Seat[]>();
  for (const s of SL79.seats) if (s.section === section && !s.tip) { const k = s.low ? `${s.x}` : `${s.z.toFixed(3)} ${Math.sign(s.x)}`; by.set(k, [...(by.get(k) ?? []), s]); }
  return [...by.values()].map((l) => { const xs = l.map((s) => s.x), side = Math.sign(xs[0]) || 1, { z, facing, low } = l[0]; return { x: (Math.min(...xs) + Math.max(...xs)) / 2, half: (Math.max(...xs) - Math.min(...xs)) / 2 + (low ? 0.275 : 0.222), z, facing, aisle: -side * facing as 1 | -1, low: !!low }; });
}
/** The frame of a bench: x across, y over the floor, z towards the knees. */
export const benchAt = (b: Bench): THREE.Matrix4 => at(b.x, FLOOR, b.z, 0, b.facing > 0 ? 0 : Math.PI);
/** The face of a back, so high over the floor. */
export const backAt = (v: number): number => -0.183 - (v - 0.78) * 0.12;
const FRONT = SEAT_DEPTH / 2;
/** The cloth: how high the back goes, and the line from the fold over the cushion and down its front. */
export const topOf = (b: Bench): number => (b.low ? 0.735 : 1.0);
export const CUSHION: readonly (readonly [z: number, v: number])[] = [[backAt(0.48) - 0.01, 0.478], [FRONT - 0.05, 0.487], [FRONT, 0.462], [FRONT - 0.012, 0.395]];
/** The rainbow down the middle of the cloth and the narrow ones along both edges: from and to across it. */
export const stripes = (b: Bench): [number, number][] => { const h = b.half; return b.low ? [[-0.085, 0.085]] : [[-h, -h + 0.04], [-0.1, 0.1], [h - 0.04, h]]; };
function bench(to: Mesher, b: Bench): void {
  const M = benchAt(b), h = b.half, top = topOf(b), p = (u: number, v: number, w: number) => V(u, v, w).applyMatrix4(M), way = (u: number, v: number, w: number) => V(u, v, w).transformDirection(M), marks = stripes(b);
  const cuts = [...new Set([-h, ...marks.flat(), h])].sort((x, y) => x - y);
  for (let k = 1; k < cuts.length; k++) {
    const [a, c] = [cuts[k - 1], cuts[k]], hex = marks.some(([x, y]) => (a + c) / 2 > x && (a + c) / 2 < y) ? C.mean : C.cloth;
    flat(to, [p(a, 0.46, backAt(0.46)), p(c, 0.46, backAt(0.46)), p(c, top, backAt(top)), p(a, top, backAt(top))], hex, way(0, 0, 1));
    flat(to, [p(a, top, backAt(top)), p(c, top, backAt(top)), p(c, top, backAt(top) - 0.05), p(a, top, backAt(top) - 0.05)], hex, UP);
    for (let q = 1; q < CUSHION.length; q++) { const [[w0, v0], [w1, v1]] = [CUSHION[q - 1], CUSHION[q]]; flat(to, [p(a, v0, w0), p(c, v0, w0), p(c, v1, w1), p(a, v1, w1)], hex, way(0, w1 - w0 + 1e-3, v0 - v1 + 0.02)); }
  }
  for (const e of SIDES) flat(to, [...CUSHION.map(([w, v]) => p(e * h, v, w)), p(e * h, 0.395, CUSHION[0][0])], C.cloth, way(e, 0, 0));
  flat(to, [p(-h, 0.396, -0.2), p(h, 0.396, -0.2), p(h, 0.396, FRONT - 0.012), p(-h, 0.396, FRONT - 0.012)], C.foot, DOWN);
  if (b.low) { // with nothing behind it but the wall
    for (const e of SIDES) flat(to, [p(e * h, 0.42, backAt(0.42)), p(e * h, top, backAt(top)), p(e * h, top, backAt(top) - 0.05), p(e * h, 0.42, backAt(0.42) - 0.05)], C.cloth, way(e, 0, 0));
    return void flat(to, [p(-h, 0.42, backAt(0.42) - 0.05), p(h, 0.42, backAt(0.42) - 0.05), p(h, top, backAt(top) - 0.05), p(-h, top, backAt(top) - 0.05)], C.foot, way(0, 0, -1));
  }
  // The painted shell behind the cloth, whose edges come round both ends of it.
  const o = h + 0.012, low = 0.33, up = top + 0.018, out = (v: number) => backAt(v) - 0.07;
  to.gloss(() => {
    flat(to, [p(-o, low + 0.03, out(low + 0.03)), p(-o + 0.04, low, out(low)), p(o - 0.04, low, out(low)), p(o, low + 0.03, out(low + 0.03)), p(o, up, out(up)), p(-o, up, out(up))], C.blue, way(0, 0, -1));
    for (const e of SIDES) flat(to, [p(e * o, low + 0.03, out(low + 0.03)), p(e * o, up, out(up)), p(e * o, up, backAt(up) - 0.008), p(e * o, 0.38, backAt(0.38) - 0.008)], C.blue, way(e, 0, 0));
    flat(to, [p(-o, up, out(up)), p(o, up, out(up)), p(o, up, backAt(up) - 0.045), p(-o, up, backAt(up) - 0.045)], C.blue, UP);
    flat(to, [p(-o, top - 0.01, backAt(top) - 0.045), p(o, top - 0.01, backAt(top) - 0.045), p(o, up, backAt(up) - 0.045), p(-o, up, backAt(up) - 0.045)], C.blue, way(0, 0, 1));
  });
  flat(to, [p(-o, low + 0.04, out(low) + 0.02), p(o, low + 0.04, out(low) + 0.02), p(o, 0.47, backAt(0.47) - 0.045), p(-o, 0.47, backAt(0.47) - 0.045)], C.foot, way(0, 0, 1));
  // The rail to hold on to, from one end of the back over to the other.
  const r = 0.065, tall = top + 0.115, q = (u: number, v: number) => p(u, v, out(v) + 0.03), bend = [0, 1, 2, 3].map((k) => (k * Math.PI) / 6), g = h - 0.004;
  to.tube([q(-g, top - 0.03), ...bend.map((a) => q(-g + r - r * Math.cos(a), tall - r + r * Math.sin(a))), ...[...bend].reverse().map((a) => q(g - r + r * Math.cos(a), tall - r + r * Math.sin(a))), q(g, top - 0.03)], 0.0155, C.rail, 6);
  // Fixed to the wall, and held up by a single leg towards the aisle.
  const leg = b.aisle * (h - 0.075), box = (w: number, t: number, deep: number, hex: string, u: number, v: number, w0: number) => to.add(new THREE.BoxGeometry(w, t, deep), hex, M.clone().multiply(at(u, v, w0)));
  box(0.045, 0.39, 0.045, C.rail, leg, 0.2, -0.06); box(0.1, 0.012, 0.1, C.foot, leg, 0.006, -0.06);
}
/** The low box before the first seat, with a cushion in the cloth of the seats whose edges are cut off. */
function puff(to: Mesher, z: Zed): void {
  const { x, d, wide, long, high } = PUFF, seam = high - 0.11, edge = 0.022, y = (v: number) => FLOOR + v, q = (e: number, f: number, v: number, i: number) => V(x + e * (wide / 2 - i), y(v), z(d) + f * (long / 2 - i));
  to.box(wide - 0.05, 0.05, long - 0.05, C.foot, x, y(0.025), z(d)); to.gloss(() => to.box(wide - 0.015, seam - 0.05, long - 0.015, C.blue, x, y((seam + 0.05) / 2), z(d)));
  const cuts = [-1, -0.1 / (wide / 2), 0.1 / (wide / 2), 1]; // the rainbow goes down the middle, as on the seats
  for (let k = 0; k < 3; k++) {
    const [a, b] = [cuts[k], cuts[k + 1]], hex = k === 1 ? C.mean : C.cloth, at2 = (e: number, f: number, v: number, i: number) => V(x + (Math.abs(e) === 1 ? e * (wide / 2 - i) : (e * wide) / 2), y(v), z(d) + f * (long / 2 - i));
    flat(to, [at2(a, -1, high, edge), at2(b, -1, high, edge), at2(b, 1, high, edge), at2(a, 1, high, edge)], hex, UP);
    for (const f of SIDES) { flat(to, [at2(a, f, high, edge), at2(b, f, high, edge), at2(b, f, high - edge, 0), at2(a, f, high - edge, 0)], hex, V(0, 1, f)); flat(to, [at2(a, f, high - edge, 0), at2(b, f, high - edge, 0), at2(b, f, seam, 0), at2(a, f, seam, 0)], hex, V(0, 0, f)); }
  }
  for (const e of SIDES) { flat(to, [q(e, -1, high, edge), q(e, 1, high, edge), q(e, 1, high - edge, 0), q(e, -1, high - edge, 0)], C.cloth, V(e, 1, 0)); flat(to, [q(e, -1, high - edge, 0), q(e, 1, high - edge, 0), q(e, 1, seam, 0), q(e, -1, seam, 0)], C.cloth, V(e, 0, 0)); }
}
/** What the last bench stands on: a cabinet at either side with a lid of metal, and between them a dark opening. */
function under(to: Mesher, z: Zed): void {
  const d = 21.62; for (const s of SIDES) to.box(0.52, 0.38, 0.32, C.wood, s * 0.58, FLOOR + 0.19, z(d)).box(0.4, 0.24, 0.012, C.alu, s * 0.58, FLOOR + 0.2, z(d - 0.166));
  to.box(0.64, 0.39, 0.02, C.heater, 0, FLOOR + 0.195, z(d + 0.13));
  to.box(1.7, 0.02, 0.3, C.foot, 0, FLOOR + 0.385, z(d));
}

// ---------- by the doors ----------

/** The low walls at the ends of the steps, in metres back: one to each side of a door, but none where the end of the body closes it. Those of brown board, and how high they are; with `glass`, a clear pane stands on the rail over it. */
export interface Low { section: number; d: number; wood: boolean; glass: boolean }
export const LOWS: readonly Low[] = DOORS.flatMap(({ section, d, leaf, skew }, k) => SIDES.filter((e) => !skew || (k ? e < 0 : e > 0)).map((e) => ({ section, d: d + e * (leaf + 0.11), wood: k === 2 && e > 0, glass: k > 0 })));
export const LOW = { x: [0.64, 1.19], high: 0.93, rail: 1.01, pane: 1.86 } as const;
function steps(to: Mesher, z: Zed, i: 0 | 1): void {
  for (const { d, leaf, skew } of DOORS.filter((q) => q.section === i)) {
    const out = skew ? sideAt(0.36) - 0.05 : OUTER, // straight steps stay clear of the side where it leans in
      deep = 0.18, long = leaf * 2 + (skew ? 0.06 : 0.16), mid = z(d) + (skew ? (i ? -0.05 : 0.05) : 0); // and end before the corner of the body
    for (let k = 0; k < 3; k++) {
      const y = FLOOR - ((k + 1) * (FLOOR - STEP)) / 3, from = TOP_STEP + (out - TOP_STEP) * TREADS[k], wide = (out - TOP_STEP) * (TREADS[k + 1] - TREADS[k]), x = from + wide / 2;
      to.box(wide, 0.03, long, C.tread, x, y - 0.015, mid).box(0.03, deep, long, C.well, from, y + deep / 2 - 0.01, mid).box(0.03, 0.006, long, C.yellow, x + wide / 2 - 0.02, y + 0.004, mid);
    }
    to.box(0.035, 0.006, long, C.yellow, TOP_STEP - 0.018, FLOOR + 0.003, mid);
    if (skew) to.box(0.14, 0.03, long, C.tread, skew.x - 0.14, STEP - 0.015, mid, 0, skew.yaw);
    for (const e of [-1, 1]) {
      const far = skew && (i ? e > 0 : e < 0) ? out - 0.1 : out + 0.02; // Less far out at the bottom, where the side goes in: its end stood out through it there.
      for (const [y0, y1, x] of [[0.3, 0.64, Math.min(far, OUTER - 0.04)], [0.64, FLOOR, far]] as const) to.box(x - TOP_STEP + 0.02, y1 - y0, 0.03, C.well, (x + TOP_STEP - 0.02) / 2, (y0 + y1) / 2, z(d + e * (leaf + 0.09)));
    }
  }
  for (const l of LOWS) if (l.section === i) {
    const [a, b] = LOW.x, x = (a + b) / 2; to.gloss(() => to.box(b - a, LOW.high - 0.03, 0.03, l.wood ? C.wood : C.blue, x, FLOOR + 0.03 + (LOW.high - 0.03) / 2, z(l.d)));
    to.rod([a - 0.02, FLOOR + LOW.rail, z(l.d)], [b, FLOOR + LOW.rail, z(l.d)], 0.018, C.yellow, 6);
  }
}
/** The clear panes on those, seen from both sides. */
export function panes(to: Mesher, z: Zed, i: 0 | 1): void {
  for (const l of LOWS) if (l.section === i && l.glass) for (const e of SIDES) flat(to, ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([u, v]) => V(u ? LOW.x[1] - 0.02 : LOW.x[0], FLOOR + (v ? LOW.pane : LOW.rail + 0.03), z(l.d))), '#fff', V(0, 0, e));
}
/** The two by the last bench stand clear of the aisle and lean in at the top. */
export const poleAt = (x: number, d: number, z: Zed): THREE.Vector3[] => { const s = Math.sign(x), a = Math.abs(x); return [[a, FLOOR], [a, 2.3], [a - 0.012, 2.38], [a - 0.05, 2.5], [a - 0.06, 2.58], [a - 0.06, CEILING]].map(([u, y]) => V(s * u, y, z(d))); };
export const bent = (p: { x: number; d: number }): boolean => p.d > 20.6;

/** The saloon of section 0 or 1, for its light (`lit`). */
export function room(to: Mesher, i: 0 | 1): void {
  const { from, to: end, centre } = SECTIONS[i], z: Zed = (d) => d - centre; woven.add(C.cloth).add(C.mean);
  // Floor and ceiling, in pieces: as wide as the car is there, and no floor over the steps or under the driver.
  const last = i ? LENGTH - 0.38 : end, first = i ? from : 0.36, doors = DOORS.filter((d) => d.section === i), cuts = [...new Set([first, i ? from : 2.15, last, ...[0.7, 1.2, 1.85].map((e) => (i ? LENGTH - e : e)), ...doors.flatMap(({ d, leaf }) => [d - leaf - 0.1, d + leaf + 0.1])])].filter((d) => d >= first && d <= last).sort((x, y) => x - y);
  for (let k = 1; k < cuts.length; k++) {
    const c = cuts[k - 1], d = cuts[k], well = doors.some((q) => Math.abs(q.d - (c + d) / 2) < q.leaf), side = sideAt(Math.min(c, LENGTH - d)) - 0.05, right = well ? Math.min(side, TOP_STEP) : side, left = !i && c < 2.1 ? WALL.end : -side;
    to.box(right - left, 0.03, d - c, C.floor, (right + left) / 2, FLOOR - 0.015, z((c + d) / 2)); to.gloss(() => to.box(side * 2, 0.03, d - c, C.ceiling, 0, CEILING + 0.015, z((c + d) / 2)));
  }
  overhead(to, z, i); way(to, z, i); steps(to, z, i);
  for (const b of benches(i)) bench(to, b);
  for (const s of SL79.seats) if (s.section === i && s.tip) tipUp(to, s, FLOOR, C.cloth, C.blue, C.mean);
  for (const p of SL79.poles) if (p.section === i) { if (bent(p)) to.tube(poleAt(p.x, p.d, z), 0.0175, C.yellow, 8); else to.rod([p.x, FLOOR, z(p.d)], [p.x, CEILING, z(p.d)], 0.0185, C.yellow, 8); }
  // The board with the map between the window and its pole, held by a bar at the top and one at the foot.
  for (const { section, d } of BOARDS) if (section === i) { to.box(0.5, 1.55, 0.08, C.navy, -0.72, FLOOR + 1.13, z(d)); for (const y of [1.96, 0.3]) to.rod([-HALF + 0.06, FLOOR + y, z(d)], [-0.4, FLOOR + y, z(d)], 0.016, C.yellow, 6); }
  if (i) { under(to, z); to.gloss(() => to.box(0.14, 0.74, 0.34, C.blue, 0.94, FLOOR + 0.37, z(21.6))); /* a cabinet in the corner behind the last door */ } else { saloonSide(to, z); puff(to, z); }
}
