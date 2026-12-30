/** Parkveien 35, a villa in yellow plaster with much white stone on it: an open corner with columns, and a round-topped front in the middle. */
import type { Site } from '../../churches/plan';
import type { Face } from '../../../landmarks/builder';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function parkveien(site: Site): House {
  const m = new House(site), W = '#ebd398', S = '#dcd8cf', ROOF = '#3f4447', FRAME = '#e6e3db', DEEP = '#35312d', C: Coat = { wall: W, roof: ROOF, edge: S, over: 0.55, foot: '#a9a69f' }; m.deep = 2.5;
  const body = m.hipped([-4.8, -8.2, 10.5, 8.2], 9.7, 12.9, C, undefined, 5), back = m.pitched([-8.9, -8.15, 1, 2.8], 9.7, 12.7, 'u', C), side = m.flatted(box(-11.2, -1.8, -8.9, 2.8), 9.4, C), f = body[1];
  const bands = (g: Face, to = g.len): void => { for (const [a, b, d] of [[4.55, 4.8, 0.12], [5.5, 5.62, 0.08], [8.7, 8.95, 0.1], [9.35, 9.68, 0.3]]) m.slab('stone', g, 0, to, m.h(a), m.h(b), 0, d, S); for (let x = 0.3; x < to - 0.2; x += 0.62) m.slab('stone', g, x, x + 0.2, m.h(9.02), m.h(9.36), 0, 0.42, S, 1, false); for (const y of [1.4, 1.95, 2.5, 3.05, 3.6]) m.slab('stone', g, 0, g.len, m.h(y), m.h(y + 0.03), 0, 0.012, '#c9b37c', 1, false); };
  const win = (g: Face, a: number, b: number, n: number): void => { m.lights(g, a, b, n, 1.25, 1.5, 3.9, PANE.room, FRAME); m.lights(g, a, b, n, 1.15, 6, 8.4, PANE.room, FRAME); for (let i = 0; i < n; i++) { const x = a + ((i + 0.5) / n) * (b - a); for (const y of [4.02, 8.5]) m.slab('stone', g, x - 0.85, x + 0.85, m.h(y), m.h(y + 0.14), 0, 0.17, S); } }, small = (g: Face, a: number, b: number, n: number): void => m.lights(g, a, b, n, 0.8, -0.1, 0.4, PANE.room, '#a9a69f');
  const balusters = (g: Face, a: number, b: number, d: number): void => { m.slab('stone', g, a, b, m.h(5.42), m.h(5.56), d - 0.12, d + 0.04, S); for (let x = a + 0.08; x < b - 0.1; x += 0.24) m.slab('stone', g, x, x + 0.12, m.h(4.8), m.h(5.45), d - 0.09, d, S, 1, false); };
  for (const g of [...body, back[3], ...side]) bands(g); bands(back[0], 4);
  /** A middle part with two round-headed windows between columns, and an arch over it. */
  const front = (g: Face, x: number, r: number): void => {
    m.slab('stone', g, x - r, x + r, m.h(-0.5), m.h(9.6), 0, 0.3, W); for (const [a, b] of [[4.55, 4.8], [8.7, 9.0], [9.35, 9.75]]) m.slab('stone', g, x - r - 0.05, x + r + 0.05, m.h(a), m.h(b), 0.3, 0.5, S); const o = m.at(g, 0, 0, 0.31), s: Face = { ...g, u: o[0], v: o[2] }; m.lights(s, x - r + 0.5, x + r - 0.5, 2, 1.3, 1.5, 3.9, PANE.room, FRAME); for (const d of [-1.05, 1.05]) m.arched(s, x + d, 1.45, 5.7, 8.5, PANE.room, S, 0.04); balusters(s, x - 1.9, x + 1.9, 0.16);
    for (const d of [-r + 0.3, -1.95, 0, 1.95, r - 0.3]) { m.slab('stone', s, x + d - 0.17, x + d + 0.17, m.h(5.6), m.h(8.7), 0, 0.2, S); m.slab('stone', s, x + d - 0.24, x + d + 0.24, m.h(8.35), m.h(8.7), 0, 0.26, S, 1, false); }
    const arc = Array.from({ length: 11 }, (_, i): [number, number] => { const t = 1 - i / 5; return [x + t * r, m.h(9.75 + 1.35 * (1 - t * t))]; }); m.shape('stone', s, arc, 0.02, S); for (let i = 0; i < 10; i++) m.rake('stone', s, [...arc[i + 1]], [...arc[i]], 0.22, -0.5, 0.3, S);
  };
  front(f, 8, 2.85); front(body[0], 7.7, 2.85); win(f, 11.2, 16.2, 1); win(body[0], 0.8, 4.4, 1); small(f, 11.2, 16.2, 2);
  // The corner: open below, glazed between columns above.
  { const a = 0.35, b = 5.1; m.slab('stone', f, a, b, m.h(4.2), m.h(4.8), 0, 0.6, S); m.slab('stone', f, a, b, m.h(8.7), m.h(9.68), 0, 0.6, S); m.lights(f, a + 0.4, b - 0.4, 1, 3.6, 0.9, 4.2, PANE.dark, DEEP, 0.02); m.slab('stone', f, a, b, m.h(-0.5), m.h(0.85), 0, 0.6, S); m.lights(f, a + 0.3, b - 0.3, 3, 1.2, 5.7, 8.5, PANE.wide, DEEP); balusters(f, a, b, 0.55);
    for (const x of [a + 0.05, 1.85, 3.55, b - 0.45]) for (const [y0, y1] of [[0.85, 4.2], [5.5, 8.7]]) { const p = m.at(f, x + 0.2, 0, 0.38); m.post(p[0], p[2], m.h(y0), m.h(y1), 0.17, S, 10); m.slab('stone', f, x, x + 0.4, m.h(y1 - 0.22), m.h(y1), 0.15, 0.6, S, 1, false); } m.panel('stone', f, 2.1, 3.3, m.h(0.85), m.h(3.3), 0.06, '#26211e'); for (let i = 0; i < 4; i++) m.slab('stone', f, 1.7, 3.7, m.h(-0.6), m.h(0.7 - i * 0.2), 0.55, 0.95 + i * 0.32, '#b08d7a'); }
  win(body[0], 11.4, 14.9, 1); win(body[2], 0.8, 14.5, 5); small(body[2], 0.8, 14.5, 5); win(back[0], 0.5, 3.6, 1); win(side[3], 0.4, 4.2, 2); m.chimney(1.5, 0.8, 11.5, 14.6, S, 0.4, 0.6); m.chimney(5.5, 1.5, 11.5, 14.4, S, 0.4, 0.6); return m;
}
