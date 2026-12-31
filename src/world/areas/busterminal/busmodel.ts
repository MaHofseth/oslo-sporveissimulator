/** The buses at the terminal: a town bus, a longer one on three axles, one that bends in the middle and a coach. No maker's or company's marks: only the red of the town's buses, the green of the region's, and the plain paint of coaches. */
import * as THREE from 'three';
import { Shapes } from '../../traffic/models';

/** Metres: how long, where its axles are from the front, and how high. The second half of the one that bends hangs on the first. */
export interface Build { long: number; axles: readonly number[]; high: number; /** Doors on the right, from the front, and how wide. */ doors: readonly (readonly [at: number, wide: number])[]; coach?: true; front?: false; back?: false }
export const BUILDS = {
  town: { long: 12, axles: [2.7, 8.6], high: 3.1, doors: [[1.3, 1.2], [5.9, 1.3]] },
  long: { long: 14.7, axles: [2.7, 9.8, 11.2], high: 3.15, doors: [[1.3, 1.2], [6.6, 1.3]] },
  head: { long: 10.4, axles: [2.7, 8.5], high: 3.15, doors: [[1.3, 1.2], [5.7, 1.3]], back: false },
  tail: { long: 7.4, axles: [3.9], high: 3.15, doors: [[2, 1.3]], front: false },
  coach: { long: 13.2, axles: [2.7, 8.8, 10.2], high: 3.7, doors: [[1.2, 0.95], [7.2, 0.9]], coach: true },
} satisfies Record<string, Build>;
export type Kind = keyof typeof BUILDS;
/** Half the width of all of them. */
export const HALF = 1.275;

const GLASS = '#1c2733', DARK = '#15181b', PAINT = '#ffffff', FRAME = '#3b4146', LAMP = '#fffbe8', TAIL = '#c3140c', AMBER = '#ffb02e', GREY = '#8a9095';
/** Its paint, which takes the colour of each; what is alike on all; and what shines. Local -z is forward with the front at z = 0, and y = 0 is the road. */
export function bus(kind: Kind): { paint: THREE.BufferGeometry; trim: THREE.BufferGeometry; lit: THREE.BufferGeometry } {
  const b: Build = BUILDS[kind], L = b.long, H = b.high, low = b.coach ? 1.55 : 1.12, top = H - 0.42, w = HALF, nose = b.front ?? true, end = b.back ?? true, paint = new Shapes(), trim = new Shapes(), lit = new Shapes();
  // `taper` counts the front and the back from the middle.
  const m = L / 2;
  const slab = (s: Shapes, y0: number, y1: number, w0: number, w1: number, f0: number, f1: number, b0: number, b1: number, css: string): void => { s.taper(y0, y1, w0, w1, m - f0, m - f1, m - b0, m - b1, css); };
  slab(paint, 0.3, low, w, w, nose ? 0.06 : 0, nose ? 0.1 : 0, end ? 0.03 : 0, end ? 0.05 : 0, PAINT); // the sides below the windows
  slab(paint, top, H, w, w - 0.13, nose ? 0.22 : 0, nose ? 0.5 : 0, end ? 0.1 : 0, end ? 0.3 : 0, PAINT); // the roof
  slab(trim, low, top, w - 0.015, w - 0.03, nose ? 0.1 : 0, nose ? 0.24 : 0, end ? 0.06 : 0, end ? 0.12 : 0, GLASS); // windows all round
  const box = (s: Shapes, x: number, y: number, z: number, wide: number, up: number, along: number, css: string): void => { s.box(wide, up, along, css, [x, y + up / 2, z - m]); };
  if (end) box(paint, 0, low - 0.05, L - 0.06, w * 2 - 0.06, b.coach ? 0.5 : 0.75, 0.1, PAINT);
  if (nose) { box(trim, 0, b.coach ? 1.1 : 0.98, 0.07, w * 2 - 0.16, 0.5, 0.1, GLASS); box(trim, 0, 0.42, 0.045, 0.52, 0.11, 0.05, '#f4f4f0'); }
  if (end) box(trim, 0, 0.62, L - 0.01, 0.52, 0.11, 0.05, '#f4f4f0');
  // Posts between the panes, in the paint of the body at both ends of the row.
  for (let z = 2.9; z < L - 1; z += b.coach ? 1.9 : 1.55) for (const s of [-1, 1]) box(trim, s * (w - 0.012), low, z, 0.02, top - low, 0.05, FRAME);
  for (const s of [-1, 1]) if (end) box(paint, s * (w - 0.06), low, L - 0.34, 0.13, top - low, 0.55, PAINT);
  // Doors: glass down to the step, in a dark frame.
  for (const [z, wide] of b.doors) { box(trim, w + 0.002, 0.36, z, 0.03, top - 0.36, wide + 0.12, FRAME); box(trim, w + 0.012, 0.42, z - wide / 4, 0.03, top - 0.55, wide / 2 - 0.06, GLASS); box(trim, w + 0.012, 0.42, z + wide / 4, 0.03, top - 0.55, wide / 2 - 0.06, GLASS); }
  // On the roof: batteries or air conditioning.
  for (const [z, long, up] of b.coach ? [[4.5, 2.4, 0.16]] : [[3.4, 2.2, 0.24], [L * 0.66, 2.8, 0.26]]) box(paint, 0, H - 0.03, z, 1.75, up, long, PAINT);
  // Wheels under dark arches.
  const round = (s: Shapes, x: number, z: number, r: number, wide: number, css: string, n: number): void => { s.add(new THREE.CylinderGeometry(r, r, wide, n).rotateZ(Math.PI / 2), css, [x, 0.5, z - m]); };
  for (const z of b.axles) for (const s of [-1, 1]) { round(trim, s * (w - 0.09), z, 0.62, 0.2, DARK, 14); round(trim, s * (w - 0.12), z, 0.5, 0.29, '#1b1d1f', 14); round(trim, s * (w - 0.12), z, 0.28, 0.31, GREY, 8); }
  box(trim, 0, 0.24, m, w * 2 - 0.12, 0.12, L - 0.3, DARK);
  // The bellows between the two halves.
  if (kind === 'tail') for (let i = 0; i < 6; i++) box(trim, 0, 0.36, -0.12 - i * 0.16, (i % 2 ? 2.28 : 2.44), H - 0.5, 0.1, '#3a3d40');
  if (nose) { for (const s of [-1, 1]) { box(lit, s * 0.98, 0.66, 0.035, 0.38, 0.17, 0.08, LAMP); box(trim, s * (w + 0.17), 1.75, 0.08, 0.16, 0.5, 0.12, DARK); box(trim, s * (w + 0.06), 2.2, 0.1, 0.28, 0.05, 0.06, DARK); } box(lit, 0, top - 0.02, 0.2, 1.5, 0.2, 0.12, AMBER); }
  if (end) { for (const s of [-1, 1]) box(lit, s * 1.1, 0.95, L - 0.01, 0.16, 0.4, 0.06, TAIL); if (!b.coach) box(lit, -0.55, top - 0.28, L - 0.045, 0.6, 0.18, 0.06, AMBER); }
  if (!b.coach) box(lit, w - 0.005, top - 0.26, b.doors[0][0] + 1.45, 0.03, 0.18, 0.9, AMBER);
  // Everything was put round the middle: the front goes to z = 0.
  const out = (s: Shapes): THREE.BufferGeometry => s.build().translate(0, 0, m);
  return { paint: out(paint), trim: out(trim), lit: out(lit) };
}
