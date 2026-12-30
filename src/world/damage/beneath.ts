/** What the pieces of a wall fall on and what knocks them aside: the street, roofs of trams, feet and wheels. Nothing is made anew for it, and it only works while there are pieces. */
import type { Under } from './bits';

interface Spot { x: number; y: number; z: number }
interface Rolling { readonly body: readonly Readonly<Spot>[]; readonly dx: number; readonly dz: number; readonly v: number }
interface Mover extends Spot { /** The one it was at in the last picture. */ key: object; r: number }

const ROOF = 3.47, HALF = 1.12, MANY = 96, REACH = 45; // metres: how high the roof of a tram is, half as wide as one can lie on it, and how near a tram is looked at
export class Beneath implements Under {
  rolls = false; many = 0;
  readonly movers = new Float32Array(MANY * 6);
  private readonly near: Rolling[] = [];
  private readonly last = new Map<object, { x: number; z: number }>();
  constructor(readonly ground: Under['ground']) {}

  /** Before each picture, while there are pieces: the trams there are, and whoever walks or drives by. `at` is about where the pieces are. */
  look(at: Spot, trams: readonly Rolling[], others: readonly Mover[], dt: number): void {
    this.near.length = 0; this.many = 0; this.rolls = false;
    for (const t of trams) {
      if (!t.body.some((p) => Math.hypot(p.x - at.x, p.z - at.z) < REACH)) continue;
      this.near.push(t); if (Math.abs(t.v) < 0.05) continue;
      this.rolls = true; for (const p of t.body) this.put(p.x, p.y, p.z, 1.45, t.dx * t.v, t.dz * t.v);
    }
    for (const o of others) { const was = this.last.get(o.key); if (was && dt > 0) { const vx = (o.x - was.x) / dt, vz = (o.z - was.z) / dt; if (Math.hypot(vx, vz) < 60) this.put(o.x, o.y, o.z, o.r, vx, vz); } if (was) { was.x = o.x; was.z = o.z; } else this.last.set(o.key, { x: o.x, z: o.z }); }
  }
  private put(x: number, y: number, z: number, r: number, vx: number, vz: number): void { if (this.many >= MANY) return; const k = this.many++ * 6, m = this.movers; m[k] = x; m[k + 1] = y; m[k + 2] = z; m[k + 3] = r; m[k + 4] = vx; m[k + 5] = vz; }

  /** Not a field of its own for each piece, so that thousands of questions cost little. */
  roof(x: number, z: number): number | undefined {
    for (const { body } of this.near) for (let i = 0; i + 1 < body.length; i++) {
      const a = body[i], b = body[i + 1], ex = b.x - a.x, ez = b.z - a.z, l2 = ex * ex + ez * ez || 1, px = x - a.x, pz = z - a.z; if (px * px + pz * pz > 9) continue;
      const f = (px * ex + pz * ez) / l2; if (f < 0 || f > 1) continue;
      if (Math.abs(px * ez - pz * ex) / Math.sqrt(l2) < HALF) return a.y + (b.y - a.y) * f + ROOF;
    }
    return undefined;
  }
}
