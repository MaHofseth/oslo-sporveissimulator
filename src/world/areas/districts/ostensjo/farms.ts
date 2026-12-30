/** Old houses of the south-east: the manor of Nordre Skøyen, and Østmarksetra at the edge of the woods (Magnus Poulsson, 1926). */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function nordreskoyen(site: Site): House {
  const m = new House(site), B = '#8f9ba6', WHITE = '#edece6', C: Coat = { wall: B, roof: '#a34a36', edge: WHITE, over: 0.45, foot: '#8c8a86' };
  const a = m.pitched([-17.5, -17.5, -6.8, 9.6], 4, 7.2, 'v', C), b = m.pitched([-7.2, -17.6, 19.3, -6.8], 4, 7.2, 'u', C), c = m.pitched([-4, -17.4, 8.5, -5.7], 6.3, 9.8, 'v', C), d = m.pitched([-19, 9, -8.3, 17.3], 3, 5.3, 'v', C);
  for (const f of [...a, ...b, ...c, ...d]) m.boards(f, 0.55, f === d[0] || f === d[1] || f === d[2] || f === d[3] ? 2.9 : 3.9, B, { step: 0.4, k: 0.84 }); for (const f of [c[0], c[2]]) m.boards(f, 3.9, 6.2, B, { step: 0.4, k: 0.84 });
  for (const [f, x0, x1, n] of [[a[3], 2, 25, 8], [a[1], 2, 15, 5], [b[0], 17, 26, 3], [b[0], 1, 3, 1], [b[1], 1.5, 9.5, 3], [b[2], 1, 10, 3], [d[1], 1, 7.6, 3], [d[3], 1, 7.6, 3], [d[2], 1.5, 9.5, 3]] as const) m.lights(f, x0, x1, n, 1.25, 1, 2.6, PANE.nine, WHITE); for (const f of [c[0], c[2]]) { m.lights(f, 1, f.len - (f === c[2] ? 4.4 : 1), f === c[2] ? 3 : 4, 1.2, 1, 2.7, PANE.nine, WHITE); m.lights(f, 1, f.len - (f === c[2] ? 4.4 : 1), f === c[2] ? 3 : 4, 1.2, 4.1, 5.7, PANE.nine, WHITE); m.lights(f, f.len / 2 - 0.6, f.len / 2 + 0.6, 1, 1, 7, 8.2, PANE.nine, WHITE); }
  // The white tower by the door, under a steep point of red tiles.
  { const [U, V, r] = [-2, -6.9, 1.85], at = (q: number): Plan => box(U - q, V - q, U + q, V + q), w = m.shell(at(r), 10, { wall: WHITE, foot: '#8c8a86' }); m.block([U - r, V - r, U + r, V + r], m.h(-4), m.h(10)); for (const f of w) { m.lights(f, r - 0.6, r + 0.6, 1, 0.9, 8.1, 9.3, PANE.nine, B); m.lights(f, r - 0.6, r + 0.6, 1, 0.8, 5, 6.2, PANE.nine, B); m.slab('stone', f, -0.3, f.len + 0.3, m.h(9.8), m.h(10.05), -0.1, 0.35, WHITE); } m.panel('stone', w[2], r - 0.7, r + 0.7, m.h(0), m.h(2.4), 0.05, '#5b4a3b', 1, PLAIN); m.loft(at(2.3), m.h(10), at(1.5), m.h(11.4), '#a34a36'); m.spire(at(1.5), m.h(11.4), m.h(14.2), '#a34a36'); m.post(U, V, m.h(14), m.h(15.2), 0.05, '#4a4c4a', 5); }
  for (const [u, v] of [[-12.2, -8], [12, -12.2], [2.2, -13]]) m.chimney(u, v, u < 3 && u > 0 ? 9 : 6.6, u < 3 && u > 0 ? 11 : 8.6, WHITE, 0.5);
  return m;
}

export function ostmarksetra(site: Site): House {
  const m = new House(site), T = '#3b322c', TURF = '#8e8a62', WHITE = '#ecebe4', C: Coat = { wall: T, roof: TURF, edge: '#4d4037', over: 0.75, foot: '#e4e2da' }; m.deep = 6;
  const a = m.pitched([-9.2, -8.8, 6, 17.2], 7.8, 10.6, 'v', C), w = m.pitched([-20.2, -10, -9, 1.2], 5, 7.4, 'u', C), e = m.pitched([5.8, -14.3, 18, -1.5], 5.6, 8.4, 'u', C); m.lean([17.8, -8, 20.2, -3.1], 4.6, 3.6, 'u', C); m.lean([5.8, -0.9, 7.1, 7.1], 7.6, 5, 'u', C);
  { const P: Plan = [[1, -11.9], [2.4, -12.5], [2.6, -15], [3.4, -16.7], [5.5, -17.3], [7, -16.6], [7.7, -15.3], [7.8, -8.4], [1, -8.4]], b = m.flatted(P, 3, { ...C, roof: '#77756d' }); for (const f of b.slice(0, 7)) if (f.len > 1.2) m.lights(f, 0.1, f.len - 0.1, Math.max(1, Math.round(f.len / 1.3)), 1.05, 0.9, 2.5, PANE.nine, WHITE); }
  for (const f of [...a, ...w, ...e]) m.boards(f, 0.6, f === a[0] || f === a[1] || f === a[2] || f === a[3] ? 7.7 : 4.9, T, { step: 0.34, lying: true, k: 0.6, wide: 0.08 });
  for (const f of [a[2], a[3], a[1]]) for (const y of [1.3, 4.7]) m.lights(f, 1.5, f === a[1] ? 9 : f.len - 1.5, f === a[2] ? 4 : f === a[1] ? 3 : 8, 1.15, y, y + 1.6, PANE.nine, WHITE, 0.06); for (const [f, k] of [[w[0], 4], [w[2], 4], [w[3], 3], [e[0], 4], [e[1], 4], [e[2], 3]] as const) m.lights(f, 1, f.len - 1, k, 1.25, 1.5, 3.1, PANE.nine, WHITE, 0.06);
  // The gallery along the upper floor, towards the view.
  { const f = a[3]; m.slab('stone', f, 1, f.len - 5, m.h(4.1), m.h(4.3), 0, 1.3, T); m.slab('stone', f, 1, f.len - 5, m.h(4.3), m.h(5.2), 1.18, 1.3, T); for (let i = 0; i <= 7; i++) { const p = m.at(f, 1.1 + (i * (f.len - 6.2)) / 7, 0, 1.2); m.post(p[0], p[2], m.h(-4), m.h(7.4), 0.12, T, 6); } }
  for (const [u, v] of [[-1.6, 1], [-1.6, 10], [11, -7.9], [-14.5, -4.4]]) m.chimney(u, v, u < -9 ? 6.8 : u > 5 ? 7.8 : 10, u < -9 ? 8.8 : u > 5 ? 9.8 : 12, WHITE, 0.6); m.post(-1.6, 17.8, m.h(10.4), m.h(12.4), 0.05, T, 5);
  return m;
}
