/** The chapel at Nordre gravlund: pale boards, a cross of two low roofs that reach far out, and carved wood in the gables. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

export function woodchapel(site: Site): House {
  const m = new House(site), W = '#d6d1c0', F = '#ebe6d6', ROOF = '#77706a', C: Coat = { wall: W, roof: ROOF, edge: F, over: 0.75, foot: '#8f8b84' }; m.deep = 3;
  const a = m.pitched([-14.5, -9.2, 14.5, 2.8], 4.9, 9.4, 'u', C), b = m.pitched([-4.7, -9.3, 4.8, 7.55], 5.1, 8.4, 'v', C), c = m.pitched([-2.4, 7.5, 2.5, 9.2], 4, 5.4, 'v', { ...C, over: 0.4 });
  // Carved wood fills the tops of the gables, and a finial or a cross stands on each.
  for (const [f, y0, y1] of [[a[1], 4.9, 9.4], [a[3], 4.9, 9.4], [b[0], 5.1, 8.4], [b[2], 5.1, 8.4]] as const) { const x = f.len / 2, k = (y1 - y0) / x, t = 1.6; m.shape('stone', f, [[x - t / k, m.h(y1 - t)], [x + t / k, m.h(y1 - t)], [x, m.h(y1)]], 0.62, F); for (let i = -4; i <= 4; i++) { const d = Math.abs(i) * 0.36; if (d * k < t - 0.3) m.panel('stone', f, x + i * 0.36 - 0.05, x + i * 0.36 + 0.05, m.h(y1 - t + 0.2), m.h(y1 - d * k - 0.25), 0.64, '#a59f8c', 1, PLAIN); } if (f === b[2]) continue; const p = m.at(f, x, 0, 0.6); m.box('stone', [p[0] - 0.06, p[2] - 0.06, p[0] + 0.06, p[2] + 0.06], m.h(y1), m.h(y1 + 1.2), F); }
  { const p = m.at(a[3], a[3].len / 2, 0, 0.6); m.box('stone', [p[0] - 0.05, p[2] - 0.35, p[0] + 0.05, p[2] + 0.35], m.h(10.1), m.h(10.24), F); }
  for (const f of [a[1], a[3]]) { const x = f.len / 2; m.panel('stone', f, x - 1.1, x + 1.1, m.h(0), m.h(3.1), 0.05, F, 1, PLAIN); m.panel('stone', f, x - 0.9, x + 0.9, m.h(0), m.h(2.9), 0.08, '#c3bb9f', 1, PLAIN); m.slab('stone', f, x - 0.02, x + 0.02, m.h(0), m.h(2.9), 0.08, 0.11, '#8f886f', 1, false); m.lights(f, x - 0.9, x + 0.9, 2, 0.7, 6, 7.3, PANE.nine, F); m.slab('stone', f, x - 1.6, x + 1.6, m.h(-0.6), m.h(0), 0, 1, '#8f8b84'); }
  for (const f of [b[0], b[2]]) { const x = f.len / 2; for (const d of f === b[2] ? [-3.4, 3.4] : [-1.5, 0, 1.5]) { m.panel('stone', f, x + d - 0.55, x + d + 0.55, m.h(1.6), m.h(d ? 4.7 : 5.3), 0.05, F, 1, PLAIN); m.panel('glass', f, x + d - 0.42, x + d + 0.42, m.h(1.72), m.h(d ? 4.58 : 5.18), 0.08, '#ffffff', 0.9, PANE.nine); } } m.lights(c[2], 1, 3.9, 1, 1.1, 1.4, 3, PANE.nine, F);
  for (const [f, p, q] of [[a[0], 0.6, 9.2], [a[0], 19.8, 28.4], [a[2], 0.6, 9.2], [a[2], 19.8, 28.4]] as const) m.lights(f, p, q, 3, 1.25, 1.7, 3.2, PANE.nine, F); for (const f of [...a, ...b]) m.boards(f, 0.5, 4.8, W, { step: 0.35, k: 0.86 }); m.chimney(-7, -3.2, 9, 10.7, '#a4573f'); m.chimney(8, -3.2, 9, 10.7, '#a4573f'); return m;
}
