/**
 * The line display at a front. The windscreen leans back and bends round the nose; the display does neither: it hangs upright in
 * a dark case behind the glass and faces straight ahead, as on the real ones.
 */
import * as THREE from 'three';
import { at, type Mesher } from './mesh';
import { SIGN } from './signs';

export interface Display {
  /** The glass in front of the case: so far to either side round the nose, and from where to where. */
  s: number; y: readonly [number, number];
  /** The lit part: how wide and high, and the height of its middle. */
  w: number; h: number; mid: number;
}
const CASE = '#15181a';

/** Hangs one behind the glass of a front. `skin` gives places on the front as (x, height, metres back), and `on` takes those to the section. */
export function hang(to: { paint: Mesher; signs: Mesher }, skin: (s: number, y: number, out?: number) => THREE.Vector3, on: THREE.Matrix4, { s, y: [low, high], w, h, mid }: Display): void {
  const back = backOf(skin, { s, y: [low, high] }), n = 6, steps = Array.from({ length: n + 1 }, (_, i) => i / n);
  const rim = [ // round the edge of the glass, just inside it
    ...steps.map((t) => skin(-s + 2 * s * t || 1e-6, low, -0.004)), ...steps.slice(1).map((t) => skin(s, low + (high - low) * t, -0.004)),
    ...steps.slice(1).map((t) => skin(s - 2 * s * t || 1e-6, high, -0.004)), ...steps.slice(1).map((t) => skin(-s, high - (high - low) * t, -0.004)),
  ];
  const foot = rim.map((v) => new THREE.Vector3(v.x, v.y, back)), middle = foot.map(() => new THREE.Vector3(0, (low + high) / 2, back));
  // Its sides and its back, each seen from within and from the cab.
  for (const pair of [[rim, foot], [foot, middle]]) { const grid = pair.map((row) => row.map((v) => v.clone().applyMatrix4(on))); to.paint.sheet(grid, CASE).sheet([...grid].reverse(), CASE); }
  to.signs.face(w, h, on.clone().multiply(at(0, mid, back - 0.006, 0, Math.PI)), SIGN.front);
}
/** How far back the case ends: upright, and behind the glass all over. */
export const backOf = (skin: (s: number, y: number) => THREE.Vector3, { s, y }: Pick<Display, 's' | 'y'>): number => skin(s, y[1]).z + 0.012;
