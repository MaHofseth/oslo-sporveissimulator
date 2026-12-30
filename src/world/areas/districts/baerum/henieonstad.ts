/** Henie Onstad Kunstsenter at Høvikodden: a low hall with a long arm, and the halls for the art, spread out from it like fingers. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

const TILE = '#c4c1ba', CONCRETE = '#a9a69e', ROOF = '#77787a', RIB = '#85878a', DARK = '#2a2f31';

export function henieOnstad(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), tiled: Coat = { wall: TILE, roof: ROOF, edge: '#b5b2aa' }; m.deep = 6;
  /** Square plates with dark joints. */
  const plates = (w: Face[], y0: number, y1: number): void => { for (const f of w) { if (f.len < 1.5) continue; for (let y = y0 + 1.2; y < y1 - 0.4; y += 1.2) m.panel('stone', f, 0, f.len, H(y), H(y + 0.05), 0.016, TILE, 0.66, PLAIN); const n = Math.max(1, Math.round(f.len / 1.2)); for (let i = 1; i < n; i++) m.panel('stone', f, (i / n) * f.len - 0.025, (i / n) * f.len + 0.025, H(y0), H(y1 - 0.3), 0.016, TILE, 0.66, PLAIN); } };

  // The low hall and its arm: glass under a broad edge of concrete.
  const hall: Plan = [[12.1, 12.4], [11.2, 18.7], [8.5, 24.2], [6.7, 27], [6.8, 33.5], [9.2, 38], [12.9, 42.6], [21.6, 51.5], [28.7, 56.5], [28.8, 63.6], [26.1, 67], [22.3, 68.1], [-10.2, 35.2], [-13.8, 32.3], [-23.4, 25.9], [-27.8, 22.4], [-32.5, 17.3], [-35.9, 12.1], [-39.2, 4.9], [-41.3, -1.6], [-30, -14], [-15, -30], [5, -20], [10, 0]];
  const w = m.flatted(hall, 7, { wall: CONCRETE, roof: '#8a8a86', edge: '#b9b6ae', over: 0.5 });
  w.forEach((f, i) => { if (i > 18) return; m.slab('stone', f, -0.2, f.len + 0.2, H(5.6), H(7.02), 0, 0.55, '#b9b6ae'); const n = Math.max(1, Math.round(f.len / 2.2)), x = f.len / n; for (let k = 0; k < n; k++) { m.panel('glass', f, k * x + 0.12, (k + 1) * x - 0.12, H(2.4), H(5.5), 0.04, '#ffffff', 0.84 + 0.05 * (k % 3), PANE.dark); m.slab('stone', f, k * x - 0.12, k * x + 0.12, H(-2), H(5.6), 0, 0.3, CONCRETE, 1, false); } });
  m.lathe('stone', [-6, 10], [[4.4, H(6.8)], [4.4, H(7.9)], [4, H(8.05)], [0, H(8.4)]], '#9aa3a5', 20);

  // The canopy along the bend of the hall, on slender posts.
  const out: Plan = [[-49, -2], [-45, 10], [-38, 20], [-28, 29], [-18, 35], [-6, 40]], inn: Plan = [[-41.3, -1.6], [-37.5, 9], [-32.5, 17.3], [-24.5, 25], [-13.8, 32.3], [-6, 39.4]], roof: Plan = [...inn, ...[...out].reverse()];
  m.cap(roof, H(3.3), '#8a8a86'); m.tilt([...roof].reverse().map(([u, v]): [number, number, number] => [u, v, 2.95]), '#9c9992'); for (let i = 0; i + 1 < out.length; i++) { const f = House.face([out[i + 1][0], out[i + 1][1]], [out[i][0], out[i][1]]); m.slab('stone', f, 0, f.len, H(2.9), H(3.34), -0.2, 0.05, '#b9b6ae'); for (const t of [0.2, 0.7]) m.post(out[i][0] + (out[i + 1][0] - out[i][0]) * t + 0.4, out[i][1] + (out[i + 1][1] - out[i][1]) * t - 0.4, H(-4), H(2.95), 0.09, DARK, 6); }

  // The newer halls in the south, and the wing in the east.
  const south: Plan = [[-31.4, -39.2], [-29.9, -47.5], [-24.5, -47.3], [-15.1, -49.4], [-9.9, -43.5], [-5.7, -43], [-2.2, -47.9], [4.1, -46.8], [24.2, -46], [26, -42.5], [27.3, -38.1], [31.5, -35], [31.2, -26.8], [27.2, -22.8], [27.7, -20.4], [24.3, -16.9], [22.7, -18.4], [24.2, -4.1], [21.1, -0.3], [10, 0], [0, -14], [-4, -20], [-20, -33], [-35.9, -36.5]];
  const s = m.flatted(south, 9, tiled); plates(s.slice(0, 18), -4, 9); for (const i of [7, 11, 16]) m.lights(s[i], 2, s[i].len - 1, Math.max(1, Math.round(s[i].len / 5)), 2.4, 0.4, 3.6, PANE.one, '#7d8284');
  const e = m.flatted([[4.5, 3.5], [10, -1], [21.1, -0.3], [26.9, 7.1], [23.5, 13.8], [21.4, 13.5], [4, 11.4]], 9.2, tiled); plates(e.slice(2, 6), -3, 9.2);

  // The fingers: closed walls of plates, and roofs that rise a little outwards in low steps.
  const fingers: [Plan, inner: [number, number], outer: [number, number], from: number][] = [
    [[[-46.9, -14.1], [-39.7, -17.9], [-37.5, -16.1], [-21, -3], [-19, 1], [-21, 5], [-46.5, -3.3]], [-20, 1], [-44, -10], -3],
    [[[-41.7, -27.6], [-35.9, -36.5], [-20, -34], [-18.5, -20], [-12.5, -6], [-14, -1], [-18, -2], [-35, -20.6]], [-15, -2], [-32, -33], -4],
    [[[-17, -33], [-11, -36], [-2, -31], [-4, -10], [-5, -5], [-10, -4], [-13, -12]], [-7.5, -4.5], [-10, -34], 6.8],
    [[[2, -29], [16, -25], [16.5, -19], [19.5, -14], [3, 1], [-1, 0]], [1, 0], [9, -28], 6.8],
  ];
  for (const [p, a, b, from] of fingers) {
    const y = 11.4, f = m.flatted(p, y, tiled, from > 0 ? from : undefined); plates(f, from, y);
    // Ribs across the finger, each as wide as it is there.
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (let t = 1.5; t < L - 0.5; t += 2.1) { const o = [a[0] + d[0] * t, a[1] + d[1] * t], c: number[] = []; p.forEach(([u, v], i) => { const [q, r] = p[(i + 1) % p.length], s0 = (u - o[0]) * d[0] + (v - o[1]) * d[1], s1 = (q - o[0]) * d[0] + (r - o[1]) * d[1]; if (s0 * s1 < 0) { const k = s0 / (s0 - s1), x = u + (q - u) * k - o[0], z = v + (r - v) * k - o[1]; c.push(-x * d[1] + z * d[0]); } }); if (c.length < 2) continue; const lo = Math.min(...c) + 0.6, hi = Math.max(...c) - 0.6; if (hi - lo < 1) continue; const at = (i: number, j: number): [number, number] => [o[0] + d[0] * i - d[1] * j, o[1] + d[1] * i + d[0] * j]; m.flatted([at(0, lo), at(1.1, lo), at(1.1, hi), at(0, hi)], y + 0.15 + (t / L) * 0.5, { wall: RIB, roof: RIB, edge: RIB }, y - 0.3); }
  }
  return m;
}
