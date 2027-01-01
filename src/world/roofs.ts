/** The earth over the mouths of streets' tunnels (mouths.ts) as something to stand on: how high it lies at a place. The worker asks for its trees, and the game for people and wheels. No graphics. */
import type { Part } from './mesh';

/** Triangles with their corner at (x0, z0), three corners each. */
export interface Roof { x: number; z: number; pos: Float32Array; idx: Uint16Array | Uint32Array }
export const roofOf = (earth: Part | undefined, x: number, z: number): Roof | undefined => (earth?.idx?.length ? { x, z, pos: earth.pos.slice(), idx: earth.idx.slice() } : undefined);

const CELL = 5, WIDE = 4096;
/** Finds its height: the highest of its triangles there, or undefined beside it. */
export function topOf({ x: x0, z: z0, pos, idx }: Roof): (x: number, z: number) => number | undefined {
  const cells = new Map<number, number[]>(), at = (i: number, j: number): number => (i + WIDE / 2) * WIDE + j + WIDE / 2;
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], span = (k: number): [number, number] => [Math.floor(Math.min(pos[a + k], pos[b + k], pos[c + k]) / CELL), Math.floor(Math.max(pos[a + k], pos[b + k], pos[c + k]) / CELL)], [i0, i1] = span(0), [j0, j1] = span(2);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = at(i, j), l = cells.get(k); if (l) l.push(t); else cells.set(k, [t]); }
  }
  return (x, z) => {
    const px = x - x0, pz = z - z0; let best: number | undefined;
    for (const t of cells.get(at(Math.floor(px / CELL), Math.floor(pz / CELL))) ?? []) {
      const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], ux = pos[b] - pos[a], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vz = pos[c + 2] - pos[a + 2], d = ux * vz - uz * vx; if (Math.abs(d) < 1e-7) continue;
      const wx = px - pos[a], wz = pz - pos[a + 2], u = (wx * vz - wz * vx) / d, v = (ux * wz - uz * wx) / d; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
      const y = pos[a + 1] + (pos[b + 1] - pos[a + 1]) * u + (pos[c + 1] - pos[a + 1]) * v; if (best === undefined || y > best) best = y;
    }
    return best;
  };
}

/** Those of the squares of the map that are in the game. */
class Roofs {
  private readonly tops = new Map<string, ReturnType<typeof topOf>>();
  private size = 500;
  open(size: number): void { this.size = size; this.tops.clear(); }
  add(key: string, r?: Roof): void { if (r) this.tops.set(key, topOf(r)); else this.tops.delete(key); }
  /** What one stands on, where the ground is `h` high. */
  over(x: number, z: number, h: number): number { if (!this.tops.size) return h; const y = this.tops.get(`${Math.floor(x / this.size)}_${Math.floor(z / this.size)}`)?.(x, z); return y !== undefined && y > h ? y : h; }
}
export const roofs = new Roofs();
