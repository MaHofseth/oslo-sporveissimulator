/** What stands in a square of the town and can be knocked over: its trees, and what else is drawn as a part of something larger, with which corners and triangles are its own. */
import type { BufferGeometry, InstancedMesh, Mesh } from 'three';
import type { What } from './table';

/** Numbers for each: what it is, x, y of its foot, z, how high, half its length as a vector (0, 0 for a post), then for each of three shapes, from and to: corners, and places in the index. */
export const ROW = 19;
interface Making { readonly count: number; readonly idx: { readonly length: number } }
/** Taken down by whoever draws them, one after the other. */
export class Notes {
  readonly rows: number[] = [];
  /** Remembers where a thing begins: call what comes back once it is drawn. It may be drawn in up to three shapes, as a post and the picture on it. */
  begin(...shapes: Making[]): (what: What, x: number, y: number, z: number, high: number, ex?: number, ez?: number) => void {
    const at = [0, 1, 2].map((i) => (shapes[i] ? [shapes[i].count, shapes[i].idx.length] : [0, 0]));
    return (what, x, y, z, high, ex = 0, ez = 0) => { this.rows.push(what, x, y, z, high, ex, ez); at.forEach(([v, k], i) => this.rows.push(v, shapes[i]?.count ?? 0, k, shapes[i]?.idx.length ?? 0)); };
  }
}

/** Trees of one kind in a quarter of a square. `far` is the mesh that has them from further away, as they were put there one quarter after the other, and `tall` how many of these are in it: bushes are not. */
export interface Wood { mesh: InstancedMesh; kind: string; tall: number; far?: InstancedMesh; from: number }
/** A mesh with more than one thing in it, and the shape it came with, which it may have changed since (damage.ts). */
export interface Shape { mesh: Mesh; geometry: BufferGeometry }
/** Notes for things that are drawn in the first of these meshes, and maybe the others. `walls`: they are among the walls of the town. */
export interface Row { rows: Float32Array; shapes: [Shape, Shape?, Shape?]; walls?: boolean; /** The second shape is the chunk's signs. */ signs?: boolean }
/** A chunk, or a few stops. `x`, `y` and `z` are where its shapes lie. */
export interface Square { key: string; x: number; y?: number; z: number; woods: Wood[]; rows: Row[] }
