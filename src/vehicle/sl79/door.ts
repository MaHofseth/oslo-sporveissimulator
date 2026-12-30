/**
 * The folding doors of the SL79, after photographs of them shut, half open and open. A leaf is two panels with one window across
 * both. The outer panel turns on a post a little way in from its edge, the free one hangs on it by the fold, and its other end keeps
 * to a rail over the door. So the fold goes in over the steps, the two outsides close on each other, and the leaf ends up square to
 * the side at its edge of the opening: what one then sees is its inside, with a handrail and a lamp for the steps. The rubber edges
 * stand out from the body by as much as the post is in.
 *
 * Everything here is for the right-hand side, along z from the leaf's edge at 0, in direction `dir`, and `WIDE` metres long.
 */
import * as THREE from 'three';
import { Mesher, cell, loft } from '../mesh';
import { WIDE, widthAt } from '../old/body';
import { slid } from '../riders/plan';
import { HEAD, ROWS, SILL } from './nose';
import { HALF, PANEL, POST } from './plan';

/** The pane of a leaf, and how wide the frame is on either side of it. */
export const LEAF = { pane: [1.24, 2.7], rim: 0.14 } as const;
/** Where the leaves end. The foot goes clear over the lowest step. */
export const FOOT = SILL + 0.02, FOLD = WIDE / 2;
/** The outside of a shut leaf, where also the pins of its hinges are, and the rubber: seen from outside, from inside, and how far it reaches over the other leaf's. */
const FACE = HALF + 0.004, RUBBER = 0.03, BROAD = 0.09, LIP = 0.02;
/** Not quite square, or the outsides would lie in each other. */
const MOST = 0.99;

/** The place of a panel on a door `open` from 0 to 1, for the outer one (0) or the free one (1) of a leaf `width` metres wide. It turns a shape that is made as if shut. */
export function folded(joint: 0 | 1, dir: number, width: number, open: number, to: THREE.Matrix4): THREE.Matrix4 {
  // The free edge draws back as evenly as a sliding door's, so that there is as much room at any moment.
  const a = Math.acos(1 - slid(open) * MOST), post = POST * width, arm = width / 2 - post, k = width / WIDE;
  to.makeScale(1, 1, k);
  if (joint) return to.premultiply(step.makeTranslation(-FACE, 0, -dir * width / 2)).premultiply(step.makeRotationY(dir * a)).premultiply(step.makeTranslation(FACE - arm * Math.sin(a), 0, dir * (post + arm * Math.cos(a))));
  return to.premultiply(step.makeTranslation(-FACE, 0, -dir * post)).premultiply(step.makeRotationY(-dir * a)).premultiply(step.makeTranslation(FACE, 0, dir * post));
}
const step = new THREE.Matrix4();

/** One panel, shut. */
export function panel(joint: 0 | 1, dir: 1 | -1, C: { door: string; rubber: string; edge: string }): { paint: Mesher; glass: Mesher } {
  const paint = new Mesher(), glass = new Mesher(), [low, high] = LEAF.pane, face = (y: number) => widthAt(ROWS, y) * HALF + 0.004;
  // Along the panel: from the edge of the opening to the fold, or from the fold to the free edge.
  const ends = joint ? [FOLD + 0.004, WIDE - RUBBER] : [0, FOLD - 0.004], us = joint ? [ends[0], WIDE - LEAF.rim, WIDE - BROAD, ends[1]] : [0, RUBBER, BROAD, LEAF.rim, ends[1]];
  const ys = [FOOT, 0.42, 0.7, 0.88, low, (low + high) / 2, high, HEAD], cols = dir < 0 ? [...us].reverse() : us;
  const grid = ys.map((y) => cols.map((u) => new THREE.Vector3(face(y), y, u * dir)));
  loft(grid, (i, j, normals) => {
    const u = (cols[j] + cols[j + 1]) / 2, y = (ys[i] + ys[i + 1]) / 2;
    if (u > LEAF.rim && u < WIDE - LEAF.rim && y > low && y < high) return cell(glass, grid, normals, i, j, '#fff');
    cell(paint, grid, normals, i, j, !joint && u < RUBBER ? C.rubber : C.door);
    cell(paint, grid, normals, i, j, u < BROAD || u > WIDE - BROAD ? C.rubber : C.door, PANEL);
  });
  const block = (u0: number, u1: number, y0: number, y1: number, x0: number, x1: number, hex: string) => paint.box(x1 - x0, y1 - y0, u1 - u0, hex, (x0 + x1) / 2, (y0 + y1) / 2, ((u0 + u1) / 2) * dir);
  // Its edges, up along the curve of the side; where they cross the window they are the joint that one sees in it.
  // A strip up along that curve, from one place to another across the door: so far along the panel and so far in from its outside. Seen from both sides.
  const strip = ([u0, in0]: readonly [number, number], [u1, in1]: readonly [number, number]) => {
    const v = (u: number, y: number, deep: number) => new THREE.Vector3(face(y) - deep, y, u * dir);
    for (let i = 1; i < ys.length; i++) for (const [y0, y1] of [[ys[i - 1], ys[i]], [ys[i], ys[i - 1]]]) {
      const [a, b, c, d] = [v(u0, y0, in0), v(u1, y0, in1), v(u1, y1, in1), v(u0, y1, in0)], n = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
      for (const p of [a, b, c, a, c, d]) paint.vertex(p, n, C.rubber);
    }
  };
  for (const u of ends) strip([u, 0], [u, PANEL]);
  for (const y of [FOOT, HEAD]) block(ends[0], ends[1], y - 0.002, y + 0.002, face(y) - PANEL, face(y), C.rubber);
  seal(paint, joint, dir, face, C.rubber);
  // Hinges on the outside, over and under the window, and the slot along the foot.
  const f = joint ? 1 : -1, by = (a: number, b: number): [number, number] => [Math.min(FOLD + f * a, FOLD + f * b), Math.max(FOLD + f * a, FOLD + f * b)];
  for (const y of [FOOT + 0.03, HEAD - 0.035]) block(...by(0.004, 0.032), y - 0.022, y + 0.022, face(y) - 0.004, face(y) + 0.012, C.rubber);
  block(...by(0.012, 0.25), 0.55, 0.58, face(0.565) - 0.004, face(0.565) + 0.002, C.rubber);
  if (!joint) { strip([FOLD - 0.005, 0.005], [FOLD + 0.005, 0.005]); return { paint, glass }; } // rubber behind the joint, or one would see through it
  // The free edge is a strip of rubber that laps over the other leaf's: the one inside, the other out.
  const near = dir > 0 ? 0.019 : 0.001, far = near + 0.015;
  strip([WIDE - RUBBER, near], [WIDE + LIP, near]); strip([WIDE - RUBBER, far], [WIDE + LIP, far]); strip([WIDE + LIP, near], [WIDE + LIP, far]);
  // Inside: a rail that slopes up to the fold, and the lamp over the steps with a vent under it.
  const inner = FACE - PANEL, off = inner - 0.035, a: [number, number, number] = [off, 1.17, (WIDE - 0.13) * dir], b: [number, number, number] = [off, 1.82, (FOLD + 0.04) * dir];
  paint.rod(a, b, 0.014, C.edge, 8); for (const [, y, z] of [a, b]) paint.rod([inner, y, z], [off - 0.012, y, z], 0.014, C.edge, 8);
  const mid = FOLD + 0.19, set = (half: number, y0: number, y1: number, out: number, hex: string) => { const x = Math.min(face(y0), face(y1)) - PANEL; block(mid - half, mid + half, y0, y1, x - out, x + 0.01, hex); };
  set(0.12, 0.62, 0.74, 0.015, '#121416'); set(0.075, 0.655, 0.705, 0.021, '#c9ced0'); set(0.09, 0.48, 0.56, 0.01, '#121416');
  return { paint, glass };
}

/** This panel's half of the seal round the window, inside and out: its corners are round, and it covers the square ones of the hole. */
function seal(m: Mesher, joint: 0 | 1, dir: number, face: (y: number) => number, hex: string): void {
  const [low, high] = LEAF.pane, end = FOLD + (joint ? 0.004 : -0.004), s = joint ? 1 : -1;
  // From the fold along the top, round both corners and back along the foot. `by` is how far in from the edge of the hole, `r` the corners.
  const path = (by: number, r: number): [number, number][] => {
    const u = FOLD + s * (FOLD - LEAF.rim - by), y0 = low + by, y1 = high - by, arc = [0, 1, 2, 3, 4].map((i) => (i / 8) * Math.PI);
    return [[end, y1], ...arc.map((a): [number, number] => [u - s * r * (1 - Math.sin(a)), y1 - r * (1 - Math.cos(a))]), ...arc.map((a): [number, number] => [u - s * r * (1 - Math.cos(a)), y0 + r * (1 - Math.sin(a))]), [end, y0]];
  };
  const out = path(-0.018, 0.08), into = path(0.016, 0.075);
  for (const side of [1, -1]) {
    const v = ([u, y]: readonly [number, number]) => new THREE.Vector3(face(y) + (side > 0 ? 0.004 : -PANEL - 0.005), y, u * dir), normal = new THREE.Vector3(side, 0, 0);
    for (let i = 1; i < out.length; i++) {
      const a = v(out[i - 1]), b = v(out[i]), c = v(into[i]), d = v(into[i - 1]);
      for (const q of side * dir * s < 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) m.vertex(q, normal, hex);
    }
  }
}
