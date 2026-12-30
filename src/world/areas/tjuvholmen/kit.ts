import { Kit, area, type Place, type Spot, type V3 } from '../bjorvika/kit';
import { FACES, LAYER, type Skin } from './surfaces';

export { area, grow, type Spot, type V3 } from '../bjorvika/kit';
/** Level surfaces lie along the canals. */
export const HERE: Place<Skin> = { origin: { x: -240, z: 1090 }, sizes: FACES, layer: LAYER, along: [0.7071, 0, -0.7071] };
export type Kit3 = Kit<Skin>;
export const kit = (): Kit3 => new Kit<Skin>(HERE);

export const length = (a: Spot, b: Spot): number => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const lerp = (a: Spot, b: Spot, t: number): Spot => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** What a skin is when a wall is too short for a window. */
const TRIM: Partial<Record<Skin, string>> = { umber: '#8c6857', works: '#a0543d', gold: '#b48a5a', pale: '#d6d0c4', dark: '#3a3e40', white: '#ebeae6', slate: '#a7a7a4', verdigris: '#6fa695', cedar: '#8c3f26', ribbons: '#dedcd6', board: '#77706a', steel: '#5b6166', hall: '#c9ced0', rouge: '#a3352c', offices: '#8f7a63', shop: '#2a2e30' };

/** Where a wall lies in the run it is part of: a front goes on round a bend that is not sharp, as at the round houses. */
export interface Run { a: Spot; cum: number; len: number }
/** An upright wall with a whole number of windows. Storeys are counted from `foot`; `out` is any point on the outer side. */
export function front(k: Kit3, a: Spot, b: Spot, y0: number, y1: number, skin: Skin, out: V3, { css = '#ffffff', foot = y0, storey = 0, shade = 1, run }: { css?: string; foot?: number; storey?: number; shade?: number; run?: Run } = {}): void {
  const l = length(a, b), all = run?.len ?? l; if (l < 0.05 || y1 - y0 < 0.02) return;
  const { w, h, bays, floors } = FACES[skin], c: V3[] = [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]];
  if (bays && all < (w / bays) * 0.55) { k.face('plain', c, out, TRIM[skin] ?? css, { k: shade }); return; }
  const from = run?.a ?? a, bay = bays ? w / bays : 0, wide = bays ? all / (Math.max(1, Math.round(all / bay)) * bay) : 1, tall = storey && floors ? storey / (h / floors) : 1;
  k.from = [from[0], foot, from[1]];
  // So many whole sheets to the side looks the same by day, but other windows are lit at night.
  const salt = Math.abs(Math.round(from[0] * 7 + from[1] * 13)) % 61;
  // Surfaces run to the right for whoever looks at the wall.
  const right = (b[0] - a[0]) * out[2] - (b[1] - a[1]) * out[0] > 0 ? 1 : -1;
  k.face(skin, c, out, css, { wide, tall, k: shade, shift: [right * (run?.cum ?? 0) + (bays ? salt * w * wide : 0), 0] });
}
/** The runs of an outline: for every side the corner it begins at, how far along its run that is, and how long the run is. */
export function runs(p: readonly Spot[], bend = 0.5): Run[] {
  const n = p.length, l = p.map((a, i) => length(a, p[(i + 1) % n])), way = p.map((a, i) => Math.atan2(p[(i + 1) % n][1] - a[1], p[(i + 1) % n][0] - a[0]));
  const sharp = way.map((w, i) => { const d = Math.abs(w - way[(i + n - 1) % n]); return Math.min(d, Math.PI * 2 - d) > bend; }), first = Math.max(0, sharp.indexOf(true)), out: Run[] = Array(n);
  let group: number[] = []; const close = (): void => { const len = group.reduce((s, i) => s + l[i], 0); let cum = 0; for (const i of group) { out[i] = { a: p[i], cum, len }; cum += l[i]; } group = []; };
  for (let j = 0; j < n; j++) { const i = (first + j) % n; if (sharp[i] && group.length) close(); group.push(i); } close();
  return out;
}
/** Which way is out of an outline at one of its sides. */
export function outward(p: readonly Spot[], i: number): V3 { const a = p[i], b = p[(i + 1) % p.length], s = Math.sign(area(p)), l = length(a, b) || 1; return [((b[1] - a[1]) / l) * s, 0, ((a[0] - b[0]) / l) * s]; }
/** A level bar with a square section between two spots: steel, slabs and handrails. */
export function bar(k: Kit3, a: V3, b: V3, half: number, high: number, css: string, skin: Skin = 'plain'): void {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = (-(b[2] - a[2]) / l) * half, nz = ((b[0] - a[0]) / l) * half;
  k.from = a;
  for (const s of [1, -1]) k.face(skin, [[a[0] + nx * s, a[1], a[2] + nz * s], [b[0] + nx * s, b[1], b[2] + nz * s], [b[0] + nx * s, b[1] + high, b[2] + nz * s], [a[0] + nx * s, a[1] + high, a[2] + nz * s]], [nx * s, 0, nz * s], css);
  for (const [y, s] of [[high, 1], [0, -1]] as const) k.face(skin, [[a[0] + nx, a[1] + y, a[2] + nz], [b[0] + nx, b[1] + y, b[2] + nz], [b[0] - nx, b[1] + y, b[2] - nz], [a[0] - nx, a[1] + y, a[2] - nz]], [0, s, 0], css, { k: s > 0 ? 1 : 0.7 });
}
