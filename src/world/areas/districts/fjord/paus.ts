/** Villa Paus at Bygdøy: a white house above the water, with a temple front and a mansard roof. */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

export function paus(site: Site): House {
  const m = new House(site), W = '#f1f0ea', ROOF = '#6a6c6a', C: Coat = { wall: W, roof: ROOF, edge: '#e2e0d6', over: 0.35, foot: '#c9c6bb' }, F = '#d9d9d2'; m.deep = 4;
  const front: Plan = [[-9, -7.9], [8.8, -8.4], [10, -7.1], [10, -5.4], [9.6, -4.9], [9.6, -0.6], [-9, -0.5], [-9, -1.8], [-10.1, -2.8], [-10.1, -5.1], [-9, -6.7]], back: Plan = [[-5.2, -0.7], [8.7, -0.7], [8.7, 9.8], [-5.2, 9.8], [-5.3, 8.5], [-6.5, 7.4], [-6.4, 4.9], [-5.2, 3.8]];
  const inset = (p: Plan, d: number, u: number, v: number): Plan => p.map(([a, b]): [number, number] => [a + (a < u ? d : -d), b + (b < v ? d : -d)]);
  const a = m.flatted(front, 9, C), b = m.flatted(back, 9, C);
  for (const [p, u, v, t] of [[front, 0, -4.2, 12.6], [back, 1.7, 4.5, 12.4]] as const) { const q = inset(p, 1.3, u, v), r = inset(p, 3, u, v); m.loft(p, m.h(9), q, m.h(11.6), ROOF); m.loft(q, m.h(11.6), r, m.h(t), ROOF); m.cap(r, m.h(t), ROOF); }
  // Two floors of windows over a low one, and dormers in the roof.
  for (const f of [...a, ...b]) { if (f.len < 1.2) continue; const n = Math.max(1, Math.round(f.len / 2.5)); m.lights(f, 0.3, f.len - 0.3, n, Math.min(1.1, f.len - 0.5), 5.8, 7.8, PANE.nine, F); m.lights(f, 0.3, f.len - 0.3, n, Math.min(1.1, f.len - 0.5), 1.7, 4.2, PANE.nine, F); m.slab('stone', f, 0, f.len, m.h(1), m.h(1.2), 0, 0.12, F); m.slab('stone', f, 0, f.len, m.h(8.3), m.h(8.9), 0, 0.25, W); }
  for (const x of [2.4, 15.2]) m.dormer(a[0], x, 1.5, 9.2, 11, -0.4, 2, { wall: W, roof: ROOF }, PANE.nine, F); for (const x of [2.6, 7, 11.3]) m.dormer(b[2], x, 1.4, 9.2, 11, -0.4, 2, { wall: W, roof: ROOF }, PANE.nine, F); for (const x of [2.6, 7.6]) m.dormer(b[1], x, 1.4, 9.2, 11, -0.4, 2, { wall: W, roof: ROOF }, PANE.nine, F);
  // The temple front to the water: a stone floor, four columns through two floors, and a gable.
  m.box('stone', [-2.7, -9.8, 4.7, -8], site.ground - 3.8, m.h(1.1), '#c9c6bb'); for (const u of [-2.3, -0.2, 2.2, 4.3]) m.lathe('stone', [u, -9.4], [[0.38, m.h(1.1)], [0.36, m.h(3)], [0.29, m.h(7.9)], [0.42, m.h(8.1)], [0.42, m.h(8.4)]], W, 10); m.box('stone', [-2.8, -9.9, 4.8, -8], m.h(8.4), m.h(9.2), W); { const f = House.face([-2.8, -9.9], [4.8, -9.9]); m.shape('stone', f, [[0, m.h(9.2)], [7.6, m.h(9.2)], [3.8, m.h(11)]], 0, W); m.rake('stone', f, [-0.2, m.h(9.2)], [3.8, m.h(11.1)], 0.25, 0, 0.25, F); m.rake('stone', f, [3.8, m.h(11.1)], [7.8, m.h(9.2)], 0.25, 0, 0.25, F); m.tilt([[4.9, -9.95, 9.2], [4.9, -6, 9.2], [1, -6, 11.05], [1, -9.95, 11.05]], ROOF); m.tilt([[-2.9, -6, 9.2], [-2.9, -9.95, 9.2], [1, -9.95, 11.05], [1, -6, 11.05]], ROOF); }
  m.slab('stone', House.face([-2.7, -9.7], [4.7, -9.7]), 0, 7.4, m.h(5), m.h(5.15), 0, 0.08, F); { const f = House.face([-2.3, -9.7], [4.3, -9.7]); for (let x = 0.2; x < 6.5; x += 0.35) m.slab('stone', f, x, x + 0.06, m.h(5.15), m.h(5.9), 0, 0.06, F, 1, false); m.slab('stone', f, 0, 6.6, m.h(5.9), m.h(6), -0.02, 0.1, F); } { const f = b[2]; m.panel('stone', f, 6.2, 7.8, m.h(0), m.h(2.9), 0.06, '#5a4a3a', 1, PLAIN); m.porch(f, 5.6, 8.4, 3.5, 1.4, W, W); }
  for (const [u, v] of [[-5, -4], [5.5, -4], [2, 5]]) m.chimney(u, v, 12, 13.7, '#d8d4c8'); return m;
}
