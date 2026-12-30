/** Kanonhallen at Løren, a hall for guns until the army left: black boards, a strip of white windows under the eaves, and four tall windows at the end. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

export function kanon(site: Site): House {
  const m = new House(site), W = '#4a4646', F = '#e9e7dd', C: Coat = { wall: W, roof: '#7a5145', edge: '#4c4644', over: 0.55, foot: '#9a968e' }, LOW: Coat = { ...C, roof: '#676b6b', over: 0.15 }; m.deep = 3;
  const a = m.hipped([-29.9, -11.3, 29.9, 3.9], 8.5, 11, C, undefined, 45), b = m.flatted([[-9.1, -20.3], [9.1, -20.3], [9.1, -11.1], [-9.1, -11.1]], 4.9, LOW), c = m.flatted([[-8.5, 3.7], [8.6, 3.7], [8.5, 20.3], [-8.5, 20.2]], 4.5, LOW);
  for (const f of a) { const n = Math.round(f.len / 1.25); m.panel('stone', f, 0.2, f.len - 0.2, m.h(6.9), m.h(8.2), 0.04, F, 1, PLAIN); for (let i = 0; i < n; i++) if (i % 3 !== 2) m.panel('glass', f, 0.3 + (i / n) * (f.len - 0.6) + 0.12, 0.3 + ((i + 1) / n) * (f.len - 0.6) - 0.12, m.h(7.05), m.h(8.05), 0.06, '#ffffff', 0.85 + 0.05 * (i % 4), PANE.nine); m.boards(f, 0.5, 6.8, W, { lying: true, step: 0.28, k: 0.8, wide: 0.05 }); }
  for (const f of [a[1], a[3]]) for (let i = 0; i < 4; i++) { const x = f.len / 2 + (i - 1.5) * 1.95; m.panel('stone', f, x - 0.88, x + 0.88, m.h(1.1), m.h(6.5), 0.05, F, 1, PLAIN); for (let k = 0; k < 3; k++) m.panel('glass', f, x - 0.78, x + 0.78, m.h(1.2 + k * 1.77), m.h(2.87 + k * 1.77), 0.08, '#ffffff', 0.9, PANE.nine); }
  for (const f of [a[0], a[2]]) for (const x of [3, 5.4, 12, 14.4, 45.4, 47.8, 54.4, 56.8]) m.lights(f, x - 1, x + 1, 1, 1.9, 1.7, 3.5, PANE.nine, F);
  for (const f of [c[2], c[3]]) { m.panel('glass', f, 0.5, f.len - 0.5, m.h(0.1), m.h(3.5), 0.05, '#ffffff', 0.9, PANE.dark); const n = Math.round(f.len / 1.8); for (let i = 0; i <= n; i++) { const x = 0.5 + (i / n) * (f.len - 1); m.slab('stone', f, x - 0.05, x + 0.05, m.h(0), m.h(3.5), 0, 0.12, '#2f3031', 1, false); } } m.slab('stone', c[3], 0, c[3].len, m.h(3.6), m.h(4.5), 0, 1.6, '#3a3939'); m.panel('stone', c[3], 0.3, 2.6, m.h(0), m.h(3.5), 0.14, '#b03a30', 1, PLAIN); m.lights(b[0], 1, 17.2, 6, 1.6, 1.4, 3, PANE.nine, F); m.lights(b[1], 1, 8.2, 3, 1.6, 1.4, 3, PANE.nine, F); m.lights(b[3], 1, 8.2, 3, 1.6, 1.4, 3, PANE.nine, F); return m;
}
