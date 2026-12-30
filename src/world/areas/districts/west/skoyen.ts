/** Skøyen kirke (Harald Hille, 1989): long tiled roofs over brown brick, with the bells in a tower of its own. */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box } from '../kit';

const BRICK = '#d9977a', FRAME = '#e9e6dc', C = { wall: BRICK, layer: 'brick', roof: '#8b4c3b', edge: '#75706a', over: 0.35 } as const;
export function skoyen(site: Site): House {
  const m = new House(site); m.deep = 6;
  const s = m.lean([-10.4, -8.2, 18, 6.3], 4.7, 9.9, 'v', C), a = m.lean([-10.4, 6.2, 2.1, 12.2], 9.9, 7.4, 'v', C), b = m.lean([2, 6.2, 16.4, 14.85], 9.9, 6.5, 'v', C), e = m.lean([17.9, -2, 19.8, 6.3], 6.8, 9.9, 'v', C), g = m.lean([16.3, 6.2, 19.8, 12.6], 9.9, 7.3, 'v', C); m.shell(box(14.6, 14, 16.4, 15.8), 6.2, C); m.cap(box(14.6, 14, 16.4, 15.8), m.h(6.2), C.roof);
  const p = m.lean([-19.1, -15.8, -9.4, 1.3], 2.6, 8.3, 'v', C), q = m.lean([-18.4, 1.2, -10.3, 10.2], 8.3, 4.8, 'v', C), r = m.lean([-19.8, 9.3, -16.7, 13.3], 5, 3.8, 'v', C);
  // White windows with small panes, in rows under the eaves; a round one in the gable.
  m.lights(s[0], 11, 27, 6, 1.7, 1.3, 3.2, PANE.nine, FRAME); m.lights(a[2], 1.5, 11, 4, 1.4, 1, 2.8, PANE.nine, FRAME); m.lights(b[2], 1.6, 12.6, 5, 1.5, 1, 2.8, PANE.nine, FRAME); m.lights(p[3], 4, 13, 3, 1.4, 0.4, 2, PANE.nine, FRAME); m.lights(q[3], 1, 8, 3, 1.4, 0.8, 2.6, PANE.nine, FRAME); m.lights(p[1], 1, 6.6, 2, 1.3, 0.2, 1.8, PANE.nine, FRAME); m.lights(r[3], 1, 3, 1, 1, 0.8, 2.4, PANE.nine, FRAME);
  for (const f of [e[1]]) { const x = f.len - 1.4, c = (d: number): [number, number][] => Array.from({ length: 18 }, (_, k) => [x + d * Math.cos((k / 9) * Math.PI), m.h(5.6) + d * Math.sin((k / 9) * Math.PI)]); m.shape('stone', f, c(1.25), 0.04, '#8b4c3b'); m.shape('stone', f, c(1.05), 0.07, '#3a444c'); for (const d of [-0.35, 0.35]) m.slab('stone', f, x + d - 0.04, x + d + 0.04, m.h(4.65), m.h(6.55), 0, 0.1, FRAME, 1, false); }
  m.lights(g[1], 1, 5.4, 2, 1.4, 1, 2.8, PANE.nine, FRAME); { const f = s[0]; m.panel('stone', f, 4, 7, m.h(-1.2), m.h(1.6), 0.05, '#6b3f2f', 1, PLAIN); m.porch(f, 3.4, 7.6, 2.3, 1.8, '#75706a', '#4b4a48', 0.2); }
  return m;
}
export function skoyenbells(site: Site): House {
  const m = new House(site), R = 1.92, at = (r: number): Plan => box(-r, -r, r, r), WINE = '#7e3338', w = m.flatted(at(R), 8.8, { wall: BRICK, layer: 'brick', edge: '#7d898a', roof: '#7d898a' }); m.deep = 4;
  for (const f of w) { for (const x of [0.3, f.len - 0.75]) m.panel('stone', f, x, x + 0.45, m.h(6.4), m.h(8.5), 0.03, '#2c2624', 1, PLAIN); m.slab('stone', f, -0.05, f.len + 0.05, m.h(8.6), m.h(8.86), 0, 0.12, '#8c989a'); }
  for (const f of m.shell(at(1.32), 11.4, { wall: WINE }, 8.7)) { for (let k = 0; k <= 4; k++) m.slab('stone', f, (k * f.len) / 4 - 0.04, (k * f.len) / 4 + 0.04, m.h(8.8), m.h(11.4), 0, 0.05, '#5e2327', 1, false); for (const y of [9.65, 10.5]) m.slab('stone', f, 0, f.len, m.h(y), m.h(y + 0.07), 0, 0.05, '#5e2327', 1, false); } m.block([-R, -R, R, R], m.h(-4), m.h(8.8));
  m.spire(at(1.5), m.h(11.4), m.h(12.6), '#8fa39f'); m.post(0, 0, m.h(12.5), m.h(13.9), 0.04, '#c9cccb', 5); for (const y of [13.2, 13.5]) m.slab('stone', House.face([-0.5, 0], [0.5, 0]), 0, 1, m.h(y), m.h(y + 0.08), -0.04, 0.04, '#c9cccb'); return m;
}
