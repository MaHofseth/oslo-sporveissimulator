/** The indoor ski slope at Lørenskog: half a kilometre of pale sheet metal that climbs sixty metres up the hill, folded along a ridge, and the house at its foot with the way in. Its heights are the laser's. The colours are guessed. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

type Plan = [number, number][];
/** Places along the slope: u, then (v, height) of the roof at the edge to the south-east, at the ridge and at the edge to the north-west, and the ground at the two edges. */
const SLOPE: readonly (readonly [number, number, number, number, number, number, number, number, number])[] = [
  [-188, -41, 3.6, -6, 9.4, 31.6, 6.4, 0.4, -7], [-160, -41, 7.2, -6, 13, 43.9, 10.3, -2.5, -4.2], [-140, -41, 9.8, -6, 15.4, 52.7, 11, -1, -2], [-100, -41, 14.8, -6, 20.8, 52.7, 16.3, 3.7, 1.5], [-85, -41, 18.5, -6, 24.4, 52.7, 20, 6.4, 5], [-75, -41, 21.4, -6, 27.3, 52.7, 23, 9.3, 8], [-60, -41, 24.1, -6, 30.1, 52.7, 25.7, 13.6, 13],
  [-30, -41, 27, -6, 32.3, 52.7, 28.2, 16.9, 19], [-10.4, -41, 29.2, -6, 33.5, 52.7, 29.4, 19, 21], [-10.1, -27, 30.8, -6, 33.5, 47.7, 29.8, 19, 21], [30, -23.5, 35.4, -6, 36.6, 47.7, 32.4, 24.4, 23.6], [45.2, -22, 37.9, -5, 38.9, 45.4, 34.8, 25.6, 25.4], [75, -19.5, 42.8, -5, 43.7, 45.4, 39.6, 31.3, 30], [105, -16.8, 47.4, -5, 48.2, 45.4, 44.2, 37, 34.3], [129.5, -14.6, 49.6, -5, 50.2, 45.4, 46.2, 38, 36.4],
  [130, 2.2, 50, 15, 49, 41.8, 46.6, 39.6, 37], [150, 7.3, 50.8, 15, 50.5, 41.6, 48.3, 40, 38.7], [174.7, 13.4, 54.2, 20, 53.6, 41.3, 52, 42.4, 42.2], [200, 13.2, 59.4, 20, 59.2, 41.1, 57.8, 48.4, 48], [230, 12.9, 66.2, 20, 66.1, 40.9, 65.3, 55.8, 55.5], [258.6, 12.5, 73.6, 20, 73.2, 40.7, 71.6, 60.4, 61]];

export function ski(site: Site): House {
  const m = new House(site); m.deep = 22; const H = (y: number): number => m.h(y), ROOF = '#d3d7d9', PALE = '#c7ccce', LOW = '#8d959a', SEAM = '#a9afb2', EDGE = '#f0f2f2', ROCK = '#77746e', DARK = '#33383c', GLASS = '#a9c2cc';
  /** A wall from (a) to (b): a foot of stone, sheets of metal above it, pale ones over those, and a seam every six metres. */
  const wall = (a: readonly [number, number], b: readonly [number, number], ya: number, yb: number, ga: number, gb: number): void => {
    const f = House.face([a[0], a[1]], [b[0], b[1]]), part = (p: [number, number], q: [number, number], out: number, css: string): void => m.shape('stone', f, [[0, H(p[0])], [f.len, H(p[1])], [f.len, H(q[1])], [0, H(q[0])]], out, css), mid = (g: number, y: number): number => g + (y - g) * 0.42;
    part([ga - 4, gb - 4], [ya, yb], 0, PALE); part([ga - 4, gb - 4], [mid(ga, ya), mid(gb, yb)], 0.12, LOW); part([ga - 4, gb - 4], [ga + 0.9, gb + 0.9], 0.22, ROCK); part([ya - 0.7, yb - 0.7], [ya + 0.1, yb + 0.1], 0.18, EDGE);
    for (let n = Math.round(f.len / 6), i = 1; i < n; i++) { const t = i / n, x = t * f.len, y = (p: number, q: number): number => H(p + (q - p) * t); m.panel('stone', f, x - 0.06, x + 0.06, y(ga, gb), y(ya - 0.7, yb - 0.7), 0.15, SEAM); }
  };
  for (let i = 0; i + 1 < SLOPE.length; i++) {
    const [u, s, ys, r, yr, n, yn, gs, gn] = SLOPE[i], [U, S, Ys, R, Yr, N, Yn, Gs, Gn] = SLOPE[i + 1];
    if (U - u < 1) { // the hall is narrower from here on: the end of the wider part stands free
      if (S > s) wall([u, s], [u, S], ys, Ys, gs, gs); if (N < n) wall([u, N], [u, n], Yn, yn, gn, gn); continue;
    }
    wall([u, s], [U, S], ys, Ys, gs, Gs); wall([U, N], [u, n], Yn, yn, Gn, gn); m.tilt([[u, s, ys], [U, S, Ys], [U, R, Yr], [u, r, yr]], ROOF); m.tilt([[u, r, yr], [U, R, Yr], [U, N, Yn], [u, n, yn]], ROOF);
    for (let k = Math.max(1, Math.round((U - u) / 12)), j = 0; j < k; j++) { const t = j / k, w = 0.12 / (U - u), at = (p: number, q: number, e: number): number => p + (q - p) * (t + e); for (const [p, P, y, Y, q, Q, z, Z] of [[s, S, ys, Ys, r, R, yr, Yr], [r, R, yr, Yr, n, N, yn, Yn]]) m.tilt([[at(u, U, 0), at(p, P, 0), at(y, Y, 0) + 0.06], [at(u, U, w), at(p, P, w), at(y, Y, w) + 0.06], [at(u, U, w), at(q, Q, w), at(z, Z, w) + 0.06], [at(u, U, 0), at(q, Q, 0), at(z, Z, 0) + 0.06]], SEAM); }
    m.prism([[u, s], [U, S], [U, N], [u, n]], H(Math.min(gs, gn, Gs, Gn) - 4), H(Math.min(ys, yn)));
  }
  // The top of the slope, and its foot, which stands askew where the house with the way in meets it.
  { const [u, s, ys, r, yr, n, yn, gs, gn] = SLOPE[SLOPE.length - 1], e: [number, number] = [266.9, 12.4], y = 75.8; wall([u, s], e, ys, y, gs, 61); wall(e, [u, n], y, yn, 61, gn); m.tilt([[u, s, ys], [e[0], e[1], y], [u, n, yn], [u, r, yr]], ROOF); m.prism([[u, s], e, [u, n]], H(56), H(yn)); }
  { const [u, s, ys, r, yr, n, yn, gs, gn] = SLOPE[0], A: [number, number, number] = [-207.7, -27, 3.6], B: [number, number, number] = [-222, -6, 5.6], C: [number, number, number] = [-236.8, 10.3, 4]; m.tilt([A, [u, s, ys], [u, r, yr], B], ROOF); m.tilt([B, [u, r, yr], [u, n, yn], C], ROOF); wall([A[0], A[1]], [u, s], A[2], ys, 0, gs); wall([u, n], [C[0], C[1]], yn, C[2], gn, -17.6); wall([C[0], C[1]], [B[0], B[1]], C[2], B[2], -17.6, -10); wall([B[0], B[1]], [A[0], A[1]], B[2], A[2], -10, 0); m.prism([[A[0], A[1]], [u, s], [u, n], [C[0], C[1]]], H(-21), H(3.6)); }
  { const f = House.face([-160, 43.9], [-236.8, 10.3]); m.sign(f, 44, -1, 7, 'SNØ', '#2c4a63', { middle: true, out: 0.35, bold: 0.9 }); }
  // The house at the foot: bands of glass, white edges, a yard open to the south-west and one more floor over the way in.
  const coat: Coat = { wall: '#dfe2e2', roof: '#8c9194', edge: EDGE, over: 0.3 }, house: Plan = [[-236.8, 10.3], [-249.7, 6.2], [-260.3, 1.7], [-262.9, -6], [-266.9, -17.6], [-259.5, -20], [-257.4, -15.8], [-247, -13], [-240, -17], [-246, -25], [-252, -29], [-246.2, -37.7], [-241.6, -42.5], [-228.5, -52.7], [-207.7, -27]];
  const glazed = (f: ReturnType<typeof House.face>, foot: number, top: number, floor = 3.9): void => { if (f.len < 3) return; const n = Math.max(1, Math.round(f.len / 2.6)); for (let y = top - floor; y > foot - 1; y -= floor) for (let i = 0; i < n; i++) m.panel('glass', f, ((i + 0.05) / n) * f.len, ((i + 0.95) / n) * f.len, H(y + 0.35), H(y + floor - 0.75), 0.05, GLASS, 0.8 + 0.05 * ((i * 3 + Math.round(y)) % 5), PANE.curtain); };
  m.flatted(house, 10.2, coat).slice(0, 14).forEach((f, i) => glazed(f, i < 5 ? -17 : -12, 9.8)); for (const f of m.flatted([[-234, -32], [-214, -32], [-209, -27], [-211, -23.5], [-229, -17], [-234, -19]], 13.3, { ...coat, wall: DARK }, 10)) glazed(f, 10.4, 13.9, 3.5);
  return m;
}
