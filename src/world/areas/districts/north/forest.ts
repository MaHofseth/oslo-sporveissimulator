/** Out in Maridalen and Nordmarka: the white church of the valley and the red farm that the trails meet at. */
import { PLAIN, face } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box } from '../kit';

const boards = (m: House, f: Face, y0: number, y1: number, css: string, k: number): void => { for (let x = 0.15; x < f.len; x += 0.36) m.panel('stone', f, x, x + 0.07, m.h(y0), m.h(y1), 0.03, css, k, PLAIN); };

/** Maridalen kirke, a small church of white boards with a green pyramid on its tower (1887). */
export function maridalen(site: Site): House {
  const m = new House(site), W = '#efefe9', C = { wall: W, roof: '#b4573a', edge: '#e3e0d6', over: 0.45, foot: '#8f8d87' } as const, CU = '#7dab98', FRAME = '#e2dfd4';
  const n = m.pitched([-8.6, -5.5, 3.8, 5.6], 5.2, 8.3, 'u', C), c = m.pitched([3.6, -6.6, 10.15, 6.55], 3.7, 7.3, 'u', C); m.flatted(box(10, -3, 10.9, 3.1), 3.2, { ...C, roof: CU }); m.flatted(box(-10.3, -2.8, -8.5, 3.2), 4.4, { ...C, roof: C.roof });
  const t = m.shell(box(-10.9, -1.85, -6.9, 2.15), 10, C); m.block([-10.9, -1.85, -6.9, 2.15], m.h(-4), m.h(10)); for (const f of [n[0], n[2]]) boards(m, f, 0.55, 5.1, W, 0.86); for (const f of [c[0], c[1], c[2]]) boards(m, f, 0.55, 3.6, W, 0.86); for (const f of t) boards(m, f, 0.55, 9.8, W, 0.86); boards(m, n[3], 0.55, 5.1, W, 0.86);
  for (const f of [n[0], n[2]]) m.lights(f, 1, f.len - 0.6, 3, 1.15, 1.9, 3.7, PANE.nine, FRAME, 0.06); for (const f of [c[0], c[2]]) m.lights(f, 1.2, 5.2, 2, 0.95, 1.5, 2.9, PANE.nine, FRAME, 0.06);
  for (const f of t) { m.panel('stone', f, 1.6, 2.4, m.h(8.2), m.h(9.3), 0.05, '#5b5e5c', 1, PLAIN); m.slab('stone', f, -0.35, f.len + 0.35, m.h(9.9), m.h(10.12), -0.3, 0.4, '#c9906f'); }
  { const f = t[3], x = f.len / 2; m.slab('stone', f, x - 1, x + 1, m.h(0), m.h(2.9), 0, 0.12, FRAME); m.panel('stone', f, x - 0.8, x + 0.8, m.h(0.05), m.h(2.65), 0.14, '#6b2422', 1, PLAIN); for (let i = 1; i < 7; i++) m.panel('stone', f, x - 0.8, x + 0.8, m.h(i * 0.38), m.h(i * 0.38 + 0.04), 0.15, '#6b2422', 0.6, PLAIN); m.slab('stone', f, x - 1.4, x + 1.4, m.h(-0.8), m.h(0), 0, 1.2, '#9a9890'); m.slab('stone', f, x - 1.2, x + 1.2, m.h(2.95), m.h(3.1), 0, 0.5, FRAME); }
  m.spire(box(-11.4, -2.35, -6.4, 2.65), m.h(10.12), m.h(12.9), CU); m.post(-8.9, 0.15, m.h(12.7), m.h(14.4), 0.04, '#3f3a34', 5); m.egg([-8.9, m.h(13.1), 0.15], [0.12, 0.12, 0.12], '#b08d3c'); m.egg([-8.9, m.h(14.5), 0.15], [0.05, 0.2, 0.32], '#a26a3a'); m.egg([-8.9, m.h(14.72), 0.42], [0.04, 0.13, 0.12], '#a26a3a');
  return m;
}

/** Ullevålseter: the big red house, the wing towards the woods, and the long open shed in the yard. */
export function ullevalseter(site: Site): House {
  const m = new House(site), R = '#9c2f28', C = { wall: R, roof: '#8a4a38', edge: '#efece4', over: 0.6, foot: '#8f8c86' } as const, WHITE = '#efece4', OCHRE = '#d9a24a';
  const h = m.pitched([1.4, -15.9, 11.1, 14.9], 6, 8.5, 'v', C), w = m.pitched([11, -8.5, 22.8, 3], 3.1, 5.3, 'u', C), a = m.lean([11, -12.3, 13.7, -8.4], 4.6, 3.6, 'u', C), b = m.lean([11, 2.9, 16.2, 7.2], 4.8, 3, 'u', C), e = m.lean([-0.5, -5.1, 1.5, 7.6], 2.8, 3.8, 'u', C);
  for (const f of h) boards(m, f, 0.55, 5.9, R, 0.74); for (const f of [w[0], w[1], w[2]]) boards(m, f, 0.55, 3, R, 0.74); for (const f of [a[0], a[1], b[1], b[2], e[3]]) boards(m, f, 0.55, 2.8, R, 0.74);
  for (const f of [h[0], h[2]]) for (const y of [1, 4]) m.lights(f, 0.8, f.len - 0.8, 2, 1.9, y, y + 1.3, PANE.nine, WHITE, 0.06); m.lights(h[3], 1, 7, 2, 1.7, 1, 2.3, PANE.nine, WHITE, 0.06); m.lights(h[3], 1, 30, 8, 1.7, 4, 5.3, PANE.nine, WHITE, 0.06); m.lights(h[1], 1, 30, 8, 1.4, 4.4, 5.4, PANE.nine, WHITE, 0.06); m.lights(h[3], 21, 30, 3, 1.7, 1, 2.3, PANE.nine, WHITE, 0.06);
  for (const f of [w[0], w[2]]) m.lights(f, 3, f.len - 0.5, 3, 1.7, 1, 2.2, PANE.nine, WHITE, 0.06); m.lights(w[1], 1, w[1].len - 1, 4, 1.6, 1, 2.2, PANE.nine, WHITE, 0.06); m.panel('stone', e[3], 5, 6.1, m.h(0), m.h(2.2), 0.05, OCHRE, 1, PLAIN);
  for (const [u, v] of [[5.8, 6], [6.7, -2], [6.2, -9]]) { m.box('brick', [u - 0.45, v - 0.45, u + 0.45, v + 0.45], m.h(7.8), m.h(9.7), '#c98f7b'); m.box('stone', [u - 0.5, v - 0.5, u + 0.5, v + 0.5], m.h(9.7), m.h(9.8), '#6d6d6a'); }
  // The shed: closed at the back, open to the yard on yellow posts.
  { const s = [face([1.4, 15.9], [-22.8, 15.9]), face([-22.8, 15.9], [-22.8, 7.6])]; for (const f of s) { m.panel('stone', f, 0, f.len, m.h(-4), m.h(2.8), 0, R, 1, PLAIN); boards(m, f, 0.2, 2.7, R, 0.74); const g = { ...f }; m.slab('stone', g, 0, f.len, m.h(-4), m.h(2.8), -0.15, -0.02, '#7a3b2c'); }
    m.slope([-23.3, m.h(2.7), 7], [1.4, m.h(2.7), 7], [1.4, m.h(5.1), 11.75], [-23.3, m.h(5.1), 11.75], C.roof); m.slope([1.4, m.h(2.7), 16.5], [-23.3, m.h(2.7), 16.5], [-23.3, m.h(5.1), 11.75], [1.4, m.h(5.1), 11.75], C.roof); const g = s[1]; m.shape('stone', g, [[0, m.h(2.7)], [g.len, m.h(2.7)], [g.len / 2, m.h(4.95)]], 0, R);
    const f = face([-22.8, 7.6], [1.4, 7.6]); for (let i = 0; i <= 9; i++) { const u = -22.6 + i * 2.6; m.post(u, 7.7, m.h(-3), m.h(2.7), 0.09, OCHRE, 6); if (i) m.rod([u, m.h(1.9), 7.7], [u - 0.7, m.h(2.6), 7.7], 0.06, OCHRE); } m.slab('stone', f, 0, f.len, m.h(2.55), m.h(2.75), -0.15, 0.1, WHITE); m.block([-22.8, 15.6, 1.4, 15.9], m.h(-4), m.h(2.8)); }
  return m;
}
