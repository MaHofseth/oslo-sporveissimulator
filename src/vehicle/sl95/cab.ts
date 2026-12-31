/**
 * The shapes round the driver of the SL95, measured in the same photograph as the desk (desk.ts), in the frame of the cab: x to the
 * right, y up, z towards the back, with the driver's eye at (0, 2.2, 0). `body` is what is seen from outside too: the consoles, the
 * dash and the cupboards. `furnish` is the finer things, and `shapes` those that move.
 */
import * as THREE from 'three';
import type { Pieces } from '../../breath';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { at, flat, type Mesher } from '../mesh';
import { plate, spot, type DeskPlan, type Plate } from '../old/desk';
import { filled, within } from '../old/shell';
import type { RoomPlan } from '../roommirror';
import { CAB_OF } from '../old/layout';
import { cases, trim } from './above';
import { outAt } from './nose';

type P3 = [number, number, number];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const GREY = '#767d82', EDGE = '#90969a', DARK = '#41474b', DEEP = '#2a2e31', BLACK = '#141516', LEATHER = '#1a1b1c', RUBBER = '#8d9192', STEEL = '#c6cac9', CHROME = '#dfe3e3', LIGHT = '#a9aeb0', RED = '#c8322b';
/** The left panel, and the middle of the little stick for the mirrors on it, in its millimetres. */
export const LEFT = plate(-0.4477, 1.6681, -0.6373, 1.24, 0.475, 0.515, 0.256, [0, 0, 1, 1]), AIMED = [112, 180] as const;
/**
 * On the wall between the windows beside the driver, which leans in towards the front: `out` from it and turned by `roll`. The body
 * has been measured from outside since (nose.ts), so that the wall is `BACK` further back than in the photograph of the desk, and
 * leans less; what hangs on it is still given by its place there, and `moved` takes a place to where it is now.
 */
const BACK = 0.2, WAY = Math.atan(0.153);
export const onWall = (y: number, z: number, out = 0, roll = 0): THREE.Matrix4 => at(CAB_OF.sl95[0] * -1 - outAt(CAB_OF.sl95[1] + z + BACK, 2) + 0.045, y, z + BACK, 0, Math.PI / 2 - WAY).multiply(at(0, 0, out, 0, 0, roll));
const WAS = onWall(0, -0.565).multiply(at(-0.8571, 0, -0.565, 0, 1.2922).invert()), moved = (x: number, y: number, z: number): THREE.Vector3 => V(x, y, z).applyMatrix4(WAS);
const DASH = '#747a7d', FLOOR = 0.82, SHELF = 1.6, KNEE = -0.262;
/** The direction lever's slot in the shelf: its middle, and how far ahead of it the lever stands for driving and behind it when all is off. */
export const SLIDE = { x: -0.585, z: -0.3225, ahead: 0.078, off: 0.02 } as const;
/** The long handle by the right console, from the wall to its end, where the horn is. */
export const HANDLE = { flange: [0.503, 1.573, -0.511] as P3, elbow: [0.444, 1.571, -0.471] as P3, collar: [0.408, 1.587, -0.484] as P3, tip: [0.263, 1.575, -0.535] as P3 };
/** The frames that the lamps on the middle panel lie in, two and two, in millimetres from its corner: eight along the top, then two rows of four beside the speedometer. */
export const FRAMES = [...[36.9, 99.2, 161.6, 224.4, 286.7, 349.5, 411.9, 474.7].map((x) => [x, 23.8] as const), ...[161.2, 224].flatMap((x) => [58.8, 94.3, 128, 164.4].map((y) => [x, y] as const))];
/** The four ways to turn the mirrors: to the right and down on the pad. */
export const AIM = [['up', 0, -1], ['right', 1, 0], ['down', 0, 1], ['left', -1, 0]] as const;
/** The pedals on the footboard, from the left. The middle one is the dead man's, which is held for the player. */
export const FOOT = [
  { id: 'pedalSand', action: 'sand', label: 'Pedal: sand on the rails (Z)', x: -0.15, w: 0.08 }, { id: 'pedalDead', action: 'cab:dead man', label: "Dødmannspedal: the dead man's pedal, held down for you", x: 0.03, w: 0.18 }, { id: 'pedalBell', action: 'KeyB', label: 'Fotklokke: the bell (B)', x: 0.2, w: 0.07 },
].map((f) => ({ hold: undefined as boolean | undefined, ...f }));
/**
 * The mirror under the ceiling, to the driver's right behind the top of the windscreen: measured in the photograph of 2016 (cabwall.ts),
 * where it is turned to show whoever sits here the way in and the first seats, and them the driver. It bulges a little, as the
 * driver's head is smaller in it than in a flat one. `FOOT_AT` is where its arm hangs from the ceiling.
 */
export const ROOM: RoomPlan = { m: at(0.655, 2.59, -0.75, 0.275, -0.32), w: 0.35, h: 0.18, r: 0.014, bulge: 0.4 };
const FOOT_AT = [0.776, -0.815] as const;
const BOARD = at(0.03, FLOOR + 0.09, -0.6, 0.32);

/** Width, height, depth, colour and middle: what the shelf and the armrest lie on, the cupboards under them, and what is behind the knees. */
export const STANDS: DeskPlan['stands'] = [
  [0.668, 0.2515, 0.397, GREY, -0.596, 1.4707, -0.4085], [0.668, 0.0915, 0.66, GREY, -0.596, 1.5507, 0.12], [0.6, 0.685, 0.66, DARK, -0.63, 1.1625, 0.12], [0.658, 0.525, 0.74, DARK, -0.601, 1.0825, -0.58],
  [0.6, 0.62, 0.02, DEEP, 0.03, 1.13, -0.95], [0.3, 0.7, 0.26, DARK, 0.45, 1.17, -0.79], [0.78, 0.68, 0.03, '#4a4f53', 1.2, 1.16, -0.6],
];

/** A place on a panel, in metres from the top left of its box and out from it. */
const lies = (f: Plate, x: number, y: number, out = 0): THREE.Vector3 => V(x - f.w / 2, f.h / 2 - y, out).applyMatrix4(f.m);
/** The solid under a panel: its outline a little wider, with walls straight down to `foot`. Walls that turn only a little at a corner are drawn as one round one. */
function console(to: Mesher, f: Plate, foot: (i: number) => number, hex: string, flare: (i: number) => number = () => 0): void {
  const line = f.outline!, n = line.length, mid = line.reduce(([a, b], [x, y]) => [a + x / n, b + y / n], [0, 0]), up = V(0, 0, 1).transformDirection(f.m);
  const wide = line.map(([x, y]) => { const a = x - mid[0], b = y - mid[1], l = Math.hypot(a, b); return [x + (a / l) * 0.005, y + (b / l) * 0.005] as const; }), top = wide.map(([x, y]) => lies(f, x, y, -0.003));
  for (const [x, y] of filled(wide)) to.vertex(lies(f, x, y, -0.003), up, hex);
  const out = top.map((a, i) => { const b = top[(i + 1) % n]; return V(a.z - b.z, 0, b.x - a.x).normalize().negate(); }); // of the wall from each corner to the next
  const sign = out[0].dot(top[0].clone().add(top[1]).multiplyScalar(0.5).sub(lies(f, mid[0], mid[1]))) < 0 ? -1 : 1; for (const v of out) v.multiplyScalar(sign);
  const soft = (i: number, wall: number) => { const a = out[(i + n - 1) % n], b = out[i % n]; return a.dot(b) > 0.82 ? a.clone().add(b).normalize() : out[wall]; };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, na = soft(i, i), nb = soft(j, i), low = foot(i), rows = [0, 0.35, 0.7, 1];
    const point = (k: number, nn: THREE.Vector3, t: number) => { const p = top[k], y = p.y + (low - p.y) * t; return V(p.x + nn.x * flare(k) * t * t, y, p.z + nn.z * flare(k) * t * t); };
    for (let r = 0; r < 3; r++) { const q = [[point(i, na, rows[r]), na], [point(j, nb, rows[r]), nb], [point(j, nb, rows[r + 1]), nb], [point(i, na, rows[r + 1]), na]] as const, turn = q[1][0].clone().sub(q[0][0]).cross(q[2][0].clone().sub(q[0][0])).dot(out[i]) < 0; for (const k of turn ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) to.vertex(q[k][0], q[k][1], hex); }
  }
}

export function body(to: Mesher, p: DeskPlan): void {
  const { left, right } = p.faces;
  console(to, left, () => 1.34, GREY);
  // The right one goes straight down in front and to the left, and its rounded side runs out into the dash.
  const n = right.outline!.length; console(to, right, (i) => (i === n - 1 ? 1.527 : i === 0 ? 1.44 : 1.495), GREY, (k) => (k > 3 && k < n - 1 ? 0.03 : 0));
  { const a = lies(right, ...right.outline![0]), b = lies(right, ...right.outline![n - 1]); flat(to, [V(a.x, 1.527, a.z), V(b.x, 1.527, b.z), V(b.x - 0.03, 1.33, -0.655), V(a.x + 0.025, 1.33, -0.68)], DARK, V(0, -0.6, 1)); flat(to, [V(b.x, 1.527, b.z), V(b.x - 0.03, 1.33, -0.655), V(b.x - 0.01, 1.33, -0.9), V(b.x + 0.02, 1.5, -0.8)], DARK, V(1, 0, 0)); }
  // The middle one lies in a box with a thin rim over it and a round lip below, with room for the knees under it.
  to.slab([[-0.842, 1.6533], [-0.8192, 1.6646], [-0.8205, 1.6705], [-0.8265, 1.6735], [-0.835, 1.6705], [-0.95, 1.56], [-0.95, 1.42], [-0.8, 1.418], [-0.766, 1.425], [-0.747, 1.442], [-0.7405, 1.462], [-0.7435, 1.48], [-0.7502, 1.4877], [-0.7603, 1.4829]], 0.53, '#4a4f53');
  // The dash, from the windscreen to behind the panels; to the right of them it reaches further back, to where one gets on.
  const far = p.nose.round(0.92), edge = Array.from({ length: 33 }, (_, i) => within(p, -far + (far * i) / 16, 1.5, 0.03)), split = 0.6, k = edge.findIndex((v) => v.x > split), cut = edge[k - 1].clone().lerp(edge[k], (split - edge[k - 1].x) / (edge[k].x - edge[k - 1].x));
  for (const [part, back] of [[[...edge.slice(0, k), cut], -0.86], [[cut, ...edge.slice(k)], -0.6]] as const) to.sheet([0, 0.4, 1].map((t) => part.map((v) => v.clone().lerp(V(v.x * (t ? 0.985 : 1), 1.5, Math.max(back, v.z + 0.02)), t))), DASH);
  to.add(new THREE.BoxGeometry(0.98, 0.02, 0.2), DASH, at(1.1, 1.489, -0.68));
  // The floor goes on under the desk, right out to the nose.
  for (let i = 1; i < edge.length; i++) { const [a, b] = [edge[i - 1], edge[i]].map((v) => V(v.x * 0.98, FLOOR + 0.001, Math.min(v.z + 0.02, -0.41))); flat(to, [a, b, b.clone().setZ(-0.4), a.clone().setZ(-0.4)], p.colours.floor, V(0, 1, 0)); }
  // The light counter by the driver's right hand, and its step down from the dash.
  const slab = [V(0.605, 1.495, -0.52), V(0.822, 1.495, -0.56), V(0.752, 1.495, -0.25), V(0.655, 1.495, -0.25)]; flat(to, slab, LIGHT, V(0, 1, 0));
  for (const [i, j] of [[2, 3], [3, 0]]) flat(to, [slab[i], slab[j], slab[j].clone().setY(1.46), slab[i].clone().setY(1.46)], LIGHT, V(-0.5, 0, 1)); flat(to, slab.map((v) => v.clone().setY(1.46)), DARK, V(0, -1, 0));
  cases(to);
  // The box where the ticket machine stood.
  to.add(new RoundedBoxGeometry(0.19, 0.12, 0.1, 2, 0.012), '#2b2d2e', p.faces.extra.m.clone().multiply(at(0, -0.012, -0.085)));
}

/** A rounded pad lying in the plane of `m`, `w` by `h` and `d` thick, softer at the edges. */
export const pad = (to: Mesher, w: number, h: number, d: number, r: number, hex: string, m: THREE.Matrix4, soft = 0.008) => {
  const a = w / 2 - soft, b = h / 2 - soft, q = r - soft, s = new THREE.Shape(); s.moveTo(-a + q, -b); s.lineTo(a - q, -b); s.quadraticCurveTo(a, -b, a, -b + q); s.lineTo(a, b - q); s.quadraticCurveTo(a, b, a - q, b); s.lineTo(-a + q, b); s.quadraticCurveTo(-a, b, -a, b - q); s.lineTo(-a, -b + q); s.quadraticCurveTo(-a, -b, -a + q, -b);
  to.add(new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0005, d - soft), bevelThickness: soft, bevelSize: soft, bevelSegments: 3, curveSegments: 5 }), hex, m);
};
const lathe = (points: [number, number][], n = 20) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), n).rotateX(Math.PI / 2);
/** A chromed tube: long bands of light and dark, which are the window, the desk and the floor seen in it. */
function bright(to: Mesher, a: THREE.Vector3, b: THREE.Vector3, r: number): void {
  const way = b.clone().sub(a).normalize(), side = V(0, 1, 0).cross(way).normalize(), up = way.clone().cross(side), bands = ['#eef2f2', '#c4cacb', '#5d6466', '#17191a', '#101213', '#33383a', '#8b9294', '#d3d8d8', '#aab0b2', '#4a5053', '#202426', '#2c3032', '#6f7678', '#a4abac', '#3a3f42', '#121415', '#1b1e1f', '#676e70', '#b9bfc0', '#e4e8e8'];
  const p = (o: THREE.Vector3, k: number) => { const q = (k / bands.length) * 2 * Math.PI; return o.clone().addScaledVector(up, Math.cos(q) * r).addScaledVector(side, Math.sin(q) * r); };
  bands.forEach((hex, k) => flat(to, [p(a, k), p(b, k), p(b, k + 1), p(a, k + 1)], hex, p(a, k + 0.5).sub(a)));
}
/** The mirror inside: a flat black case with a rim round the glass, on a short arm from a plate on the ceiling. */
function mirror(to: Mesher, ceiling: number): void {
  const { m, w, h, r } = ROOM, [x, z] = FOOT_AT, a = w / 2 + 0.006, b = h / 2 + 0.006, q = r + 0.006, held = V(0.1, 0.03, -0.034).applyMatrix4(m), rim: THREE.Vector3[] = [];
  pad(to, w + 0.024, h + 0.024, 0.02, r + 0.012, BLACK, m.clone().multiply(at(0, 0, -0.0205)), 0.006);
  for (const [sx, sy, from] of [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]]) for (let k = 0; k <= 4; k++) { const t = ((from + k * 22.5) * Math.PI) / 180; rim.push(V(sx * (a - q) + Math.cos(t) * q, sy * (b - q) + Math.sin(t) * q, 0.001).applyMatrix4(m)); }
  to.tube([...rim, rim[0]], 0.0055, '#202325', 6);
  to.add(new THREE.CylinderGeometry(0.044, 0.047, 0.012, 24), '#25292b', at(x, ceiling - 0.006, z));
  for (const k of [0.4, 2.5, 4.6]) to.add(new THREE.CylinderGeometry(0.0055, 0.005, 0.003, 10), STEEL, at(x + Math.cos(k) * 0.031, ceiling - 0.013, z + Math.sin(k) * 0.031));
  to.tube(new THREE.CatmullRomCurve3([V(x, ceiling, z), V(x, ceiling - 0.05, z), V(x - 0.008, held.y + 0.02, z + 0.012), held]).getPoints(8), 0.0095, BLACK, 8).add(new THREE.SphereGeometry(0.017, 12, 8), BLACK, at(...held.toArray()));
}
/** Standing on a panel: a round piece whose axis points out of it. */
const drum = (r0: number, r1: number, h: number, n = 20) => new THREE.CylinderGeometry(r1, r0, h, n).rotateX(Math.PI / 2).translate(0, 0, h / 2);
const mm = (f: Plate, from: readonly [number, number], x: number, y: number, out = 0) => spot(f, (x - from[0]) / 1000 / f.w, (y - from[1]) / 1000 / f.h, out);
const OF_LEFT = [-5, -26] as const, OF_RIGHT = [-44, -21] as const;

export function* furnish(to: Mesher, p: DeskPlan): Pieces<void> {
  const { left, right, middle } = p.faces, box = (w: number, h: number, d: number, r: number, hex: string, m: THREE.Matrix4) => to.add(new RoundedBoxGeometry(w, h, d, 2, r), hex, m), on = (m: THREE.Matrix4, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => m.clone().multiply(at(x, y, z, rx, ry, rz));
  // The frames of the lamps, each with a thin light line round its two pictures, and the rim over them, worn bare.
  for (const [i, [x, y]] of FRAMES.entries()) { if (i % 4 === 3) yield; const m = mm(middle, [0, 0], x, y); box(0.044, 0.022, 0.005, 0.0015, '#0e0f10', on(m, 0, 0, 0.0008)); for (const s of [-1, 1]) { to.add(new THREE.BoxGeometry(0.0395, 0.0007, 0.0006), '#7c8284', on(m, 0, s * 0.0092, 0.0034)); to.add(new THREE.BoxGeometry(0.0007, 0.0184, 0.0006), '#7c8284', on(m, s * 0.0196, 0, 0.0034)); } }
  to.rod([KNEE, 1.6655, -0.8187], [-KNEE, 1.6655, -0.8187], 0.0013, '#b4b9b9', 5);
  yield;
  // The case of the screen has a slanted rim.
  if (p.added) { const { m, w, h } = p.added, [cw, ch] = [w + p.added.case![0], h + p.added.case![1]]; for (const [x, y, a, b] of [[0, (ch + h) / 4, cw - 0.006, (ch - h) / 2 - 0.003], [0, -(ch + h) / 4, cw - 0.006, (ch - h) / 2 - 0.003], [(cw + w) / 4, 0, (cw - w) / 2 - 0.003, h], [-(cw + w) / 4, 0, (cw - w) / 2 - 0.003, h]]) box(a, b, 0.006, 0.002, '#2b2e30', on(m, x, y, 0)); }
  yield;
  // Blank plates where there is no switch, and the cases of the two meters.
  for (const [f, from, x, y, w, h] of [[left, OF_LEFT, 321, 146, 0.0275, 0.049], [right, OF_RIGHT, 217.3, 127, 0.026, 0.049]] as const) { const m = mm(f, from, x, y); box(w, h, 0.004, 0.0018, BLACK, on(m, 0, 0, 0.001)); box(w - 0.004, h - 0.006, 0.006, 0.0015, '#3a3e40', on(m, 0, 0, 0.0022)); }
  for (const x of [181, 240]) box(0.057, 0.047, 0.014, 0.002, BLACK, mm(left, OF_LEFT, x, 196, 0.007));
  yield;
  // Plates under the two knobs, the pad for the mirrors, the indicator switch in its grey case, and broad flat rings round the round buttons.
  box(0.027, 0.048, 0.004, 0.0015, BLACK, mm(left, OF_LEFT, 162, 118, 0.002)); box(0.027, 0.048, 0.004, 0.0015, BLACK, mm(left, OF_LEFT, 223, 118, 0.002)); box(0.021, 0.041, 0.002, 0.0006, '#a4a9a8', mm(left, OF_LEFT, 223, 118, 0.0036));
  box(0.034, 0.034, 0.016, 0.004, '#6d7275', mm(right, OF_RIGHT, 172, 222, 0.006)); to.add(drum(0.0165, 0.0155, 0.003), '#3b3f41', mm(right, OF_RIGHT, 172, 222, 0.0135));
  for (const [f, from, x, y, r] of [[left, OF_LEFT, 356, 199, 0.0165], [right, OF_RIGHT, 213, 219, 0.016], [right, OF_RIGHT, 356, 217, 0.016]] as const) to.add(lathe([[r + 0.0062, 0], [r + 0.0055, 0.0038], [r + 0.0035, 0.0055], [r + 0.0008, 0.0052], [r, 0.0035]], 32), '#7d8386', mm(f, from, x, y));
  // The grey foot of the red mushroom.
  { const m = mm(right, OF_RIGHT, 238, 58); to.add(drum(0.0195, 0.019, 0.003, 24), '#17181a', m).add(drum(0.0155, 0.015, 0.02, 24), '#8d9395', m); }

  yield;
  // The shelf: a thin black plate, the rims of its slots, and a pad for the wrist. All edges are worn bare.
  box(0.378, 0.003, 0.397, 0.001, BLACK, at(-0.451, SHELF - 0.0013, -0.4085));
  for (const [x, a, b, w] of [[-0.365, -0.485, -0.27, 0.0075], [SLIDE.x, -0.425, -0.22, 0.0065]]) for (const s of [-1, 1]) to.rod([x + s * w, SHELF + 0.0015, a], [x + s * w, SHELF + 0.0015, b], 0.0016, '#3b3f41', 6);
  pad(to, 0.094, 0.272, 0.028, 0.03, LEATHER, at(-0.45, SHELF, -0.355).multiply(at(0, 0, 0, -Math.PI / 2, 0, 0.05)), 0.012);
  const worn = (a: P3, b: P3) => to.rod(a, b, 0.0012, EDGE, 5); worn([KNEE, 1.5965, -0.607], [KNEE, 1.5965, -0.21]); worn([KNEE, 1.5965, -0.21], [KNEE, 1.345, -0.21]); worn([KNEE, 1.345, -0.21], [KNEE, 1.345, -0.607]); worn([-0.64, SHELF, -0.21], [KNEE, SHELF, -0.21]);
  // Its side by the knee: a black plate with a cushion, and under it the alarm button that was never connected.
  const side = (y: number, z: number, out = 0) => at(KNEE + out, y, z, 0, Math.PI / 2);
  box(0.357, 0.215, 0.006, 0.002, BLACK, side(1.4725, -0.4085, 0.001)); pad(to, 0.225, 0.187, 0.026, 0.026, LEATHER, side(1.4965, -0.3875, 0.002), 0.01);
  for (const [y, z] of [[1.378, -0.245], [1.378, -0.572], [1.502, -0.53], [1.47, -0.253]]) to.add(drum(0.0045, 0.004, 0.003, 12), STEEL, side(y, z, 0.004));
  to.add(new THREE.TorusGeometry(0.009, 0.003, 6, 20), '#17181a', side(1.349 - 0.022, -0.588, 0.001)).add(drum(0.0085, 0.008, 0.005, 16), '#a5332b', side(1.327, -0.588));
  yield;
  // Doors in the cupboards: plates with round corners, held by screws.
  for (const [z, y, w, h, x] of [[0.115, 1.215, 0.36, 0.5, -0.33], [-0.345, 1.07, 0.24, 0.46, -0.272], [-0.62, 1.07, 0.24, 0.46, -0.272]]) { const m = at(x, y, z, 0, Math.PI / 2); pad(to, w, h, 0.006, 0.05, '#282b2e', m, 0.003); for (const s of [-1, 1]) to.add(drum(0.007, 0.006, 0.004, 12), '#111213', on(m, s * (w / 2 - 0.022), h / 2 - 0.022, 0.006)); }
  // The armrest behind the shelf, and beside it on the plate by the window a black lid.
  pad(to, 0.262, 0.62, 0.034, 0.05, LEATHER, at(-0.37, 1.596, 0.12).multiply(at(0, 0, 0, -Math.PI / 2)), 0.014);
  box(0.062, 0.004, 0.112, 0.0015, BLACK, at(-0.735, SHELF - 0.001, -0.31)); for (const x of [-0.758, -0.712]) for (const z of [-0.356, -0.264]) to.add(new THREE.CylinderGeometry(0.0035, 0.004, 0.0025, 10), STEEL, at(x, SHELF + 0.002, z));

  yield;
  // The handle on the right console, which has the horn at its end and the dead man's button on its bend; and a lock in the wall by it.
  { const a = right.outline![right.outline!.length - 1], b = right.outline![0], A = lies(right, ...a), B = lies(right, ...b), yaw = Math.atan2(A.x - B.x, A.z - B.z) + Math.PI / 2 - Math.PI, wall = (v: P3) => at(...v, 0, yaw), way = V(0, 0, 1).transformDirection(wall([0, 0, 0])), s = way.z < 0 ? -1 : 1, face = (v: P3) => at(...v, 0, s < 0 ? yaw + Math.PI : yaw);
    const f = V(...HANDLE.flange), n = way.multiplyScalar(s), e = V(...HANDLE.elbow), c = V(...HANDLE.collar), t = V(...HANDLE.tip);
    to.add(drum(0.045, 0.043, 0.012, 28), BLACK, face(HANDLE.flange)); for (const k of [0.6, 2.7, 4.8]) to.add(drum(0.005, 0.005, 0.002, 10), '#3b3e40', face(HANDLE.flange).multiply(at(Math.cos(k) * 0.034, Math.sin(k) * 0.034, 0.012)));
    to.tube(new THREE.CatmullRomCurve3([f, f.clone().addScaledVector(n, 0.022), e.clone().addScaledVector(n, 0.012), c]).getPoints(14), 0.0195, BLACK, 16);
    const along = t.clone().sub(c).normalize(), P = (v: THREE.Vector3): P3 => [v.x, v.y, v.z]; to.rod(P(c.clone().addScaledVector(along, -0.009)), P(c.clone().addScaledVector(along, -0.003)), 0.0212, '#aab0b0', 20).rod(P(c.clone().addScaledVector(along, -0.003)), P(c.clone().addScaledVector(along, 0.006)), 0.0222, CHROME, 20).rod(P(c.clone().addScaledVector(along, 0.006)), P(c.clone().addScaledVector(along, 0.012)), 0.0195, '#8a9092', 20);
    bright(to, c, t, 0.0158); to.rod(P(t), P(t.clone().addScaledVector(along, 0.001)), 0.0125, '#0b0c0c', 14);
    to.add(drum(0.006, 0.0055, 0.003, 12), '#3b3e40', at(e.x - 0.012, e.y - 0.004, e.z + 0.032, 0, -0.3));
    const key = face([0.294, 1.588, -0.598]); to.add(drum(0.0085, 0.008, 0.004, 14), STEEL, key).add(new THREE.BoxGeometry(0.0025, 0.009, 0.002), BLACK, on(key, 0, 0, 0.0045)); }
  yield;
  litterBin(to); yield; mirror(to, p.ceiling); yield; yield* trim(to); yield;
  yield;
  // A strip of terminals on the dash beside the right console.
  box(0.07, 0.014, 0.028, 0.003, BLACK, at(0.62, 1.508, -0.86, 0, -0.9)); for (let i = 0; i < 4; i++) to.add(new THREE.CylinderGeometry(0.004, 0.004, 0.003, 8), STEEL, at(0.62, 1.508, -0.86, 0, -0.9).multiply(at(-0.022 + i * 0.015, 0.0085, 0)));

  yield;
  // The microphone on its bent stalk, from the pillar to before the windscreen.
  to.tube(new THREE.CatmullRomCurve3([moved(-0.86, 2.3, -0.62), moved(-0.7, 2.27, -0.61), V(-0.584, 2.184, -0.6), V(-0.434, 2.049, -0.6), V(-0.289, 1.921, -0.6), V(-0.194, 1.874, -0.6), V(-0.12, 1.862, -0.6)]).getPoints(26), 0.0058, BLACK, 8);
  to.add(new THREE.CapsuleGeometry(0.0125, 0.02, 4, 12).rotateZ(Math.PI / 2), '#1b1c1d', at(-0.1, 1.858, -0.6, 0, 0, -0.12));
  yield;
  // On the pillar: a handset with its keys on a holder, its cord, the tram's name, a box with a handle; the papers are panels (desk.ts). On the one by the windscreen a small meter.
  { const set = onWall(2.079, -0.505, 0.036, -0.065), key = (x: number, y: number, w: number, h: number, hex: string) => to.add(new THREE.BoxGeometry(w, h, 0.001), hex, on(set, x, y, 0.0115));
    box(0.276, 0.09, 0.022, 0.0105, '#1b1d1f', set); box(0.09, 0.06, 0.03, 0.006, DARK, on(set, 0.01, 0, -0.024)); key(-0.004, 0.0335, 0.045, 0.0035, '#4d5356');
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) key(0.028 + i * 0.0205, 0.021 - j * 0.0165, 0.009, 0.0028, '#6f7679'); to.add(new THREE.TorusGeometry(0.012, 0.0009, 5, 18, 3.4), '#596063', on(set, -0.112, 0.016, 0.0112)).add(drum(0.0035, 0.0035, 0.001, 10), '#596063', on(set, -0.112, -0.016, 0.0108));
    to.tube(new THREE.CatmullRomCurve3([moved(-0.8796, 2.043, -0.3774), moved(-0.882, 2.0, -0.366), moved(-0.8848, 1.965, -0.3591)]).getPoints(8), 0.004, BLACK, 6); box(0.013, 0.034, 0.012, 0.003, BLACK, WAS.clone().multiply(at(-0.8872, 1.945, -0.351, 0, 1.2922))); }
  box(0.225, 0.155, 0.014, 0.003, '#33373a', onWall(2.013, -0.563, 0.009, 0.02)); box(0.224, 0.067, 0.022, 0.004, '#34383b', onWall(1.927, -0.569, 0.006, 0.04)); box(0.228, 0.006, 0.03, 0.002, '#4b5154', onWall(1.96, -0.568, 0.008, 0.04));
  { const m = onWall(1.927, -0.565, 0.017, 0.055), g = (x: number, y: number, z: number) => V(x, y, z).applyMatrix4(m); to.tube(new THREE.CatmullRomCurve3([g(-0.055, 0.002, 0), g(-0.046, 0, 0.018), g(-0.036, -0.002, 0.024), g(0.036, -0.002, 0.024), g(0.046, 0, 0.018), g(0.055, 0.002, 0)]).getPoints(18), 0.0062, CHROME, 8); for (const x of [-0.055, 0.055]) box(0.018, 0.02, 0.004, 0.002, STEEL, on(m, x, 0.002, 0)); }
  { const m = at(-0.545, 2.09, -1.14, 0, 0.6); box(0.1, 0.075, 0.03, 0.004, '#1d1f20', m); to.add(new THREE.BoxGeometry(0.056, 0.022, 0.002), '#6b5a2a', on(m, -0.008, 0.002, 0.0155)).add(drum(0.006, 0.0055, 0.006, 12), STEEL, on(m, 0.034, -0.026, 0.014)); }
  yield;
  // A lamp over the counter, and the armrest of the seat.
  to.add(new THREE.BoxGeometry(0.24, 0.02, 0.07), '#4a4f53', at(0.62, p.ceiling - 0.004, -0.35, 0, 0.3));
  // The plate under the footboard.
  box(0.62, 0.012, 0.34, 0.003, '#1a1c1d', at(0.03, FLOOR + 0.006, -0.62));
}

/** The litter bin hangs from a bent bracket under the ticket counter. */
function litterBin(to: Mesher): void {
  to.box(0.012, 0.12, 0.065, '#555b60', 0.64, 1.4, -0.4);
  to.box(0.054, 0.012, 0.065, '#555b60', 0.607, 1.346, -0.4);

  // Start and end on a straight side so the normals meet at the seam.
  const ring = (y: number, r: number) => {
    const row = [V(0.565 + r, y, -0.4)];
    for (let i = 0; i < 4; i++) {
      const x = i === 0 || i === 3 ? 0.565 : 0.435, z = i < 2 ? -0.36 : -0.44;
      for (let j = 0; j <= 5; j++) {
        const a = (i + j / 5) * Math.PI / 2;
        row.push(V(x + r * Math.cos(a), y, z + r * Math.sin(a)));
      }
    }
    return [...row, row[0]];
  };
  const foot = ring(1.11, 0.012), neck = ring(1.375, 0.025), inner = ring(1.382, 0.019), base = ring(1.117, 0.007);
  to.sheet([foot, neck], '#545a60');
  to.sheet([neck, ring(1.376, 0.03), ring(1.386, 0.03), ring(1.39, 0.027), ring(1.39, 0.022), inner], '#888f94');
  to.sheet([inner, base], '#212529');
  flat(to, base.slice(0, -1), '#111418', V(0, 1, 0));
  flat(to, foot.slice(0, -1), '#383d42', V(0, -1, 0));
}

/** A door handle: a small stick of grey rubber, its foot in folds. */
const handle = (to: Mesher, m: THREE.Matrix4, tall: number) => void to.add(lathe([[0.0186, 0], [0.0186, 0.007], [0.0145, 0.0105], [0.0162, 0.0135], [0.016, 0.017], [0.0125, 0.0195], [0.0138, 0.0225], [0.0132, 0.026], [0.0102, 0.0285], [0.0108, 0.031], [0.0085, 0.034], [0.0058, 0.037], [0.0062, 0.041], [0.0088, 0.045], [0.0096, 0.049], [0.0094, tall - 0.002], [0.0086, tall], [0, tall]], 22), RUBBER, m);
const knob = (to: Mesher, m: THREE.Matrix4) => void to.add(drum(0.0085, 0.0078, 0.021, 18), BLACK, m.clone().multiply(at(0, 0, 0.004))).add(new RoundedBoxGeometry(0.0062, 0.0162, 0.016, 1, 0.001), '#232526', m.clone().multiply(at(0, 0, 0.0185))).add(new THREE.BoxGeometry(0.0013, 0.007, 0.001), '#e6e9e8', m.clone().multiply(at(0, 0.0045, 0.0265)));
/** What moves, each in the frame it turns or slides in. Those with a frame here are moved by controls.ts, the others as on any desk. */
export const shapes: NonNullable<DeskPlan['shapes']> = {
  handleLeft: { build: (to, m) => handle(to, m, 0.07) }, handleRight: { build: (to, m) => handle(to, m, 0.068) }, dim: { build: knob }, sound: { build: knob },
  // A black bar that points away from the driver, and turns to either side.
  turning: { build: (to, m) => void to.add(drum(0.0142, 0.0125, 0.006, 24), BLACK, m.clone().multiply(at(0, 0, 0.0155))).add(new RoundedBoxGeometry(0.0125, 0.034, 0.014, 2, 0.004), '#1d1f20', m.clone().multiply(at(0, 0.004, 0.0255, 0.12))).add(new THREE.BoxGeometry(0.0016, 0.011, 0.001), '#cfd4d3', m.clone().multiply(at(0, 0.0135, 0.0338, 0.12))) },
  // The controller: a black ball on a black stem.
  lever: { build: (to, m) => void to.add(new THREE.CylinderGeometry(0.0098, 0.0112, 0.125, 16), BLACK, m.clone().multiply(at(0, 0.09, 0))).add(new THREE.SphereGeometry(0.0285, 26, 18), '#0f1011', m.clone().multiply(at(0, 0.167, 0))).add(new THREE.TorusGeometry(0.0284, 0.0006, 5, 30), '#2c2f30', m.clone().multiply(at(0, 0.167, 0, Math.PI / 2))) },
  // Red, with three white arrows that show which way to turn it to let it go.
  stopButton: { build: (to, foot) => { const m = foot.clone().multiply(at(0, 0, -0.01)); to.add(lathe([[0.0125, 0.03], [0.0195, 0.0335], [0.0222, 0.037], [0.0225, 0.0395], [0.0212, 0.0425], [0.018, 0.0448], [0.01, 0.046], [0, 0.0463]], 30), RED, m); for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3 + 0.5; to.add(new THREE.RingGeometry(0.0122, 0.0158, 10, 1, a, 1.35), '#f0e7e4', m.clone().multiply(at(0, 0, 0.0464))).add(new THREE.RingGeometry(0.0001, 0.0042, 3, 1), '#f0e7e4', m.clone().multiply(at(Math.cos(a - 0.12) * 0.014, Math.sin(a - 0.12) * 0.014, 0.0465, 0, 0, a - Math.PI / 2))); } } },
  // The direction lever: a leaning stem with a flat grip across.
  slide: { m: at(SLIDE.x, SHELF, SLIDE.z), build: (to, m) => { const on = (x: number, y: number, z: number, rx = 0) => m.clone().multiply(at(x, y, z, rx)); to.add(new RoundedBoxGeometry(0.0095, 0.066, 0.015, 2, 0.003), BLACK, on(0, 0.024, -0.004, -0.16)).add(new RoundedBoxGeometry(0.036, 0.011, 0.02, 2, 0.004), '#1c1e1f', on(0, 0.056, -0.012, -0.3)); } },
  aim: { m: spotted(), build: (to, m) => void to.add(lathe([[0.0125, 0], [0.012, 0.006], [0.0085, 0.009], [0.0085, 0.013], [0.0135, 0.016], [0.0138, 0.021], [0.011, 0.0235], [0, 0.024]], 22), '#26282a', m) },
  trayLamp: { m: new THREE.Matrix4(), build: (to) => void to.add(new THREE.BoxGeometry(0.21, 0.006, 0.05), '#f4f6f4', at(0.62, 2.725, -0.35, 0, 0.3)) },
  // The footboard, which can be raised, with its ribs of rubber, and the three pedals on it.
  board: { m: BOARD, build: (to, m) => { to.add(new RoundedBoxGeometry(0.5, 0.02, 0.24, 2, 0.004), '#232527', m); for (let i = 0; i < 11; i++) to.add(new THREE.BoxGeometry(0.46, 0.003, 0.007), '#2f3234', m.clone().multiply(at(0, 0.011, -0.1 + i * 0.02))); } },
  ...Object.fromEntries(FOOT.map(({ id, x, w }) => [id, { m: BOARD.clone().multiply(at(x - 0.03, 0.014, 0.07)), build: (to: Mesher, m: THREE.Matrix4) => { to.add(new RoundedBoxGeometry(w, 0.012, 0.145, 2, 0.004), '#141617', m.clone().multiply(at(0, 0.02, -0.07))); for (let i = 0; i < 6; i++) to.add(new THREE.BoxGeometry(w - 0.012, 0.002, 0.008), '#3a3d3f', m.clone().multiply(at(0, 0.027, -0.128 + i * 0.022))); } }])),
};
/** Where the little stick for the mirrors stands: this file must know before desk.ts has made its panels. */
function spotted(): THREE.Matrix4 { return LEFT.m.clone().multiply(at((AIMED[0] + 5) / 1000 - LEFT.w / 2, LEFT.h / 2 - (AIMED[1] + 26) / 1000, 0.001)); }
