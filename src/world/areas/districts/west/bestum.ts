/** Bestum skole of 1921: whitewashed, on a foot of rough stone, under steep tiled roofs; two wings with clipped gables round a court towards the road. */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

export function bestum(site: Site): House {
  const m = new House(site), W = '#eeebe1', T = '#8a3f33', R = '#7a4a3d', S = '#86827b', C: Coat = { wall: W, roof: R, edge: '#5c4038', over: 0.4, foot: S }; m.deep = 5;
  const main = m.pitched([-21.7, -14.7, 21.7, -2.1], 5.2, 11.9, 'u', C), E = 5.3, K = 9.8, Y = 13.7;
  // A wing: walls whose ends stop at K, where the clipped end of the roof begins.
  const wing = (u0: number, u1: number): Face[] => {
    const v0 = -4.4, v1 = 14.1, c = (u0 + u1) / 2, q = ((u1 - u0) / 2) * (1 - (K - E) / (Y - E)), t = (Y - E) / ((u1 - u0) / 2), o = 0.4, a = v0 - 0.3, b = v1 + 0.3, h = (u: number, y: number, v: number): [number, number, number] => [u, m.h(y), v];
    const p: Plan = [[u0, v0], [c - q, v0], [c + q, v0], [u1, v0], [u1, v1], [c + q, v1], [c - q, v1], [u0, v1]], w = m.sided(p, [E, K, K, E, E, K, K, E], C);
    m.slope(h(u0 - o, E - o * t, b), h(u0 - o, E - o * t, a), h(c - q, K, a), h(c - q, K, b), R); m.slope(h(c - q, K, b), h(c - q, K, a), h(c, Y, a + 4.3), h(c, Y, b - 4.3), R); m.slope(h(u1 + o, E - o * t, a), h(u1 + o, E - o * t, b), h(c + q, K, b), h(c + q, K, a), R); m.slope(h(c + q, K, a), h(c + q, K, b), h(c, Y, b - 4.3), h(c, Y, a + 4.3), R); m.slope(h(c - q, K, a), h(c + q, K, a), h(c, Y, a + 4.3), h(c, Y, a + 4.3), R); m.slope(h(c + q, K, b), h(c - q, K, b), h(c, Y, b - 4.3), h(c, Y, b - 4.3), R); return w;
  };
  const west = wing(-28.9, -11.6), east = wing(11.5, 28.9), foot = (f: Face): void => { m.panel('stone', f, 0, f.len, m.h(-3), m.h(0.75), 0.06, S, 1); }, D: Coat = { ...C, wall: '#e6dccb' };
  for (const w of [west, east]) { for (const f of w) foot(f); for (const f of [w[5]!, w[1]!]) { m.lights(f, 1.2, f.len - 1.2, 2, 1.5, 6.6, 8.9, PANE.nine, T); m.lights(f, f.len / 2 - 1, f.len / 2 + 1, 1, 1.5, 1.8, 4.3, PANE.nine, T); m.slab('stone', f, 0, f.len, m.h(9.45), m.h(9.75), 0, 0.3, W); } }
  for (const f of [west[7]!, east[3]!]) { m.lights(f, 1, f.len - 1, 6, 1.4, 1.8, 4.1, PANE.nine, T); for (const x of [3.6, 7.2, 10.8, 14.4]) m.dormer(f, x, 2, 5.9, 8.3, -0.7, 2.8, { ...D, roof: R }, PANE.nine, T); }
  for (const f of [west[3]!, east[7]!]) { m.lights(f, f === west[3] ? 3.2 : 1, f === west[3] ? f.len - 1 : f.len - 3.2, 4, 1.4, 1.8, 4.1, PANE.nine, T); for (const x of f === west[3] ? [8, 12, 16] : [2.5, 6.5, 10.5]) m.dormer(f, x, 2, 5.9, 8.3, -0.7, 2.8, { ...D, roof: R }, PANE.nine, T); }
  m.sign(west[5]!, west[5]!.len / 2, 5.4, 0.7, 'BESTUM SKOLE', '#3b3836', { middle: true, bold: 0.35 }); m.sign(west[5]!, west[5]!.len / 2, 4.75, 0.4, '1921', '#3b3836', { middle: true, bold: 0.35 });
  // The long side to the playground: a row of windows, and a long dormer of timber and plaster over it.
  { const f = main[0]!; foot(f); for (const x0 of [2, 11.6, 23, 32.6]) m.lights(f, x0, x0 + 8.4, 3, 1.5, 1.7, 4, PANE.nine, T); const d = m.lean([-15.5, -13.3, 15.5, -8.6], 8.6, 11.6, 'v', { ...D, foot: undefined }, 5.8)[0]!; m.lights(d, 0.4, d.len - 0.4, 10, 1.7, 6.5, 8.3, PANE.nine, T); for (let i = 0; i <= 10; i++) { const x = 0.4 + (i * (d.len - 0.8)) / 10; m.slab('stone', d, x - 0.09, x + 0.09, m.h(6), m.h(8.5), 0, 0.05, '#5a3a30', 1, false); } for (const y of [6.1, 8.4]) m.slab('stone', d, 0, d.len, m.h(y), m.h(y + 0.16), 0, 0.05, '#5a3a30'); }
  // The way in from the court, in a small house of its own with a round door and a clock.
  { const f = main[2]!, b = m.pitched([-2.9, -5, 2.9, -0.2], 7.4, 10.4, 'v', C)[2]!, c = b.len / 2; foot(f); for (const x0 of [10.4, 25.6]) m.lights(f, x0, x0 + 7.4, 3, 1.4, 1.8, 4.1, PANE.nine, T); m.arched(b, c, 1.6, 0, 2.9, '#4a2f27', S); m.lights(b, c - 0.8, c + 0.8, 1, 1.4, 4.7, 6.5, PANE.nine, T); m.shape('stone', b, Array.from({ length: 16 }, (_, i): [number, number] => [c + 0.62 * Math.cos((i / 8) * Math.PI), m.h(8) + 0.62 * Math.sin((i / 8) * Math.PI)]), 0.06, '#d9d2c1'); for (const x of [13, 30.4]) m.dormer(f, x, 2, 5.8, 8, -0.6, 2.6, { ...D, roof: R }, PANE.nine, T); }
  // The wall of rough stone across the court, with a roofed gate.
  { const g = House.face([11.5, 13.6], [-11.6, 13.6]); m.slab('stone', g, 0, 10, m.h(-1), m.h(2.2), -0.25, 0.25, S); m.slab('stone', g, 12.6, g.len, m.h(-1), m.h(2.2), -0.25, 0.25, S); for (const x of [9.6, 12.5]) m.slab('stone', g, x, x + 0.6, m.h(-1), m.h(2.9), -0.4, 0.4, S); m.shape('stone', g, [[9.3, m.h(2.9)], [13.4, m.h(2.9)], [12.7, m.h(3.9)], [11.35, m.h(4.3)], [10, m.h(3.9)]], 0.55, '#5a4038'); m.box('stone', [-1.9, 13.1, 2.2, 14.1], m.h(2.85), m.h(3.05), R); m.shape('stone', House.face([-11.6, 13.6], [11.5, 13.6]), [[9.7, m.h(2.9)], [13.8, m.h(2.9)], [13.1, m.h(3.9)], [11.75, m.h(4.3)], [10.4, m.h(3.9)]], 0.55, '#5a4038'); }
  m.flatted([[21.5, -14.1], [28.5, -14.1], [28.5, -4.2], [21.5, -4.2]], 3.3, C); m.flatted([[-25.2, -11.5], [-21.5, -11.5], [-21.5, -4.2], [-25.2, -4.2]], 6.8, C); for (const [u, v, y] of [[-20.2, 3, 13.2], [20.2, 3, 13.2], [-9, -8, 11.4], [10, -8, 11.4]] as const) { m.chimney(u, v, y, y + 1.6, W, 0.7, 0.5); m.panel('stone', House.face([u - 0.2, v - 0.6], [u + 0.2, v - 0.6]), 0, 0.4, m.h(y + 0.9), m.h(y + 1.4), 0.02, '#2d2b2a', 1, PLAIN); } return m;
}
