/** Lays marks on the ground as one mesh: cut where the triangles of the ground meet, so that they neither float nor sink in. */
import { corners, Grown } from '../../grown';
import { FINE } from '../land';
import { sphereOf, type Part } from '../mesh';
import type { Mark } from './marks';
import { type Ring, facets } from './shape';

const LIFT = 0.006, GRID = 10, TIGHT = 5; // the ground is drawn in squares of 10 m, and of 5 m where it is FINE

/**
 * For a chunk whose corner is at (x0, z0). `height` is the ground as drawn, or nothing beyond the edge of the map, where marks end, too. `mark`
 * holds half the size of each, its kind and its chance. `split(p, put)` cuts a piece further where the car roads have the ground cut
 * (street/laid.ts).
 */
export function lay(marks: readonly Mark[], x0: number, z0: number, height: (x: number, z: number) => number | undefined, split: (p: Ring, put: (p: Ring) => void) => void = (p, put) => put(p)): Part | undefined {
  const pos = new Grown(Float32Array), nor = new Grown(Int8Array), uv = new Grown(Float32Array), mark = new Grown(Float32Array), idx = new Grown(Uint32Array);
  for (const m of marks) {
    const here = height(m.x, m.z); if (here === undefined) continue;
    const D = 5, at = (x: number, z: number): number => height(x, z) ?? here, nx = at(m.x - D, m.z) - at(m.x + D, m.z), nz = at(m.x, m.z - D) - at(m.x, m.z + D), l = Math.hypot(nx, 2 * D, nz) / 127, tight = FINE.some((b) => m.x >= b[0] && m.z >= b[1] && m.x < b[2] && m.z < b[3]);
    const put = (p: Ring): void => {
      const first = pos.length / 3, n = p.length / 2; let turn = 0, mx = 0, mz = 0;
      for (let i = 0; i < p.length; i += 2) { mx += p[i] / n; mz += p[i + 1] / n; }
      // Asked a hair towards its middle, as a corner on the line between two pieces of map belongs to the other one.
      const ys: number[] = []; for (let i = 0; i < p.length; i += 2) { const y = height(p[i] + (mx - p[i]) * 1e-3, p[i + 1] + (mz - p[i + 1]) * 1e-3); if (y === undefined) return; ys.push(y); }
      for (let i = 0; i < p.length; i += 2) {
        const x = p[i], z = p[i + 1], dx = x - m.x, dz = z - m.z, j = (i + 2) % p.length;
        turn += x * p[j + 1] - p[j] * z;
        pos.three(x - x0, ys[i / 2] + LIFT, z - z0); nor.four(nx / l, (2 * D) / l, nz / l, 0);
        uv.two(dx * m.ux + dz * m.uz + m.at, dz * m.ux - dx * m.uz); mark.four(m.hu, m.hv, m.kind, m.own);
      }
      for (let i = 2; i < n; i++) if (turn < 0) idx.three(first, first + i - 1, first + i); else idx.three(first, first + i, first + i - 1); // facing up
    };
    facets(m.ring, tight ? TIGHT : GRID, (p) => split(p, put)); // and where the roads have the ground cut (ROAD2)
  }
  if (!idx.length) return undefined;
  const count = pos.length / 3, all = pos.done();
  return { pos: all, nor: nor.done(), uv: uv.done(), mark: mark.done(), idx: corners(idx, count), sphere: sphereOf(all) };
}
