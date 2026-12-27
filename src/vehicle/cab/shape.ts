/** The body profile and front windows shared by the outside and inside of the SL18. */
import * as THREE from 'three';
import { CAB_END } from '../plan';

export const SILL = 0.3, HEAD = 2.56;

export const C = {
  blue: '#1c98ee', black: '#0e1113', skirt: '#565e63', seam: '#15191c', yellow: '#f5b51d', roof: '#3c4246', plate: '#7d868b',
  under: '#1b1e20', wheel: '#4c5154', amber: '#e8822a', panel: '#d9dbd8', ceiling: '#f0f0ec', floor: '#a9aaa6', seat: '#23242b', frame: '#8b9093',
  strip: '#ffffff', info: '#63b4ea', trim: '#2a2f33', desk: '#1d2124', edge: '#a3a9ac', lamp: '#fffdf4', tail: '#ff2a1c', rib: '#7f868a',
};

/** Rows of the body surface: height, share of full width, how far the nose is set back, and rise towards the front. */
export const ROWS: [number, number, number, number][] = [
  [0.16, 0.9, 0.34, 0], [0.24, 0.945, 0.17, 0], [SILL, 0.96, 0.11, 0], [0.4, 0.975, 0.05, 0], [0.655, 0.991, 0, 0], [0.667, 0.991, 0, 0],
  [0.86, 1, 0.02, 0], [1.14, 1, 0.1, 0], [1.25, 1, 0.155, 0], [1.5, 1, 0.26, 0], [1.8, 1, 0.39, 0], [2.15, 0.998, 0.54, 0], [2.5, 0.993, 0.69, 0], [HEAD, 0.991, 0.72, 0], [2.62, 0.99, 0.75, 0],
  [2.97, 0.972, 0.93, 0.1], [3.08, 0.945, 1.0, 0.1], [3.2, 0.885, 1.11, 0.08], [3.3, 0.79, 1.26, 0.05], [3.37, 0.68, 1.44, 0.03], [3.4, 0.6, 1.58, 0.02],
];
export const DOME: [number, number, number, number][] = [[3.42, 0.35, 1.74, 0.01], [3.43, 0, 1.85, 0]];

export function across(rows: [number, number, number, number][], y: number): [number, number, number] {
  let i = 1;
  while (i < rows.length - 1 && rows[i][0] < y) i++;
  const a = rows[i - 1], b = rows[i], t = THREE.MathUtils.clamp((y - a[0]) / (b[0] - a[0]), 0, 1);
  return [1, 2, 3].map((k) => a[k] + t * (b[k] - a[k])) as [number, number, number];
}

/** The cab seen from above: half of its outline from the middle of the nose to where the sides are parallel. */
const PLAN: [x: number, z: number][] = [[0, 0], [0.3, 0.02], [0.58, 0.085], [0.8, 0.22], [0.94, 0.42], [1.03, 0.69], [1.2, 1.33], [1.325, CAB_END]];
export const REACH = PLAN.reduce<number[]>((s, p, i) => [...s, i ? s[i - 1] + Math.hypot(p[0] - PLAN[i - 1][0], p[1] - PLAN[i - 1][1]) : 0], []);
const outline = new THREE.CatmullRomCurve3([...PLAN.slice(1).reverse().map(([x, z]) => [-x, z]), ...PLAN, [1.325, 3.3]].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');

/** Point on the cab skin, `s` metres round the outline from the middle (positive to the right), in (x, height, D). */
export function skin(s: number, y: number, out = 0): THREE.Vector3 {
  const raw = (s: number, y: number) => {
    const a = Math.min(Math.abs(s), REACH.at(-1)!);
    let i = 1;
    while (REACH[i] < a) i++;
    const at = i - 1 + (a - REACH[i - 1]) / (REACH[i] - REACH[i - 1]);
    const p = outline.getPoint((PLAN.length - 1 + at) / (PLAN.length * 2 - 1));
    const [w, nose, lift] = across([...ROWS, ...DOME], y), back = p.z / CAB_END;
    return new THREE.Vector3(Math.sign(s) * p.x * w, y + lift * Math.max(0, 1 - back) ** 1.5, nose + back * (CAB_END - nose));
  };
  const p = raw(s, y);
  if (out) {
    const e = 0.02, up = raw(s, y + e).sub(raw(s, y - e)), along = raw(s + e, y).sub(raw(s - e, y));
    p.addScaledVector(up.cross(along).normalize(), out);
  }
  return p;
}
export function skinNormal(s: number, y: number): THREE.Vector3 { return skin(s, y, 1).sub(skin(s, y)).normalize(); }

export function cabColour(s: number, y: number): string | 'glass' {
  if (y > 1.25 && y < 2.62 && s < 1) return 'glass';
  if (y > 1.25 && y < 2.5 && ((s > 1.42 && s < 2.05) || (s > 2.12 && s < 2.42))) return 'glass';
  if (y < 1.14 && y > 0.4 && s > 1.09 && s < 1.105) return C.seam;
  if (y > 0.655 && y < 0.667 && s < 1.1) return C.seam;
  return y < 0.4 ? C.skirt : y < 1.14 ? C.blue : y < 2.97 ? C.black : C.blue;
}
