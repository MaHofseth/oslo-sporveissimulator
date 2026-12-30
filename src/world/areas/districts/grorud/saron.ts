/** The low brick church of Saron at Grorud, with dark metal all round its flat roof. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function saron(site: Site): House {
  const m = new House(site), W = '#97503f', METAL = '#55342e', GOLD = '#c9a04a', C: Coat = { wall: W, layer: 'brick', roof: '#6b6c6c', edge: METAL }; m.deep = 4.5;
  const w = m.flatted(box(-10.1, -5.6, 10.1, 5.6), 4.1, C), f = w[2], s = w[1]; for (const g of [w[0], f, w[3]]) { m.slab('stone', g, 0, g.len, m.h(3.1), m.h(4.2), 0, 0.4, METAL); for (let x = 0.4; x < g.len; x += 0.5) m.slab('stone', g, x, x + 0.04, m.h(3.1), m.h(4.2), 0, 0.44, '#432924', 1, false); } m.slab('stone', s, 0, s.len, m.h(3.95), m.h(4.2), 0, 0.12, METAL);
  for (let i = 0; i < 5; i++) for (const d of [-0.62, 0.62]) { const x = 2.4 + i * 3.35 + d; m.lights(f, x - 0.4, x + 0.4, 1, 0.68, 0.35, 2.9, PANE.curtain, '#dcd8ce'); } m.panel('stone', f, 18.3, 19.3, m.h(0), m.h(2.3), 0.04, '#6f7348', 1, PLAIN); m.panel('stone', f, 0, f.len, m.h(-1), m.h(0.12), 0.05, '#a6a299', 1, PLAIN);
  // The way in, under a small round roof.
  m.panel('stone', s, 5.1, 7, m.h(0), m.h(2.3), 0.04, '#3b332f', 1, PLAIN); m.panel('glass', s, 5.2, 6.9, m.h(0.7), m.h(2.2), 0.06, '#ffffff', 0.85, PANE.room); for (let i = 0; i < 6; i++) { const y = (t: number): number => 2.6 + 0.55 * Math.sin((t / 6) * Math.PI), x = (t: number): number => 4.8 + (t / 6) * 2.5; m.rake('stone', s, [x(i), m.h(y(i))], [x(i + 1), m.h(y(i + 1))], 0.1, 0, 1.6, '#4b4f55'); } for (const x of [4.9, 7.2]) { const p = m.at(s, x, 0, 1.45); m.post(p[0], p[2], m.h(-0.5), m.h(2.6), 0.05, '#4b4f55', 6); }
  m.sign(s, 7.2, 3.2, 0.42, 'SARON', GOLD); m.slab('stone', s, 10.12, 10.2, m.h(2.6), m.h(3.9), 0.03, 0.12, GOLD); m.slab('stone', s, 9.85, 10.47, m.h(3.4), m.h(3.48), 0.03, 0.12, GOLD); m.arched(s, 8.9, 0.75, 0.9, 2.6, PANE.curtain, '#7d4132'); m.lights(w[0], 1, 19.2, 6, 1.4, 1, 2.4, PANE.room, '#dcd8ce'); m.lights(w[0], 1, 19.2, 6, 1.4, -2, -0.7, PANE.room, '#dcd8ce'); m.lights(w[3], 1, 10.2, 3, 1.4, 1, 2.4, PANE.room, '#dcd8ce');
  m.box('stone', [-3, -2.6, 4, -0.6], m.h(4), m.h(5.2), '#8d9194'); m.box('stone', [4, -2.2, 6.5, -1.2], m.h(4), m.h(4.8), '#777b7e'); return m;
}
