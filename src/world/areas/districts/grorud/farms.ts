/** The old manors of Groruddalen. */
import { PLAIN, face, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House } from '../kit';

/** Linderud gård: two white floors over a cellar that shows to the garden, under blue-black glazed tiles, with a walk of slim posts to the yard. */
export function linderud(site: Site): House {
  const m = new House(site), W = '#eceeea', C = { wall: W, roof: '#30394a', edge: '#dfe1dc', over: 0.6, foot: '#d3d1c8' } as const, FRAME = '#f6f6f2', LINE = '#cfd2cd'; m.deep = 6;
  const n = m.hipped([-26.5, -2.1, 13.35, 8.8], 9.5, 13.2, C);
  // The wing stands askew to the house.
  const P: Plan = [[11, -10.4], [26.3, -7.2], [24.5, 1.5], [9.25, -1.7]], w = m.shell(P, 9.2, C); m.prism(P, m.h(-6), m.h(9.2));
  { const mid = (a: number, b: number, t: number): [number, number] => [P[a][0] + (P[b][0] - P[a][0]) * t, P[a][1] + (P[b][1] - P[a][1]) * t], a = mid(3, 0, 0.5), b = mid(2, 1, 0.5), g: [number, number] = [b[0] - (b[0] - a[0]) * 0.28, b[1] - (b[1] - a[1]) * 0.28], y = m.h(9), t = m.h(12.3), c = [17.7, -4.45], e = P.map(([u, v]): [number, number, number] => { const l = Math.hypot(u - c[0], v - c[1]); return [u + ((u - c[0]) / l) * 0.8, y, v + ((v - c[1]) / l) * 0.8]; }), A: [number, number, number] = [a[0], t, a[1]], G: [number, number, number] = [g[0], t, g[1]]; m.slope(e[0], e[1], G, A, C.roof); m.slope(e[1], e[2], G, G, C.roof); m.slope(e[2], e[3], A, G, C.roof); for (const f of w.slice(0, 3)) m.slab('stone', f, -0.5, f.len + 0.5, m.h(8.8), m.h(9.02), 0.4, 0.62, C.edge); }
  // Panelling, bands, tall windows on both floors and small ones under the eaves.
  const front = (f: (typeof n)[0], k: number, x0 = 0.6, x1 = f.len - 0.6): void => { for (let y = 2.3; y < 9; y += 0.42) m.panel('stone', f, 0, f.len, m.h(y), m.h(y + 0.03), 0.02, W, 0.84, PLAIN); m.slab('stone', f, 0, f.len, m.h(1.95), m.h(2.15), 0, 0.08, LINE); m.slab('stone', f, 0, f.len, m.h(5.5), m.h(5.7), 0, 0.08, LINE); m.lights(f, x0, x1, k, 1.25, 2.85, 4.75, PANE.nine, FRAME, 0.05); m.lights(f, x0, x1, k, 1.25, 6.15, 8, PANE.nine, FRAME, 0.05); m.lights(f, x0, x1, k, 0.55, 8.45, 8.85, PANE.dark, FRAME, 0.05); };
  front(n[2], 16); front(n[3], 3); front(n[0], 14, 0.6, 35); front(n[1], 2, 4.5, 10.3); front(w[0], 6); front(w[1], 3); front(w[2], 4, 0.6, 10); for (const [f, k] of [[n[0], 7], [w[0], 4], [w[1], 2]] as const) m.lights(f, 1, f === n[0] ? 34 : f.len - 1, k, 0.8, -0.4, 0.6, PANE.dark, '#c2c0b6', 0.05);
  { const f = n[0], x = 17.4; m.panel('stone', f, x - 0.7, x + 0.7, m.h(-2.4), m.h(0.2), 0.07, '#6f7d78', 1, PLAIN); m.slab('stone', f, x - 1, x + 1, m.h(0.2), m.h(0.4), 0, 0.25, LINE); }
  // The walk along the yard.
  { const f = face([12.8, 8.8], [-26.2, 8.8]); m.flatted([[-26.3, 8.7], [12.7, 8.7], [12.7, 10.5], [-26.3, 10.5]], 5.4, { wall: W, edge: '#dfe1dc', roof: C.roof }, 5.1); for (let i = 0; i <= 15; i++) { const u = 12.4 - i * 2.567; m.post(u, 10.25, m.h(1.6), m.h(5.1), 0.1, FRAME, 8); m.box('stone', [u - 0.17, 10.08, u + 0.17, 10.42], m.h(4.9), m.h(5.12), FRAME); } m.slab('stone', f, 0, f.len, m.h(-3), m.h(2.05), 0, 1.7, '#b9b6ac'); m.panel('glass', f, 18.6, 20.2, m.h(2.1), m.h(4.7), 0.1, '#ffffff', 1, PANE.oak); }
  for (const u of [-19, -8.5, 1.5, 9]) { m.box('stone', [u - 0.6, 2.95, u + 0.6, 3.85], m.h(12.4), m.h(14.4), '#c9c7bf'); m.box('stone', [u - 0.7, 2.85, u + 0.7, 3.95], m.h(14.4), m.h(14.55), '#77787a'); }
  return m;
}
