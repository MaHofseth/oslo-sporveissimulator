/** Svendstuen skole by Slemdal: a row of houses down a slope, in boards painted red and orange in turn, under grey roofs whose ridges lie to one side. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

type Pt = [number, number];
const SHEET = '#979da0', EDGE = '#7c8285', BOARDS: Coat = { wall: '#98402f', roof: SHEET, edge: EDGE };
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** From a frame that is turned an eighth of a circle. */
const turned = (p: number, q: number): Pt => [(p + q) * Math.SQRT1_2, (p - q) * Math.SQRT1_2];

class Boarded extends House {
  /** Orange stripes and darker ones along a wall that is `a` high at its left end and `b` at its right. */
  stripes(f: Face, a: number, b: number, from: number): void {
    for (let y = from; y < Math.max(a, b); y += 1.4) for (const [y0, y1, css] of [[y, y + 0.46, '#b8603a'], [y + 0.9, y + 1.12, '#7d3529']] as const) {
      // Only as far as the wall is higher than the stripe.
      const cut = a === b ? 0 : ((y1 - a) / (b - a)) * f.len, x0 = a < y1 ? cut : 0, x1 = b < y1 ? cut : f.len; if ((a < y1 && b < y1) || x1 - x0 < 0.3) continue;
      this.panel('stone', f, x0, x1, this.h(y0), this.h(y1), 0.015, css);
    }
  }
  /** Rows of dark windows from the floor at `foot` up to the eaves. */
  panes(f: Face, top: number, foot: number, a = 1, b = f.len - 1): void { const n = Math.floor((b - a) / 3.4); if (n > 0) for (let y = foot + 1; y + 1.6 < top; y += 3.4) this.lights(f, a, b, n, 1.9, y, y + 1.5, PANE.two, '#3c3f42', 0.05); }
  /**
   * A house with the corners A, B, C and D under a roof with two sides: A–B is one eave, `lo` high, and C–D the other, `hi` high.
   * The ridge is `top` high and lies `t` of the way from the first eave to the other. Gives its walls: A–B, both halves of B–C, C–D, both halves of D–A.
   */
  house([A, B, C, D]: Pt[], t: number, lo: number, top: number, hi: number, foot: number, blind: readonly number[] = []): Face[] {
    const R = mix(B, C, t), L = mix(A, D, t), p = [A, B, R, C, D, L], ys = [lo, lo, top, hi, hi, top], w = this.sided(p, ys, BOARDS);
    // The roof reaches half a metre out over the eaves.
    const wide = Math.hypot(C[0] - B[0], C[1] - B[1]), e = 0.5 / wide, s0 = (top - lo) / t, s1 = (top - hi) / (1 - t), n = Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / 1.4), Y = 0.16;
    this.tilt([[...mix(A, D, -e), lo - s0 * e + Y], [...mix(B, C, -e), lo - s0 * e + Y], [...R, top + Y], [...L, top + Y]], SHEET, n); this.tilt([[...mix(C, B, -e), hi - s1 * e + Y], [...mix(D, A, -e), hi - s1 * e + Y], [...L, top + Y], [...R, top + Y]], SHEET, n);
    w.forEach((f, i) => { const a = ys[i], b = ys[(i + 1) % 6]; this.rake('stone', f, [0, this.h(a + 0.18)], [f.len, this.h(b + 0.18)], 0.28, -0.1, 0.3, EDGE); if (blind.includes(i)) return; this.stripes(f, a, b, Math.floor(foot - 2)); if (a === b) this.panes(f, a, foot); }); return w;
  }
  /** A low piece with a flat roof. */
  low(p: Pt[], y: number, foot: number, glass: readonly number[] = []): void { this.flatted(p, y, BOARDS).forEach((f, i) => { this.stripes(f, y, y, Math.floor(foot - 2)); if (glass.includes(i)) this.panes(f, y, foot, 0.4, f.len - 0.4); }); }
}

export function svendstuenSkole(site: Site): House {
  const m = new Boarded(site);
  // By the road in the south: the hall with the name on it.
  m.house([[33, 4.6], [44.6, 4.6], [44.6, 18], [33, 18]], 0.72, 7, 10.5, 9.1, 0, [4, 5]);
  m.house([[25, -1.3], [33, -1.3], [33, 18], [25, 18]], 0.81, 4.8, 10.5, 9.1, 0, [4, 5]);
  { const f = House.face([44.6, 4.6], [44.6, 18]); m.sign(f, 6.8, 6.1, 0.8, 'Svendstuen skole', '#f3efe6', { middle: true }); }
  m.lean([44.6, 9.2, 47.2, 17.6], 3.4, 2.7, 'u', { wall: '#5d6468', roof: SHEET, metal: true, edge: EDGE, over: 0.3 });
  // The long low side to the yard, with its way in.
  const yard = m.house([[-14.1, -4.6], [25, -4.6], [25, 18], [-14.1, 18]], 0.65, 4.4, 11, 8.2, 0.6, [4, 5]); m.low([[-17, 7.6], [-14.1, 7.6], [-14.1, 18], [-17, 18]], 7.4, 3);
  m.slab('stone', yard[0], 24, 33, m.h(2.75), m.h(2.95), 0, 2.4, SHEET); for (const x of [24.3, 28.5, 32.7]) { const p = m.at(yard[0], x, 0, 2.2); m.post(p[0], p[2], m.h(-0.6), m.h(2.75), 0.07, '#d9d9d4'); }
  // The two highest, a little out of line.
  m.house([[-33, -6.5], [-14.1, -6.5], [-14.1, 7.6], [-33, 7.6]], 0.63, 11, 14.2, 11.6, 3.6); m.house([[-56.5, -2.6], [-33, -2.6], [-33, 12.1], [-56.5, 12.1]], 0.55, 11.6, 14.3, 10.9, 5.6);
  m.low([[-48.5, -4.9], [-40.4, -4.9], [-40.4, -2.6], [-48.5, -2.6]], 8.6, 5, [0]); m.low([[-61.9, 2.6], [-60.5, -5.7], [-56.5, -2.2], [-56.5, 7.8]], 12, 6, [1]);
  // The square one that is turned, and the two up in the west.
  m.house([turned(-63, -37), turned(-41.6, -37), turned(-41.6, -54), turned(-63, -54)], 0.65, 12.5, 17.6, 13.5, 7.4);
  m.low([[-83, -18.6], [-72.6, -18.6], [-76.4, -12], [-82.4, -16.7]], 16.4, 10);
  m.house([[-72.8, -40.8], [-71.6, -18], [-86.8, -18], [-88.3, -39.8]], 0.55, 18, 21.9, 18.4, 11); m.house([[-81.6, -64.3], [-79.7, -41], [-93, -39.4], [-94.9, -63.2]], 0.56, 17.2, 21.9, 20, 14);
  // Machines for the air on the ridges.
  for (const [u, v, y] of [[4, 11.5, 10.3], [-24, 3.5, 13.6], [-46, 7, 13.4]]) m.box('stone', [u - 1.3, v - 0.8, u + 1.3, v + 0.8], m.h(y), m.h(y + 1.5), '#a9afb1');
  return m;
}
