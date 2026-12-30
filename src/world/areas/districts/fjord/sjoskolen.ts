/** Oslo Sjøskole below Ekebergskråningen: a red boathouse by the water, where school classes learn to row. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

export function seaschool(site: Site): House {
  const m = new House(site), W = '#a5382f', F = '#f0ede4', C: Coat = { wall: W, roof: '#8b8f90', metal: true, edge: F, over: 0.4, foot: '#8d8a83' }; m.deep = 4;
  const a = m.pitched([-10.6, -7.3, 10.6, 4.4], 5.4, 8.2, 'u', C); m.box('stone', [2.1, 4.3, 10, 7.3], m.h(1.7), m.h(2), '#a08c70'); for (const u of [2.4, 6, 9.7]) for (const v of [5.6, 7]) m.box('stone', [u - 0.12, v - 0.12, u + 0.12, v + 0.12], site.ground - 3, m.h(1.8), '#7a6a55');
  { const f = a[2]; m.panel('stone', f, 0, f.len, m.h(4.3), m.h(5.2), 0.06, F, 1, PLAIN); m.sign(f, f.len / 2, 4.45, 0.6, 'OSLO SJØSKOLE', '#2e3438', { middle: true, bold: 0.55 }); m.lights(f, 0.6, f.len - 0.6, 7, 1.2, 2.6, 4, PANE.nine, F); for (const x of [4, 10.6, 17.2]) { m.panel('stone', f, x - 1.3, x + 1.3, m.h(-0.2), m.h(2.1), 0.06, '#7e2a24', 1, PLAIN); m.slab('stone', f, x - 0.04, x + 0.04, m.h(-0.2), m.h(2.1), 0.06, 0.09, F, 1, false); } m.slab('stone', f, 1, 9, m.h(3), m.h(3.08), 1, 1.06, F, 1, false); }
  for (const f of [a[1], a[3]]) { m.lights(f, 1, f.len - 1, 3, 1.2, 2.6, 4, PANE.nine, F); m.lights(f, f.len / 2 - 1.6, f.len / 2 + 1.6, 2, 1, 5.3, 6.5, PANE.nine, F); } m.lights(a[0], 0.8, a[0].len - 0.8, 6, 1.2, 2.8, 4.2, PANE.nine, F);
  for (const f of a) { m.boards(f, 0.5, f === a[2] ? 4.2 : 5.3, W, { step: 0.4, k: 0.8 }); for (const x of [0, f.len - 0.16]) m.slab('stone', f, x, x + 0.16, m.h(0), m.h(5.3), 0, 0.08, F); } m.chimney(-4, -1.5, 7.8, 9.3, '#a4573f'); m.tube([{ p: [10.2, m.h(8), -1.5], r: 0.05 }, { p: [10.2, m.h(11.5), -1.5], r: 0.03 }], F, 4); return m;
}
