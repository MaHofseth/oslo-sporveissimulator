/** The rails that pass under a bridge, for the walls under it: none of them may stand in a train's way (model.ts). */
import type { NetworkData } from '../../map';

/** The nearest track within `by` metres of a place that passes lower than `y`: the height of its rails, and whether it lies in a tunnel. */
export type Under = (x: number, z: number, y: number, by: number) => { y: number; tunnel: boolean } | undefined;
type Edges = Pick<NetworkData, 'edges'>['edges'];
type Piece = readonly [ax: number, az: number, ay: number, bx: number, bz: number, by: number, tunnel: boolean];
/** How much lower at least the rails lie than a road that passes over them. */
const ROOM = 3;

/** All tracks near a box, asked for the first time somebody wants to know. */
export function tracksUnder(edges: Edges, box: readonly [number, number, number, number]): Under {
  const M = 5; let all: Piece[] | undefined;
  const near = (): Piece[] => edges.flatMap((e) => e.y.slice(1).flatMap((y, i): Piece[] => {
    const [ax, az, bx, bz] = [e.p[i * 2], e.p[i * 2 + 1], e.p[i * 2 + 2], e.p[i * 2 + 3]];
    return Math.max(ax, bx) < box[0] - M || Math.min(ax, bx) > box[2] + M || Math.max(az, bz) < box[1] - M || Math.min(az, bz) > box[3] + M ? [] : [[ax, az, e.y[i], bx, bz, y, !!e.tunnel]];
  }));
  return (x, z, y, by) => {
    let best: ReturnType<Under>, least = by;
    for (const [ax, az, ay, bx, bz, end, tunnel] of (all ??= near())) {
      const ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))), d = Math.hypot(ax + ux * t - x, az + uz * t - z), h = ay + (end - ay) * t;
      if (d < least && h < y - ROOM) { least = d; best = { y: h, tunnel }; }
    }
    return best;
  };
}
