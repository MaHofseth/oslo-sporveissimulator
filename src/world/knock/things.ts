/** What stands in a square of the town and can be knocked over: its trees, and what else is drawn as a part of something larger, with which corners and triangles are its own. */
import type { BufferGeometry, InstancedMesh, Mesh } from 'three';
import type { What } from './table';

/** Numbers for each: what it is, x, y of its foot, z, how high, half its length as a vector (0, 0 for a post), then for two shapes, from and to: corners, and places in the index. */
export const ROW = 15;
interface Making { readonly count: number; readonly idx: { readonly length: number } }
/** Taken down by whoever draws them, one after the other. */
export class Notes {
  readonly rows: number[] = [];
  /** Remembers where a thing begins: call what comes back once it is drawn. It may be drawn in two shapes, as a post and the picture on it. */
  begin(first: Making, second?: Making): (what: What, x: number, y: number, z: number, high: number, ex?: number, ez?: number) => void {
    const at = [first, second].map((m) => (m ? [m.count, m.idx.length] : [0, 0]));
    return (what, x, y, z, high, ex = 0, ez = 0) => { this.rows.push(what, x, y, z, high, ex, ez); [first, second].forEach((m, i) => this.rows.push(at[i][0], m ? m.count : 0, at[i][1], m ? m.idx.length : 0)); };
  }
}

/** Trees of one kind in a quarter of a square. `far` is the mesh that has them from further away, as they were put there one quarter after the other, and `tall` how many of these are in it: bushes are not. */
export interface Wood { mesh: InstancedMesh; kind: string; tall: number; far?: InstancedMesh; from: number }
/** A mesh with more than one thing in it, and the shape it came with, which it may have changed since (damage.ts). */
export interface Shape { mesh: Mesh; geometry: BufferGeometry }
/** Notes for things that are drawn in the first of these meshes, and maybe the second. */
export interface Row { rows: Float32Array; shapes: [Shape, Shape?] }
export interface Square { key: string; x: number; z: number; woods: Wood[]; rows: Row[] }
