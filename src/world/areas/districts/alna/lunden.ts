/** Lunden kloster, where Dominican sisters live: red brick under light slate, long wings about a yard, and a chapel with a steep gable to the drive. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

export function lunden(site: Site): House {
  const m = new House(site), C: Coat = { wall: '#dd9f8b', layer: 'brick', roof: '#a3a8a5', edge: '#e2dfd5', over: 0.35 }, FRAME = '#e9e6dc', DARK = '#3d474c'; m.deep = 4;
  const long = m.pitched([-16.5, -26.6, -6.6, 26.1], 5.7, 8.8, 'v', C), chapel = m.pitched([-29.7, -0.3, -6.2, 7.4], 4.7, 10, 'u', C), walk = m.lean([-6.7, -8.9, -4, 26], 5, 3.6, 'u', C), north = m.pitched([-5.1, 16.7, 29.7, 26.6], 3, 4.1, 'u', C), east = m.pitched([22.1, 8.5, 29.7, 17.4], 3, 4.1, 'v', C);
  const f = chapel[3], x = f.len / 2, round = (r: number, y: number, out: number, css: string): void => m.shape('stone', f, Array.from({ length: 16 }, (_, i): [number, number] => [x + r * Math.cos((i / 8) * Math.PI), m.h(y) + r * Math.sin((i / 8) * Math.PI)]), out, css);
  round(0.72, 5.3, 0.04, '#c7c1b3'); round(0.56, 5.3, 0.06, DARK); { const head = (r: number): [number, number][] => [[x - r, m.h(-0.2)], [x + r, m.h(-0.2)], ...Array.from({ length: 10 }, (_, i): [number, number] => [x + r * Math.cos((i / 9) * Math.PI), m.h(1.9) + r * Math.sin((i / 9) * Math.PI)])]; m.shape('stone', f, head(1.25), 0.03, '#8e4f3f'); m.shape('stone', f, head(1.05), 0.06, DARK); m.panel('glass', f, x - 1, x + 1, m.h(-0.1), m.h(1.9), 0.08, '#ffffff', 1, PANE.oak); } m.slab('stone', f, x - 0.05, x + 0.05, m.h(7), m.h(8.3), 0, 0.08, '#2e3032', 1, false); m.slab('stone', f, x - 0.4, x + 0.4, m.h(7.7), m.h(7.8), 0, 0.08, '#2e3032', 1, false);
  for (const s of [chapel[0], chapel[2]]) for (const d of [2, 4.4, 6.8, 9.2]) m.lights(s, s === chapel[0] ? d - 0.5 : s.len - d - 0.5, s === chapel[0] ? d + 0.5 : s.len - d + 0.5, 1, 0.5, 1.6, 3.9, PANE.slit, '#c7c1b3');
  for (const [a, b, n] of [[1, 24, 9], [35.5, 52, 6]]) { m.lights(long[1], a, b - 6 * (a > 30 ? 0 : 1), n - (a > 30 ? 0 : 2), 1.1, 1, 2.3, PANE.nine, FRAME); m.lights(long[3], a, b - (a > 30 ? 0 : 5.6), n - (a > 30 ? 0 : 2), 1.1, 1, 2.3, PANE.nine, FRAME); m.lights(long[3], a, b - (a > 30 ? 0 : 5.6), n - (a > 30 ? 0 : 2), 1.1, 3.8, 5, PANE.nine, FRAME); }
  for (const s of [long[0], long[2]]) for (const y of [1, 3.8]) m.lights(s, 1, 8.9, 3, 1.1, y, y + 1.3, PANE.nine, FRAME); m.lights(walk[1], 1, 24, 10, 1.5, 0.7, 2.6, PANE.room, FRAME); m.lights(north[2], 1, 33, 12, 1.1, 0.9, 2.2, PANE.nine, FRAME); m.lights(north[1], 1, 9, 3, 1.1, 0.9, 2.2, PANE.nine, FRAME); m.lights(north[0], 1, 26, 9, 1.1, 0.9, 2.2, PANE.nine, FRAME); m.lights(east[1], 1, 8, 3, 1.1, 0.9, 2.2, PANE.nine, FRAME); m.lights(east[3], 1, 7.4, 2, 1.1, 0.9, 2.2, PANE.nine, FRAME); m.lights(east[0], 1, 6.6, 2, 1.1, 0.9, 2.2, PANE.nine, FRAME);
  m.chimney(-11.5, -18, 8, 10.2, '#a35c49'); m.chimney(-11.5, 14, 8, 10.2, '#a35c49'); return m;
}
