/** The station at Lørenskog: yellow boards in ochre frames, under a roof of slate whose gables are clipped at the top, with two low wings. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

type Pt = [number, number];

export function lorenskog(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), YEL = '#e6bd72', LINE = '#c79a52', OCHRE = '#b27a3a', SLATE = '#4d5154', WHITE = '#efece2', BROWN = '#4b3527', FOOT = '#8a857b', C: Coat = { wall: YEL, roof: SLATE, edge: OCHRE, over: 0.4, foot: FOOT };
  /** One or two tall windows side by side in white, in a frame of ochre. */
  const light = (f: Face, x: number, y0: number, y1: number, n = 2, w = 0.62): void => { const r = (n * (w + 0.12)) / 2; m.slab('stone', f, x - r - 0.14, x + r + 0.14, H(y0 - 0.16), H(y1 + 0.18), 0, 0.05, OCHRE); m.lights(f, x - r, x + r, n, w, y0, y1, PANE.nine, WHITE, 0.07); };
  /** Boards that lie below, stand above, with a belt of small squares between. */
  const dress = (f: Face, y1: number, x0 = 0, x1 = f.len): void => {
    m.boards(f, 0.5, 3.5, LINE, { lying: true, step: 0.2, wide: 0.03, k: 0.9 }); for (const y of [0.5, 3.45, 4.05]) m.slab('stone', f, x0, x1, H(y), H(y + 0.14), 0, 0.06, OCHRE); const n = Math.round((x1 - x0) / 0.6); for (let i = 0; i < n; i++) m.panel('stone', f, x0 + ((i + 0.2) * (x1 - x0)) / n, x0 + ((i + 0.8) * (x1 - x0)) / n, H(3.68), H(3.95), 0.03, OCHRE);
    for (let x = x0 + 0.2; x < x1; x += 0.3) m.panel('stone', f, x, x + 0.03, H(4.2), H(y1), 0.016, LINE, 0.9); for (const x of [x0, x1 - 0.16]) m.slab('stone', f, x, x + 0.16, H(-0.1), H(y1), 0, 0.07, OCHRE);
  };
  // The house itself: walls, gables that stop at K, and a roof with a small slope over each of them.
  const U0 = -9.5, U1 = 2.7, V0 = -5.9, V1 = 3.4, M = (V0 + V1) / 2, E = 5.6, R = 9.3, S = (R - E) / (V1 - M), K = 7.8, o = 0.5, q = (R - K) / S, w = m.shell([[U0, V0], [U1, V0], [U1, V1], [U0, V1]], E, C), L = V1 - V0; m.prism([[U0, V0], [U1, V0], [U1, V1], [U0, V1]], H(-4), H(E));
  for (const f of [w[1], w[3]]) { m.shape('stone', f, [[0, H(E)], [L, H(E)], [L / 2 + q, H(K)], [L / 2 - q, H(K)]], 0, YEL); m.panel('stone', f, 1.45, L - 1.45, H(6.55), H(6.68), 0.05, OCHRE);
    for (const s of [-1, 1]) { const x = (d: number): number => L / 2 + s * d, y = (d: number): number => H(R - S * d), p: Pt[] = [[x(L / 2 + o), y(L / 2 + o)], [x(q), y(q)], [x(q), y(q) - 0.3], [x(L / 2 + o), y(L / 2 + o) - 0.3]]; m.shape('stone', f, s > 0 ? [...p].reverse() : p, o + 0.01, OCHRE); } m.panel('stone', f, L / 2 - q, L / 2 + q, H(K - 0.3), H(K), o + 0.01, OCHRE); }
  const A = U0 - o, B = U1 + o, a = U0 + 1.4, b = U1 - 1.4, e = E - S * o, k = K + 0.03, D0 = -5.4, D1 = 1.1, top = M + 0.75, t = R - S * 0.75; // D0 to D1: where the wall goes up through the eaves
  for (const [p, up] of [[[[D0, V1 + o, e], [A, V1 + o, e], [A, M + q, k], [a, M, R], [D0, M, R]], 1], [[[D1, top, t], [D0, top, t], [D0, M, R], [D1, M, R]], 0], [[[B, V1 + o, e], [D1, V1 + o, e], [D1, M, R], [b, M, R], [B, M + q, k]], 1], [[[A, V0 - o, e], [B, V0 - o, e], [B, M - q, k], [b, M, R], [a, M, R], [A, M - q, k]], 1], [[[A, M - q, k], [a, M, R], [A, M + q, k]], 0], [[[B, M + q, k], [b, M, R], [B, M - q, k]], 0]] as [[number, number, number][], number][]) { m.tilt(p, SLATE); m.tilt([...p].reverse().map(([u, v, y]): [number, number, number] => [u, v, y - 0.12]), up ? OCHRE : SLATE); }
  dress(w[0], E); dress(w[2], E); dress(w[3], E); dress(w[1], E);
  // The gable towards the forecourt, with the doors to the hall.
  { const f = w[3]; for (const x of [2.7, 6.3]) light(f, x, 4.65, 6.35, 2, 0.75); m.slab('stone', f, 4, 7.4, H(0), H(3.3), 0, 0.09, OCHRE); m.lights(f, 4.15, 7.25, 3, 0.86, 0.35, 3.1, PANE.nine, BROWN, 0.1); m.slab('stone', f, 5.2, 6.2, H(0.1), H(2.3), 0.1, 0.16, BROWN); m.panel('glass', f, 5.35, 6.05, H(1.1), H(2.15), 0.18, '#ffffff', 0.9, PANE.two); m.slab('stone', f, 3.6, 7.8, H(-0.8), H(0.12), 0, 1.6, '#807d77'); m.block([U0 - 1.6, V1 - 7.8, U0, V1 - 3.6], H(-0.8), H(0.12)); }
  // Towards the tracks: the wall goes up through the eaves under a flatter roof of its own.
  { const u0 = D0, u1 = D1, T = 7.15, f = House.face([u1, V1], [u0, V1]), y = (v: number): number => T + ((V1 - v) * (t + 0.02 - T)) / (V1 - top), d = f.len; m.panel('stone', f, 0, d, H(E - 0.6), H(T), 0.04, YEL); for (let x = 0.2; x < d; x += 0.3) m.panel('stone', f, x, x + 0.03, H(E - 0.6), H(T), 0.055, LINE, 0.9); for (const x of [0, d - 0.16]) m.slab('stone', f, x, x + 0.16, H(E - 0.6), H(T), 0, 0.09, OCHRE);
    m.tilt([[u1 + 0.35, V1 + 0.6, y(V1 + 0.6)], [u0 - 0.35, V1 + 0.6, y(V1 + 0.6)], [u0 - 0.35, top, y(top)], [u1 + 0.35, top, y(top)]], SLATE); m.tilt([[u1 + 0.35, top, y(top) - 0.14], [u0 - 0.35, top, y(top) - 0.14], [u0 - 0.35, V1 + 0.6, y(V1 + 0.6) - 0.14], [u1 + 0.35, V1 + 0.6, y(V1 + 0.6) - 0.14]], OCHRE); m.slab('stone', f, -0.35, d + 0.35, H(y(V1 + 0.6) - 0.16), H(y(V1 + 0.6)), 0.58, 0.63, OCHRE);
    for (const [u, r] of [[u0, 1], [u1, 0]] as const) { const g = r ? House.face([u, V1], [u, top]) : House.face([u, top], [u, V1]), n = g.len, at = (x: number): number => (r ? V1 - x : top + x); m.shape('stone', g, [[0, H(E - 0.3)], [n, H(E - 0.3)], [n, H(y(at(n)))], [0, H(y(at(0)))]], 0.02, YEL); }
    for (const x of [1.4, 4.9]) light(f, x, 4.95, 6.6); const g = w[2]; for (const x of [1.4, 5.1, 10.4]) light(g, x, 1.1, 3); m.slab('stone', g, 7, 8.1, H(-0.2), H(2.7), 0, 0.1, BROWN);
    // The clock, on an arm.
    const c: Pt[] = Array.from({ length: 14 }, (_, i) => [8.9 + 0.42 * Math.cos((i / 7) * Math.PI), H(2.9) + 0.42 * Math.sin((i / 7) * Math.PI)]); m.slab('stone', g, 8.85, 8.95, H(3.3), H(3.4), 0, 0.5, '#2c2c2c'); m.shape('stone', g, c, 0.4, '#2c2c2c'); m.shape('stone', g, c.map(([x, z]): Pt => [8.9 + (x - 8.9) * 0.84, H(2.9) + (z - H(2.9)) * 0.84]), 0.42, '#f3f2ec'); m.slab('stone', g, 8.87, 8.93, H(2.9), H(3.2), 0.42, 0.44, '#2c2c2c'); m.slab('stone', g, 8.9, 9.12, H(2.87), H(2.93), 0.42, 0.44, '#2c2c2c'); }
  // Away from the tracks: small windows below, taller ones above.
  { const f = w[0]; m.slab('stone', f, 1.3, 4.7, H(2), H(3), 0, 0.05, OCHRE); for (let i = 0; i < 4; i++) m.lights(f, 1.4 + i * 0.8, 2.2 + i * 0.8, 1, 0.5, 2.15, 2.85, PANE.one, WHITE, 0.07); for (const x of [2.4, 9.6]) light(f, x, 4.35, 5.2, 1, 0.7); light(f, 6, 4.3, 5.25); m.slab('stone', f, 7.2, 8.4, H(-0.3), H(2.4), 0, 0.08, BROWN); light(f, 10.3, 1.2, 2.9); }
  // The low wings.
  const low = m.pitched([U1, -4.5, 9.7, 1.8], 4.2, 6.6, 'u', C), sm = m.pitched([1.5, 1.8, 7.4, 6.1], 2.9, 4.4, 'v', C); for (const f of [low[0], low[1], sm[1], sm[2], sm[3]]) { m.boards(f, 0.5, 2.8, LINE, { lying: true, step: 0.2, wide: 0.03, k: 0.9 }); for (const x of [0, f.len - 0.15]) m.slab('stone', f, x, x + 0.15, H(-0.1), H(2.8), 0, 0.07, OCHRE); }
  light(low[1], 3.1, 1.1, 2.9); for (const x of [1.8, 5]) light(low[0], x, 1.1, 2.9); m.slab('stone', sm[2], 1, 2, H(-0.2), H(2.1), 0, 0.06, OCHRE); m.lights(sm[2], 3.6, 5, 2, 0.5, 1.3, 2.2, PANE.one, WHITE);
  for (const u of [-3.6, -0.4]) m.chimney(u, M + 0.2, 8.6, 10.6, '#b5684e', 0.36); return m;
}
