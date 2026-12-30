/** The yellow margarine factory at Bjølsen with its copper domes. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function margarine(site: Site): House {
  const m = new House(site), Y = '#e2b23e', TRIM = '#b98f3a', FOOT = '#6f6156', COPPER = '#5d6b60', C: Coat = { wall: Y, roof: '#54504e', metal: true, edge: '#5a4436', over: 0.4, foot: FOOT }; m.deep = 4;
  const main = m.flatted(box(-16.4, -14, 29.4, 0.3), 18.1, { ...C, over: 0.35 }), attic = m.hipped([-14.8, -12.4, 27.8, -1.2], 21, 22, { ...C, foot: undefined }, 18, 34), west = m.pitched([-29.9, -14, -16.3, 0.2], 10, 12.4, 'u', C), back = m.pitched([-15.9, 0.2, -1.6, 14], 9.2, 11.4, 'v', C), other = m.pitched([14.8, 0.2, 29.9, 13.9], 9.2, 11.4, 'v', C);
  // The street side: tall strips of glass between pilasters, over a row of round windows.
  { const f = main[0]!, n = 14, w = f.len / n; for (let i = 0; i < n; i++) { const x = (i + 0.5) * w; m.panel('stone', f, x - 0.95, x + 0.95, m.h(5.9), m.h(16.9), 0.02, TRIM, 1, PLAIN); for (let j = 0; j < 4; j++) m.panel('glass', f, x - 0.65, x + 0.65, m.h(6.1 + j * 2.7), m.h(8.2 + j * 2.7), 0.05, '#ffffff', 0.9, PANE.nine); m.arched(f, x, 1.7, 1.2, 4.4, PANE.nine, TRIM); m.slab('stone', f, i * w - 0.35, i * w + 0.35, m.h(5.8), m.h(17), 0, 0.22, Y); } m.slab('stone', f, 0, f.len, m.h(5), m.h(5.25), 0, 0.2, TRIM); m.sign(f, 34, 5.36, 0.42, 'MARGARINFABRIKKEN NORGE', '#6d4a2c', { middle: true, out: 0.24 }); }
  const rail = (f: Face): void => { m.slab('stone', f, 0, f.len, m.h(19), m.h(19.06), 0.1, 0.16, '#3f4140'); for (let x = 0; x < f.len; x += 1.6) m.slab('stone', f, x, x + 0.05, m.h(18.1), m.h(19), 0.1, 0.16, '#3f4140', 1, false); }; main.forEach(rail); m.lights(attic[0]!, 0.5, 42, 14, 1.3, 18.9, 20.4, PANE.nine, TRIM); m.lights(attic[2]!, 0.5, 42, 14, 1.3, 18.9, 20.4, PANE.nine, TRIM); m.lights(attic[1]!, 0.5, 10.7, 3, 1.3, 18.9, 20.4, PANE.nine, TRIM);
  for (const [f, x0, x1, n] of [[main[2]!, 0.8, 14, 4], [main[2]!, 18.6, 27, 3], [main[2]!, 32, 45, 4], [main[1]!, 1, 13.3, 4]] as const) for (const y of [12, 14.8]) m.lights(f, x0, x1, n, 1.4, y, y + 2, PANE.nine, TRIM); m.lights(main[2]!, 18.6, 27, 3, 1.4, 3, 8.6, PANE.strip, TRIM); m.lights(main[3]!, 0.8, 5.5, 2, 1.3, 13, 15.6, PANE.nine, TRIM); for (const y of [2.6, 6]) m.lights(main[1]!, 1, 13.3, 4, 1.4, y, y + 2, PANE.nine, TRIM);
  // The gable with the name, blind arches under it, and the gate through its corner.
  { const f = west[3]!; m.sign(f, f.len / 2 + 0.4, 8.1, 0.62, 'MARGARINFABRIKKEN NORGE', '#7a4a2a', { middle: true }); for (let i = 0; i < 4; i++) m.arched(f, 2.2 + i * 2.7, 1.9, 0.8, 4.2, Y, TRIM); } { const f = west[0]!; m.panel('stone', f, 1, 5.2, m.h(0), m.h(4), 0.05, '#2c2824', 1, PLAIN); m.arched(f, 3.1, 4.2, 0, 5, '#2c2824', TRIM); m.lights(f, 1, 6, 2, 1.2, 6.9, 8.6, PANE.nine, TRIM); m.lights(f, 7.4, 12.2, 2, 1.2, 6.9, 8.6, PANE.nine, TRIM); m.arched(f, 9.4, 1.3, 0.4, 3, '#6d4427', TRIM); } m.lights(west[2]!, 1, 12.6, 4, 1.2, 6.9, 8.6, PANE.nine, TRIM);
  for (const f of [back[2]!, other[2]!]) { for (let i = 0; i < 4; i++) m.arched(f, 2.1 + (i * (f.len - 4.2)) / 3, 1.8, 1, 4.6, PANE.nine, TRIM); m.lights(f, 1.4, f.len - 1.4, 4, 1.5, 6.5, 7.3, PANE.wide, TRIM); } for (const f of [back[3]!, back[1]!, other[1]!, other[3]!]) m.lights(f, 1.5, f.len - 1, 4, 1.4, 5.6, 7.6, PANE.nine, TRIM);
  // Three towers under round caps of copper: one by the gable, two at the back over the stairs.
  for (const [r, slot] of [[[-19.6, -9, -15.6, -5], 0], [[-2, 0, 2.5, 4], 1], [[11, 0, 15, 4], 1]] as const) { const t = m.flatted(box(r[0], r[1], r[2], r[3]), 21.4, { ...C, over: 0.25 }), c: [number, number] = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; for (const f of t) m.slab('stone', f, -0.12, f.len + 0.12, m.h(18.6), m.h(18.9), 0, 0.14, TRIM); if (slot) { m.panel('glass', t[2]!, f1(t[2]!) - 0.4, f1(t[2]!) + 0.4, m.h(5), m.h(16.5), 0.05, '#ffffff', 0.9, PANE.strip); m.arched(t[2]!, f1(t[2]!), 0.9, 19.3, 20.2, '#4b5a63', TRIM); }
    m.lathe('top', c, [[2.05, m.h(21.4)], [2.05, m.h(21.9)], [1.85, m.h(22.8)], [1.35, m.h(23.6)], [0.6, m.h(24.1)], [0.08, m.h(24.3)], [0.05, m.h(25.6)], [0, m.h(25.6)]], COPPER, 14, undefined, undefined, true); }
  m.chimney(8, -7, 21.5, 23.4, '#7a5a48', 0.8); return m;
}
const f1 = (f: Face): number => f.len / 2;
