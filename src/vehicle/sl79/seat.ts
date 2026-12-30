/**
 * The SL79's driver's seat after the same photograph as the desk: a cushion with a round front edge, a back that leans and holds one from
 * both sides, and a loose pillow for the head. Red down the middle and grey at the sides, with the red out to the edges at the knees and at
 * the shoulders. It is slid back to where the driver sits, further than in the photograph.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { at, cell, loft, type Mesher } from '../mesh';
import type { DeskPlan } from '../old/desk';
import { FLOOR } from './plan';

/** Its middle, and how far back the front edge of the cushion is. */
export const SEAT = { x: 0.02, front: -0.1 } as const;
const BLACK = '#1c1f21', STEEL = '#8d9396', smooth = THREE.MathUtils.smoothstep;
/** One cushion, in a frame with x across, y out of its face and z along it. By how far along, from 0 to 1. */
interface Pad {
  long: number; /** How far down its sides go, and how round its edges are. */ deep: number; round: number;
  /** Half its width, and the red part's share of that. */ half(t: number): number; red(t: number): number;
  /** How far out the face is there; `u` goes from -1 to 1 across it. */ out(u: number, t: number): number;
}
/** From the foot of one side, round the edge and over to the other: how far out from the middle, and how far down. */
function over(half: number, round: number, deep: number): [across: number, down: number][] {
  const side: [number, number][] = [[half, deep]];
  for (let i = 0; i <= 5; i++) { const a = (i / 5) * (Math.PI / 2); side.push([half - round * (1 - Math.cos(a)), round * (1 - Math.sin(a))]); }
  return side;
}
function pad(to: Mesher, p: Pad, m: THREE.Matrix4, red: string, grey: string): void {
  const ends = over(p.long / 2, p.round, p.deep), flat = p.long / 2 - p.round, inner = Array.from({ length: 13 }, (_, i): [number, number] => [flat * (1 - (2 * (i + 1)) / 14), 0]);
  // Rows go from its front end or foot to the other one.
  const rows = [...ends, ...inner, ...ends.map(([a, d]): [number, number] => [-a, d]).reverse()].map(([a, d]) => [-a, d] as const);
  let seam = [0, 0];
  const grid = rows.map(([z, low]) => {
    const t = z / p.long + 0.5, half = p.half(t), edge = over(half, p.round, p.deep), face = half - p.round, b = Math.min(p.red(t), 1) * face;
    // The seam has a column of its own, so it is a clean line whatever its shape.
    const right = [...edge, ...[0.75, 0.5, 0.25].map((k): [number, number] => [b + (face - b) * k, 0]), ...[1, 0.93, 0.75, 0.5, 0.25].map((k): [number, number] => [b * k, 0])];
    seam = [edge.length + 3, 2 * right.length - edge.length - 3];
    const line = [...right.map(([a, d]) => [-a, d]), [0, 0], ...right.map(([a, d]) => [a, d]).reverse()];
    return line.map(([x, d]) => {
      const crease = 0.004 * Math.exp(-(((Math.abs(x) - b) / 0.008) ** 2)) * (face - b > 0.012 ? 1 : 0), drop = Math.min(p.deep, Math.hypot(d, low));
      return new THREE.Vector3(x, (p.out(x / half, t) - crease) * (1 - drop / p.deep) - drop, z).applyMatrix4(m);
    });
  });
  // Where the red gets to the edge it goes on round it.
  loft(grid, (i, j, normals) => cell(to, grid, normals, i, j, j >= seam[0] && j < seam[1] || [i, i + 1].every((k) => p.red(rows[k][0] / p.long + 0.5) >= 1) ? red : grey));
}

/** The cushion: rounded in towards the knees, higher at both sides, and lowest where one sits. */
const CUSHION: Pad = {
  long: 0.5, deep: 0.1, round: 0.034,
  half: (t) => 0.25 - 0.1 * Math.max(0, 1 - t / 0.26) ** 2.3, red: (t) => 0.64 + 0.4 * (1 - smooth(t, 0.04, 0.42)),
  out: (u, t) => 0.026 * Math.abs(u) ** 2.4 * smooth(t, 0, 0.4) + 0.012 * (1 - smooth(t, 0.1, 0.55)),
};
/** The back: wide at the hips with sides that come forward, a bulge for the small of the back, and narrower to round shoulders. */
const BACK: Pad = {
  long: 0.56, deep: 0.085, round: 0.032,
  half: (t) => 0.245 - 0.065 * smooth(t, 0.42, 0.86) - 0.045 * smooth(t, 0.84, 1) ** 2 - 0.03 * (1 - smooth(t, 0, 0.16)) ** 2,
  red: (t) => 0.55 - 0.16 * smooth(t, 0.12, 0.56) + 0.68 * smooth(t, 0.58, 0.86),
  out: (u, t) => 0.05 * Math.abs(u) ** 2.2 * smooth(t, 0, 0.2) * (1 - smooth(t, 0.5, 0.92)) + 0.022 * Math.exp(-(((t - 0.28) / 0.2) ** 2)),
};
const PILLOW: Pad = { long: 0.155, deep: 0.055, round: 0.045, half: (t) => 0.15 - 0.016 * Math.abs(2 * t - 1) ** 2, red: () => 1, out: (u) => 0.012 - 0.02 * u * u };
const LEAN = 0.15;

export function seat(to: Mesher, { colours: { stripe: red = '#b3202f', cushion: grey } }: DeskPlan): void {
  const { x, front } = SEAT, box = (w: number, h: number, d: number, hex: string, m: THREE.Matrix4, r = 0.01) => to.add(new RoundedBoxGeometry(w, h, d, 2, r), hex, m);
  pad(to, CUSHION, at(x, 1.476, front + CUSHION.long / 2, 0.02), red, grey);
  // Along the back, from its foot behind the cushion, and out of its face.
  const back = at(x, 1.445, 0.328, LEAN), up = (y: number, z = 0) => back.clone().multiply(at(0, y, z)), face = (y: number, z = 0) => up(y, z).multiply(at(0, 0, 0, -Math.PI / 2));
  pad(to, BACK, face(BACK.long / 2), red, grey);
  pad(to, PILLOW, face(0.655, -0.012), red, red); pad(to, { ...PILLOW, deep: 0.06 }, up(0.655, 0.098).multiply(at(0, 0, 0, Math.PI / 2)), red, red);
  // What it is all fixed to: a black shell behind the back, the two bars of the pillow, the pan under the cushion with its rails, and the foot.
  pad(to, { ...BACK, deep: 0.03, round: 0.02, half: (t) => BACK.half(1 - t) - 0.004, red: () => 0.5, out: () => 0.02 }, up(BACK.long / 2, 0.108).multiply(at(0, 0, 0, Math.PI / 2)), BLACK, BLACK);
  for (const s of [-1, 1]) to.add(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 8), STEEL, up(0.58, 0.045).multiply(at(s * 0.06, 0, 0)));
  box(0.44, 0.05, 0.42, BLACK, at(x, 1.365, front + 0.27), 0.012);
  for (const s of [-1, 1]) box(0.03, 0.05, 0.36, BLACK, at(x + s * 0.235, 1.345, 0.23)), box(0.022, 0.028, 0.4, '#101213', at(x + s * 0.2, 1.3, 0.17), 0.006);
  // The bellows of its springs, down to a plate on the floor.
  const low = FLOOR + 0.02, high = 1.29, folds = 7; for (let i = 0; i < folds; i++) { const h = (high - low) / folds; to.add(new THREE.CylinderGeometry(0.15, 0.175, h / 2, 20, 1, true), BLACK, at(x, low + h * (i + 0.75), 0.18)).add(new THREE.CylinderGeometry(0.175, 0.15, h / 2, 20, 1, true), BLACK, at(x, low + h * (i + 0.25), 0.18)); }
  box(0.4, 0.02, 0.4, BLACK, at(x, FLOOR + 0.01, 0.18), 0.004);
}
