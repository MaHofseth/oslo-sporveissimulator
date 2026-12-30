/** The library at Diakonhjemmet: a block of dark boards with five sides and a roof that folds, its windows strewn about, on a ground floor of glass. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

export function library(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), WOOD = '#4d3f35', LINE = '#3a2f28', PALE = '#cfd1cd', FRAME = '#d9dbd8', BLIND = '#9a9c9b', ROOF = '#8f9496', DARK = '#2b2c2d'; m.deep = 3;
  const p: [number, number][] = [[-15.5, 4.3], [-15.4, -14.2], [11.1, -13.9], [15.5, 14.2], [-13.8, 14.2]], top = [15.3, 11.9, 14.1, 14.4, 13.9], C: Coat = { wall: WOOD }, w = m.sided(p, top, C);
  m.tilt(p.map(([u, v], i): [number, number, number] => [u, v, top[i] - 0.05]), ROOF);
  // Boards all round, from the ground floor up, under an edge of pale metal; plaster below them.
  w.forEach((f, i) => { const a = top[i], b = top[(i + 1) % 5], y = (x: number): number => a + ((b - a) * x) / f.len; m.panel('stone', f, 0, f.len, H(-3), H(3.1), 0.04, PALE); for (let x = 0.2; x < f.len; x += 0.42) m.panel('stone', f, x, x + 0.07, H(3.15), H(y(x) - 0.25), 0.03, LINE); m.rake('stone', f, [0, H(a - 0.12)], [f.len, H(b - 0.12)], 0.24, -0.2, 0.08, PALE); m.slab('stone', f, 0, f.len, H(3.05), H(3.2), 0, 0.07, LINE); });
  const pane = (f: Face, a: number, b: number, y0: number, y1: number, n = 1): void => m.lights(f, a, b, n, (b - a) / n - 0.1, y0, y1, PANE.one, FRAME, 0.07), shut = (f: Face, a: number, b: number, y0: number, y1: number): void => { m.panel('stone', f, a - 0.06, b + 0.06, H(y0 - 0.06), H(y1 + 0.06), 0.06, FRAME); m.panel('stone', f, a, b, H(y0), H(y1), 0.08, BLIND); };
  const glass = (f: Face, a: number, b: number, y0 = 0.05): void => { const n = Math.round((b - a) / 1.5); m.panel('stone', f, a, b, H(y0 - 0.1), H(2.95), 0.06, FRAME); for (let i = 0; i < n; i++) m.panel('glass', f, a + ((b - a) * i) / n + 0.07, a + ((b - a) * (i + 1)) / n - 0.07, H(y0), H(2.85), 0.08, '#ffffff', 0.95, PANE.dark); };
  // The two sides towards the road, as in the photograph: north of the fold and south of it.
  { const f = w[4]; pane(f, 0.1, 1.9, 10, 12.6, 2); pane(f, 5.5, 8, 10.7, 13.3, 3); shut(f, 3.1, 4, 6.4, 9.1); shut(f, 6.8, 8.7, 7, 9.7); shut(f, 1.9, 2.3, 3.9, 5.6); shut(f, 4.1, 4.5, 3.6, 5.8); shut(f, 7, 7.4, 3.4, 5.9); }
  { const f = w[0]; shut(f, 0.5, 1, 3.4, 5.9); pane(f, 6, 8.8, 7.6, 10.4, 2); pane(f, 0.4, 3.4, 10.9, 13.5, 3); m.slab('stone', f, -0.4, 3.9, H(10.6), H(10.8), 0, 1.7, WOOD); m.slab('stone', f, -0.4, 3.9, H(10.6), H(11.9), 1.6, 1.7, '#86776a'); for (const x of [-0.4, 3.8]) m.slab('stone', f, x, x + 0.1, H(10.6), H(11.9), 0, 1.6, '#86776a'); glass(f, 3.4, 5); glass(f, 6.2, 18.1); pane(f, 13, 13.6, 4.2, 6.4); pane(f, 15.4, 16, 7.4, 9.4); }
  // The south side, with the way in under a roof of its own.
  { const f = w[1]; glass(f, 0.4, 16.5); for (const [x, y] of [[2, 4.2], [4.4, 7.6], [6.6, 4.4], [9, 9.4], [11.6, 6.2], [14, 4.2], [16.4, 8.8], [18.6, 5.2], [24.4, 8]]) pane(f, x, x + 0.6, y, y + 1.9); pane(f, 21.2, 21.9, 4.6, 10.6); m.slab('stone', f, 8.5, 17, H(3.15), H(3.4), 0, 3, DARK); for (const x of [8.9, 16.5]) { const q = m.at(f, x, 0, 2.7); m.post(q[0], q[2], H(-1), H(3.2), 0.07, DARK); } m.panel('stone', f, 11.6, 13.6, H(0), H(2.5), 0.1, DARK); }
  // The two sides that no photograph shows: windows strewn in the same way.
  for (const [f, row] of [[w[2], [[2, 3.8], [5, 7.6], [8, 4.4], [11, 10.2], [14, 6.4], [17, 3.8], [20, 9], [24, 5.6]]], [w[3], [[2.4, 4.6], [6, 8.8], [9.5, 5], [13, 10], [17, 6], [21, 9.4], [25, 4.8]]]] as [Face, number[][]][]) for (const [i, [x, y]] of row.entries()) pane(f, x, x + (i % 3 ? 0.7 : 1.9), y, y + 2, i % 3 ? 1 : 2);
  return m;
}
