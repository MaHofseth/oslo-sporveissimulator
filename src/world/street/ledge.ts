/**
 * Footways that the map has along a street as lines of their own. One within WITHIN metres of a street's edge is that street's sidewalk: it lies at the
 * street's height, whatever the land beside it does, and a wall holds it up where another street or rails lie lower (bed.ts). No graphics.
 */
import type { ChunkData } from '../../map';
import { avenue, BROAD } from '../areas/karljohansgate/line';
import { driven } from './roads';

type Road = Pick<ChunkData['roads'][number], 'w' | 'p' | 'h'> & Partial<ChunkData['roads'][number]> & { /** Worked out before: see footways(). */ f?: Footways };
/** For the left and the right of a street, for every metre along it: how many centimetres past its edge its footway goes, 0 where none belongs to it. */
export type Footways = readonly [left: Int16Array | undefined, right: Int16Array | undefined];

/** Metres between a street's edge and a footway of its own at most, and how far that may lie on the street; from this width a path is a street itself. */
const WITHIN = 2.2, ON = 1.4, WIDE = 5;
/** The cosine of the angle within which they run the same way; metres: a shorter one is let be, and so short a gap in one is closed. */
const ALONG = 0.94, SHORT = 8, GAP = 6;
/** Metres: of two streets that it is as close to, but for so little, it belongs to the higher one, whose wall it then lies on top of. */
const EVEN = 1.5, HIGHER = 0.6;

/** The height of a street so many metres along it. */
function high({ h }: Road, s: number): number { const t = s * 10; let q = 0; while (q + 4 < h!.length && h![q + 2] < t) q += 2; const a = h![q], b = h![q + 2]; return (h![q + 1] + (h![q + 3] - h![q + 1]) * (b > a ? Math.max(0, Math.min(1, (t - a) / (b - a))) : 0)) / 100; }

/** The footways of all the car roads among `roads`, for those that have any. */
export function footways(roads: readonly Road[]): Map<Road, Footways> {
  const out = new Map<Road, Footways>(), streets = roads.filter((r) => r.h && r.h.length >= 4 && r.p.length >= 4 && (!r.t || driven(r as ChunkData['roads'][number]))), found = new Map<Road, [Float32Array, Float32Array]>();
  const segs: { r: Road; ax: number; az: number; ux: number; uz: number; l: number; s: number }[] = [], long = new Map<Road, number>();
  for (const r of streets) { let s = 0; for (let i = 2; i < r.p.length; i += 2) { const ux = r.p[i] - r.p[i - 2], uz = r.p[i + 1] - r.p[i - 1], l = Math.hypot(ux, uz); if (l > 1e-3) segs.push({ r, ax: r.p[i - 2], az: r.p[i - 1], ux: ux / l, uz: uz / l, l, s }); s += l; } long.set(r, s); }
  for (const f of roads) {
    if (f.t !== 'f' || f.w >= WIDE) continue;
    for (let i = 2; i < f.p.length; i += 2) {
      const ax = f.p[i - 2], az = f.p[i - 1], bx = f.p[i], bz = f.p[i + 1], fl = Math.hypot(bx - ax, bz - az); if (fl < 1e-3) continue;
      const near = segs.filter((g) => { const o = g.r.w / 2 + WITHIN + f.w, ex = g.ax + g.ux * g.l, ez = g.az + g.uz * g.l; return Math.min(g.ax, ex) - o < Math.max(ax, bx) && Math.max(g.ax, ex) + o > Math.min(ax, bx) && Math.min(g.az, ez) - o < Math.max(az, bz) && Math.max(g.az, ez) + o > Math.min(az, bz); });
      for (const g of near) {
        if (Math.abs((bx - ax) * g.ux + (bz - az) * g.uz) < ALONG * fl) continue;
        // Along the piece of street and out from its middle, to the left above 0.
        const ta = (ax - g.ax) * g.ux + (az - g.az) * g.uz, tb = (bx - g.ax) * g.ux + (bz - g.az) * g.uz, oa = (az - g.az) * g.ux - (ax - g.ax) * g.uz, ob = (bz - g.az) * g.ux - (bx - g.ax) * g.uz, half = g.r.w / 2;
        for (let k = Math.ceil(g.s + Math.max(0, Math.min(ta, tb))); k <= g.s + Math.min(g.l, Math.max(ta, tb)); k++) {
          const t = k - g.s, u = (t - ta) / (tb - ta), o = oa + (ob - oa) * u, gap = Math.abs(o) - half - f.w / 2; if (gap > WITHIN || gap < -ON) continue;
          // It belongs to the street it is closest to.
          const mine = high(g.r, k);
          const x = ax + (bx - ax) * u, z = az + (bz - az) * u;
          if (near.some((q) => { if (q.r === g.r) return false; const v = Math.max(0, Math.min(q.l, (x - q.ax) * q.ux + (z - q.az) * q.uz)); const off = Math.hypot(q.ax + q.ux * v - x, q.az + q.uz * v - z) - q.r.w / 2 - Math.abs(o) + half, on = high(q.r, q.s + v); return off < (on > mine + HIGHER ? EVEN : on < mine - HIGHER ? -EVEN : -0.05); })) continue;
          let e = found.get(g.r); if (!e) { const m = Math.max(2, Math.ceil(long.get(g.r)!) + 1); found.set(g.r, e = [new Float32Array(m), new Float32Array(m)]); }
          const side = e[o > 0 ? 0 : 1]; side[k] = Math.max(side[k], Math.abs(o) + f.w / 2 - half);
        }
      }
    }
  }
  // Those of Karl Johans gate are broad, and no lines on the map.
  for (const { r, ax, az, ux, uz, l, s } of segs) for (let k = Math.ceil(s); k <= s + l; k++) if (avenue(ax + ux * (k - s), az + uz * (k - s))) {
    let e = found.get(r); if (!e) { const m = Math.max(2, Math.ceil(long.get(r)!) + 1); found.set(r, e = [new Float32Array(m), new Float32Array(m)]); } for (const side of e) side[k] = Math.max(side[k], BROAD);
  }
  for (const [r, sides] of found) {
    const whole = sides.map((e) => {
      const m = e.length;
      for (let k = 0, last = -1; k < m; k++) if (e[k] > 0) { if (last >= 0 && k - last > 1 && k - last <= GAP) for (let q = last + 1; q < k; q++) e[q] = e[last] + ((e[k] - e[last]) * (q - last)) / (k - last); last = k; }
      let any = false; for (let k = 0; k < m; k++) if (e[k] > 0) { let q = k; while (q < m && e[q] > 0) q++; if (q - k < SHORT) e.fill(0, k, q); else any = true; k = q; }
      return any ? Int16Array.from(e, (v) => Math.round(v * 100)) : undefined;
    });
    if (whole[0] || whole[1]) out.set(r, [whole[0], whole[1]]);
  }
  return out;
}
