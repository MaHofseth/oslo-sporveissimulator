/**
 * The shapes round the driver of the SL79, measured in the same photograph as the desk (desk.ts), in the frame of the cab: x to the
 * right, y up, z towards the back, with the driver's eye at (0, 2.2, 0). `body` is what is seen from outside too: the box of the
 * desk, the ledge under the windscreen and the front above it. `furnish` is the finer things, and `shapes` those that move.
 */
import * as THREE from 'three';
import type { Pieces } from '../../breath';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { at, type Mesher } from '../mesh';
import { spot, type DeskPlan } from '../old/desk';
import { within } from '../old/shell';
import { mirror } from './mirror';
import { FLOOR } from './plan';
import { SEAT } from './seat';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const BLACK = '#1c1f21', SATIN = '#2a2f32', DEEP = '#0c0d0e', GREY = '#c3ced6', EDGE = '#98a3aa', STEEL = '#a9adac', CHROME = '#c2c6c7', LIGHT = '#c9cac3', RED = '#b8261e', RUBBER = '#a39f90', PRIMER = '#8f9a5c';
/** The top of the block with the controller; where its dome, the direction lever and the brake by the right knee are. */
export const TOP = 1.525, BULB = { x: -0.37, z: -0.48 } as const, SELECTOR = { x: -0.42, z: -0.655 } as const, BRAKE = { x: 0.345, y: 1.33, z: -0.44 } as const;
/** The end of the console behind the driver's elbow, by the drawing in the manual: its middle and length, where the lamps for low sand and the extra heater are on it, the slot for a bottle, and the holder for the folder with the fault reports. The photograph shows only what sticks up out of the last. */
export const REAR = { z: 0.285, long: 0.27, sand: [-0.487, 0.188], heat: [-0.447, 0.246], bottle: 0.309, folder: 0.378 } as const;
/** The padded rail along the desk's front edge, for the right hand: in the millimetres of the panel, as in desk.ts. */
export const BAR = { from: -92, to: 196, y: 167 } as const;
/** The pedals, from the left: how far to the side and ahead, and how wide. */
export const FOOT: readonly { id: string; action: string; label: string; hold?: true; x: number; z: number; w: number }[] = [
  { id: 'pedalSand', action: 'sand', label: 'Pedal, sand og skinnebrems: sand on the rails (Z)', x: -0.22, z: -0.72, w: 0.09 },
  { id: 'pedalBell', action: 'KeyB', label: 'Pedal, varselklokke: the bell (B)', x: 0.1, z: -0.66, w: 0.085 },
];
/** Width, height, depth, colour and middle: the grey cupboards under the console, and the box beside the desk where the ticket machine stood. */
export const STANDS: DeskPlan['stands'] = [
  [0.22, TOP - 0.035 - FLOOR - 0.05, 0.33, GREY, -0.425, (TOP - 0.035 + FLOOR + 0.05) / 2, -0.55], [0.2, TOP - 0.03 - FLOOR, 0.56, EDGE, -0.45, (TOP - 0.03 + FLOOR) / 2, -0.11], [0.2, 0.05, 0.33, DEEP, -0.435, FLOOR + 0.025, -0.55],
  [0.22, 0.036, 0.315, SATIN, -0.42, TOP - 0.0185, -0.5425], [0.22, 0.03, 0.52, SATIN, -0.42, TOP - 0.0195, -0.11],
  [0.2, TOP - 0.03 - FLOOR, REAR.long - 0.02, EDGE, -0.45, (TOP - 0.03 + FLOOR) / 2, REAR.z], [0.22, 0.03, REAR.long, SATIN, -0.42, TOP - 0.0195, REAR.z],
  [0.15, 1.42 - FLOOR, 0.34, SATIN, 0.525, (1.42 + FLOOR) / 2, -0.55],
];
const block = (to: Mesher, w: number, h: number, d: number, hex: string, m: THREE.Matrix4, r = 0.006, n = 1) => to.add(new RoundedBoxGeometry(w, h, d, n, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), hex, m);

export function body(to: Mesher, p: DeskPlan): void {
  const { main } = p.faces, on = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => main.m.clone().multiply(at(x, y, z, rx, ry, rz)), w = main.w, h = main.h;
  // The ledge from the glass to the back of the desk, the wall behind the driver's feet, and the floor out to it.
  const n = 16, half = p.nose.reach[4] ?? 0.9, round = Array.from({ length: n + 1 }, (_, i) => -half + (2 * half * i) / n), edge = round.map((s) => within(p, s, p.ledge, 0.03)), KNEE = -0.9;
  to.sheet([edge, edge.map((v) => V(v.x * 0.95, p.ledge, -0.74))], BLACK);
  to.sheet([p.ledge, 1.2, FLOOR].map((y) => edge.map((v) => V(v.x * 0.92, y, Math.max(KNEE, v.z + 0.03)))), EDGE);
  to.box(0.98, 0.03, 0.34, p.colours.floor, 0.02, FLOOR - 0.015, -0.76);
  // The box round the panel: a raised rim along the back and both sides, that the panel lies sunk in, and its back and flanks down to the ledge.
  const RIM = 0.035, T = 0.012;
  block(to, w + 2 * T, T, RIM + 0.05, SATIN, on(0, h / 2 + T / 2 + 0.002, RIM / 2 - 0.025), 0.004, 2);
  for (const s of [-1, 1]) block(to, T, h + 0.03, RIM + 0.05, SATIN, on(s * (w / 2 + T / 2 + 0.002), -0.01, RIM / 2 - 0.025), 0.004, 2);
  block(to, w + 0.02, 0.014, 0.05, SATIN, on(0, -h / 2 - 0.009, -0.025), 0.004);
  for (const s of [-1, 1]) to.add(new THREE.BoxGeometry(0.008, h * 0.9, 0.16), SATIN, on(s * (w / 2 + 0.004), 0.012, -0.12));
  to.add(new THREE.BoxGeometry(w, 0.008, 0.17), SATIN, on(0, h / 2 + 0.004, -0.11)).add(new THREE.BoxGeometry(w, 0.05, 0.01), BLACK, on(0, -h / 2 + 0.02, -0.075));
  // To the right it goes on as a lower black top, out to the front door.
  to.add(new THREE.BoxGeometry(0.2, 0.012, 0.28), SATIN, at(0.455, 1.56, -0.73, 0.35)).add(new THREE.BoxGeometry(0.2, 0.14, 0.012), SATIN, at(0.455, 1.45, -0.6));
  // The light front over the windscreen, down to the glass.
  const top = p.panes[0].y[1], ss = Array.from({ length: 13 }, (_, i) => -0.86 + (1.72 * i) / 12);
  to.sheet([ss.map((s) => within(p, s, p.ceiling + 0.04, 0.09)), ss.map((s) => within(p, s, top + 0.004, 0.05))], LIGHT);
}

/** The front above the windscreen, in a frame of its own: its middle, and how it leans. */
export const FRONT = at(0.12, 2.915, -0.72, 0.295);

export const shapes: NonNullable<DeskPlan['shapes']> = {
  /** Steel, thin, with the ball on top. */
  lever: { build: (to, m) => { to.add(new THREE.CylinderGeometry(0.0065, 0.0065, 0.09, 12), STEEL, m.clone().multiply(at(0, 0.05, 0))).add(new THREE.SphereGeometry(0.0245, 20, 14), '#0b0c0d', m.clone().multiply(at(0, 0.105, 0))); } },
  stopButton: { build: (to, m) => { block(to, 0.03, 0.03, 0.012, BLACK, m.clone().multiply(at(0, 0, 0.004)), 0.003); block(to, 0.023, 0.023, 0.014, RED, m.clone().multiply(at(0, 0, 0.013)), 0.003); } },
  roofFan: { build: (to, m) => { to.add(new THREE.CylinderGeometry(0.018, 0.019, 0.03, 24), BLACK, m.clone().multiply(at(0, 0, 0.015, Math.PI / 2))).add(new THREE.CylinderGeometry(0.0155, 0.018, 0.003, 24), '#4d5f6b', m.clone().multiply(at(0, 0, 0.0315, Math.PI / 2))).add(new THREE.BoxGeometry(0.0016, 0.013, 0.001), '#dfe5e6', m.clone().multiply(at(0, 0.007, 0.0334))); } },
  /** The light switch: a round black knob with a flat handle out to one side; and the bigger one of the wipers, with a thick grip across it. */
  lights: { build: (to, m) => { const a = (x: number, y: number, z: number, rx = 0) => m.clone().multiply(at(x, y, z, rx)); to.add(new THREE.CylinderGeometry(0.0165, 0.018, 0.014, 24), BLACK, a(0, 0, 0.012, Math.PI / 2)); block(to, 0.0115, 0.056, 0.009, '#26292b', a(0, 0.018, 0.0225), 0.002); to.add(new THREE.BoxGeometry(0.0022, 0.011, 0.001), '#e9eded', a(0, -0.002, 0.0275)); } },
  wiper: { build: (to, m) => { const a = (x: number, y: number, z: number, rx = 0) => m.clone().multiply(at(x, y, z, rx)); to.add(new THREE.CylinderGeometry(0.019, 0.0215, 0.022, 24), BLACK, a(0, 0, 0.016, Math.PI / 2)); block(to, 0.021, 0.062, 0.02, '#141617', a(0, 0.007, 0.034), 0.007, 2); to.add(new THREE.BoxGeometry(0.0028, 0.015, 0.001), '#f2f4f4', a(0, 0.029, 0.0445)); } },
  /** The motor selector: a round black knob, and across it a bar with a point that shows where it stands. */
  motors: { build: (to, m) => { const a = (x: number, y: number, z: number, rx = 0, rz = 0) => m.clone().multiply(at(x, y, z, rx, 0, rz)); to.add(new THREE.CylinderGeometry(0.0125, 0.014, 0.012, 24), BLACK, a(0, 0, 0.006, Math.PI / 2)); block(to, 0.0055, 0.024, 0.012, '#3a4044', a(0, -0.002, 0.016), 0.0015); block(to, 0.0039, 0.0039, 0.012, '#3a4044', a(0, 0.0098, 0.016, 0, Math.PI / 4), 0.0005); to.add(new THREE.BoxGeometry(0.0016, 0.008, 0.001), '#e9eded', a(0, 0.006, 0.0225)); } },
  /** The grey door handle: a boot in rings, and a round grip that leans a little to the left. */
  doors: { build: (to, m) => {
    to.add(new THREE.LatheGeometry([[0.0205, 0], [0.0205, 0.018], [0.0175, 0.02], [0.0195, 0.028], [0.0165, 0.031], [0.0182, 0.039], [0.015, 0.042], [0.0165, 0.05], [0.0115, 0.054], [0.009, 0.06]].map(([x, y]) => new THREE.Vector2(x, y)), 20).rotateX(Math.PI / 2), RUBBER, m);
    to.add(new THREE.CapsuleGeometry(0.0092, 0.036, 5, 12), RUBBER, m.clone().multiply(at(0, 0, 0.078, Math.PI / 2)));
  } },
  ...Object.fromEntries(FOOT.map(({ id, x, z, w }) => [id, { m: at(x, FLOOR + 0.05, z + 0.05, 0.42), build: (to: Mesher, m: THREE.Matrix4) => { block(to, w, 0.014, 0.13, id === 'pedalBell' ? BLACK : RED, m.clone().multiply(at(0, 0, -0.05)), 0.004); for (let i = 0; i < 4; i++) to.add(new THREE.BoxGeometry(w * 0.86, 0.004, 0.012), DEEP, m.clone().multiply(at(0, 0.008, -0.095 + i * 0.03))); } }])),
};

export function* furnish(to: Mesher, p: DeskPlan): Pieces<void> {
  const { main } = p.faces, cyl = (r: number, h: number, hex: string, m: THREE.Matrix4, n = 14, r2 = r) => to.add(new THREE.CylinderGeometry(r, r2, h, n), hex, m), on = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => main.m.clone().multiply(at(x, y, z, rx, ry, rz)), mm = (x: number, y: number, z: number, rx = 0) => on((x + 443) / 1000 - main.w / 2, main.h / 2 - (y + 35) / 1000, z, rx);
  // Every button stands in a black frame of its own.
  for (const [i, k] of p.items.entries()) { if (i % 8 === 7) yield; if (k.face === 'main' && k.kind !== 'switch') block(to, k.w! + 0.0105, k.h! + 0.0105, 0.0065, '#101214', spot(main, k.u, k.v, 0.0027), 0.0025); }
  yield;
  // The metal plates of the two big switches stand on black frames, the right one well out.
  block(to, 0.055, 0.055, 0.006, BLACK, mm(101, 74.5, 0.001), 0.002); block(to, 0.067, 0.067, 0.006, BLACK, mm(165, 76.7, 0.001), 0.002);
  block(to, 0.05, 0.05, 0.0024, '#b9c0c2', mm(101, 74.5, 0.0045), 0.001); block(to, 0.058, 0.058, 0.0024, '#a39f93', mm(165, 76.7, 0.0045), 0.001);
  for (const [x, y] of [[-49, 103], [-436, 60], [193, 126]]) { cyl(0.0042, 0.002, STEEL, mm(x, y, 0.001, Math.PI / 2), 12); cyl(0.0018, 0.0024, DEEP, mm(x, y, 0.0012, Math.PI / 2), 6); }
  // The rail for the right hand, on two feet, with the dead man's button in its end.
  const [a, b] = [BAR.from, BAR.to].map((x) => V().setFromMatrixPosition(mm(x, BAR.y, 0.012))), long = a.distanceTo(b);
  to.add(new THREE.CapsuleGeometry(0.0185, long, 6, 16).rotateZ(Math.PI / 2), '#1b1e20', mm((BAR.from + BAR.to) / 2, BAR.y, 0.012));
  cyl(0.0195, 0.012, CHROME, mm(BAR.from, BAR.y, 0.012).multiply(at(0, 0, 0, 0, 0, Math.PI / 2)), 20); to.add(new THREE.SphereGeometry(0.0165, 16, 10), LIGHT, mm(BAR.from - 9, BAR.y, 0.012));
  for (const x of [-60, 170]) block(to, 0.02, 0.04, 0.016, BLACK, mm(x, 150, -0.002), 0.004);
  // Paint worn down to the primer at the right corner.
  to.add(new THREE.BoxGeometry(0.0015, 0.05, 0.004), PRIMER, on(main.w / 2 + 0.0145, -0.06, 0.036)).add(new THREE.BoxGeometry(0.05, 0.004, 0.003), PRIMER, on(main.w / 2 - 0.03, -main.h / 2 - 0.0165, -0.004));

  yield;
  // The controller's dome, the plate of its lock with the key across, the direction lever with F ahead, and the front edge of the block.
  to.add(new THREE.LatheGeometry(Array.from({ length: 13 }, (_, i) => { const t = i / 6 - 1; return new THREE.Vector2(0.0145 * (1 - t * t), 0.031 * t); }), 20).rotateX(Math.PI / 2), CHROME, at(BULB.x, TOP, BULB.z));
  cyl(0.016, 0.004, STEEL, at(-0.35, TOP + 0.002, -0.625), 18); block(to, 0.03, 0.012, 0.003, STEEL, at(-0.35, TOP + 0.012, -0.625), 0.001);
  { const { x, z } = SELECTOR; cyl(0.021, 0.03, BLACK, at(x, TOP + 0.015, z), 20); cyl(0.013, 0.008, STEEL, at(x, TOP + 0.034, z), 16); to.rod([x, TOP + 0.036, z], [x + 0.012, TOP + 0.052, z - 0.028], 0.0052, CHROME, 8).rod([x + 0.012, TOP + 0.052, z - 0.028], [x + 0.03, TOP + 0.082, z - 0.062], 0.0068, CHROME, 8); }
  to.box(0.003, 0.004, 0.31, '#8d9396', -0.309, TOP - 0.001, -0.5425);
  yield;
  // The cupboard under it: two doors, and a round lock in each upper corner.
  for (const z of [-0.39, -0.62]) to.box(0.003, 0.5, 0.004, '#30373b', -0.3135, 1.2, z);
  for (const z of [-0.44, -0.58]) { cyl(0.0125, 0.008, CHROME, at(-0.312, 1.44, z, 0, 0, Math.PI / 2), 16); cyl(0.0075, 0.011, DEEP, at(-0.311, 1.44, z, 0, 0, Math.PI / 2), 12); }
  block(to, 0.056, 0.03, 0.056, BLACK, at(-0.478, TOP + 0.004, -0.613), 0.002);
  // On the console: small steel knobs in a row, one with a red toggle.
  for (const [i, z] of [-0.064, -0.102, -0.136, -0.179].entries()) { cyl(0.0085, 0.012, STEEL, at(-0.507, TOP + 0.003, z), 12, 0.0095); if (i === 1) cyl(0.0035, 0.02, RED, at(-0.507, TOP + 0.017, z), 8); }
  yield;
  // At its end a strip of metal, the frames of the two panels, the well for a bottle, and the holder for the folder with the fault reports, with that in it.
  to.box(0.22, 0.003, 0.008, '#8d9396', -0.42, TOP - 0.003, 0.151);
  const frame = (x: number, z: number, w: number, d: number) => { for (const s of [-1, 1]) to.box(w + 0.004, 0.005, 0.003, '#3a4146', x, TOP - 0.002, z + (s * d) / 2).box(0.003, 0.005, d, '#3a4146', x + (s * w) / 2, TOP - 0.002, z); };
  frame(REAR.sand[0], REAR.sand[1], 0.05, 0.056); frame(REAR.heat[0], REAR.heat[1], 0.116, 0.046);
  to.add(new THREE.TorusGeometry(0.036, 0.0035, 8, 28), '#3a4146', at(-0.41, TOP - 0.002, REAR.bottle, Math.PI / 2));
  { const z = REAR.folder, w = 0.215, h = 0.12, y = TOP - 0.004 + h / 2; for (const s of [-1, 1]) block(to, w, h, 0.003, SATIN, at(-0.42, y, z + s * 0.03), 0.001).box(0.003, h, 0.06, SATIN, -0.42 + s * (w / 2 - 0.0015), y, z);
    const lean = at(-0.418, y + 0.055, z + 0.004, 0.06), on = (x: number, py: number, pz: number) => lean.clone().multiply(at(x, py, pz)); // a ring binder
    block(to, 0.19, 0.24, 0.0035, '#27466e', on(0, 0, -0.018), 0.001); block(to, 0.19, 0.24, 0.0035, '#27466e', on(0, 0, 0.018), 0.001); to.add(new THREE.BoxGeometry(0.0035, 0.24, 0.036), '#27466e', on(-0.094, 0, 0)).add(new THREE.BoxGeometry(0.17, 0.225, 0.02), '#dcdcd6', on(0.004, 0, 0)); to.add(new THREE.PlaneGeometry(0.11, 0.045), '#e4e4de', on(0.01, 0.07, -0.0201).multiply(at(0, 0, 0, 0, Math.PI))); }
  yield;
  // Black wall up to the side window, with a sheet of instructions on it.
  const wall = (y: number, z: number, out: number) => { const d = z + p.eye[1], v = p.nose.skin(-p.nose.round(d), y, -out); return at(v.x - p.eye[0], y, v.z - p.eye[1], 0, Math.PI / 2 - 0.139); };
  to.add(new THREE.PlaneGeometry(0.76, 0.2), SATIN, wall(1.63, -0.2, 0.072)); block(to, 0.8, 0.02, 0.03, BLACK, wall(1.745, -0.2, 0.066), 0.004);
  to.add(new THREE.PlaneGeometry(0.105, 0.15), '#b4b6b4', wall(1.645, -0.33, 0.075)); for (let i = 0; i < 9; i++) to.add(new THREE.PlaneGeometry(i === 2 ? 0.07 : 0.075 - (i % 3) * 0.014, i === 2 ? 0.018 : 0.0022), i === 2 ? '#5a6468' : '#a9afb1', wall(1.705 - i * 0.013, -0.33 - (i % 3) * 0.004, 0.0765));
  // The bar down the middle of the side window, where its two panes meet.
  { const lo = wall(1.75, -0.2, 0.035), hi = wall(2.84, -0.2, 0.035), q = V().setFromMatrixPosition(lo), r = V().setFromMatrixPosition(hi); to.rod(q.toArray(), r.toArray(), 0.015, '#2b3236', 6); }

  yield;
  // The armrest: a pad on a black arm, with a wheel to set its height and a hinge plate by the block.
  block(to, 0.085, 0.04, 0.35, '#17191b', at(-0.262, TOP - 0.005, -0.115), 0.018, 3); block(to, 0.05, 0.055, 0.33, '#241f1f', at(-0.272, TOP - 0.055, -0.13), 0.004);
  block(to, 0.03, 0.15, 0.07, BLACK, at(-0.285, TOP - 0.1, -0.33), 0.004); cyl(0.012, 0.004, STEEL, at(-0.246, TOP - 0.06, -0.27, 0, 0, Math.PI / 2), 16); cyl(0.016, 0.01, BLACK, at(-0.272, TOP - 0.115, -0.1), 14); to.rod([-0.272, TOP - 0.11, -0.1], [-0.272, TOP - 0.08, -0.1], 0.004, STEEL, 6);
  // On the seat's side the rail it slides on with the bolt it is hinged by, a bent lever to set it, and the box with the knob for its heat between a blue and a red mark.
  { const z = SEAT.front + 0.17, out = 0.309, side = (y: number, dz: number, x = out) => at(x, y, z + dz, 0, Math.PI / 2);
    block(to, 0.03, 0.05, 0.3, BLACK, at(0.284, 1.372, z + 0.2), 0.008); cyl(0.022, 0.012, SATIN, at(0.302, 1.372, z + 0.09, 0, 0, Math.PI / 2), 18); cyl(0.013, 0.02, STEEL, at(0.304, 1.372, z + 0.09, 0, 0, Math.PI / 2), 6);
    to.tube([V(0.285, 1.325, z + 0.05), V(0.292, 1.318, z - 0.06), V(0.29, 1.33, z - 0.13), V(0.275, 1.358, z - 0.175)], 0.005, BLACK, 7);
    block(to, 0.04, 0.074, 0.085, BLACK, at(0.288, 1.372, z), 0.006, 2); cyl(0.0165, 0.02, '#33383b', at(out + 0.008, 1.374, z, 0, 0, Math.PI / 2), 20); to.box(0.002, 0.013, 0.002, '#e3e5e4', out + 0.0185, 1.38, z);
    for (const [from, far, hex] of [[0.24, 0.8, '#2f8fd6'], [0, 0.22, '#c92a20']] as const) to.add(new THREE.RingGeometry(0.0205, 0.0245, 14, 1, Math.PI * from, Math.PI * far), hex, side(1.374, 0));
    for (const [dz, hex] of [[0.029, '#2f8fd6'], [-0.029, '#c92a20']] as const) to.add(new THREE.PlaneGeometry(0.011, 0.011), hex, side(1.348, dz)); }
  yield;
  // Under the desk: its two feet, the heated plate for the feet with its pattern, a slanted tread plate, and the pipe to the right.
  for (const x of [-0.27, 0.31]) block(to, 0.03, 0.66, 0.16, '#808a91', at(x, FLOOR + 0.32, -0.83), 0.004);
  block(to, 0.17, 0.008, 0.18, '#3d4142', at(-0.075, FLOOR + 0.005, -0.7), 0.002); for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) to.add(new THREE.BoxGeometry(0.018, 0.002, 0.004), '#6c7273', at(-0.143 + i * 0.034, FLOOR + 0.01, -0.775 + j * 0.03, 0, (i + j) % 2 ? 0.7 : -0.7));
  { const m = at(0.17, 1.17, -0.8, 0.95); to.add(new THREE.BoxGeometry(0.24, 0.004, 0.24), '#8d9292', m); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) to.add(new THREE.BoxGeometry(0.024, 0.003, 0.005), '#b4b8b8', m.clone().multiply(at(-0.1 + i * 0.04, 0.003, -0.1 + j * 0.04, 0, (i + j) % 2 ? Math.PI / 2 : 0))); }
  cyl(0.026, 0.07, '#8f9698', at(0.0, FLOOR + 0.035, -0.86), 16); to.tube([V(0, FLOOR + 0.02, -0.86), V(0, FLOOR + 0.09, -0.86), V(0.02, FLOOR + 0.12, -0.875), V(0.1, FLOOR + 0.17, -0.89)], 0.011, '#a8613a', 8);
  // The safety brake by the right knee: a red ball on a steel arm.
  to.rod([BRAKE.x, BRAKE.y - 0.02, -0.6], [BRAKE.x, BRAKE.y, BRAKE.z - 0.01], 0.007, STEEL, 8).add(new THREE.SphereGeometry(0.019, 14, 10), RED, at(BRAKE.x, BRAKE.y, BRAKE.z));
  // The box to the right: bolts along its edge.
  for (const z of [-0.67, -0.43]) cyl(0.008, 0.005, CHROME, at(0.47, 1.423, z), 6);
  yield;
  // On the pillar to the left: the radio over the little screen, the empty cradle, and a microphone on a long bent stalk.
  const post = p.added!.m, near = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => post.clone().multiply(at(x, y, z, rx, ry, rz));
  block(to, 0.022, 0.118, 0.036, '#2f3437', near(0.1, 0, -0.022), 0.004);
  block(to, 0.182, 0.06, 0.045, SATIN, near(0.002, 0.095, -0.015), 0.01, 2); to.add(new THREE.BoxGeometry(0.052, 0.04, 0.002), '#c5b7d0', near(-0.032, 0.095, 0.0085)); cyl(0.007, 0.012, BLACK, near(-0.078, 0.11, 0.01, Math.PI / 2), 12); cyl(0.004, 0.004, RED, near(-0.078, 0.092, 0.009, Math.PI / 2), 8);
  cyl(0.0085, 0.004, '#3d4245', near(0.018, 0.095, 0.009, Math.PI / 2), 14); for (let i = 0; i < 12; i++) block(to, 0.0085, 0.0065, 0.004, '#4d5357', near(0.043 + (i % 3) * 0.0125, 0.114 - Math.floor(i / 3) * 0.0122, 0.0085), 0.0015);
  yield;
  // A black pillar between the windscreen and the side window, which all this hangs on, with a strip of metal down it.
  const pillar = (s: number, y: number, inset: number) => within(p, s, y, inset), s0 = -p.nose.round(0.42), s1 = -0.905, rows = [1.5, 1.9, 2.4, 2.86];
  to.sheet(rows.map((y) => [0, 0.5, 1].map((t) => pillar(s0 + (s1 - s0) * t, y, 0.06))), SATIN);
  { const q = pillar(-1.0, 1.52, 0.07), r = pillar(-1.0, 2.84, 0.07); to.rod(q.toArray(), r.toArray(), 0.006, '#7a8286', 6); }
  { const foot = pillar(-1.05, 1.75, 0.07); to.rod(foot.toArray(), V().setFromMatrixPosition(near(0.02, 0.04, -0.045)).toArray(), 0.012, BLACK, 8); }
  block(to, 0.062, 0.12, 0.03, '#1f2325', at(-0.43, 2.02, -0.66, 0, 0.8), 0.012, 2); block(to, 0.05, 0.07, 0.03, '#25292b', at(-0.425, 2.12, -0.665, 0, 0.8), 0.012, 2);
  cyl(0.026, 0.014, BLACK, at(-0.385, 1.9, -0.72, 0.6), 18); to.tube([V(-0.385, 1.9, -0.72), V(-0.395, 1.97, -0.69), V(-0.42, 2.15, -0.68), V(-0.46, 2.5, -0.68), V(-0.48, 2.84, -0.68)], 0.0055, BLACK, 6);
  to.tube([V(-0.325, 1.66, -0.765), V(-0.325, 1.95, -0.77), V(-0.31, 2.02, -0.77), V(-0.255, 2.085, -0.765)], 0.0065, '#2a2e30', 8); block(to, 0.024, 0.024, 0.04, BLACK, at(-0.245, 2.095, -0.762, 0.5, -0.7), 0.006);
  to.tube([V(-0.4, 1.7, -0.6), V(-0.34, 1.66, -0.66), V(-0.31, 1.78, -0.74), V(-0.33, 2.0, -0.76)], 0.003, '#4d5356', 5);
  yield; mirror(to); yield;
  // The front above the windscreen: the round fan, three screws and the metal strip along its foot.
  { const m = FRONT; to.add(new THREE.TorusGeometry(0.062, 0.006, 6, 28), BLACK, m.clone().multiply(at(-0.235, 0, 0.022))); cyl(0.06, 0.03, SATIN, m.clone().multiply(at(-0.235, 0, 0.005, Math.PI / 2)), 24); for (let i = 1; i < 5; i++) to.add(new THREE.TorusGeometry(0.012 * i, 0.0013, 4, 20), '#3a3f42', m.clone().multiply(at(-0.235, 0, 0.022))); cyl(0.014, 0.008, BLACK, m.clone().multiply(at(-0.235, 0, 0.022, Math.PI / 2)), 14);
    for (const x of [-0.065, 0.06, 0.188]) cyl(0.004, 0.003, STEEL, m.clone().multiply(at(x, -0.062, 0.002, Math.PI / 2)), 8); }
}
