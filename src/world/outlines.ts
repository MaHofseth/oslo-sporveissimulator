/** Where the houses of the town stand, by the outlines on the map: for whoever must know for certain whether a place is in one. */
import { inside } from './index2d';

interface House { p: number[]; o: number[][] }
/** The outlines of some houses in one row of numbers, for handing over: for each how many rings it has, and for each ring how many numbers and then those. The first ring is the outside, the others are yards. */
export function packed(list: Iterable<{ p: readonly number[]; o?: readonly (readonly number[])[] }>): Float32Array {
  const out: number[] = []; for (const { p, o = [] } of list) if (p.length > 5) { out.push(1 + o.length); for (const r of [p, ...o]) { out.push(r.length); for (const v of r) out.push(v); } } return Float32Array.from(out);
}
const SIZE = 20, cell = (x: number, z: number): number => Math.floor(x / SIZE) * 100003 + Math.floor(z / SIZE);

export class Outlines {
  /** By square of the town, and in that by smaller ones: a house may reach into the next square. */
  private readonly squares = new Map<string, Map<number, House[]>>();
  set(key: string, flat: Float32Array): void {
    const cells = new Map<number, House[]>(); this.squares.set(key, cells);
    for (let i = 0; i < flat.length;) {
      const rings: number[][] = []; for (let n = flat[i++]; n > 0; n--) { const l = flat[i++]; rings.push(Array.from(flat.subarray(i, i + l))); i += l; }
      const [p, ...o] = rings, h = { p, o }; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let k = 0; k < p.length; k += 2) { x0 = Math.min(x0, p[k]); x1 = Math.max(x1, p[k]); z0 = Math.min(z0, p[k + 1]); z1 = Math.max(z1, p[k + 1]); }
      for (let a = Math.floor(x0 / SIZE); a <= Math.floor(x1 / SIZE); a++) for (let b = Math.floor(z0 / SIZE); b <= Math.floor(z1 / SIZE); b++) { const c = a * 100003 + b, l = cells.get(c); if (l) l.push(h); else cells.set(c, [h]); }
    }
  }
  drop(key: string): void { this.squares.delete(key); }
  /** Whether a place is in a house, and not in a yard of it. */
  has(x: number, z: number): boolean {
    const c = cell(x, z); for (const cells of this.squares.values()) for (const { p, o } of cells.get(c) ?? []) if (inside(x, z, p) && !o.some((r) => inside(x, z, r))) return true; return false;
  }
}
