/** The crematorium at Alfaset (2009), a long low house of grey stone built into the hill, and the chapel with its great roof. */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

export function crematorium(site: Site): House {
  const m = new House(site, false), W = '#c3c5c0', DARK = '#3d4345', C: Coat = { wall: W, roof: '#7d8a62', edge: '#a9aca6', over: 0 }; m.deep = 5;
  const parts: [Plan, number][] = [[[[-56.8, -6.9], [-44, -6.9], [-44, 9.6], [-56.8, 9.5]], 5.2], [[[-44, -6.9], [-18, -6.8], [-18, 9.8], [-44, 9.7]], 5.7], [[[-18, -6.8], [5, -6.8], [5, 9.8], [-18, 9.8]], 5.1], [[[5, -6.8], [18, -6.8], [18, 9.8], [5, 9.8]], 4.5], [[[18, -6.8], [34.3, -6.6], [30.7, 9.8], [18, 9.8]], 4.2]], w = parts.map(([p, y]) => m.flatted(p, y, C));
  // The end bends into the slope and rises over it.
  const bend: Plan = [[34.3, -6.6], [40.9, -5.1], [47.7, -2.2], [56.8, 2.6], [48.8, 17.8], [35.1, 10.8], [30.7, 9.8]]; const e = m.flatted(bend, 4.6, C); const back = m.flatted([[-2.6, -17.8], [8.3, -17.8], [8.3, -6.8], [-2.6, -6.8]], 3.7, C), f1 = m.flatted([[-17.1, 9.8], [-0.6, 9.8], [-0.6, 15.1], [-17.1, 15.1]], 3.3, C), f2 = m.flatted([[5.1, 9.8], [17.4, 9.8], [17.4, 15.2], [5.1, 15.2]], 3.3, C);
  // Courses of slate as thin lines of shadow, and walls of glass towards the lawn.
  for (const f of [...w.flat(), ...e, ...back, ...f1, ...f2]) for (let y = 0.4; y < 3.2; y += 0.7) m.panel('stone', f, 0, f.len, m.h(y), m.h(y + 0.04), 0.02, '#8f928d', 1, PLAIN);
  for (const [f, p, q] of [[w[1][2], 1, 25], [f1[2], 0.6, 15.9], [f2[2], 0.6, 11.7], [w[4][2], 1, 11]] as const) { m.panel('glass', f, p, q, m.h(0), m.h(2.8), 0.05, '#ffffff', 0.85, PANE.strip); const n = Math.round((q - p) / 2.2); for (let i = 0; i <= n; i++) { const x = p + (i / n) * (q - p); m.slab('stone', f, x - 0.06, x + 0.06, m.h(0), m.h(2.8), 0, 0.14, DARK, 1, false); } }
  for (const [f, n] of [[w[0][3], 2], [w[0][0], 2], [w[2][0], 3], [back[0], 2], [back[1], 2]] as const) m.lights(f, 1, f.len - 1, n, 1.4, 0.9, 2.5, PANE.room, DARK); m.porch(f1[2], 5, 11, 3.1, 1.4, '#8d8f8a', DARK); return m;
}

export function alfaset(site: Site): House {
  const m = new House(site), W = '#eceae2', ROOF = '#4c4f52', C: Coat = { wall: W, roof: '#6a6e6c', edge: '#d8d5ca', over: 0.3, foot: '#a7a49b' }, DARK = '#43484a'; m.deep = 3;
  const hall = m.pitched([-14.2, -9.9, 9.7, 3.3], 3.3, 10.8, 'u', { ...C, roof: ROOF, over: 0.7 }), a = m.flatted([[-17, -11.6], [-14.1, -11.6], [-14.1, 2.8], [-17, 2.8]], 3.3, C), b = m.flatted([[-17.7, -21.9], [-10.6, -21.9], [-9.7, -20.1], [-9.7, -10], [-17.7, -10]], 3.1, C); m.flatted([[-9.8, -15.9], [-7.5, -15.9], [-7.5, -13.7], [-9.8, -13.7]], 3, C);
  m.flatted([[4.3, 3.2], [9.3, 3.2], [9.3, 8], [4.3, 8]], 3, C); const d = m.flatted([[3.7, 7.9], [17.7, 7.9], [17.7, 21.9], [3.7, 21.9]], 3.2, C);
  { const f = hall[1], c = f.len / 2; for (let i = 0; i < 7; i++) { const x = c + (i - 3) * 0.95, t = 9.6 - Math.abs(i - 3) * 1.15; m.panel('glass', f, x - 0.36, x + 0.36, m.h(0.4), m.h(t), 0.05, '#ffffff', 0.85, PANE.slit); m.slab('stone', f, x + 0.38, x + 0.57, m.h(0), m.h(t), 0, 0.14, W); } m.panel('stone', f, c - 0.1, c + 0.1, m.h(6), m.h(9.9), 0.2, '#6b5a45', 1, PLAIN); }
  { const f = hall[3], c = f.len / 2; m.panel('stone', f, c - 0.12, c + 0.12, m.h(5), m.h(8.4), 0.08, '#6b5a45', 1, PLAIN); m.panel('stone', f, c - 0.9, c + 0.9, m.h(7.1), m.h(7.35), 0.08, '#6b5a45', 1, PLAIN); } for (const f of [hall[0], hall[2]]) m.lights(f, 1, f.len - (f === hall[2] ? 7 : 1), 9, 1.3, 1.1, 2.4, PANE.slit, DARK);
  for (const [f, n] of [[a[3], 4], [b[3], 4], [b[1], 2], [d[1], 5], [d[2], 5], [d[3], 4]] as const) m.lights(f, 0.8, f.len - 0.8, n, 1.5, 1, 2.3, PANE.wide, DARK); m.panel('glass', a[3], 5.6, 8.8, m.h(0), m.h(2.6), 0.05, '#ffffff', 0.9, PANE.oak); m.porch(a[3], 5, 9.4, 3, 2.4, '#d8d5ca', W); return m;
}
