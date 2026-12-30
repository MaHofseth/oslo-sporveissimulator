/**
 * How high the houses are, for the outside cameras: a map from above of everything solid, in squares of one metre, made from the shapes the town and
 * the areas have for that, a little at a time as they come near. What walls go round counts as house as well, as many shapes are walls alone,
 * and with them the yard in the middle of a block. Asking it costs next to nothing, as it is asked some hundred times a picture (clear.ts).
 */
import * as THREE from 'three';
import { lean } from '../phone';

/** From how far off shapes are taken in, and from where they are forgotten, metres. */
const [NEAR, GONE] = lean ? [180, 270] : [320, 520]; // four bytes for each square metre are 34 MB in the middle of town, and the camera goes no farther out than 160 m
/** The squares that the shapes themselves are found by. */
const CELL = 64;

const NOTHING = -32768, steps = (n: number): number => (n === NOTHING ? -Infinity : n / 50);
/** The heights over one shape: NONE where there is nothing. */
export class Patch {
  top: Float32Array;
  /** The same in two bytes a square, in steps of 2 cm, once nobody writes in it any more. */
  private packed?: Int16Array;
  constructor(readonly x: number, readonly z: number, readonly w: number, readonly h: number) { this.top = new Float32Array(w * h).fill(-Infinity); }
  at(x: number, z: number): number { const i = Math.floor(x) - this.x, j = Math.floor(z) - this.z; return i < 0 || j < 0 || i >= this.w || j >= this.h ? -Infinity : this.packed ? steps(this.packed[j * this.w + i]) : this.top[j * this.w + i]; }
  /** Half the room, for a phone. No roof is higher than 650 m. */
  pack(): this { this.packed = Int16Array.from(this.top, (y) => (y === -Infinity ? NOTHING : Math.min(32767, Math.max(NOTHING + 1, Math.ceil(y * 50))))); this.top = new Float32Array(0); return this; }
  private up(i: number, j: number, y: number): void { if (i < 0 || j < 0 || i >= this.w || j >= this.h) return; const k = j * this.w + i; if (y > this.top[k]) this.top[k] = y; }

  /** Lays a triangle in: every square it touches gets as high as it is there. */
  add(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number): void {
    ax -= this.x; bx -= this.x; cx -= this.x; az -= this.z; bz -= this.z; cz -= this.z;
    const most = Math.max(ay, by, cy), i0 = Math.floor(Math.min(ax, bx, cx)), i1 = Math.floor(Math.max(ax, bx, cx)), j0 = Math.floor(Math.min(az, bz, cz)), j1 = Math.floor(Math.max(az, bz, cz));
    if (i1 - i0 < 2 && j1 - j0 < 2) { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) this.up(i, j, most); return; }
    const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az), s = area < 0 ? -1 : 1;
    const e = [ax, az, bx, bz, cx, cz, ax, az], gx = area ? ((by - ay) * (cz - az) - (cy - ay) * (bz - az)) / area : 0, gz = area ? ((cy - ay) * (bx - ax) - (by - ay) * (cx - ax)) / area : 0, steep = (Math.abs(gx) + Math.abs(gz)) / 2;
    for (let j = Math.max(0, j0); j <= Math.min(this.h - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(this.w - 1, i1); i++) {
      const x = i + 0.5, z = j + 0.5; let on = true;
      for (let k = 0; k < 6 && on; k += 2) { const ux = e[k + 2] - e[k], uz = e[k + 3] - e[k + 1]; on = s * (ux * (z - e[k + 1]) - uz * (x - e[k])) >= -(Math.abs(ux) + Math.abs(uz)) / 2 - 1e-6; }
      if (on) this.up(i, j, Math.abs(area) < 1e-3 ? most : Math.min(most, ay + gx * (x - ax) + gz * (z - az) + steep));
    }
  }

  /** Takes away what is thin, such as masts, wires and railings: only what is three squares wide both ways stays. */
  *thin(): Generator<void> {
    const { w, h, top } = this, keep = new Uint8Array(w * h);
    for (let j = 1; j < h - 1; j++) { if (j % 16 === 0) yield; for (let i = 1; i < w - 1; i++) { let all = true; for (let k = 0; k < 9 && all; k++) all = top[(j - 1 + ((k / 3) | 0)) * w + i - 1 + (k % 3)] > -Infinity; if (all) for (let k = 0; k < 9; k++) keep[(j - 1 + ((k / 3) | 0)) * w + i - 1 + (k % 3)] = 1; } }
    for (let k = 0; k < w * h; k++) if (!keep[k]) top[k] = -Infinity;
  }

  /** Fills what is shut in all round, as high as most of what is round it. */
  *fill(): Generator<void> {
    const { w, h, top } = this, seen = new Uint8Array(w * h), stack: number[] = [];
    const spread = function* (k: number, found?: number[], rim?: number[]): Generator<void> {
      seen[k] = 1; stack.push(k); let n = 0;
      while (stack.length) {
        if ((++n & 4095) === 0) yield;
        const q = stack.pop()!, i = q % w, j = (q - i) / w; found?.push(q);
        for (let d = 0; d < 4; d++) {
          const u = i + (d === 0 ? 1 : d === 1 ? -1 : 0), v = j + (d === 2 ? 1 : d === 3 ? -1 : 0); if (u < 0 || v < 0 || u >= w || v >= h) continue;
          const o = v * w + u; if (top[o] > -Infinity) rim?.push(top[o]); else if (!seen[o]) { seen[o] = 1; stack.push(o); }
        }
      }
    };
    for (let i = 0; i < w; i++) for (const k of [i, (h - 1) * w + i]) if (!seen[k] && top[k] === -Infinity) yield* spread(k);
    for (let j = 0; j < h; j++) for (const k of [j * w, j * w + w - 1]) if (!seen[k] && top[k] === -Infinity) yield* spread(k);
    yield;
    for (let k = 0; k < w * h; k++) {
      if ((k & 8191) === 8191) yield;
      if (seen[k] || top[k] > -Infinity) continue;
      const found: number[] = [], rim: number[] = []; yield* spread(k, found, rim); rim.sort((a, b) => a - b);
      for (const q of found) top[q] = rim[rim.length >> 1];
    }
  }
}

/** Makes the heights over a shape of triangles, some at a time. `m` is its place in the world, column by column. `drawn`: it is what is seen, with all that is thin, and no shape for bumping into. */
export function* patchOf(pos: ArrayLike<number>, index: ArrayLike<number> | undefined, m: ArrayLike<number>, b: { min: { x: number; z: number }; max: { x: number; z: number } }, drawn = false): Generator<void, Patch> {
  // One square of air all round, from where what is shut in is told from what is not.
  const x = Math.floor(b.min.x) - 1, z = Math.floor(b.min.z) - 1, patch = new Patch(x, z, Math.floor(b.max.x) - x + 2, Math.floor(b.max.z) - z + 2), n = index ? index.length : pos.length / 3, p = new Float64Array(9);
  for (let i = 0; i + 2 < n; i += 3) {
    if (i % 1500 === 1497) yield;
    for (let k = 0; k < 3; k++) {
      const v = (index ? index[i + k] : i + k) * 3, u = pos[v], y = pos[v + 1], w = pos[v + 2];
      p[k * 3] = m[0] * u + m[4] * y + m[8] * w + m[12]; p[k * 3 + 1] = m[1] * u + m[5] * y + m[9] * w + m[13]; p[k * 3 + 2] = m[2] * u + m[6] * y + m[10] * w + m[14];
    }
    patch.add(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8]);
  }
  yield;
  yield* drawn ? patch.thin() : patch.fill();
  return patch;
}

export class Roofs {
  private readonly made = new Map<THREE.Object3D, Patch>();
  private readonly cells = new Map<number, Patch[]>();
  private work?: { of: THREE.Object3D; steps: Generator<void, Patch> };
  private readonly boxes = new WeakMap<THREE.Object3D, THREE.Box3>();
  private seen = new Set<THREE.Object3D>(); private fresh: THREE.Object3D[] = []; private todo: THREE.Mesh[] = []; private looked = -Infinity;

  /** Takes in the shapes round a place, for at most so many milliseconds, the nearest first. `drawn` are the houses as they are seen, as the shapes of many have no roof. Those that are no longer among them are forgotten. */
  gather(solids: () => readonly THREE.Object3D[], x: number, z: number, ms: number, drawn: () => readonly THREE.Object3D[] = () => []): void {
    const from = performance.now();
    if (from - this.looked > 400) {
      this.looked = from; const seen = drawn(), all = [...solids(), ...seen], there = new Set(all); this.seen = new Set(seen);
      for (const o of [...this.made.keys()]) if (!there.has(o) || this.away(o, x, z) > GONE) this.drop(o);
      if (this.work && !there.has(this.work.of)) this.work = undefined;
      this.fresh = all.filter((o) => !this.boxes.has(o));
      this.todo = all.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh && o !== this.work?.of && !this.made.has(o) && this.boxes.has(o) && this.away(o, x, z) < NEAR).sort((a, b) => this.away(b, x, z) - this.away(a, x, z));
    }
    while (this.fresh.length || this.work || this.todo.length) {
      if (this.fresh.length) { // where they are comes first, one at a time as well: a whole town of them at once takes tens of milliseconds
        const o = this.fresh.pop()!, b = new THREE.Box3(); if (o instanceof THREE.Mesh) { const g = o.geometry as THREE.BufferGeometry; o.updateWorldMatrix(true, false); if (!g.boundingBox) g.computeBoundingBox(); b.copy(g.boundingBox!).applyMatrix4(o.matrixWorld); }
        this.boxes.set(o, b); if (!this.fresh.length) this.looked = -Infinity; // the next picture sees which are near
      } else {
        if (!this.work) { const o = this.todo.pop()!, g = o.geometry as THREE.BufferGeometry; this.work = { of: o, steps: patchOf(g.getAttribute('position').array, g.index?.array, o.matrixWorld.elements, this.boxes.get(o)!, this.seen.has(o)) }; }
        const { value, done } = this.work.steps.next();
        if (done) { this.put(this.work.of, lean ? value.pack() : value); this.work = undefined; }
      }
      if (performance.now() - from > ms) return;
    }
  }
  /** Whether all there is near has been taken in. */
  get ready(): boolean { return this.looked > -Infinity && !this.fresh.length && !this.work && !this.todo.length; }
  put(of: THREE.Object3D, p: Patch): void { this.made.set(of, p); for (const k of this.over(p)) { const l = this.cells.get(k); if (l) l.push(p); else this.cells.set(k, [p]); } }
  private drop(of: THREE.Object3D): void { const p = this.made.get(of); this.made.delete(of); if (p) for (const k of this.over(p)) { const l = this.cells.get(k)!.filter((q) => q !== p); if (l.length) this.cells.set(k, l); else this.cells.delete(k); } }
  private *over(p: Patch): Generator<number> { for (let i = Math.floor(p.x / CELL); i <= Math.floor((p.x + p.w) / CELL); i++) for (let j = Math.floor(p.z / CELL); j <= Math.floor((p.z + p.h) / CELL); j++) yield i * 65536 + j; }
  private away(o: THREE.Object3D, x: number, z: number): number { const b = this.boxes.get(o); return !b || b.isEmpty() ? Infinity : Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.z - z, 0, z - b.max.z)); }

  /** How high the highest thing is within `r` metres of a place, or -Infinity. */
  top(x: number, z: number, r = 0.6): number {
    let y = -Infinity;
    for (let n = 0; n < 4; n++) { const u = x + (n & 1 ? r : -r), v = z + (n & 2 ? r : -r), l = this.cells.get(Math.floor(u / CELL) * 65536 + Math.floor(v / CELL)); if (l) for (const p of l) { const t = p.at(u, v); if (t > y) y = t; } }
    return y;
  }
}
