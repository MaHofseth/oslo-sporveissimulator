/** Hovseter school: four storeys of grey-green glass panels and bands of windows in frames of pine, with a storey set back on top. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function hovseter(site: Site): House {
  const m = new House(site), PANEL = '#9fb3ae', STEEL = '#46535c', PINE = '#d3a277', C: Coat = { wall: PANEL, roof: '#6f7475', edge: STEEL, over: 0.08, foot: '#c2c3bf' }; m.deep = 4;
  const w = m.flatted(box(-14.9, -25.5, 16.5, 25.5), 13.1, C), top = m.flatted(box(2.6, -14, 15.4, 18.4), 18, { ...C, wall: '#8b979a' }, 13); m.flatted(box(-16.6, -13.7, -14.8, -9.9), 4, C);
  const bays = (f: Face, x0: number, x1: number, stairs = -1): void => {
    const n = Math.round((x1 - x0) / 5.2), s = (x1 - x0) / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
      const a = x0 + i * s + 0.3, b = x0 + (i + 1) * s - 0.3, y0 = i === stairs ? 0.6 + j * 3.1 : 1 + j * 3.15, y1 = i === stairs ? y0 + 3.05 : y0 + 1.75;
      m.panel('stone', f, a - 0.06, b + 0.06, m.h(y0 - 0.08), m.h(y1 + 0.08), 0.04, PINE, 1, PLAIN); const q = (b - a) / 3; for (let k = 0; k < 3; k++) { m.panel('glass', f, a + k * q + 0.08, a + (k + 1) * q - 0.08, m.h(y0 + 0.62), m.h(y1 - 0.04), 0.06, '#ffffff', 0.86 + 0.07 * ((i + j + k) % 3), PANE.dark); m.panel('glass', f, a + k * q + 0.08, a + (k + 1) * q - 0.08, m.h(y0 + 0.04), m.h(y0 + 0.54), 0.06, '#ffffff', 0.95, PANE.dark); }
    }
    for (let i = 0; i <= n; i++) m.slab('stone', f, x0 + i * s - 0.12, x0 + i * s + 0.12, m.h(0.4), m.h(12.8), 0, 0.12, STEEL, 1, false);
  };
  bays(w[1]!, 9.6, 50.6, 3); bays(w[3]!, 9.6, 50.6, 4); for (const y of [0.5, 3.6, 6.8, 9.9]) for (const f of w) m.slab('stone', f, 0, f.len, m.h(y - 0.04), m.h(y + 0.04), 0, 0.07, STEEL, 1, false);
  // The ends are all panels, one of them with the name.
  for (const f of [w[0]!, w[2]!]) { for (let x = 0; x <= f.len; x += f.len / 8) m.slab('stone', f, x - 0.03, x + 0.03, m.h(0.5), m.h(12.8), 0, 0.05, '#7e918d', 1, false); for (const x of [0.12, f.len - 0.12]) m.slab('stone', f, x - 0.12, x + 0.12, m.h(0), m.h(13), 0, 0.12, STEEL, 1, false); } m.sign(w[0]!, 8, 10.6, 0.55, 'HOVSETER SKOLE', '#39444b', { middle: true }); m.sign(w[1]!, 2, 10.6, 0.5, 'HOVSETER SKOLE', '#39444b');
  for (const f of top) for (let x = 0.4; x < f.len; x += 0.5) m.slab('stone', f, x, x + 0.06, m.h(13.1), m.h(17.7), 0, 0.05, '#7a878a', 1, false); m.lights(top[1]!, 2, 30, 7, 2.4, 14.4, 16, PANE.wide, STEEL); for (const [u, v] of [[6, -10], [10, 0], [7, 12]] as const) m.box('stone', [u - 0.8, v - 0.8, u + 0.8, v + 0.8], m.h(17.9), m.h(19.2), '#7c8385'); return m;
}
