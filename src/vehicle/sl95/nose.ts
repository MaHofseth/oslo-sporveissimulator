/**
 * The shape of the SL95's ends, and what goes by height along the whole tram. Lengths are off the maker's general drawing. The
 * front was measured in eight photographs of 2000 to 2024, taken from in front, from both sides and from close by: the same fifty
 * points were found in all of them, and the cameras and the points worked out together, to within a centimetre or two.
 *
 * It is no rounded nose but a box with firm edges: a front that is flat across and bends back a little towards the top, and sides
 * that come in towards it in two flat pieces. The section is the same everywhere: upright, in a little towards the roof, whose
 * edge stands up round what lies on it, and in under the waist. All goes by `s`, metres round it from the middle, as in old/nose.ts.
 */
import * as THREE from 'three';
import type { Nose, Row } from '../old/nose';
import { HALF, sideAt } from './plan';

/** Heights: the windows, the doors, the navy band round both, and the top of the skirt. */
export const PANE = [1.46, 2.56] as const, SILL = 0.34, HEAD = 2.56, NAVY = [1.25, 2.72] as const;
/** The first door is taller than the double ones. */
export const TALL = NAVY[1];
/** The front's one large pane, from the bumper to the roof: all of it, its glass, and the black panel of lamps at its foot. */
export const FACE = { s: 0.964, y: [1.066, 3.25] as const }, SCREEN = { s: 0.915, y: [1.55, 3.21] as const }, PANEL = [FACE.y[0], 1.412] as const;
/** The bumper with the panels beside it, up to the edge of the body over it, and how far back those panels reach. */
export const BUMPER = { top: 0.985, edge: 1.02, back: 0.7 } as const;
/** The line display behind the top of the windscreen. */
export const DISPLAY = { s: SCREEN.s, y: [2.8, SCREEN.y[1]], w: 1.44, h: 0.22, mid: 3.02 } as const;
/** By height: how much further in the side is than at the waist, and how far back the front is. */
const SHAPE: readonly (readonly [y: number, lean: number, back: number])[] = [
  [0.24, 0.149, 0.32], [0.61, 0.085, 0.32], [0.79, 0.045, 0.32], [BUMPER.top, 0.006, 0.32], [BUMPER.edge, 0, 0.32], [1.46, 0, 0.314], [1.8, 0.008, 0.334], [2.2, 0.02, 0.379], [2.56, 0.033, 0.437], [2.95, 0.049, 0.526],
  [3.25, 0.062, 0.609], [3.33, 0.066, 0.634], [3.4, 0.078, 0.658], [3.46, 0.098, 0.712], [3.5, 0.122, 0.85], [3.525, 0.152, 1.01], [3.537, 0.2, 1.08], [3.538, 0.3, 1.12],
];
const by = (y: number, k: 1 | 2): number => { let i = 1; while (i < SHAPE.length - 1 && SHAPE[i][0] < y) i++; const a = SHAPE[i - 1], b = SHAPE[i], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); return a[k] + (b[k] - a[k]) * t; };
/** How much further in than at its waist the side is at a height, and how far out it is there, so far back from the foremost point. */
export const leanAt = (y: number): number => by(y, 1), outAt = (d: number, y: number): number => sideAt(d) - leanAt(y);
/** The front's own distance back at a height. */
export const frontAt = (y: number): number => by(y, 2);
/** The heights of the window behind the pillar: its foot, where its rear edge begins and ends, and its top. */
const WINDOW = [1.04, SCREEN.y[0], 2.75, FACE.y[1]] as const;
const rowsAt = (...ys: number[]): Row[] => [...new Set(ys)].sort((a, b) => a - b).map((y) => [y, 1 - leanAt(y) / HALF, frontAt(y)] as const);
/** The section of the body, and the same with all heights that matter only at the ends. */
export const ROWS: readonly Row[] = rowsAt(...SHAPE.map(([y]) => y).filter((y) => y !== BUMPER.top && y !== 1.8), 0.3, SILL, ...NAVY, ...PANE);
const ENDS = rowsAt(...ROWS.map(([y]) => y), ...SHAPE.map(([y]) => y), ...FACE.y, ...SCREEN.y, ...WINDOW);
/** From here back the sides are built as walls. */
export const CAB = 2.5;

/** Where the round of the corner begins and ends, in metres round the nose, and the seam between the front piece of the body and the rest. */
const FLAT = 0.97, TURN = 5, ARC = 0.045, S1 = FLAT + ARC, SEAM = 1.3, START = frontAt(1.02) + 0.026, AT_SEAM = S1 + SEAM - START;
/** How round the corner is: sharp down to the bumper, softer where it goes over into the roof. */
const roundAt = (y: number): number => 0.03 + 0.07 * Math.max(0, Math.min(1, (y - 3.33) / 0.18));
/** Where on the side a place so far round is: metres back at a height. In front of the seam it follows the slant of the front. */
function skinAt(s: number, y: number): THREE.Vector3 {
  const a = Math.min(Math.abs(s), AT_SEAM + CAB - SEAM), front = frontAt(y), lean = leanAt(y), slope = (sideAt(SEAM) - sideAt(front)) / (SEAM - front), corner = sideAt(front) - lean;
  // The round touches the front and the side, and its middle is so far in and back.
  const r = roundAt(y), half = (Math.PI / 2 + Math.atan(slope)) / 2, cut = r / Math.tan(half), most = Math.PI - 2 * half;
  let x: number, d: number;
  if (a <= FLAT) { x = (a / FLAT) * (corner - cut); d = front; }
  else if (a < S1) { const q = ((a - FLAT) / ARC) * most; x = corner - cut + r * Math.sin(q); d = front + r * (1 - Math.cos(q)); }
  else {
    const from = front + r * (1 - Math.cos(most));
    d = a < AT_SEAM ? from + ((a - S1) / (AT_SEAM - S1)) * (SEAM - from) : a - AT_SEAM + SEAM; x = sideAt(d) - lean;
  }
  return new THREE.Vector3(Math.sign(s || 1) * x, y, d);
}
function normal(s: number, y: number): THREE.Vector3 {
  const e = 0.004, a = Math.abs(s) < e ? 0 : s, up = skinAt(a, Math.min(y + e, 3.538)).sub(skinAt(a, y - e)), along = skinAt(a + e || e, y).sub(skinAt(a - e || -e, y));
  return up.cross(along).normalize();
}
const skin = (s: number, y: number, out = 0): THREE.Vector3 => { const p = skinAt(s, y); return out ? p.addScaledVector(normal(s, y), out) : p; };
const round = (d: number): number => (d < START ? S1 : d < SEAM ? S1 + ((d - START) / (SEAM - START)) * (AT_SEAM - S1) : AT_SEAM + d - SEAM);
export const NOSE: Nose = {
  skin, normal, round, rows: ENDS, reach: [0, ...Array.from({ length: TURN + 1 }, (_, i) => FLAT + (ARC * i) / TURN), AT_SEAM, round(2.42), round(CAB)],
  frame(s, y, out = 0) { const p = skin(s, y, out), n = normal(s, y), right = new THREE.Vector3(0, 1, 0).cross(n).normalize(); return new THREE.Matrix4().makeBasis(right, n.clone().cross(right), n).setPosition(p); },
};
/** Where the corner ends and the side begins. */
export const EDGE = S1;
/**
 * The window behind the pillar: one black pane, its front edge along the pillar and its rear corners cut off, the lower one all the
 * way to the front edge and the upper one from the roof. Its glass is the square part in the middle.
 */
export const SIDE = { s: [EDGE + 0.008, round(1.165)] as const, y: WINDOW };
export const CORNER = { s: [SIDE.s[0] + 0.03, round(1.135)] as const, y: [WINDOW[1], WINDOW[2]] as const };
/** The driver's own further back, on the left, in its black frame. */
export const BESIDE = { s: [round(1.35), round(2.25)] as const, y: PANE, frame: { s: [round(1.31), round(2.285)] as const, y: [1.422, 2.607] as const } };
/** The mirrors' glass, on dark arms from the seam at the edge of the roof. */
export const MIRROR = [{ x: -1.32, y: 2.53, d: 0.5, w: 0.21, h: 0.44 }, { x: 1.32, y: 2.53, d: 0.5, w: 0.21, h: 0.44 }] as const;
export const ARMS = { x: 1.16, y: 3.06, d: 1.06 } as const;
