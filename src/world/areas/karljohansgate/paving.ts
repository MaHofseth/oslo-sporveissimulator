import type * as THREE from 'three';
import type { Pieces } from '../../../breath';
import { cut, draping, type Faces, type Patch } from '../onland';
import { PITS } from '../undergrounds/plans';
import { CLEAR, CROSS, LENGTH, LINE, TRAMS, along, nearest } from './line';

type Spot = [x: number, z: number];

const PALE = '#ffffff', ROAD = 3.9, /** So far from the middle the sidewalks reach where cars drive. */ BROAD = 8.9;
/** Pedestrian from here on; before it cars drive in the middle. */
export const WALK = CROSS.akersgata + 8;
/** Pieces of the street between the streets that cross it, in metres along it. */
export const STRETCHES: readonly (readonly [from: number, to: number])[] = [[6, CROSS.university - 9], [CROSS.university + 9, CROSS.rosenkrantz - 7], [CROSS.rosenkrantz + 7, CROSS.akersgata - 6],
  [WALK, TRAMS[0] - CLEAR], [TRAMS[0] + CLEAR, TRAMS[1] - CLEAR], [TRAMS[1] + CLEAR, CROSS.dronningens - 5], [CROSS.dronningens + 5, CROSS.skipper - 4], [CROSS.skipper + 4, LENGTH - 8]];

/** How much higher than the ground a place on those sidewalks lies. */
export function raised(x: number, z: number): number {
  const { d, s } = nearest(LINE, x, z), o = Math.abs(d); return o > ROAD && o < BROAD && STRETCHES.some(([a, b]) => a < WALK && s > a && s < b) ? 0.12 : 0;
}

/** Patches with the ways down to the metro left out of them (undergrounds/plans.ts). */
function spare(patches: Patch[]): Patch[] {
  for (const pit of PITS) patches = patches.flatMap((a) => {
    const turn = pit.reduce((n, [x, z], i) => { const [u, v] = pit[(i + 1) % pit.length]; return n + x * v - u * z; }, 0) < 0 ? -1 : 1, out: Patch[] = []; let rest = a.p;
    pit.forEach(([x, z], i) => { const [u, v] = pit[(i + 1) % pit.length], nx = (v - z) * turn, nz = (x - u) * turn, c = nx * x + nz * z, beyond = cut(rest, -nx, -nz, -c); if (beyond.length > 2) out.push({ ...a, p: beyond, o: a.o ?? a.p[0] }); rest = cut(rest, nx, nz, c); });
    return rest.length > 2 ? out : [a];
  });
  return patches;
}

/** A strip along the street, from s0 to s1 and between two distances from its middle. It bends with the street. */
function strip(s0: number, s1: number, d0: number, d1: number, css: string): Patch[] {
  const stops = [s0], out: Patch[] = []; let s = 0;
  for (let i = 1; i < LINE.length; i++) { s += Math.hypot(LINE[i][0] - LINE[i - 1][0], LINE[i][1] - LINE[i - 1][1]); if (s > s0 + 0.5 && s < s1 - 0.5) stops.push(s); }
  stops.push(s1);
  // Where the street bends, the pieces on both sides end on the line halfway between them.
  const at = (i: number, d: number): Spot => {
    const a = along(stops[i] - (i ? 0.001 : -0.001)), b = along(stops[i] + (i < stops.length - 1 ? 0.001 : -0.001)), k = d / (1 + a.dx * b.dx + a.dz * b.dz);
    return [a.x - (a.dz + b.dz) * k, a.z + (a.dx + b.dx) * k];
  };
  for (let i = 1; i < stops.length; i++) { const { dx, dz } = along((stops[i - 1] + stops[i]) / 2); out.push({ p: [at(i - 1, d0), at(i, d0), at(i, d1), at(i - 1, d1)], s0: stops[i - 1], dx, dz, css }); }
  return out;
}
const patch = (css: string, ...p: Spot[]): Patch => { const l = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]); return { p, s0: 0, dx: (p[1][0] - p[0][0]) / l, dz: (p[1][1] - p[0][1]) / l, css }; };

/** `street` is the pedestrian part, kept free of snow; `park` the pavements and squares before it; `road` the setts between them. */
export function* paving(faces: Faces): Pieces<Record<'street' | 'park' | 'road', THREE.BufferGeometry>> {
  const street: Patch[] = [], park: Patch[] = [], road: Patch[] = [];
  for (const [a, b] of STRETCHES) {
    if (a >= WALK) {
      // Dark bands run along the rows of lamps and benches. Nothing overlaps: two layers on the same ground would flicker.
      const cuts = [a > 900 ? -9.5 : -10.5, -4.2, -3.75, 2.6, 3.05, a > 700 ? 7 : 5.8];
      for (let i = 1; i < cuts.length; i++) street.push(...strip(a, b, cuts[i - 1], cuts[i], i % 2 ? PALE : '#8f8c88'));
      continue;
    }
    road.push(...strip(a, b, 0.2 - ROAD, ROAD - 0.2, PALE)); // clear of the kerbs, which it would be drawn over
    park.push(...strip(a, b, -10.4, -BROAD - 0.3, PALE)); // the rest up to the houses is raised, as along every street (world/sidewalks.ts)
  }
  // Egertorget opens to the south, with the stairs to the underground.
  street.push(patch('#e6e3dd', ...cut([[746, 606], [802, 637], [787, 666], [740, 642]], 0.49, -0.872, 0.49 * 745.7 - 0.872 * 604.1 - 5.8)));
  // Round the basins of Spikersuppa, and the walk from there to Stortinget.
  park.push(patch('#dedad2', [484.5, 490.5], [557, 532], [547, 549.5], [474.5, 508]), patch('#d8d3ca', [558.5, 535], [604, 561], [600, 568], [554.5, 542]));
  for (const [x, z, r] of [[313.7, 402.6, 9], [426, 454.4, 7.5], [614.2, 575.8, 8.5]]) park.push(patch('#cfc8bb', ...Array.from({ length: 10 }, (_, i): Spot => [x + Math.cos(i * 0.6283) * r, z + Math.sin(i * 0.6283) * r])));
  return { street: yield* draping(faces, spare(street), 6), park: yield* draping(faces, park, 6), road: yield* draping(faces, road, 4) };
}
