/** The fire station at Grorud: a long low house of white and red panels, and four red gates. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

export function fire(site: Site): House {
  const m = new House(site), W = '#e6e7e2', RED = '#b5342c', GREY = '#8d9291', C: Coat = { wall: W, roof: '#75797a', edge: '#d3d6d2', over: 0.1, foot: '#9b9c97' }, DARK = '#3f4547'; m.deep = 4;
  const a = m.flatted([[-34, -4.2], [13.4, -4.2], [13.4, 5.6], [-34, 5.6]], 4.9, C), b = m.flatted([[13.3, -4.3], [16.8, -7.9], [33.9, -7.8], [34, 5.6], [13.3, 5.6]], 5, C), c = m.flatted([[-41, 5.3], [41.1, 5.3], [41.1, 7.9], [-41, 7.9]], 6.2, C);
  { const f = b[1]; for (let i = 0; i < 4; i++) { const x = 0.35 + i * 4.12; m.panel('stone', f, x, x + 3.8, m.h(-0.6), m.h(3.8), 0.05, RED, 1, PLAIN); m.lights(f, x + 0.3, x + 3.5, 4, 0.6, 1.5, 2.3, PANE.wide, undefined, 0.07); for (const y of [0.3, 1.1, 2.6]) m.panel('stone', f, x, x + 3.8, m.h(y), m.h(y + 0.05), 0.07, '#7f241f', 1, PLAIN); m.slab('stone', f, x + 3.8, x + 4.12, m.h(-0.6), m.h(4), 0, 0.16, W); } m.slab('stone', f, 0, f.len, m.h(3.9), m.h(4.95), 0, 0.3, W); }
  { const f = b[0]; m.panel('glass', f, 0.3, f.len - 0.3, m.h(0), m.h(3.4), 0.05, '#ffffff', 0.95, PANE.room); }
  { const f = a[0]; for (let i = 0; i < 18; i++) { const x = 0.6 + i * 2.57; if (i % 6 === 5) { m.panel('stone', f, x, x + 2.4, m.h(-0.2), m.h(4.3), 0.05, RED, 1, PLAIN); continue; } m.panel('stone', f, x, x + 2.4, m.h(-0.2), m.h(1.1), 0.05, i % 3 === 1 ? W : RED, 1, PLAIN); m.panel('glass', f, x, x + 2.4, m.h(1.1), m.h(3.6), 0.06, '#ffffff', 0.92, PANE.room); m.slab('stone', f, x - 0.13, x, m.h(-0.2), m.h(4.3), 0, 0.12, DARK); } m.slab('stone', f, 0, f.len, m.h(4.1), m.h(4.95), 0, 0.5, W); }
  for (let i = 1; i < 34; i++) m.panel('stone', c[2], i * 2.4, i * 2.4 + 0.05, m.h(-1), m.h(5.9), 0.03, GREY, 1, PLAIN); m.lights(c[2], 2, 80, 20, 2.6, 3.7, 4.8, PANE.ribbon, DARK); for (const f of [c[1], c[3]]) m.panel('glass', f, 0.4, f.len - 0.4, m.h(0.2), m.h(5.4), 0.05, '#ffffff', 0.9, PANE.nine); m.lights(a[3], 1, 8.8, 3, 1.6, 1.4, 2.8, PANE.wide, DARK); m.lights(b[2], 1, 12, 4, 1.6, 1.4, 2.8, PANE.wide, DARK);
  m.box('stone', [-20, -1, -14, 3], m.h(4.7), m.h(6), GREY); m.box('stone', [6, 0, 10, 3], m.h(4.7), m.h(5.9), GREY); return m;
}
