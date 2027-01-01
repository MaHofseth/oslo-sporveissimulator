/**
 * The land as the game draws it, for places that are put up by hand. A Terrain knows the map's own heights, one every 10 m; the car roads lie
 * at heights of their own (street/bed.ts), up to a metre off it. Who lays paving in a street, or stands things in one, asks here. Paving is cut
 * along the very triangles the ground under it is drawn with (street/laid.ts), so it lies in one plane with it and nothing flickers.
 */
import * as THREE from 'three';
import { atOnce, type Pieces } from '../../breath';
import { finerOf } from '../ground';
import { land } from '../land';
import { streetsOf } from '../plain';
import { lend, layAhead } from '../street/bed';
import { FACE, type Finer } from '../street/laid';
import type { Cell, Terrain } from '../terrain';

type Spot = [x: number, z: number];
type Height = (x: number, z: number) => number;
/** A triangle of the ground: x, z and height of its corners. */
export type Face = readonly [number, number, number, number, number, number, number, number, number];
/** The ground's triangles in the square of 10 m with its corner nearest the origin at (x, z). */
export type Faces = (x: number, z: number) => Face[];
/** A patch of paving: corners in order. Its courses follow (dx, dz), or its first side, counted from `s0` at `o`, or at its first corner. */
export interface Patch { p: Spot[]; css: string; s0?: number; dx?: number; dz?: number; o?: Spot }

const G = 10, /** Where a place with land of its own draws the ground: the size of the squares it is followed in. */ FINE = 2.5;
const two = (x: number, z: number, g: number, h: Height): Face[] => { const a = h(x, z), b = h(x + g, z), c = h(x, z + g), d = h(x + g, z + g); return [[x, z, a, x + g, z, b, x, z + g, c], [x + g, z + g, d, x, z + g, c, x + g, z, b]]; };
/** The map's own two triangles in each square. */
export const plainly = (h: Height): Faces => (x, z) => two(x, z, G, h);

/** Places being built, whose streets may be asked for before the world has them there. */
const building = new Set<Terrain>(); let lending = false;

export class OnLand {
  private readonly finer = new Map<Cell, Finer>();
  constructor(private readonly terrain: Terrain) {}
  /** Call it when the squares of the map are there and before any height is asked for; and end() when all is built. */
  *begin(): Pieces<void> {
    building.add(this.terrain); if (!lending) { lending = true; lend((key) => { for (const t of building) { const l = streetsOf(t, key); if (l) return l; } return undefined; }); }
    yield* layAhead(this.terrain.cells.keys());
  }
  end(): void { building.delete(this.terrain); this.finer.clear(); }
  /** How high one stands there. */
  readonly y: Height = (x, z) => land(x, z, this.terrain.height(x, z) ?? 0);
  readonly faces: Faces = (x, z) => {
    const { size, cells } = this.terrain, cell = cells.get(`${Math.floor((x + G / 2) / size)}_${Math.floor((z + G / 2) / size)}`); if (!cell) return two(x, z, G, this.y);
    let fine = this.finer.get(cell); if (!fine) this.finer.set(cell, fine = finerOf(this.terrain, cell));
    const f = fine.faces(x, z), out: Face[] = [];
    if (!f) { for (let a = 0; a < G; a += FINE) for (let b = 0; b < G; b += FINE) out.push(...two(x + a, z + b, FINE, this.y)); return out; }
    if (f.length === 4) return two(x, z, G, (a, b) => f[(a > x ? 1 : 0) + (b > z ? 2 : 0)]);
    for (let i = 0; i < f.length; i += FACE) out.push([f[i], f[i + 1], f[i + 2], f[i] + f[i + 3], f[i + 1] + f[i + 4], f[i + 2] + f[i + 5], f[i] + f[i + 6], f[i + 1] + f[i + 7], f[i + 2] + f[i + 8]]);
    return out;
  };
}

/** The part of a convex shape on one side of a line, where a x + b z <= c. */
export function cut(p: Spot[], a: number, b: number, c: number): Spot[] {
  const out: Spot[] = [];
  p.forEach((q, i) => {
    const r = p[(i + 1) % p.length], d = a * q[0] + b * q[1] - c, e = a * r[0] + b * r[1] - c;
    if (d <= 0) out.push(q);
    if (d * e < 0) { const t = d / (d - e); out.push([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]); }
  });
  return out;
}

/** Paving that lies exactly on the ground, cut along its triangles. `tile` is the size of the texture in metres, `lift` how far over the ground it lies. */
export function* draping(faces: Faces, patches: readonly Patch[], tile: number, lift = 0): Pieces<THREE.BufferGeometry> {
  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [], css = new THREE.Color(), had = new Map<string, Face[]>();
  for (const { p, css: tint, s0 = 0, o, ...way } of patches) {
    const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), [ox, oz] = o ?? p[0], l = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), dx = way.dx ?? (p[1][0] - p[0][0]) / l, dz = way.dz ?? (p[1][1] - p[0][1]) / l;
    css.set(tint);
    for (let i = Math.floor(Math.min(...xs) / G); i * G < Math.max(...xs); i++) for (let j = Math.floor(Math.min(...zs) / G); j * G < Math.max(...zs); j++) {
      const x = i * G, z = j * G, square = cut(cut(cut(cut(p, -1, 0, -x), 1, 0, x + G), 0, -1, -z), 0, 1, z + G); if (square.length < 3) continue;
      const key = `${i}_${j}`; let on = had.get(key); if (!on) { had.set(key, on = faces(x, z)); yield; }
      for (const [ax, az, ay, bx, bz, by, cx, cz, cy] of on) {
        const ux = bx - ax, uz = bz - az, vx = cx - ax, vz = cz - az, d = ux * vz - vx * uz, s = d > 0 ? 1 : -1; if (Math.abs(d) < 1e-9) continue;
        let q = square; for (const [fx, fz, tx, tz] of [[ax, az, bx, bz], [bx, bz, cx, cz], [cx, cz, ax, az]]) if (q.length > 2) { const nx = (tz - fz) * s, nz = (fx - tx) * s; q = cut(q, nx, nz, nx * fx + nz * fz); }
        if (q.length < 3) continue;
        const k = pos.length / 3, turn = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) > 0;
        for (const [px, pz] of q) {
          const u = ((px - ax) * vz - vx * (pz - az)) / d, v = (ux * (pz - az) - (px - ax) * uz) / d;
          pos.push(px, ay + (by - ay) * u + (cy - ay) * v + lift, pz); col.push(css.r, css.g, css.b);
          uv.push((s0 + (px - ox) * dx + (pz - oz) * dz) / tile, ((px - ox) * dz - (pz - oz) * dx) / tile);
        }
        for (let n = 2; n < q.length; n++) idx.push(k, k + (turn ? n : n - 1), k + (turn ? n - 1 : n));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** The same at once, on the map's own land if `y` is its height. */
export const drape = (y: Height, patches: readonly Patch[], tile: number): THREE.BufferGeometry => atOnce(draping(plainly(y), patches, tile));
