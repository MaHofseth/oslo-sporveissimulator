/** The mouths of the road tunnels in the town away from the lines (portals.ts): src/world/mouths.ts draws them, like all others. */
import type { Mouth } from '../../mouths';
import type { Walls } from '../../../car/walls';
import { PORTALS, TOP, type Portal } from './portals';

/** Metres: the front on either side of the opening, how far in the dark begins, and how far the walls go down into the ground. */
const FRONT = 0.9, IN = 0.6, DOWN = 2.5;
/** A place `f` metres in and `side` metres to the right of the middle. */
const spot = (p: Omit<Portal, 'name' | 'deep'>, f: number, side: number): readonly [number, number] => [p.x + p.dx * f - p.dz * side, p.z + p.dz * f + p.dx * side];

/** Nordtvetveien under Trondheimsveien at Kalbakken: too short for tools/portals.mjs and tools/mouths.mjs, but all that one sees there is the wall that it ends at. OpenStreetMap's places. */
const SHORT: readonly Mouth[] = [{ x: 7791, z: -3956, dx: 0.994, dz: 0.107, w: 8, run: 37 }, { x: 7828, z: -3952, dx: -0.994, dz: -0.107, w: 8, run: 37 }];

/** As mouths.ts knows them. */
export const townMouths = (): Mouth[] => [...SHORT, ...PORTALS.flatMap((p, set) => [p, ...(p.also ?? [])].map(({ x, z, dx, dz, half, y }) => ({ x, z, dx, dz, w: half * 2, run: Infinity, y, ...(p.also && { set }) })))];

/** There is no tunnel behind it: whoever drives or walks into one is stopped, but not those on top of it. */
export function mouthWalls(to: Walls, owner: unknown, p: Portal): void {
  const w = p.half + FRONT, put = (a: readonly [number, number], b: readonly [number, number]): void => to.add(owner, ...a, ...b, p.y - DOWN, p.y + TOP - 0.7);
  put(spot(p, IN / 2, -w), spot(p, IN / 2, w)); for (const side of [-w, w]) put(spot(p, 0, side), spot(p, p.deep, side));
  for (const q of p.also ?? []) to.add(owner, ...spot(q, IN / 2, -q.half - FRONT), ...spot(q, IN / 2, q.half + FRONT), q.y - DOWN, q.y + TOP - 0.7);
}
