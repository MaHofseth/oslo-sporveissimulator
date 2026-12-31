/** Room for the trains among what grows: how far a tree, a hedge, a tuft of grass or a garden fence stands from the tracks, tunnels too, and from the depots' halls. No graphics. */
import { inside } from './index2d';
import type { Tracks } from './tracks';

/** Nothing green reaches nearer the middle of an open track than this, metres. */
export const CLEAR = 1.9;
/** Land this little under a tunnel's lid is still the ground on top of it. */
const LEVEL = 0.3;
/** Squares of so many metres, and how far from a tunnel a crown may reach it. */
const C = 10, REACH = 9;
/** So much room is left between a crown and the wall of a hall. */
const WALL = 0.3;
const cell = (i: number, j: number): number => (i + 5000) * 20000 + j + 5000;

/**
 * How far it is to the middle of the nearest track, as `tracks.distance`, which leaves out the metro's tunnels: they are nothing to the town on top of them.
 * But where the land lies lower than a tunnel's lid (by its mouth, or where the map has the land as low as the rails) what grows there would stand in the tunnel.
 * There it is 0 inside, and beside it CLEAR more than it is to the wall.
 * The same goes for `halls`, whatever the land: one drives into a depot, and would see a crown that reaches through its wall or roof from inside. And for a bank between upright walls.
 */
export function planting(tracks: Pick<Tracks, 'distance'>, tubes: ReturnType<Tracks['tunnelled']>, height: (x: number, z: number) => number, halls: readonly (readonly number[])[] = []): (x: number, z: number) => number {
  const cells = new Map<number, { p: number[]; high: number; by: number }[]>();
  for (const { p, high, by } of [...tubes.map(({ q, high }) => ({ p: q.flatMap((c) => [c.x, c.z]), high, by: CLEAR })), ...halls.map((p) => ({ p: [...p], high: Infinity, by: CLEAR - WALL }))]) {
    const at = (v: number): number => Math.floor(v / C), xs = p.filter((_, i) => i % 2 === 0), zs = p.filter((_, i) => i % 2);
    for (let i = at(Math.min(...xs) - REACH); i <= at(Math.max(...xs) + REACH); i++) for (let j = at(Math.min(...zs) - REACH); j <= at(Math.max(...zs) + REACH); j++) { const k = cell(i, j), l = cells.get(k); if (l) l.push({ p, high, by }); else cells.set(k, [{ p, high, by }]); }
  }
  return (x, z) => {
    const open = tracks.distance(x, z), near = cells.get(cell(Math.floor(x / C), Math.floor(z / C))); if (!near) return open;
    const y = height(x, z); let room = Infinity;
    for (const { p, high, by } of near) {
      if (y >= high - LEVEL) continue;
      if (inside(x, z, p)) return 0;
      let wall = Infinity;
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        const dx = p[i] - p[j], dz = p[i + 1] - p[j + 1], u = x - p[j], v = z - p[j + 1], t = Math.max(0, Math.min(1, (u * dx + v * dz) / (dx * dx + dz * dz || 1)));
        wall = Math.min(wall, (u - t * dx) ** 2 + (v - t * dz) ** 2);
      }
      room = Math.min(room, by + Math.sqrt(wall));
    }
    return Math.min(open, room);
  };
}
