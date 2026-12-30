/** Where the van waits when no street comes near the platform: on the ground beside it, somewhere it can drive to and from. No graphics here. */
import type { Street } from '../world/traffic/drivers';
import { HULL, type Ground } from './physics';

type At = { x: number; z: number };
export interface Stand { x: number; y: number; z: number; dx: number; dz: number }

const CELL = 1.5, STEEP = 0.45; // metres: how far apart the places tried are, and how much the ground may rise from one to the next
const MOST = 12000; // places tried at the most
const LEAN = 0.4; // metres from one end of the van to the other where it stands
const BESIDE = 7; // so near the middle of the tram there is nothing left to gain
const RAILS = 3.5; // metres from the middle of any track: a metro train is wider than a tram
const TURNS = [0, 0.5, 0.25, -0.25].map((t) => t * Math.PI);
const ROOM = HULL.r + 0.15;

/**
 * Drives out from a place on a street, over whatever ground the van gets along, always on from the place nearest the tram, and finds the
 * nearest one with room to stand: off the `rails` and off the `streets`. `by` is the middle of the tram, front first, with heights where they count.
 */
export function besideTram(ground: Ground, from: { x: number; y: number; z: number }, by: readonly (At & { y?: number })[], rails: readonly At[], streets: Iterable<Street>, low = -Infinity): Stand | undefined {
  /** The nearest part of the tram, and how far away that is. */
  const near = (x: number, z: number) => { let k = 0, off = Infinity; for (let i = 0; i < by.length; i++) { const d = Math.hypot(by[i].x - x, by[i].z - z); if (d < off) { off = d; k = i; } } return { k, off }; };
  const free = (x: number, z: number, y: number) => !ground.touch(x, z, ROOM, y + 0.4, y + 2), roads = [...streets];
  const queue: { i: number; j: number; y: number }[][] = [], seen = new Set<string>();
  const add = (i: number, j: number, y: number) => { seen.add(`${i},${j}`); (queue[Math.floor(near(from.x + i * CELL, from.z + j * CELL).off)] ??= []).push({ i, j, y }); };
  let best: Stand | undefined, least = Infinity;
  add(0, 0, from.y);
  for (let n = 0; n < MOST && least > BESIDE; n++) {
    const at = queue.find((q) => q?.length)?.pop();
    if (!at) break;
    const x = from.x + at.i * CELL, z = from.z + at.j * CELL, { k, off } = near(x, z), up = by[k].y;
    const cost = off + (up === undefined ? 0 : 2 * Math.max(0, Math.abs(at.y - up) - 1));
    if (cost < least) {
      const a = by[Math.max(0, k - 1)], b = by[Math.min(by.length - 1, k + 1)], l = Math.hypot(a.x - b.x, a.z - b.z), ux = l ? (a.x - b.x) / l : 1, uz = l ? (a.z - b.z) / l : 0;
      for (const t of TURNS) {
        const dx = ux * Math.cos(t) - uz * Math.sin(t), dz = ux * Math.sin(t) + uz * Math.cos(t), y = stands(x, at.y, z, dx, dz);
        if (y === undefined) continue;
        best = { x, y, z, dx, dz }; least = cost;
        break;
      }
    }
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if ((i || j) && !seen.has(`${at.i + i},${at.j + j}`)) {
      const u = x + i * CELL, v = z + j * CELL, y = ground.height(u, v, at.y);
      if (y !== undefined && y > low && Math.abs(y - at.y) < STEEP * Math.hypot(i, j) && free(u, v, y) && free((x + u) / 2, (z + v) / 2, y)) add(at.i + i, at.j + j, y);
    }
  }
  return best;

  /** The height it stands at, if there is room for all of it and the ground is about level. */
  function stands(x: number, y: number, z: number, dx: number, dz: number): number | undefined {
    const at = HULL.at.map((f) => ({ x: x + dx * f, z: z + dz * f })), ys = at.map((p) => ground.height(p.x, p.z, y));
    if (ys.some((h) => h === undefined || h <= low) || Math.max(...(ys as number[])) - Math.min(...(ys as number[])) > LEAN) return undefined;
    if (at.some((p, i) => !free(p.x, p.z, ys[i]!) || rails.some((r) => Math.hypot(r.x - p.x, r.z - p.z) < RAILS) || roads.some((s) => on(s, p)))) return undefined;
    return ys[1];
  }
}

/** Whether somebody at a place would stand in the way on a street. */
function on({ p, w }: Street, { x, z }: At): boolean {
  for (let i = 0; i + 3 < p.length; i += 2) {
    const ux = p[i + 2] - p[i], uz = p[i + 3] - p[i + 1], t = Math.max(0, Math.min(1, ((x - p[i]) * ux + (z - p[i + 1]) * uz) / (ux * ux + uz * uz || 1)));
    if (Math.hypot(p[i] + ux * t - x, p[i + 1] + uz * t - z) < w / 2 + HULL.r) return true;
  }
  return false;
}
