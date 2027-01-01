/** Portals where the wide streets go down into tunnels that are not modelled: a dark opening in a concrete front, with the ground sloping down behind it. */
import { Mesher, rgb, type Vec } from './mesh';
import { TURF } from './mound';

const CLEAR = 4.7, TOP = 5.8, PIER = 0.7, LONG = 24, DEEP = 1.2, ROUND = 6, LEAST = 8, BANK = 16, BESIDE = 4, RIM = 0.35, OUT = 8, SHUT = 1.8; // the opening, the front and its sides, how far back the slope goes, how far in the dark begins, within how far a bank is one it goes in under, and how much higher than the road the land at its sides may be and still count as what it stands on, and the edge on top
const CONCRETE = rgb('#a9a69d'), EDGE = rgb('#c3c0b6'), DARK = rgb('#0b0c0e'), GATE = rgb('#2f3337'), SHADE = rgb('#4b4a47'), PAVING = rgb('#a39d92');

export interface Mouth { x: number; z: number; dx: number; dz: number; w: number; /** How long the tunnel is. */ run: number }
export interface Place { height(x: number, z: number): number; /** A house, a track or anything else that must stay free. */ taken(x: number, z: number): boolean; street(x: number, z: number): boolean; /** In the middle of town, and no park: what lies over the tunnel is paved. */ town?(x: number, z: number): boolean }

export const mouthsOf = (rows: readonly number[] = []): Mouth[] =>
  Array.from({ length: rows.length / 6 }, (_, i) => { const [x, z, dx, dz, w, run] = rows.slice(i * 6, i * 6 + 6); return { x, z, dx, dz, w, run }; });

/**
 * How far back from the mouth there is room, in metres: 0 where something else stands there. Where the land rises over its front close behind, streets are not in the way:
 * they are its own street's round end, and the one it goes in under. It then goes as far back as that slope.
 */
export function room(m: Mouth, { taken, street, height }: Pick<Place, 'taken' | 'street' | 'height'>): number {
  const half = m.w / 2 + PIER, most = Math.min(LONG, m.run / 2), at = (a: number, b: number): [number, number] => [m.x + m.dx * a - m.dz * b, m.z + m.dz * a + m.dx * b];
  const free = (a: number, streets: boolean): boolean => { for (let b = -half; b <= half + 0.01; b += half / 6) { const [x, z] = at(a, b); if (taken(x, z) || (streets && a > ROUND && street(x, z))) return false; } return true; }; // the street that goes in has a round end, which lies under the portal
  let a = 1; while (a <= most && free(a, true)) a++;
  if (a > LEAST) return Math.min(a - 1, most);
  const top = height(...at(-1, 0)) + TOP - 0.5; /* its edge may stand up a little, as a parapet */ let slope = 1; while (slope <= BANK && [-half, 0, half].some((b) => height(...at(slope, b)) < top)) slope++;
  const long = Math.max(LEAST, slope); if (slope > BANK || long > m.run / 2) return a - 1;
  for (let k = a; k <= long; k++) if (!free(k, false) && [-half, 0, half].some((b) => height(...at(k, b)) < top)) return a - 1;
  return long;
}

/**
 * The mouth where its opening is clear. Where the wall of the street above runs slantwise over the road's end it would stand in the opening, so the front comes out
 * along the road, by OUT metres at most, to where the road is level over its whole width.
 */
export function clear(m: Mouth, height: Place['height'], beside = BESIDE): Mouth {
  const road = height(m.x - m.dx, m.z - m.dz), high = (a: number, by: number): boolean => { for (let b = -m.w / 2; b <= m.w / 2 + 0.01; b += m.w / 12) if (height(m.x + m.dx * a - m.dz * b, m.z + m.dz * a + m.dx * b) > road + by) return true; return false; };
  const shut = (back: number, by: number): boolean => { for (let a = DEEP + 0.8; a > 0; a -= 0.5) if (high(a - back, by)) return true; return false; };
  if (!shut(0, beside)) return m;
  for (let back = 0.5; back <= OUT; back += 0.5) if (!shut(back, 1)) return { ...m, x: m.x - m.dx * back, z: m.z - m.dz * back };
  return m;
}

/** Draws one portal, or a shut gate where the land is too low for one; false where there is room for neither. */
export function portal(to: Mesher, mouth: Mouth, place: Place, /** Takes the grass over it, for the ground (mound.ts). */ turf = to): boolean {
  const m = clear(mouth, place.height);
  const long = room(m, place);
  if (long < LEAST) return gate(to, mouth, place, turf);
  const half = m.w / 2, out = half + PIER, road = place.height(m.x - m.dx, m.z - m.dz);
  // It stands on the road that goes in (or the higher one of two side by side); beside that the land may already be the street above, held up by a wall.
  const g = Math.max(road, ...[-half, 0, half].map((b) => place.height(m.x - m.dz * b, m.z + m.dx * b)).filter((h) => h < road + BESIDE));
  // Its top, with the edge on it, is level with a street close above, or that edge would stand up in it.
  const back = Math.min(...[-half, 0, half].map((b) => place.height(m.x + m.dx * long - m.dz * b, m.z + m.dz * long + m.dx * b))) - g - RIM, high = back > CLEAR + 0.3 && back < TOP ? back : TOP;
  const at = (a: number, b: number, y: number): Vec => [m.x + m.dx * a - m.dz * b, y, m.z + m.dz * a + m.dx * b];
  const low = (a: number, b: number) => { const p = at(a, b, 0); return place.height(p[0], p[2]) - 0.4; };
  const sloping = long > 12, land = Math.min(...[-out, 0, out].map((b) => low(long, b))) + 0.35;
  // A short one goes up to the land behind it, if that is higher: else the land would stand round the lid as a step.
  const end = sloping ? Math.max(low(long, -out), low(long, out)) + 0.3 : Math.max(g + high, Math.min(land, g + high + (long - DEEP) / 2));
  // The front: two piers and the beam over them, each with the sides that show in the opening.
  for (const s of [-1, 1]) to.box(...at(DEEP / 2, s * (half + PIER / 2), g - 0.5), m.dx, m.dz, PIER, high + 0.5, DEEP, CONCRETE);
  to.box(...at(DEEP / 2, 0, g + CLEAR), m.dx, m.dz, m.w, high - CLEAR, DEEP, CONCRETE);
  to.box(...at(DEEP / 2 - 0.1, 0, g + high), m.dx, m.dz, m.w + PIER * 2 + 0.3, RIM, DEEP + 0.3, EDGE);
  to.quad(at(DEEP, -half, g - 0.4), at(DEEP, half, g - 0.4), at(DEEP, half, g + CLEAR), at(DEEP, -half, g + CLEAR), DARK);
  // The ground over it, and walls down to the ground on both sides.
  const stony = !!place.town?.(m.x + m.dx * LEAST, m.z + m.dz * LEAST); (stony ? to : turf).quad(at(DEEP, -out, g + high), at(DEEP, out, g + high), at(long, out, end), at(long, -out, end), stony ? PAVING : TURF);
  to.quad(at(long, -out, low(long, -out)), at(DEEP, -out, low(DEEP, -out)), at(DEEP, -out, g + high), at(long, -out, end), SHADE);
  to.quad(at(DEEP, out, low(DEEP, out)), at(long, out, low(long, out)), at(long, out, end), at(DEEP, out, g + high), SHADE);
  if (!sloping) to.quad(at(long, out, low(long, out)), at(long, -out, low(long, -out)), at(long, -out, end), at(long, out, end), CONCRETE);
  return true;
}

/**
 * Where a street ends at a bank or a wall too low to go in under: a front as high as the land behind it with a shut gate in it, and walls back to where that land begins,
 * over the whole width. False where there is no such bank, or something stands there.
 */
function gate(to: Mesher, mouth: Mouth, place: Place, turf: Mesher): boolean {
  const m = clear(mouth, place.height, 1), half = m.w / 2, out = half + PIER, g = place.height(m.x - m.dx, m.z - m.dz), sides = [-1, -0.5, 0, 0.5, 1].map((k) => k * out);
  const at = (a: number, b: number, y: number): Vec => [m.x + m.dx * a - m.dz * b, y, m.z + m.dz * a + m.dx * b], land = (a: number, b: number): number => { const p = at(a, b, 0); return place.height(p[0], p[2]); };
  let long = 0, top = 0;
  for (let a = 1; a <= BANK && !long; a++) {
    if (sides.some((b) => { const p = at(a, b, 0); return place.taken(p[0], p[2]); })) return false;
    const l = sides.map((b) => land(a, b)); if (Math.min(...l) > g + SHUT && Math.max(...l) - Math.min(...l) < 0.4) { long = a; top = Math.min(...l); }
  }
  if (!long || top > g + TOP) return false;
  const high = top - g - RIM, leaf = Math.min(high - 0.3, 3.2), foot = (a: number, b: number): number => Math.min(land(a, b), g) - 0.4;
  for (const s of [-1, 1]) to.box(...at(DEEP / 2, s * (half + PIER / 2), g - 0.5), m.dx, m.dz, PIER, high + 0.5, DEEP, CONCRETE);
  to.box(...at(DEEP / 2, 0, g + leaf), m.dx, m.dz, m.w, high - leaf, DEEP, CONCRETE);
  to.box(...at(DEEP / 2 - 0.1, 0, g + high), m.dx, m.dz, m.w + PIER * 2 + 0.3, RIM, DEEP + 0.3, EDGE);
  // The gate: two leaves a little way in, each of three boards with a dark line between.
  to.quad(at(0.5, -half, g - 0.4), at(0.5, half, g - 0.4), at(0.5, half, g + leaf), at(0.5, -half, g + leaf), DARK);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) to.box(...at(0.42, s * (half / 2 + 0.02), g + 0.08 + (k * (leaf - 0.08)) / 3), m.dx, m.dz, half - 0.1, (leaf - 0.08) / 3 - 0.05, 0.1, GATE);
  if (long <= DEEP) return true;
  const stony = !!place.town?.(m.x + m.dx * long, m.z + m.dz * long); (stony ? to : turf).quad(at(DEEP, -out, top - RIM), at(DEEP, out, top - RIM), at(long, out, top), at(long, -out, top), stony ? PAVING : TURF);
  to.quad(at(long, -out, foot(long, -out)), at(DEEP, -out, foot(DEEP, -out)), at(DEEP, -out, top - RIM), at(long, -out, top), SHADE);
  to.quad(at(DEEP, out, foot(DEEP, out)), at(long, out, foot(long, out)), at(long, out, top), at(DEEP, out, top - RIM), SHADE);
  return true;
}
