/** Oppsal kirke (Helge Simers, 1961): a white hall whose roof rises towards the altar, on a low house of granite, and a slender tower with open bells. */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box } from '../kit';

const WHITE = '#d9d8d1', FRAME = '#ecebe5';
export function oppsal(site: Site): House {
  const m = new House(site), G = { wall: '#b3a69a', layer: 'yellow', edge: '#cfcdc4', roof: '#6e6f6f' } as const, H = { wall: WHITE, edge: '#bdbbb2', roof: '#77797a' }; m.deep = 7;
  const P: Plan = [[-22.45, -11.9], [22.4, -11.9], [22.5, -0.3], [16.6, -0.2], [16.6, 8.6], [-3.6, 8.4], [-3.6, 11.9], [-22.5, 11.8]], w = m.flatted(P, 4.4, G); for (const f of w) m.slab('stone', f, 0, f.len, m.h(3.6), m.h(4.46), 0, 0.12, '#cfcdc4');
  const h = m.lean([-8.4, -7, 16.7, 8.65], 7.6, 11.2, 'u', { ...H, over: 0.1 });
  // The great cross of glass in the end wall, and tall windows where the hall begins and where it ends.
  { const f = h[1], x = f.len / 2 + 1; m.slab('stone', f, x - 0.35, x + 0.35, m.h(3.6), m.h(9), 0, 0.1, '#a3a199'); m.panel('stone', f, x - 0.24, x + 0.24, m.h(3.7), m.h(8.9), 0.11, '#33404a', 1, PLAIN); m.slab('stone', f, x - 1.7, x + 1.7, m.h(7.1), m.h(7.7), 0, 0.1, '#a3a199'); m.panel('stone', f, x - 1.6, x + 1.6, m.h(7.2), m.h(7.6), 0.11, '#33404a', 1, PLAIN); }
  m.lights(h[2], 0.6, 5, 2, 1.8, 3.4, 9.8, PANE.strip, '#7e4b36'); m.lights(h[3], 1, 14.6, 9, 1.2, 4.9, 6.9, PANE.strip, FRAME);
  // Windows of the low house, with panes in a pattern.
  { const f = w[0]; m.lights(f, 5, 40, 12, 2.4, 1, 3.3, PANE.brown, FRAME); m.lights(f, 2, 14, 4, 1.4, -2.6, -1.2, PANE.wide, FRAME); } { const f = w[7]; m.lights(f, 2, 12, 5, 1.6, 0.8, 3, PANE.strip, FRAME); m.lights(f, 2, 20, 8, 1.6, -2.2, -0.8, PANE.wide, FRAME); } { const f = w[6]; m.lights(f, 1, 13, 7, 1.5, 0.6, 3.1, PANE.front, FRAME); m.panel('stone', f, 14.4, 17.4, m.h(-0.2), m.h(2.6), 0.05, '#7b4a2f', 1, PLAIN); } m.lights(w[1], 2, 5, 1, 1.6, 1.4, 2.8, PANE.wide, FRAME); m.panel('stone', w[1], 7.2, 8.6, m.h(-0.2), m.h(2.4), 0.05, '#e7e6e0', 1, PLAIN);
  return m;
}
/** Two slabs of concrete with shelves of dark boards between them; the back is closed, with a grid of holes at the bells. */
export function oppsalbells(site: Site): House {
  const m = new House(site), T = 18.4, W = '#e6e6e1', C = { wall: W, edge: W, roof: '#a9aaa6' }; m.deep = 4;
  for (const [a, b] of [[-1.62, -1.24], [1.24, 1.62]]) m.flatted(box(a, -1.25, b, 1.25), T, C); m.flatted(box(-1.3, 0.95, 1.3, 1.22), 15.6, C); m.flatted(box(-1.62, -1.25, 1.62, 1.25), T, C, T - 0.45); for (let i = 0; i < 5; i++) m.box('stone', [-1.2 + i * 0.56, 0.95, -1.04 + i * 0.56, 1.22], m.h(15.6), m.h(T - 0.4), W); for (const y of [16.4, 17.2]) m.box('stone', [-1.3, 0.95, 1.3, 1.22], m.h(y), m.h(y + 0.16), W);
  const f = House.face([-1.24, -0.95], [1.24, -0.95]); for (let k = 0; k < 7; k++) { const y = 2.2 + k * 1.8; m.slab('stone', f, 0, f.len, m.h(y), m.h(y + 0.12), -1.7, 0.05, '#4a3f36'); for (let i = 0; i < 9; i++) m.slab('stone', f, 0.08 + i * 0.27, 0.2 + i * 0.27, m.h(y + 0.12), m.h(y + 1.3), -0.06, 0.05, i % 2 ? '#3a312a' : '#463b32', 1, false); }
  for (const y of [15.2, 16.6]) { m.lathe('stone', [0, 0], [[0.5, m.h(y)], [0.4, m.h(y + 0.4)], [0.28, m.h(y + 0.8)], [0, m.h(y + 1)]], '#4d5a4c', 10); m.box('stone', [-1.26, -0.08, 1.26, 0.08], m.h(y + 1), m.h(y + 1.14), '#5a5c5a'); } return m;
}
