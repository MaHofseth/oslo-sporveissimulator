/**
 * The SL18's saloon as all of them have it, made to be seen through the windows too; what only somebody on board gets to see is in
 * saloon.ts. After photographs of the real one, which way each seat faces also after its drawing: shapes, colours and what stands
 * where are from those, sizes are judged by eye against the published ones. In a section's own frame: x to the right, y up from
 * the rail, z back from its middle; `z(d)` gives that for metres back from the nose.
 */
import * as THREE from 'three';
import { grainTexture } from '../shade/cabin';
import { weave } from './cloth';
import { at, flat, woven, type Mesher } from './mesh';
import { BY_FOLDS, CAB_END, CEILING, DOORS, FLOOR, K, PAD, POLES, SEATS, SECTIONS, SL18, WHEEL_BOX, WINDOW, AISLE, type Pole } from './plan';

export const C = {
  wall: '#ddd8cb', low: '#d3cec1', ceiling: '#dddbd3', cove: '#d6d2c6', vent: '#a9a8a2', lamp: '#ffffff', floor: '#807d75', cloth: '#262428', shell: '#a9adb0', dark: '#2a2d30',
  yellow: '#f0a41a', socket: '#b4b8ba', frame: '#d9d8d2', screen: '#0d1217', white: '#e2e1dc', rubber: '#17191b', steel: '#a7abad', door: '#1d7ea9', loop: '#8d9194',
};
/** The threads in the cloth. */
const THREAD = new THREE.Color('#35a3cf');
let drawn: THREE.DataTexture | undefined;
/** What its floor and seats are made of. */
export const CLOTH = { grain: (): THREE.DataTexture => (drawn ??= grainTexture(weave(5, 5200, 0.22))), thread: THREAD };

const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
/** The lines of lamps, from and to, out from the middle, and the air grilles beside them. */
export const LAMPS = [0.42, 0.56] as const, VENT = 0.72;
/** The face of the walls over the windows: how far out, and from where to where. The panes go on behind it. */
export const FRIEZE = { x: 1.225, low: 2.25, high: 2.4 };
/** The windows of each section, from and to, and how far in the posts beside the doors reach. */
export const PANES: Record<number, [number, number][]> = { 0: [[3.92, 5.3], [5.42, 6.8]], 1: [[10.2, 12.116]], 2: [[15.53, 17.02], [17.146, 18.636]] };
export const POST = 1.215;
/** The rails under the ceiling: how far out, and how high. */
export const RAIL = { x: 0.37, y: FLOOR + 1.9 };
/** The way through the bellows: half its width, less near the floor, and its top. */
export const WAY = { half: 0.9, foot: 0.83, top: 2.31 };
/** The edge of it from the floor to the middle of the top, rounded above, and widened by so much. */
export const arch = (by = 0): [number, number][] => {
  const { half, foot, top } = WAY, r = 0.24;
  return [[foot + by, FLOOR], [foot + by, FLOOR + 0.42], [half + by, FLOOR + 0.62], ...[0, 1, 2, 3].map((k): [number, number] => { const a = (k * Math.PI) / 6; return [half - r + Math.cos(a) * (r + by), top - r + Math.sin(a) * (r + by)]; }), [0, top + by]];
};

/** A strip along the car, cut across just as often as the light on it asks for (see lightRoom), which cuts long pieces up less well. */
export function strip(to: Mesher, [x0, y0]: readonly number[], [x1, y1]: readonly number[], z0: number, z1: number, hex: string, way: THREE.Vector3): void {
  const w = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil((z1 - z0) / (0.99 * Math.max(0.1 / w, Math.sqrt(Math.max(0, 0.36 - w * w)))))), cut = (k: number) => z0 + ((z1 - z0) * k) / n;
  for (let k = 0; k < n; k++) flat(to, [V(x0, y0, cut(k)), V(x0, y0, cut(k + 1)), V(x1, y1, cut(k + 1)), V(x1, y1, cut(k))], hex, way);
}
/** Floor and ceiling: a flat middle, lamps and grilles on both sides of it, and a cove from there down to the windows. */
function above(to: Mesher, z0: number, z1: number): void {
  const down = V(0, -1, 0), SIX = 1.28 / 3;
  for (let k = -3; k < 3; k++) strip(to, [k * SIX, FLOOR], [(k + 1) * SIX, FLOOR], z0, z1, C.floor, V(0, 1, 0));
  for (const s of [1, -1]) {
    const band = (x0: number, y0: number, x1: number, y1: number, hex: string, way = down) => strip(to, [s * x0, y0], [s * x1, y1], z0, z1, hex, way);
    band(0, CEILING, LAMPS[0], CEILING, C.ceiling); band(LAMPS[0], CEILING - 0.012, LAMPS[1], CEILING - 0.03, C.lamp); band(LAMPS[1], CEILING - 0.02, VENT, CEILING - 0.05, C.vent);
    band(VENT, CEILING - 0.05, FRIEZE.x, FRIEZE.high, C.cove); band(FRIEZE.x, FRIEZE.high, FRIEZE.x + 0.01, FRIEZE.low, C.wall, V(-s, 0, 0));
    band(FRIEZE.x + 0.01, FRIEZE.low, 1.3, FRIEZE.low, C.wall);
  }
}

/** Corners rounded off with two cuts: the outline of a panel from x0, y0 to x1, y1, from the lower left over the top, `low` for how much below. */
const rounded = (x0: number, y0: number, x1: number, y1: number, r: number, low = 0): [number, number][] => {
  const k = r * 0.29, l = low * 0.29, below = (x: number, s: number): [number, number][] => (low ? [[x + s * low, y0], [x + s * l, y0 + l], [x, y0 + low]] : [[x, y0]]);
  return [...below(x0, 1), [x0, y1 - r], [x0 + k, y1 - k], [x0 + r, y1], [x1 - r, y1], [x1 - k, y1 - k], [x1, y1 - r], ...below(x1, -1).reverse()];
};
/** An upright pad of cloth, its face towards z, its middle at the origin. */
export function pad(to: Mesher, m: THREE.Matrix4, w: number, h: number, deep: number): void {
  const edge = rounded(-w / 2, -h / 2, w / 2, h / 2, 0.05, 0.05), p = ([x, y]: readonly number[], z: number) => V(x, y, z).applyMatrix4(m), way = (x: number, y: number, z: number) => V(x, y, z).transformDirection(m);
  for (const e of [1, -1]) flat(to, edge.map((v) => p(v, (e * deep) / 2)), C.cloth, way(0, 0, e));
  edge.forEach((a, i) => { const b = edge[(i + 1) % edge.length]; flat(to, [p(a, deep / 2), p(b, deep / 2), p(b, -deep / 2), p(a, -deep / 2)], C.cloth, way(a[0] + b[0], (a[1] + b[1]) / 3, 0)); });
}

// ---------- seats ----------

/** One or two seats side by side: their middles across the car, and where they are. */
export interface Row { xs: readonly number[]; z: number; facing: 1 | -1; side: 1 | -1; /** Held by the wall, with nothing on the floor below. */ hung: boolean }
export function rows(section: number): Row[] {
  const by = new Map<string, Row>();
  for (const s of SEATS) if (s.section === section) { const side = s.x > 0 ? 1 : -1, k = `${s.z.toFixed(3)} ${side}`, r = by.get(k); by.set(k, { xs: [...(r?.xs ?? []), s.x], z: s.z, facing: s.facing, side, hung: !SECTIONS[section].bogie }); }
  return [...by.values()];
}
const PITCH = WINDOW - AISLE, HALF_SEAT = PITCH / 2;
/** The backs: from and to over the floor, how far behind the middle of the cushion their face is there, and how thick they are. */
export const BACK = { low: 0.44, high: 1, at: [0.19, 0.235] as const, thick: 0.045 };
/** The frame of a row: x across the car, z towards the knees; and a place on the face of its backs, so far across, high over the floor and out from it. */
export const rowAt = (r: Row): THREE.Matrix4 => at(0, FLOOR, r.z, 0, r.facing > 0 ? 0 : Math.PI);
export const onBack = (r: Row) => { const m = rowAt(r); return (u: number, v: number, off = 0): THREE.Vector3 => V(u, v, off - BACK.at[0] - ((v - BACK.low) / (BACK.high - BACK.low)) * (BACK.at[1] - BACK.at[0])).applyMatrix4(m); };
export const across = (r: Row): { xs: number[]; x0: number; x1: number } => { const xs = r.xs.map((x) => x * r.facing).sort((a, b) => a - b); return { xs, x0: xs[0] - HALF_SEAT, x1: xs[xs.length - 1] + HALF_SEAT }; };

/** A grey shell round the whole row, dark cloth on it seat by seat, and below a box on the floor, or a bracket from the wall. */
function row(to: Mesher, r: Row): void {
  const M = rowAt(r), p = onBack(r), { xs, x0, x1 } = across(r), q = (x: number, y: number, z: number) => V(x, y, z).applyMatrix4(M), way = (x: number, y: number, z: number) => V(x, y, z).transformDirection(M);
  const ahead = way(0, 0, 1), under = r.hung ? 0.34 : 0.4, high = BACK.high, R = 0.075, edge = rounded(x0, under, x1, high, R), step = high - R, half = (under + step) / 2;
  for (const off of [0, -BACK.thick]) {
    // Cut into even pieces, so that the light lies evenly on them.
    const to_ = off ? ahead.clone().negate() : ahead;
    flat(to, edge.slice(1, -1).map(([u, v]) => p(u, v, off)), C.shell, to_);
    for (const x of xs) for (const [a, b] of [[under, half], [half, step]]) flat(to, [p(x - HALF_SEAT, a, off), p(x + HALF_SEAT, a, off), p(x + HALF_SEAT, b, off), p(x - HALF_SEAT, b, off)], C.shell, to_);
  }
  for (let i = 1; i < edge.length; i++) { const [a, b] = [edge[i - 1], edge[i]]; flat(to, [p(a[0], a[1]), p(b[0], b[1]), p(b[0], b[1], -BACK.thick), p(a[0], a[1], -BACK.thick)], C.shell, way(b[1] - a[1], a[0] - b[0], 0).multiplyScalar(-1)); }
  for (const x of xs) {
    const h = HALF_SEAT - 0.025;
    flat(to, rounded(x - h, 0.475, x + h, high - 0.028, 0.065).map(([u, v]) => p(u, v, 0.012)), C.cloth, ahead);
    flat(to, [q(x - h, 0.472, -0.19), q(x + h, 0.472, -0.19), q(x + h, 0.488, 0.17), q(x - h, 0.488, 0.17)], C.cloth, V(0, 1, 0));
    flat(to, [q(x - h, 0.488, 0.17), q(x + h, 0.488, 0.17), q(x + h, 0.452, 0.215), q(x - h, 0.452, 0.215)], C.cloth, way(0, 0.6, 0.8));
  }
  // The rim under the cushions.
  flat(to, [q(x0, 0.452, 0.215), q(x1, 0.452, 0.215), q(x1, 0.41, 0.19), q(x0, 0.41, 0.19)], C.shell, ahead);
  for (const [x, s] of [[x0, -1], [x1, 1]] as const) if (s * r.facing * r.side < 0) flat(to, [q(x, 0.41, -0.2), q(x, 0.41, 0.19), q(x, 0.47, 0.215), q(x, 0.47, -0.2)], C.shell, way(s, 0, 0)); // only the end by the aisle is ever seen
  const wall = r.facing * r.side, a = Math.min(...r.xs.map(Math.abs)) - HALF_SEAT, end = Math.max(...r.xs.map(Math.abs)) + HALF_SEAT, x = (v: number) => wall * v; // now out from the middle of the car
  if (r.hung) {
    flat(to, [q(x0, 0.41, 0.19), q(x1, 0.41, 0.19), q(x1, 0.4, -0.2), q(x0, 0.4, -0.2)], C.dark, V(0, -1, 0));
    const web = [[a + 0.1, 0.4], [a + 0.35, 0.33], [end, 0.13], [end, 0.4]] as const;
    for (const z of [0.09, -0.09]) flat(to, web.map(([u, v]) => q(x(u), v, z)), C.dark, way(0, 0, z));
    for (let i = 1; i < 3; i++) flat(to, [[...web[i - 1], 0.09], [...web[i], 0.09], [...web[i], -0.09], [...web[i - 1], -0.09]].map(([u, v, z]) => q(x(u), v, z)), C.dark, V(0, -1, 0));
  } else {
    const f = 0.15, g = -0.27, foot = a + 0.02;
    flat(to, [q(x(foot), 0, f), q(x(end), 0, f), q(x(end), 0.42, f + 0.02), q(x(foot), 0.42, f + 0.02)], C.shell, ahead);
    flat(to, [q(x(foot), 0, f), q(x(foot), 0.42, f + 0.02), q(x(foot), 0.42, g), q(x(foot), 0, g)], C.shell, way(-wall, 0, 0));
  }
}
/** The rows of a section that stand back to back, the one that looks ahead first. */
export const backToBack = (all: readonly Row[]): (readonly [Row, Row])[] => all.flatMap((a) => all.filter((b) => a.facing < 0 && b.facing > 0 && b.z > a.z && b.z - a.z < 1 && a.side === b.side).map((b) => [a, b] as const));
/** What closes the gap between two of them, at the aisle and on top. */
function between(to: Mesher, a: Row, b: Row): void {
  const s = a.side, x = s * (AISLE - HALF_SEAT + 0.02), y = (v: number) => FLOOR + v, one = Math.min(a.xs.length, b.xs.length), end = s * (one > 1 ? WINDOW + HALF_SEAT : AISLE + HALF_SEAT), z0 = a.z + 0.26, z1 = b.z - 0.26;
  flat(to, [V(x, FLOOR, z0), V(x, FLOOR, z1), V(x, y(0.97), z1), V(x, y(0.97), z0)], C.shell, V(-s, 0, 0));
  flat(to, [V(x, y(0.97), z0), V(x, y(0.97), z1), V(end, y(0.97), z1), V(end, y(0.97), z0)], C.shell, V(0, 1, 0));
}

// ---------- rails, pads and screens ----------

/** Where each pole goes: from the back of a seat, leaning in a little to the rail, or beside the bellows, bent to the wall below. */
export function poleAt({ x, foot }: Pole, z: number): THREE.Vector3[] {
  const s = Math.sign(x) || 1, y = (v: number) => FLOOR + v, path = (l: readonly (readonly [number, number])[]) => l.map(([u, v]) => V(s * u, y(v), z));
  if (foot > BY_FOLDS) { const a = Math.abs(x); return path([[a, foot], [a, 1.3], [a - 0.012, 1.55], [a - 0.04, 1.76], [RAIL.x, 1.9]]); }
  if (foot === BY_FOLDS) return path([[1, foot - 0.02], [0.87, foot], [0.82, foot + 0.05], [Math.abs(x), foot + 0.13], [Math.abs(x), CEILING - FLOOR - 0.06]]);
  return [V(x, y(foot), z - 0.1), V(x, y(foot), z - 0.02), V(x, y(foot + 0.03), z), V(x, CEILING, z)];
}
/** Where the rails under the ceiling run, bent up to it at both ends: over the seats, and all along where there are doors. */
export const railsOf = (i: number): readonly (readonly [number, number])[] => (i === 1 ? [[-2.62, -1.02], [-0.92, 0.92], [1.02, 2.62]] : [[-1.32, 1.36]]);
export const railAt = (s: number, z0: number, z1: number): THREE.Vector3[] => { const { x, y } = RAIL; return [V(s * x, CEILING, z0), V(s * x, y + 0.06, z0), V(s * x, y + 0.017, z0 + 0.017), V(s * x, y, z0 + 0.06), V(s * x, y, z1 - 0.06), V(s * x, y + 0.017, z1 - 0.017), V(s * x, y + 0.06, z1), V(s * x, CEILING, z1)]; };
/** Where the loops hang on them, but not in the face of whoever stands there. */
export const loopsOf = (i: number): (readonly [x: number, z: number])[] => {
  const { from, to, centre } = SECTIONS[i], at0 = (d: number) => (d - centre) * K, stands = SL18.stands.filter((p) => p.d > from && p.d < to), poles = POLES.filter((p) => p.section === i), out: [number, number][] = [];
  for (const s of [1, -1]) for (const [a, b] of railsOf(i)) for (let n = Math.max(2, Math.round((b - a) / 0.6)), k = 0; k < n; k++) {
    const x = s * RAIL.x, c = a + ((b - a) * (k + 0.5)) / n, free = (z: number) => !stands.some((p) => Math.hypot(p.x - x, at0(p.d) - z) < 0.24) && !poles.some((p) => p.x * s > 0 && Math.abs(at0(p.d) - z) < 0.08);
    const z = [c, c + 0.15, c - 0.15].find(free); if (z !== undefined) out.push([x, z]);
  }
  return out;
};
const DROP = [[0, 0.06], [0.012, 0.075], [0.035, 0.125], [0.056, 0.175], [0.06, 0.205], [0.045, 0.232], [0, 0.242]] as const;
/** The way round one of them; `few`: with fewer corners. */
export const loop = (x: number, z: number, few = false): THREE.Vector3[] => { const half = few ? [DROP[0], DROP[3], DROP[5], DROP[6]] : DROP; return [...half, ...half.slice(0, -1).reverse().map(([u, v]) => [-u, v])].map(([u, v]) => V(x, RAIL.y - v, z + u)); };
export const BAR = 0.019;
/** All of a section. For whoever looks in from outside they are square; the round ones lie close round those. */
export function bars(to: Mesher, i: number, z: (d: number) => number, fine: boolean): void {
  const tube = (path: THREE.Vector3[]) => to.tube(path, fine ? BAR : BAR * 0.86, C.yellow, fine ? 10 : 4), few = (path: THREE.Vector3[], keep: readonly number[]) => (fine ? path : path.filter((_, k) => keep.includes(k)));
  for (const p of POLES) if (p.section === i) { const path = poleAt(p, z(p.d)); tube(few(path, p.foot === BY_FOLDS ? [0, 1, 3, 4] : [0, 1, 3, 4])); }
  for (const s of [1, -1]) for (const [a, b] of railsOf(i)) tube(few(railAt(s, a, b), [0, 1, 3, 4, 6, 7]));
}

/** Where a section has a way on to the next: how far back, and which way that is. */
export const ends = (i: number): readonly (readonly [number, 1 | -1])[] => { const { from, to } = SECTIONS[i]; return i ? [[from, -1], [to, 1]] : [[to, 1]]; };
/** By each of those hangs a display across the car, and beside the opening, on the left of whoever looks that way, an upright screen: their middles, before the end. */
export const DISPLAY = { y: 2.435, before: 0.3, w: 0.68, h: 0.17, deep: 0.05 }, SCREEN = { x: 1.01, y: 2.06, before: 0.1, w: 0.34, h: 0.56, deep: 0.06, turn: 0.22 };
export const displayAt = (z: number, e: number): THREE.Matrix4 => at(0, DISPLAY.y, z - e * DISPLAY.before, 0, e > 0 ? Math.PI : 0);
export const screenAt = (z: number, e: number): THREE.Matrix4 => at(e * SCREEN.x, SCREEN.y, z - e * SCREEN.before, 0, (e > 0 ? Math.PI : 0) + SCREEN.turn);
/** The one between the windows of an end section, on the left wall. */
export const wallScreen = (z: (d: number) => number): THREE.Matrix4 => at(-1.17, 1.98, z(5.36), 0, Math.PI / 2);
/** The pads to lean on in the corners beside the bellows of the sections with doors, turned out from the corner. */
export const leanAt = (s: number, z: number, e: number): THREE.Matrix4 => at(s * 1.07, FLOOR + 0.86, z - e * 0.17, 0, (e > 0 ? Math.PI : 0) - s * e * 0.75);

/** The pad for a wheelchair stands so far out. */
export const BEHIND = 0.7;
const plate = (to: Mesher, m: THREE.Matrix4, w: number, h: number, deep: number, hex: string) => to.add(new THREE.BoxGeometry(w, h, deep), hex, m);
/** Its dark face, a little before it. */
const face = (to: Mesher, m: THREE.Matrix4, w: number, h: number, off: number, hex: string) => flat(to, [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => V(x / 2, y / 2, off).applyMatrix4(m)), hex, V(0, 0, 1).transformDirection(m));

/** Windows and doors from inside: frames, the broad pillars between two windows, and white posts by the doors with yellow rails to hold on to. */
function openings(to: Mesher, i: number, z: (d: number) => number): void {
  for (const s of [1, -1]) {
    const inward = V(-s, 0, 0), panel = (x: number, y0: number, y1: number, a: number, b: number, hex: string) => strip(to, [s * x, y0], [s * x, y1], a, b, hex, inward);
    PANES[i].forEach(([a, b], n) => {
      const [p, q] = [z(a), z(b)], low = 1.255, high = FRIEZE.low;
      // A black seal round the pane, and a light frame round that.
      for (const [o, w, x, hex] of [[0.02, 0.05, 1.262, C.rubber], [-0.022, 0.04, 1.25, C.frame]] as const) {
        for (const [c, e] of [[p, 1], [q, -1]] as const) panel(x, low + o, high, Math.min(c + e * o, c + e * (o + w)), Math.max(c + e * o, c + e * (o + w)), hex);
        panel(x, low + o - 0.001, low + o + w, p + o, q - o, hex);
      }
      flat(to, [V(s * 1.25, low - 0.022, p), V(s * 1.25, low - 0.022, q), V(s * 1.275, low - 0.03, q), V(s * 1.275, low - 0.03, p)], C.frame, V(0, -1, 0));
      if (n) { // the broad pillar between two windows
        const c = (p + z(PANES[i][0][1])) / 2, w = 0.15;
        panel(1.236, 1.2, high, c - w, c + w, C.wall);
        for (const e of [-1, 1]) flat(to, [V(s * 1.236, 1.2, c + e * w), V(s * 1.236, high, c + e * w), V(s * 1.28, high, c + e * w), V(s * 1.28, 1.2, c + e * w)], C.frame, V(0, 0, e));
      }
    });
    for (const { d, leaf } of DOORS.filter((o) => o.section === i)) for (const e of [-1, 1]) {
      const c = z(d) + e * (leaf * K + 0.09), g = c + e * 0.012, x = POST, wide = 0.07, y = [FLOOR, 0.95, 1.6, FRIEZE.low];
      for (let k = 1; k < y.length; k++) {
        flat(to, [V(s * x, y[k - 1], c - wide), V(s * x, y[k - 1], c + wide), V(s * x, y[k], c + wide), V(s * x, y[k], c - wide)], C.white, inward);
        for (const [f, hex] of [[1, C.white], [-1, C.rubber]] as const) flat(to, [V(s * x, y[k - 1], c + f * e * wide), V(s * 1.3, y[k - 1], c + f * e * wide), V(s * 1.3, y[k], c + f * e * wide), V(s * x, y[k], c + f * e * wide)], hex, V(0, 0, f * e));
      }
      to.tube(([[x + 0.01, 0.55], [x - 0.05, 0.55], [x - 0.075, 0.575], [x - 0.075, 1.475], [x - 0.05, 1.5], [x + 0.01, 1.5]] as const).map(([u, v]) => V(s * u, FLOOR + v, g)), 0.016, C.yellow, 6);
    }
  }
}

/** Everything in the saloon of an end section (0), one with doors (1) or the middle one (2). */
export function saloon(to: Mesher, i: 0 | 1 | 2, z: (d: number) => number): void {
  woven.add(C.cloth);
  const { from, to: till, centre, shelf } = SECTIONS[i], start = z(i ? from : CAB_END), all = rows(i);
  above(to, start, z(till));
  openings(to, i, z);
  for (const r of all) row(to, r);
  for (const [a, b] of backToBack(all)) between(to, a, b);
  bars(to, i, z, false);
  for (const [x, c] of loopsOf(i)) to.tube([V(x, RAIL.y, c), ...loop(x, c, true)], 0.0075, C.loop, 3);
  for (const [d, e] of ends(i)) {
    // The wall round the way on.
    // Pale towards the saloon, dark towards the bellows, and wide enough for the ribs in it (saloon.ts).
    const edge = arch(0.075), top = WAY.top + 0.075;
    for (const [q, hex, to_] of [[z(d) - e * 0.012, C.wall, -e], [z(d) - e * 0.004, C.dark, e]] as const) for (const s of [1, -1]) {
      for (let k = 1; k < edge.length - 1; k++) { const [a, b] = [edge[k - 1], edge[k]]; flat(to, [V(s * a[0], a[1], q), V(s * b[0], b[1], q), V(s * 1.3, b[1], q), V(s * 1.3, a[1], q)], hex, V(0, 0, to_)); }
      for (const [a, b] of [[0, 0.62], [0.62, 1.3]]) flat(to, [V(s * a, top, q), V(s * b, top, q), V(s * b, CEILING, q), V(s * a, CEILING, q)], hex, V(0, 0, to_));
    }
    const m = displayAt(z(d), e), n = screenAt(z(d), e);
    plate(to, m, DISPLAY.w, DISPLAY.h, DISPLAY.deep, '#3b3c3d'); face(to, m, DISPLAY.w - 0.06, DISPLAY.h - 0.05, DISPLAY.deep / 2 + 0.002, C.screen);
    plate(to, n, SCREEN.w, SCREEN.h, SCREEN.deep, C.frame); face(to, n, SCREEN.w - 0.04, SCREEN.h - 0.05, SCREEN.deep / 2 + 0.002, C.screen);
    if (i === 1) for (const s of [1, -1]) pad(to, leanAt(s, z(d), e), 0.34, 0.72, 0.05);
  }
  if (i === 1) for (const s of [1, -1]) pad(to, at(s * BEHIND, FLOOR + 0.84, s * (PAD.z + 0.02)), 0.25, 0.82, 0.05);
  if (shelf) for (const s of [1, -1]) {
    const { x, wide, high, long } = WHEEL_BOX, a = s * (x - wide / 2), b = s * 1.3, c = z(centre), y = FLOOR + high, l = long / 2 + 0.03;
    flat(to, [V(a, FLOOR, c - l), V(a, FLOOR, c + l), V(a, y - 0.03, c + l), V(a, y - 0.03, c - l)], C.shell, V(-s, 0, 0));
    flat(to, [V(a, y - 0.03, c - l), V(a, y - 0.03, c + l), V(a + s * 0.03, y, c + l), V(a + s * 0.03, y, c - l)], C.shell, V(-s, 1, 0));
    flat(to, [V(a + s * 0.03, y, c - l), V(a + s * 0.03, y, c + l), V(b, y, c + l), V(b, y, c - l)], C.white, V(0, 1, 0));
  }
  if (!i) {
    const m = wallScreen(z); plate(to, m, 0.32, 0.54, 0.07, C.frame); face(to, m, 0.28, 0.49, 0.037, C.screen);
    // The back of the cab: white, with openings for the tinted glass beside the door and for the door, which is all of glass.
    const w = z(CAB_END + 0.05), wall = (x0: number, x1: number, y0: number, y1: number, hex: string, off = 0) => flat(to, [V(x0, y0, w + off), V(x1, y0, w + off), V(x1, y1, w + off), V(x0, y1, w + off)], hex, V(0, 0, 1));
    for (const [x0, x1, y0, y1] of cabWall(1.3, FLOOR, CEILING)) wall(x0, x1, y0, y1, C.wall);
    leaf(to, z);
  }
}
/** The openings in the back of the cab, beside its door and for it: from and to across the car, and from and to over the rail. The door's own pane begins at `pane`. */
export const CAB = { glass: [-0.98, 0.06, FLOOR + 0.86, 2.36], door: [0.16, 0.74, FLOOR, 2.36], pane: FLOOR + 0.24 } as const;
/** What there is of that wall round the two openings, out to `half` on each side: from and to across, and from and to over the rail. The cab has its own side of it, higher up. */
export function cabWall(half: number, low: number, high: number): [number, number, number, number][] {
  const [a, b, sill, top] = CAB.glass, [c, d] = CAB.door;
  return [[-half, a, low, high], [a, b, low, sill], [b, c, low, high], [d, half, low, high], [a, b, top, high], [c, d, top, high]];
}
/** The door in it, in front of the wall: how far back, and how thick. */
export const LEAF_AT = CAB_END + 0.08, LEAF_DEEP = 0.028;
/** Its frame and the panel at its foot. The glass goes with that of the windows (`cabPanes`). */
function leaf(to: Mesher, z: (d: number) => number): void {
  const [x0, x1, y0, y1] = CAB.door, bar = (a: number, b: number, c: number, e: number, hex: string) => to.box(b - a, e - c, LEAF_DEEP, hex, (a + b) / 2, (c + e) / 2, z(LEAF_AT));
  for (const [a, b] of [[x0 - 0.012, x0 + 0.03], [x1 - 0.03, x1 + 0.012]]) bar(a, b, y0 + 0.02, y1 + 0.02, C.rubber);
  bar(x0 + 0.03, x1 - 0.03, y1 - 0.02, y1 + 0.02, C.rubber); bar(x0 + 0.03, x1 - 0.03, y0 + 0.02, CAB.pane, C.dark);
}
/** The tinted panes in the back of the cab, seen from both sides: the one that stays, and the one in the door. */
export function cabPanes(to: Mesher, z: (d: number) => number): void {
  for (const [x0, x1, y0, y1, d] of [[...CAB.glass, CAB_END + 0.03], [CAB.door[0] + 0.03, CAB.door[1] - 0.03, CAB.pane, CAB.door[3] - 0.02, LEAF_AT]]) for (const s of [0, Math.PI]) to.face(x1 - x0, y1 - y0, at((x0 + x1) / 2, (y0 + y1) / 2, z(d), 0, s), undefined, '#fff');
}
