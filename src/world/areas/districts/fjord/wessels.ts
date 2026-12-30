/** Wessels gate 15, the block of flats from the town that stands at the museum at Bygdøy: a corner house with its corner cut off. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House } from '../kit';

export function wessels(site: Site): House {
  const m = new House(site), W = '#e6cbaa', STONE = '#978579', TRIM = '#8a7e77', ROOF = '#44474b', FRAME = '#4c4a49'; m.deep = 2.5;
  const P: [number, number][] = [[-9.2, -11.4], [9.9, -11.5], [12.3, -9.1], [11.4, 11.4], [-0.6, 10.7], [0, -1.3], [-12.2, -1.3]], w = m.shell(P, 12.4, { wall: W }); m.prism(P, m.h(-2), m.h(12.4));
  // One ridge that bends over the corner, and a slope down to every wall.
  const a: [number, number, number] = [-10.7, -6.35, 15.9], b: [number, number, number] = [5.9, -6.3, 15.9], c: [number, number, number] = [5.4, 11.1, 15.9], y = 12.35; m.tilt([[-9.05, -11.95, y], [10.1, -12.05, y], b, a], ROOF); m.tilt([[10.1, -12.05, y], [12.9, -9.3, y], b], '#3b3e42'); m.tilt([[12.9, -9.3, y], [12, 11.45, y], c, b], ROOF); m.tilt([c, [-1.1, 10.7, y], [-0.5, -0.8, y], b], ROOF); m.tilt([[-0.5, -0.8, y], [-12.4, -0.8, y], a, b], ROOF);
  m.shape('stone', w[3], [[0, m.h(12.4)], [w[3].len, m.h(12.4)], [w[3].len / 2, m.h(15.9)]], 0.02, '#cdb698'); m.shape('stone', w[6], [[0, m.h(12.4)], [w[6].len, m.h(12.4)], [w[6].len / 2, m.h(15.9)]], 0.02, '#cdb698');
  for (const f of [w[0], w[1], w[2], w[4], w[5]]) {
    const street = f === w[0] || f === w[1] || f === w[2]; m.slab('stone', f, -0.2, f.len + 0.2, m.h(12.05), m.h(12.4), 0, 0.5, '#5a5552'); if (!street) continue;
    m.panel('stone', f, 0, f.len, m.h(-2), m.h(4.3), 0.05, STONE, 1, PLAIN); for (let q = 0.9; q < 4.2; q += 0.56) m.panel('stone', f, 0, f.len, m.h(q), m.h(q + 0.05), 0.07, '#75655b', 1, PLAIN); m.panel('stone', f, 0, f.len, m.h(-2), m.h(0.7), 0.1, '#8b7168', 1, PLAIN); for (const q of [4.3, 5, 8.45]) m.slab('stone', f, 0, f.len, m.h(q), m.h(q + 0.22), 0, 0.16, TRIM);
  }
  const rows = (f: typeof w[number], x0: number, x1: number, n: number, k = 1.05): void => { for (const [p, q] of [[1.5, 3.5], [5.5, 7.6], [9.1, 11.2]]) m.lights(f, x0, x1, n, k, p, q, PANE.room, FRAME, 0.09); }; rows(w[0], 0.8, 18.6, 10); rows(w[2], 0.7, 19.8, 9); rows(w[1], 0.5, 2.9, 1, 1.35); rows(w[4], 0.8, 11.2, 4); rows(w[5], 0.8, 11.4, 4); for (const [f, x0, x1, n] of [[w[0], 0.8, 18.6, 10], [w[2], 0.7, 19.8, 9]] as const) m.lights(f, x0, x1, n, 0.8, 0.05, 0.5, PANE.room, '#7a6058', 0.11);
  { const f = w[1]; m.slab('stone', f, 0.25, 3.15, m.h(8.6), m.h(8.8), 0, 0.95, FRAME); m.slab('stone', f, 0.25, 3.15, m.h(9.65), m.h(9.73), 0.88, 0.95, '#2b2c2e'); for (let x = 0.27; x < 3.12; x += 0.17) m.slab('stone', f, x, x + 0.035, m.h(8.8), m.h(9.66), 0.9, 0.94, '#2b2c2e', 1, false); for (const x of [0.6, 2.7]) m.rake('stone', f, [x, m.h(7.9)], [x + 0.08, m.h(8.6)], 0.1, 0, 0.7, '#2b2c2e'); }
  m.panel('stone', w[0], 6.9, 8.3, m.h(0), m.h(3.2), 0.12, '#4a3329', 1, PLAIN); for (const [u, v] of [[-5, -6.3], [2, -6.3], [5.7, 4]]) m.chimney(u, v, 15, 17, '#7d5546', 0.5, 0.7); return m;
}
