/**
 * What stands round the driver of the SL79, after photographs of number 112 and the drawing of the driver's place in the drivers'
 * handbook: a wall behind them with hatches for the fuses, and beside the seat, towards the way in, a clear screen, as high as the
 * headrest at the back and as low as an elbow further on. There is no door: in front of the screen the place is open, and that is
 * the way out of it. Sizes are judged from the photographs.
 *
 * Both sides of the wall are drawn: the saloon's in the light of its lamps, the cab's in that of its windows. In the frame of the nose.
 */
import * as THREE from 'three';
import { at, flat, type Mesher } from '../mesh';
import { CEILING, FLOOR, SL79, WALL } from './plan';

const YELLOW = '#f0b81c', METAL = '#c3c7c6', SEAM = '#8d887d', EDGE = '#dfe8e6';
export const SHADE = { wall: '#b7b1a4', back: '#22397f', floor: '#3c3f3c' } as const;
/** How far to the left the wall reaches: the side of the body cuts it off. */
const LEFT = -1.19, MID = (LEFT + WALL.end) / 2, WIDE = WALL.end - LEFT, TALL = CEILING - FLOOR, HALFWAY = 2.131;
/** The screen: where along the car its front edge, its step and its back are, and how high its foot, its low part and its high part. */
const E = SL79.eye[1];
export const SCREEN = { x: WALL.end - 0.01, d: [E + 0.2, E + 0.46, WALL.front - 0.03], y: [1.2, 1.8, 2.2] } as const;
/** Its outline, metres back and up, the two corners at the front and the one in the step rounded. */
export const outline = (): [d: number, y: number][] => {
  const { d: [front, step, back], y: [foot, low, high] } = SCREEN, out: [number, number][] = [[front, foot], [back, foot], [back, high]];
  const bend = (cd: number, cy: number, r: number, from: number, to: number) => { for (let k = 0; k <= 5; k++) { const a = from + ((to - from) * k) / 5; out.push([cd + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  bend(step + 0.09, high - 0.09, 0.09, Math.PI / 2, Math.PI); bend(step - 0.05, low + 0.05, 0.05, 0, -Math.PI / 2); bend(front + 0.05, low - 0.05, 0.05, Math.PI / 2, Math.PI);
  return out;
};

/** What the driver has round them, and their floor. For DeskPlan.beside. */
export function cabSide(to: Mesher, on: THREE.Matrix4): void {
  const box = (w: number, h: number, deep: number, hex: string, x: number, y: number, d: number) => void to.add(new THREE.BoxGeometry(w, h, deep), hex, on.clone().multiply(at(x, y, d)));
  const p = (x: number, y: number, d: number) => new THREE.Vector3(x, y, d).applyMatrix4(on).toArray() as [number, number, number], face = WALL.front;
  box(WIDE, TALL, HALFWAY - face, SHADE.wall, MID, FLOOR + TALL / 2, (face + HALFWAY) / 2);
  box(WIDE, 0.03, face - (E - 0.62), SHADE.floor, MID, FLOOR - 0.015, (face + E - 0.62) / 2);
  // The hatch over the fuses behind the headrest, with its locks, and a smaller one beside it.
  for (const [x, y, w, h] of [[-0.5, 2.47, 0.56, 0.3], [-0.06, 2.55, 0.16, 0.15]] as const) {
    box(w, h, 0.012, SHADE.wall, x, y, face - 0.006);
    for (const s of [-1, 1]) { box(w + 0.012, 0.005, 0.004, SEAM, x, y + s * (h / 2 + 0.003), face - 0.002); box(0.005, h, 0.004, SEAM, x + s * (w / 2 + 0.003), y, face - 0.002); }
    for (const s of w > 0.3 ? [-1, 1] : [1]) to.add(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 10), METAL, on.clone().multiply(at(x + s * (w / 2 - 0.04), y - h / 2 + 0.035, face - 0.014, Math.PI / 2)));
  }
  // The edge of the screen catches the light. A clamp holds its foot, and a pole stands behind it.
  const { x } = SCREEN, ring = outline();
  ring.forEach(([d, y], i) => { const [e, z] = ring[(i + 1) % ring.length]; to.rod(p(x, y, d), p(x, z, e), 0.004, EDGE, 4); });
  box(0.03, 0.05, 0.1, METAL, x, SCREEN.y[0] + 0.03, SCREEN.d[0] + 0.05); to.rod(p(x, SCREEN.y[0], SCREEN.d[0] + 0.05), p(x, FLOOR, SCREEN.d[0] + 0.05), 0.012, METAL, 6);
  const back = SCREEN.d[2] + 0.01; to.rod(p(x + 0.015, FLOOR, back), p(x + 0.015, CEILING, back), 0.018, YELLOW, 8);
  for (const y of [1.5, 2.12]) box(0.05, 0.05, 0.07, YELLOW, x + 0.012, y, back - 0.015);
}
/** The same wall from the saloon: `z` gives a place in its section for metres back from the nose. */
export function saloonSide(to: Mesher, z: (d: number) => number): void {
  const mid = z((HALFWAY + WALL.back) / 2), deep = WALL.back - HALFWAY; to.box(WIDE, TALL, deep, SHADE.back, MID, FLOOR + TALL / 2, mid).box(0.03, TALL, deep + 0.012, '#8f9698', WALL.end - 0.012, FLOOR + TALL / 2, mid);
}
/** The clear pane, seen from both sides. */
export function pane(to: Mesher, z: (d: number) => number): void {
  const ring = outline().map(([d, y]) => new THREE.Vector2(d, y)), n = new THREE.Vector3(1, 0, 0), m = new THREE.Vector3(-1, 0, 0);
  for (const t of THREE.ShapeUtils.triangulateShape(ring, [])) { const ps = t.map((i) => new THREE.Vector3(SCREEN.x, ring[i].y, z(ring[i].x))); flat(to, ps, '#fff', n); flat(to, ps, '#fff', m); }
}
