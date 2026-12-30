/**
 * Geometry of the MX3000. Sizes are in plan.ts and the shape of the ends in nose.ts; colours, windows, lamps and what is on the
 * roof and under the floor are judged from photographs. The rear car is the front one turned round, as on the real train, and
 * each car is one mesh for each of the SL18's materials, so the whole unit costs about as much to draw as two trams.
 *
 * Two coats of paint: Ruter's, silver grey with a darker band for the windows and doors, a dark lower stripe and a white cap
 * round a charcoal front; and the first one, white with a dark grey band, grey doors, a black front and a yellow coupler.
 * No pantograph: it takes its power from a third rail, through the shoes on its bogies.
 */
import * as THREE from 'three';
import { atOnce, type Pieces } from '../../breath';
import type { Built, Model } from '../kinds';
import type { Lamps } from '../lights';
import { Mesher, at } from '../mesh';
import { hang } from '../display';
import { SIGN } from '../signs';
import { bellows, decal, dot, face, fillets, finish, saloonOf, leaf, model, parts, plaque, spun, stay, stick, wall, wheel, widthAt, WIDE, type Inside as Room, type Parts, type Skin } from '../old/body';
import { inCab } from '../old/shell';
import { Finish, finished } from '../finish';
import { sl18 } from '../sl18';
import { cabShell } from './cab';
import { DESK } from './desk';
import { BAND, BESIDE, CAB_WALL, CAP, CENTRE, CHIN, DISPLAY, DOOR, HEAD, LAMP, MARKER, MASK, NOSE, PANE, ROOF, ROWS, SCREEN, SIDE, SILL, SKIRT, STRIP, WEDGE, slant } from './nose';
import { SUN } from './layout';
import { C as IN, collar, grain, LAMPS as LIGHTS, round, saloon, WALL } from './room';
import { AXLE, BOGIES, CAB, CEILING, DOORS, FLOOR, HALF, LENGTH, LENGTH6, MX3000, MX6, PUSH, SECTIONS } from './plan';

const C = {
  glass: '#0f1316', rubber: '#121415', doorIn: '#d8cba9', lamp: '#e9ecec', lens: '#fbf7e6', under: '#2a2d30', dark: '#1d2022', gear: '#3b4044', shoe: '#6f6a5c', push: '#e08a4c', pushEdge: '#b9632b', pushRing: '#e9e4da',
};
const RUTER = {
  body: '#aaafb2', roof: '#909598', band: '#5d6368', door: '#686e73', skirt: '#4b5054', cap: '#e4e6e5', mask: '#474d53', outline: '#1d2023', housing: '#d2d6d8',
  strip: '#e6eaec', coupler: '#2b2e31', frame: '#6b7074', box: '#8b9194', fold: '#999ea1', groove: '#7a7f83',
};
type Coat = typeof RUTER;
finished(Finish.Metal, RUTER.body, RUTER.roof); finished(Finish.Paint, C.glass, RUTER.mask);
/** How far out the skirt may be, so far from the end of a car. */
export const narrow = (e: number): number => 1.31 - Math.max(0, 2.05 - e) * 0.29;
const inside = (v: number, [a, b]: readonly [number, number], by = 0) => v > a - by && v < b + by;
/** The sides by height: the skirt, the body, the band of windows and the roof. */
const outside = (K: Coat, y: number): string => (y < SKIRT ? K.skirt : y > ROOF ? K.roof : inside(y, BAND) ? K.band : K.body);

/** A patch lying on an end, from `s0` to `s1` round it and between two heights that change with s. */
function patch(to: Mesher, on: THREE.Matrix4, [s0, s1]: readonly [number, number], low: (a: number) => number, high: (a: number) => number, hex: string, out: number): void {
  const ss = Array.from({ length: 5 }, (_, i) => s0 + ((s1 - s0) * i) / 4);
  to.sheet([low, high].map((f) => ss.map((s) => NOSE.skin(s, f(Math.abs(s)), out).applyMatrix4(on))), hex);
}
/** The wedges either side, or their slanted top edge only. */
const wedges = (to: Mesher, on: THREE.Matrix4, hex: string, out: number, edge = false): void => {
  for (const e of [-1, 1]) patch(to, on, e < 0 ? [-MASK.s, -WEDGE.s] : [WEDGE.s, MASK.s], edge ? (a) => slant(a) - 0.045 : () => MASK.y[0], edge ? (a) => slant(a) + 0.004 : slant, hex, out);
};

function end(p: Parts, on: THREE.Matrix4, K: Coat): void {
  const last = NOSE.reach.at(-1)!, corner = (y: number) => MASK.s - Math.max(0, y - 3.3) * 1.6; // the mask is rounded off at its top corners
  const seams = [NOSE.round(0.82), NOSE.round(1.74)]; // the cab door
  const colour = (s: number, y: number): Skin => {
    const a = Math.abs(s);
    if (a < CENTRE.s && inside(y, CENTRE.y)) return 'glass';
    if (inside(a, SCREEN.s) && inside(y, SCREEN.y)) return 'glass';
    if (inside(a, DOOR.s) && inside(y, DOOR.y)) return K.outline;
    if (a < DISPLAY.s && inside(y, DISPLAY.y)) return 'glass';
    if (a < STRIP.s && inside(y, STRIP.y)) return C.glass;
    if (a < corner(y) && inside(y, MASK.y)) return K.mask;
    if (a > CAP) {
      if (inside(a, BESIDE.s) && inside(y, BESIDE.y)) return 'glass';
      if (seams.some((v) => Math.abs(a - v) < 0.012) && inside(y, [SILL - 0.06, HEAD])) return C.rubber;
      return y < CHIN && a < seams[1] ? C.under : outside(K, y);
    }
    return y < CHIN ? C.under : K.cap;
  };
  const half = [0, 0.25, CENTRE.s, ...DOOR.s, ...SCREEN.s, MASK.s, ...NOSE.reach.slice(3), CAP, ...BESIDE.s, ...seams.flatMap((v) => [v - 0.012, v + 0.012])].filter((s) => s <= last);
  face(p, NOSE, on, [...half, ...half.map((s) => -s)], colour, undefined, CHIN + 0.005);
  // The display across the top, the number low on the door, and the wedges with the headlamps.
  hang(p, NOSE.skin, on, DISPLAY);
  decal(p.signs, NOSE, on, [0.15, 0.48], [1.22, 1.342], SIGN.fleet, 0.006);
  wedges(p.paint, on, K.housing, 0.004); wedges(p.paint, on, K.strip, 0.007, true);
  for (const e of [-1, 1]) {
    dot(p.paint, NOSE, on, e * LAMP.s, LAMP.y, LAMP.r + 0.012, C.rubber, 0.008); dot(p.lit, NOSE, on, e * LAMP.s, LAMP.y, LAMP.r - 0.008, C.lens, 0.012);
    dot(p.paint, NOSE, on, e * MARKER.s, MARKER.y, 0.045, C.lamp, 0.008); dot(p.lit, NOSE, on, e * MARKER.s, MARKER.y, 0.033, C.lens, 0.012);
  }
  // The coupler under the chin: its shaft held in a pocket of the floor frame and stayed from above, the head with its cone and cup, and the box for the cables under it.
  const put = (w: number, h: number, d: number, hex: string, x: number, y: number, back: number) => p.paint.add(new THREE.BoxGeometry(w, h, d), hex, on.clone().multiply(at(x, y, back)));
  put(0.56, 0.3, 0.42, C.dark, 0, 0.7, 0.72); spun(p.paint, on.clone().multiply(at(0, 0.62, 0, Math.PI / 2)), [[0.075, 0.02, C.gear], [0.075, 0.52]], 10);
  put(0.3, 0.24, 0.13, K.coupler, 0, 0.62, -0.075); put(0.2, 0.17, 0.12, K.coupler, 0, 0.62, 0.04); put(0.26, 0.09, 0.16, C.gear, 0, 0.465, -0.05);
  spun(p.paint, on.clone().multiply(at(0.075, 0.63, -0.139, -Math.PI / 2)), [[0.055, 0, C.shoe], [0.03, 0.035], [0, 0.04]], 10);
  for (const s of [1, -1]) p.paint.rod(...([[s * 0.2, 0.84, 0.5], [s * 0.06, 0.68, 0.14]].map(([x, y, d]) => new THREE.Vector3(x, y, d).applyMatrix4(on).toArray()) as [[number, number, number], [number, number, number]]), 0.018, C.gear, 5);
  // Wipers at rest at the foot of the panes. The cab has its own that move.
  const v = (s: number, y: number, out: number) => NOSE.skin(s, y, out).applyMatrix4(on).toArray() as [number, number, number];
  for (const [a, b, y] of [[-0.2, 0.18, CENTRE.y[0]], [0.7, 1.02, SCREEN.y[0]], [-0.7, -1.02, SCREEN.y[0]]]) { stay(p.paint, v(a, y - 0.12, 0.03), v(b, y + 0.42, 0.03), 0.013, C.rubber); stick(p.paint, NOSE, on, a, y - 0.12, [0.05, 0.05, 0.05], C.rubber, 0.012); }
}

/** The windows of a car between its doors: two in each long stretch, one in a short one. Each as from and to, back from the nose. */
function panes(i: number): (readonly [number, number])[] {
  const { from, to } = SECTIONS[i], doors = DOORS.filter((d) => d.section === i), out: (readonly [number, number])[] = [];
  const stops = [...(i === 0 ? [] : [[from, from + 0.15]]), ...doors.map((d) => [d.d - d.leaf, d.d + d.leaf]), ...(i === 2 ? [] : [[to - 0.15, to]])];
  for (let k = 1; k < stops.length; k++) {
    const a = stops[k - 1][1] + 0.2, b = stops[k][0] - 0.2, two = b - a > 3;
    if (two) out.push([a, (a + b) / 2 - 0.05], [(a + b) / 2 + 0.05, b]); else out.push([a, b]);
  }
  return out;
}

function section(i: 0 | 1, K: Coat): Parts {
  const p = parts(), { from, to, centre } = SECTIONS[i], z = (d: number) => d - centre, doors = DOORS.filter((d) => d.section === i), glass = panes(i);
  const door = (d: number, by = 0) => doors.find((q) => Math.abs(q.d - d) < q.leaf + by);
  wall(p, {
    rows: SIDE, half: HALF, bent: CHIN + 0.005, z, from: i ? from : CAB_WALL, to, caps: i ? [from, to] : [to], collar: K.groove,
    marks: () => [...glass.flat(), ...doors.flatMap(({ d, leaf }) => [d - leaf - 0.05, d - leaf, d + leaf, d + leaf + 0.05])],
    colour: (_, d, y) => {
      const q = door(d, 0.05);
      if (q && inside(y, [SILL, HEAD])) return Math.abs(q.d - d) < q.leaf ? 'hole' : C.rubber;
      if (q && inside(y, [HEAD, ROOF])) return K.door; // the door's grey goes on up to the roof
      if (glass.some((g) => inside(d, g)) && inside(y, PANE)) return 'glass';
      return outside(K, y);
    },
    lining: () => undefined, // the saloon has walls of its own (room.ts)
  });
  // In a curve the ends of a car swing out over a platform at the height of the trams': there the skirt draws in. Not the shoes.
  const long = (to - from) / 2;
  if (!i) end(p, at(0, 0, z(0)), K);
  p.paint.bend((v) => { if (v.y > 0.19 && v.y < CHIN) v.x = Math.sign(v.x) * Math.min(Math.abs(v.x), narrow(long - Math.abs(v.z))); });
  // The floor frame, from skirt to skirt, which draws in with it, just inside.
  // Its corners lie where the skirt has its own: at the last windows, or it would stand out through it in between.
  const frame = new Mesher(), pane = long - (glass.at(-1)![0] - centre);
  for (const [a, b] of [...(i ? [[0.02 - long, 0.35 - long], [0.35 - long, pane - long]] : [[0.12 - long, 1.0 - long], [1.0 - long, 2.05 - long]]), [(i ? pane : 2.05) - long, long - pane], [long - pane, long - 0.35], [long - 0.35, long - 0.02]]) frame.box(2.51, 0.09, b - a, C.under, 0, 0.875, (a + b) / 2);
  p.paint.add(frame.bend((v) => { v.x = Math.sign(v.x) * (Math.min(Math.abs(v.x), narrow(long - Math.abs(v.z))) - 0.007); }).build(), C.under);

  // Inside: see room.ts. The floor is level through the doorways as at the metro's high platforms (steps down showed below the doors from outside).
  saloon(p, i);

  // Underneath: bogies with their shoes, and boxes of gear between them. On the roof, the covers of the air conditioning.
  for (const b of BOGIES) if (b > from && b < to) bogie(p.paint, z(b), Math.sign(centre - b), K.frame);
  for (const [k, a, b, high, half] of [[0, from + 4.75, centre - 2.35, 0.36, 1.1], [1, centre - 2.1, centre - 0.65, 0.3, 1.04], [2, centre - 0.45, centre + 1.15, 0.4, 1.12], [0, centre + 1.4, to - 4.75, 0.34, 1.08]] as const) gear(p.paint, z(a), z(b), high, half, k, K);
  for (const d of i ? [from + 2.4, to - 2.4] : [CAB_WALL + 1.6, to - 2.4]) {
    // Two fans side by side under round grilles in the lid, and a dark louvre along either side.
    plaque(p.paint, at(0, 3.72, z(d), -Math.PI / 2), 2.1, 2.6, 0.08, 0.12, K.box, 0.04, 1);
    for (const e of [-0.62, 0.62]) spun(p.paint, at(0, 3.715, z(d + e)), [[0.42, 0, K.frame], [0.38, 0.02, C.dark], [0, 0.012]], 12);
    for (const s of [1, -1]) p.paint.face(2.2, 0.05, at(s * 1.053, 3.665, z(d), 0, s * (Math.PI / 2)), undefined, C.under);
  }
  // The windows' corners are round. Panel joints run down the sides between them, and a rail for the hand stands in a recess by the cab's door.
  for (const s of [1, -1]) {
    for (const q of glass) fillets(p.paint, (d, y) => new THREE.Vector3(s * (HALF * widthAt(SIDE, y) + 0.003), y, z(d)), s > 0 ? q : [q[1], q[0]], PANE, 0.08, K.band, 2);
    for (const [a, b] of glass) if (b - a > 1.2) p.paint.face(0.014, BAND[0] - SKIRT, at(s * (HALF + 0.003), (BAND[0] + SKIRT) / 2, z((a + b) / 2), 0, s * (Math.PI / 2)), undefined, '#777d80');
    p.paint.box(0.02, 0.02, long * 2 - (i ? 0.04 : CAB_WALL + 0.02), K.roof, s * (HALF + 0.004), 3.375, i ? 0 : z((CAB_WALL + to) / 2));
  }
  // A rail for the hand beside the cab's door, in a dark recess, and the side displays by the first door of an end car.
  if (!i) for (const s of [1, -1]) { p.paint.face(0.09, 0.72, at(s * (HALF + 0.002), 1.5, z(1.86), 0, s * (Math.PI / 2)), undefined, C.dark); stay(p.paint, [s * (HALF + 0.004), 1.17, z(1.86)], [s * (HALF + 0.004), 1.83, z(1.86)], 0.013, C.lamp); }
  if (!i) for (const s of [1, -1]) p.signs.face(0.95, 0.158, at(s * (HALF * widthAt(ROWS, 3.17) + 0.012), 3.17, z(s > 0 ? 6.1 : 5.9), 0, (s * Math.PI) / 2), SIGN.side);
  return p;
}

/** A square post whose ends are out of sight. */
const post = (to: Mesher, x: number, y: number, z: number, wide: number, high: number, hex: string): void => spun(to, at(x, y, z, 0, Math.PI / 4), [[wide * Math.SQRT1_2, 0, hex], [wide * Math.SQRT1_2, high]], 4);
/** A box of gear under the floor between two places along the car: it hangs in straps from the floor frame, with a lid on either side, or cooling fins (`look` 1), or two lids and a grille (2). */
function gear(to: Mesher, a: number, b: number, high: number, half: number, look: 0 | 1 | 2, K: Coat): void {
  const long = b - a, mid = (a + b) / 2, foot = 0.77 - high;
  to.box(half * 2, high, long, C.under, 0, foot + high / 2, mid);
  for (const d of long > 2 ? [a + 0.25, mid, b - 0.25] : [a + 0.2, b - 0.2]) for (const s of [1, -1]) post(to, s * (half + 0.002), foot - 0.004, d, 0.05, high + 0.09, C.gear);
  for (const s of [1, -1]) {
    const lies = (d: number, out: number) => at(s * (half + out), foot + high / 2, d, 0, s * (Math.PI / 2));
    if (look === 1) for (let k = 0; k < 6; k++) post(to, s * (half + 0.012), foot + high * 0.1, a + 0.36 + (k * (long - 0.72)) / 5, 0.045, high * 0.8, C.gear);
    else for (const [c, d] of long > 2 ? [[a + 0.32, mid - 0.07], [mid + 0.07, b - 0.32]] : [[a + 0.27, mid - 0.03], [mid + 0.03, b - 0.27]]) {
      const grille = look === 2 && c > mid, wide = d - c;
      to.face(wide, high * 0.82, lies((c + d) / 2, 0.004), undefined, C.dark); if (!grille) to.face(wide - 0.03, high * 0.82 - 0.03, lies((c + d) / 2, 0.008), undefined, C.gear);
      if (grille) for (let k = 0; k < 5; k++) to.face(wide - 0.06, 0.02, lies((c + d) / 2, 0.008).multiply(at(0, (k - 2) * high * 0.14, 0)), undefined, K.frame);
      else for (const e of [-1, 1]) to.face(0.03, 0.05, lies((c + d) / 2 + e * (wide / 2 - 0.08), 0.012), undefined, K.box); // its latches
    }
  }
}

/**
 * A bogie: on each axle a disc brake and at its ends the axle boxes, rubber springs on those, and on them a side frame that dips
 * between the wheels; a beam across from one frame to the other carries the two air springs that the floor frame rests on. A shoe
 * for the third rail on either side, on the end of the bogie `inwards` of it, on a beam of wood from the axle box, stayed from the frame's end.
 */
function bogie(to: Mesher, z: number, inwards: number, frame: string): void {
  for (const a of [-AXLE, AXLE]) {
    stay(to, [-0.88, 0.42, z + a], [0.88, 0.42, z + a], 0.075, C.gear, 8); to.box(0.5, 0.42, 0.36, C.dark, inwards * 0.18 * Math.sign(a), 0.44, z + a);
    for (const s of [1, -1]) {
      wheel(to, s * 0.76, z + a, 0.42, '#2e3336', 18);
      to.box(0.17, 0.27, 0.3, frame, s * 0.945, 0.42, z + a);
      spun(to, at(s * 1.03, 0.42, z + a, 0, 0, -s * (Math.PI / 2)), [[0.1, 0, C.gear], [0.085, 0.035], [0, 0.036]], 8);
      post(to, s * 0.955, 0.54, z + a, 0.14, 0.12, C.dark);
    }
  }
  to.box(1.9, 0.16, 0.5, C.gear, 0, 0.56, z);
  for (const s of [1, -1]) {
    to.slab([[z - 1.36, 0.64], [z - 1.36, 0.75], [z - 0.62, 0.75], [z - 0.4, 0.62], [z + 0.4, 0.62], [z + 0.62, 0.75], [z + 1.36, 0.75], [z + 1.36, 0.64], [z + 0.68, 0.64], [z + 0.46, 0.42], [z - 0.46, 0.42], [z - 0.68, 0.64]], 0.13, frame, s * 0.965);
    spun(to, at(s * 0.95, 0.61, z), [[0.12, 0, C.dark], [0.2, 0.09], [0.18, 0.225]], 12);
    stay(to, [s * 1.045, 0.58, z - 0.3], [s * 1.045, 0.84, z - 0.52], 0.022, C.gear); // the damper beside the spring
    // The magnet brake over the rail, hung from the frame.
    to.box(0.1, 0.09, 0.98, C.dark, s * 0.77, 0.115, z).box(0.07, 0.04, 0.94, '#8b9194', s * 0.77, 0.055, z);
    for (const a of [-0.3, 0.3]) stay(to, [s * 0.79, 0.12, z + a], [s * 0.93, 0.47, z + a], 0.06, frame);
    // The shoe on its beam.
    const e = z + inwards * 1.55, tip = z + inwards * 1.95;
    to.box(0.09, 0.12, 1.05, C.shoe, s * 1.09, 0.38, e); stay(to, [s * 1.07, 0.42, tip], [s * 0.99, 0.7, z + inwards * 1.33], 0.02, frame);
    to.box(0.05, 0.15, 0.2, frame, s * 1.155, 0.34, e + inwards * 0.12); stay(to, [s * 1.16, 0.31, e + inwards * 0.12], [s * 1.27, 0.17, e + inwards * 0.12], 0.026, frame); to.box(0.3, 0.035, 0.24, '#4b4742', s * 1.3, 0.16, e + inwards * 0.12);
  }
}

const FRONT = new THREE.Matrix4(), REAR = at(0, 0, LENGTH, 0, Math.PI);
const lens = (r: number, hex: string) => (m: Mesher) => { for (const e of [-1, 1]) dot(m, NOSE, FRONT, e * LAMP.s, LAMP.y, r, hex, 0.02); };
export const LAMPS: Lamps = {
  low: [[0, lens(0.046, '#fff3cf')]], high: [[0, (m) => { lens(0.056, '#ffffff')(m); for (const e of [-1, 1]) dot(m, NOSE, FRONT, e * MARKER.s, MARKER.y, 0.036, '#ffffff', 0.02); }]],
  // At the back the slanted edges of the wedges light up red.
  brake: [[2, (m) => wedges(m, REAR, '#ff2a1c', 0.016, true)]],
  // A metro train has no indicators.
  turn: [[], []],
};
export const flash = (): THREE.Matrix4[] => [-1, 1].map((e) => NOSE.frame(e * LAMP.s, LAMP.y, 0.04));

/** The cab's shell, with less of the sun than the rest. Its colour is the SL18's trim's, which the cab light turns up. */
let shellMaterial: THREE.MeshStandardMaterial | undefined;
const cabMaterial = () => (shellMaterial ??= inCab(Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), { color: sl18().material.trim.color }), DESK, SUN));
/** For the light in its saloon. */
const LEAF = { pane: [1.76, 2.9], rim: 0.18 } as const;
export const ROOM: Room = { ceiling: CEILING, wall: WALL, lamp: (LIGHTS[0] + LIGHTS[1]) / 2, door: LEAF, grain };
/** What more there is on a leaf: inside, black rubber round its pane, with round corners, and on one of the two the round button by the middle; on the other one that of the outside. */
function within(l: ReturnType<typeof leaf>, dir: 1 | -1): ReturnType<typeof leaf> {
  const a = dir > 0 ? LEAF.rim : LEAF.rim - WIDE, b = a + WIDE - 2 * LEAF.rim, loop = (by: number, r: number) => round(a - by, b + by, LEAF.pane[0] - by, LEAF.pane[1] + by, r), x = HALF - 0.036;
  collar(l.paint, 1, [[x, loop(-0.022, 0.11)], [x, loop(0.02, 0.13)]], C.rubber); collar(l.paint, 1, [[x, loop(0.02, 0.13)], [x, loop(0.024, 0.01)]], C.doorIn);
  if (dir > 0) for (const [r, out, hex] of [[0.03, 0.012, C.rubber], [0.024, 0.018, IN.pole]] as const) l.paint.add(new THREE.CylinderGeometry(r, r, out, 14), hex, at(x - out / 2, PUSH.inside.y, PUSH.inside.v, 0, 0, Math.PI / 2));
  else { const { y, v, r } = PUSH.outside, s = widthAt(ROWS, y) * HALF + 0.004, on = (out: number) => at(s + out, y, -v, 0, Math.PI / 2); l.paint.add(new THREE.CylinderGeometry(r * 0.9, r, 0.014, 20, 1, true), C.pushEdge, at(s + 0.007, y, -v, 0, 0, -Math.PI / 2)).add(new THREE.CircleGeometry(r * 0.9, 20), C.push, on(0.014)).add(new THREE.RingGeometry(r * 0.38, r * 0.62, 18, 1), C.pushRing, on(0.0155)); }
  return l;
}
const made = new Map<Coat, Model>();
const paint = (K: Coat): Model => made.get(K) ?? atOnce(painting(K));
function* painting(K: Coat): Pieces<Model> {
  const known = made.get(K);
  if (known) return known;
  const ends = yield* finish(section(0, K), (z) => z < CAB_WALL - SECTIONS[0].centre, undefined, saloonOf(MX3000, 0, ROOM)), rear: Built = { ...ends, turned: true };
  // Doors with a tall narrow window in each leaf, in the grey of the band.
  const door = { sill: SILL + 0.01, head: HEAD - 0.01, ...LEAF, hex: K.door, edge: C.rubber, inner: C.doorIn };
  // Wide gangways between the cars, in the body's own grey.
  const folds = bellows(MX3000, SIDE.filter(([y]) => y > SKIRT - 0.05), CEILING, { fold: K.fold, groove: K.groove, floor: IN.floor }, 7);
  yield; const middle = yield* finish(section(1, K), undefined, undefined, saloonOf(MX3000, 1, ROOM));
  yield; const m = made.get(K) ?? model([ends, middle, rear], folds, [within(leaf(-1, ROWS, HALF, door), -1), within(leaf(1, ROWS, HALF, door), 1)], cabShell(DESK));
  if (!made.has(K)) made.set(K, { ...m, behind: { back: CAB, right: Infinity, floor: FLOOR, solid: true }, material: { ...m.material, trim: cabMaterial() } });
  return made.get(K)!;
}
export const build = (): Model => paint(RUTER);
export const soon = (): Pieces<Model> => painting(RUTER);

/** Two units coupled: the same three cars twice, cab to cab in the middle, and the gangways only within each unit. */
const coupled = new Map<Coat, Model>();
export function build6(): Model {
  let m = coupled.get(RUTER);
  if (m) return m;
  const one = paint(RUTER), folds = bellows(MX6, SIDE.filter(([y]) => y > SKIRT - 0.05), CEILING, { fold: RUTER.fold, groove: RUTER.groove, floor: IN.floor }, 7);
  coupled.set(RUTER, m = { ...one, parts: [...one.parts, ...one.parts], bellows: folds });
  return m;
}
export function* soon6(): Pieces<Model> { yield* painting(RUTER); yield; return build6(); }
/** The six cars' lamps: those at the back are on the last car of the second unit. */
const REAR6 = at(0, 0, LENGTH6, 0, Math.PI);
export const LAMPS6: Lamps = { ...LAMPS, brake: [[5, (m) => wedges(m, REAR6, '#ff2a1c', 0.016, true)]] };
