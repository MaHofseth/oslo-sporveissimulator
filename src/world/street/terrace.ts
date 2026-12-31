/**
 * The walls that hold a street up where another one, or rails, lie lower right beside its footway (ledge.ts): a face of stone before the ground's own steep
 * triangles, a coping, and a low wall for those who walk above. No graphics: the worker that makes the chunks builds them.
 */
import { Mesher, rgb, type Vec } from '../mesh';
import type { Terrace } from './bed';

/** Metres: how far before the ground the stone stands and how thick it is there, how deep it goes into the ground, the coping's height and how far it stands out, the low wall, and from which drop on there is one. */
const BEFORE = 0.05, THICK = 0.34, DEEP = 0.4, CAP = 0.14, OUT = 0.05, LOW = 0.85, FALL = 1.2;
/** Metres it goes into the footway behind it. */
const UNDER = 0.1;
/** Metres: how high a course of stone is, about; the longest piece; and how far the pieces left out may lie off the line, sideways and up. */
const COURSE = 1.15, LONG = 4.5, OFF = 0.03, UP = 0.02;
const STONE = '#bdb6a8', PLAIN = 3, ROOF = 4;
const hash = (a: number, b: number): number => { const v = Math.sin(a * 12.9 + b * 78.2) * 43758.5; return v - Math.floor(v); };

type Place = Terrace['at'][number] & { /** On the border of the chunk. */ end?: boolean };
/** Without the places that lie on a line between their neighbours. */
function slim(p: readonly Place[]): Place[] {
  const out = [p[0]];
  for (let i = 1, from = 0; i < p.length; i++) {
    const a = p[from], b = p[i + 1]; if (!b) { out.push(p[i]); break; }
    const l = Math.hypot(b.x - a.x, b.z - a.z) || 1; let fits = l < LONG;
    for (let k = from + 1; fits && k <= i; k++) { const q = p[k], t = ((q.x - a.x) * (b.x - a.x) + (q.z - a.z) * (b.z - a.z)) / l / l, near = (u: number, v: number, w: number, by: number): boolean => Math.abs(u + (v - u) * t - w) < by; fits = near(a.x, b.x, q.x, OFF) && near(a.z, b.z, q.z, OFF) && near(a.top, b.top, q.top, UP) && near(a.foot, b.foot, q.foot, UP * 4); }
    if (!fits || p[i].end) { out.push(p[i]); from = i; }
  }
  return out.filter((q, i) => !i || Math.hypot(q.x - out[i - 1].x, q.z - out[i - 1].z) > 1e-3);
}
/** With a place more wherever they cross the border of the chunk, so that the next one goes on from there. */
function parts(p: Terrace['at'], x0: number, z0: number, size: number): Place[] {
  const out: Place[] = [];
  p.forEach((q, i) => {
    const o = p[i - 1]; if (o) {
      const cuts: number[] = []; for (const [a, b, at] of [[o.x, q.x, x0], [o.x, q.x, x0 + size], [o.z, q.z, z0], [o.z, q.z, z0 + size]]) if ((a - at) * (b - at) < 0) cuts.push((at - a) / (b - a));
      for (const t of cuts.sort((a, b) => a - b)) { const m = (a: number, b: number): number => a + (b - a) * t; out.push({ x: m(o.x, q.x), z: m(o.z, q.z), ux: m(o.ux, q.ux), uz: m(o.uz, q.uz), top: m(o.top, q.top), foot: m(o.foot, q.foot), wide: Math.max(o.wide, q.wide), end: true }); }
    }
    out.push(q);
  });
  return out;
}

/** Builds those that lie in the chunk at (x0, z0). `fenced` says whether the map has a wall or a fence of its own at a place. */
export function terraces(to: Mesher, walls: readonly Terrace[], x0: number, z0: number, size: number, fenced: (x: number, z: number) => boolean): void {
  const own = (a: Place, b: Place): boolean => { const x = (a.x + b.x) / 2 - x0, z = (a.z + b.z) / 2 - z0; return x >= 0 && z >= 0 && x < size && z < size; };
  for (const { up, left, at } of walls) {
    const p = slim(parts(at, x0, z0, size)), way = left === up; // seen from before the wall, whether the places run to the left
    const rows = p.map((q, i) => {
      const b = p[Math.max(0, i - 1)], c = p[Math.min(p.length - 1, i + 1)], mx = b.ux + q.ux + c.ux, mz = b.uz + q.uz + c.uz, m = Math.hypot(mx, mz) || 1, ux = mx / m, uz = mz / m;
      return { q, on: (o: number, y: number): Vec => [q.x + ux * o, y, q.z + uz * o] };
    });
    // How high each piece stands over the ground above: a low wall goes from end to end of one, or not at all.
    const guarded = p.map((q) => !up && q.top - q.foot > FALL && !fenced(q.x, q.z)), high = p.map((_, i) => (!i ? -1 : guarded[i - 1] && guarded[i] ? LOW : CAP)); high.push(-1);
    const edge = rgb(STONE, 1.12), top = rgb(STONE, 1.25), o = BEFORE + OUT, back = BEFORE - THICK - OUT;
    for (let i = 1; i < rows.length; i++) {
      if (!own(p[i - 1], p[i])) continue;
      const [a, b] = way ? [rows[i], rows[i - 1]] : [rows[i - 1], rows[i]], h = high[i], ta = a.q.top + h, tb = b.q.top + h, n = Math.max(1, Math.round((ta + tb - a.q.foot - b.q.foot) / 2 / COURSE));
      const y = ({ q }: typeof a, k: number): number => (k ? q.foot + ((q.top + h - CAP - q.foot) * k) / n : q.foot - DEEP);
      for (let k = 0; k < n; k++) to.quad(a.on(BEFORE, y(a, k)), b.on(BEFORE, y(b, k)), b.on(BEFORE, y(b, k + 1)), a.on(BEFORE, y(a, k + 1)), rgb(STONE, 0.84 + 0.3 * hash(Math.round(p[i].x) + k * 3.1, Math.round(p[i].z))), PLAIN);
      to.quad(a.on(back, ta - CAP), b.on(back, tb - CAP), b.on(o, tb - CAP), a.on(o, ta - CAP), edge, PLAIN); to.quad(a.on(o, ta - CAP), b.on(o, tb - CAP), b.on(o, tb), a.on(o, ta), edge, PLAIN); to.quad(a.on(o, ta), b.on(o, tb), b.on(back, tb), a.on(back, ta), top, ROOF);
      to.quad(b.on(back, b.q.top - UNDER), a.on(back, a.q.top - UNDER), a.on(back, ta), b.on(back, tb), edge, PLAIN);
      // Where the ground goes up over more than its own width there is stone on that too.
      const deep = -Math.max(a.q.wide, b.q.wide) - OUT; if (deep < back) to.quad(a.on(back, a.q.top), b.on(back, b.q.top), b.on(deep, b.q.top), a.on(deep, a.q.top), top, ROOF);
      // Its ends, where it stops or goes on lower.
      for (const [r, first, on] of [[rows[i - 1], true, high[i - 1]], [rows[i], false, high[i + 1]]] as const) {
        if (on >= h) continue; const low = on < 0 ? r.q.foot - DEEP : r.q.top, t = r.q.top + h, near = r.on(o, low), far = r.on(back, low), nt = r.on(o, t), ft = r.on(back, t);
        if (first !== way) to.quad(far, near, nt, ft, edge, PLAIN); else to.quad(near, far, ft, nt, edge, PLAIN);
      }
    }
  }
}

/** Metres from a wall within which a fence of the map's stands on it. */
const NEAR = 1.3;
/** Whether one of the map's walls, fences or hedges runs along the top at a place. `clear` says whether one can stand at a place: they give way to sidewalks. */
export function fencedBy(list: readonly { p: number[] }[], clear: (x: number, z: number) => boolean): (x: number, z: number) => boolean {
  return (x, z) => list.some(({ p }) => { for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], ux = p[i] - ax, uz = p[i + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))), px = ax + ux * t, pz = az + uz * t; if (Math.hypot(px - x, pz - z) < NEAR && clear(px, pz)) return true; } return false; });
}
