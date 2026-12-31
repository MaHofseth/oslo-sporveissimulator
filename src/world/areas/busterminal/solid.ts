/** What the camera, the van and people bump into at the bus terminal: walls from the ground up, pillars, and the house over it with its underside. */
import { BLOCKS, CURVE, CURVE_UP, DEPOT, DEPOT_TOP, FEET, FOOT, HALL, PILLARS, SOFFIT, STORE, at, place, type Spot2 } from './plan';
import { lid, outward } from './look';
import { Mesher } from '../../mesh';

/** Triangles as a list of numbers. The ground is some 3 m high, and walls begin a little below it. */
export function solids(): number[] {
  const pos: number[] = [], up = (a: Spot2, b: Spot2, y0: number, y1: number): void => { const [ax, az] = at(...a), [bx, bz] = at(...b); pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az); };
  const round = (p: readonly Spot2[], y0: number, y1: number): void => { const q = outward(p); q.forEach((a, i) => up(a, q[(i + 1) % q.length], y0, y1)); };
  const flat = (p: readonly Spot2[], y: number, down: boolean): void => { const m = new Mesher(0, 0, true); lid(m, p, y, 'flat', [0, 0, 0], down); const part = m.part(); if (part) for (const i of part.idx!) pos.push(part.pos[i * 3], part.pos[i * 3 + 1], part.pos[i * 3 + 2]); };
  round(DEPOT, STORE, DEPOT_TOP); flat(DEPOT, DEPOT_TOP, false); flat(DEPOT, STORE, true); if (!place.there) { for (const { at: [u, v], r, high } of PILLARS) if (v < -10) round([[u - r, v - r], [u + r, v - r], [u + r, v + r], [u - r, v + r]], 1.5, high); return pos; }
  round(HALL, 1.5, SOFFIT); for (const f of FEET) round(f.ring, 1, f.y1);
  for (const b of BLOCKS) { round(b.ring, SOFFIT, b.y1); flat(b.ring, b.y1, false); flat(b.ring, SOFFIT, true); }
  for (const { at: [u, v], r, high } of PILLARS) round([[u - r, v - r], [u + r, v - r], [u + r, v + r], [u - r, v + r]], 1.5, high);
  for (let i = 1; i < CURVE.length; i++) up(CURVE[i - 1], CURVE[i], 2, 3.5 + CURVE_UP);
  round([[FOOT.u - FOOT.half, FOOT.v0], [FOOT.u + FOOT.half, FOOT.v0], [FOOT.u + FOOT.half, FOOT.v1], [FOOT.u - FOOT.half, FOOT.v1]], FOOT.y - 0.5, FOOT.top);
  // The fence between the lane of the buses and that along the street.
  up([12.6, 33.52], [105.6, 33.52], 2, 4.4);
  return pos;
}
