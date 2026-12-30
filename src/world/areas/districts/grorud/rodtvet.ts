/** Rødtvet kirke (Erik Anker and Andreas Hølaas, 1978): three roofs of dark brick that each fall one way, with a band of glass where the highest ends. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box } from '../kit';

export function rodtvet(site: Site): House {
  const m = new House(site), BRICK = '#ad7663', FRAME = '#2f2b2a', C = { wall: BRICK, layer: 'brick', roof: '#5c5a59', metal: true, edge: '#3a3534', over: 0.3 } as const; m.deep = 6;
  const a = m.lean([-18.4, -6.1, 4.1, 4.4], 11.7, 8.5, 'v', C), b = m.lean([-21.1, 4.3, 3.8, 14.35], 8.5, 4.5, 'v', C), c = m.lean([-15.4, -15.2, 6.8, -6], 4.4, 8.4, 'v', C), d = m.lean([3.7, 4.3, 21.1, 15.2], 8.2, 4.5, 'v', C);
  m.lean([4, -6.1, 6.8, -4.1], 9.4, 8.7, 'v', C); m.lights(a[0], 3.4, 21.8, 10, 1.6, 9, 11, PANE.wide, FRAME);
  // The hall of the congregation looks down the valley over a low white house with a terrace on it.
  m.lights(d[0], 5, 16.6, 6, 1.7, 4.8, 6, PANE.wide, FRAME); m.lights(d[0], 5, 16.6, 6, 1.7, 1, 2.8, PANE.wide, FRAME); m.lights(d[1], 6.6, 10, 2, 1.1, 0.6, 2, PANE.nine, FRAME); m.lights(d[2], 1.6, 16, 7, 1.4, 0.6, 2.2, PANE.wide, FRAME); m.lights(b[2], 2, 23, 9, 1.5, 0.8, 2.4, PANE.wide, FRAME); m.lights(b[3], 2, 8, 3, 1.1, 1, 2.6, PANE.nine, FRAME); m.lights(a[3], 3, 6.6, 1, 2.6, 4.6, 8, PANE.wide, FRAME); m.lights(c[0], 2, 20, 7, 1.5, 0.8, 2.2, PANE.wide, FRAME); m.lights(c[3], 1.4, 5, 2, 1, 1, 2.6, PANE.nine, FRAME);
  { const f = c[1]; m.panel('stone', f, 1, 4, m.h(-1.4), m.h(1.4), 0.05, '#4b3427', 1, PLAIN); m.porch(f, 0.4, 5, 2.2, 1.8, '#3a3534', '#3a3534', 0.25); }
  // A cross of enamel: white rings on blue, between fields of green.
  { const f = d[1], x = 4.4, e = 0.52; const tile = (i: number, j: number, k: number): void => { const p = x + i * e, y = m.h(3.4) + j * e; m.slab('stone', f, p - e / 2, p + e / 2, y, y + e, 0, 0.14, k ? '#2c62a8' : '#2b2f86', 1, false); if (!k) m.shape('stone', f, Array.from({ length: 10 }, (_, q): [number, number] => [p + 0.18 * Math.cos((q / 5) * Math.PI), y + e / 2 + 0.18 * Math.sin((q / 5) * Math.PI)]), 0.16, '#eef0ee'); else m.shape('stone', f, [[p - 0.2, y + 0.08], [p + 0.2, y + 0.08], [p, y + e - 0.08]], 0.16, '#2d7a5c'); }; for (let j = 0; j < 7; j++) tile(0, j, j % 2 ? 1 : 0); for (const i of [-2, -1, 1, 2]) tile(i, 4, i % 2 ? 1 : 0); }
  m.box('stone', [4.3, -4, 6.4, -3], m.h(-2), m.h(2.2), '#e6e4dd'); m.shell(box(4.1, -4.1, 6.8, 4.4), 3, C); m.cap(box(4.1, -4.1, 6.8, 4.4), m.h(3), C.roof);
  return m;
}
