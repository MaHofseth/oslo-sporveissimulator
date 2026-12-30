/** Søsterhjemmet at Ullevål hospital, where the nurses lived, and the ice rink at Løren. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

/** The nurses' home: 118 metres of red brick round three sides of a garden, curved gables at the ends of its wings, and a higher roof with a crown of chimneys over the stairs in the middle. */
export function sisters(site: Site): House {
  const m = new House(site), T = '#d9d3c4', S = '#aaa59b', C: Coat = { wall: '#d8907b', layer: 'brick', roof: '#6d6f70', edge: T, over: 0.4, foot: S }; m.deep = 4;
  const main = m.pitched([-47, 1.4, 47, 15.2], 17.5, 22.2, 'u', C), wings = [m.pitched([-59.2, -22.5, -45.7, 15.2], 17.5, 22.3, 'v', { ...C, over: 0.1 }), m.pitched([45.7, -22.5, 59.2, 15.2], 17.5, 22.3, 'v', { ...C, over: 0.1 })];
  const mid = m.hipped([-14.1, -1.6, 14.1, 18.2], 17.8, 24, C, undefined, 9), bay = m.flatted([[-4, -2.9], [4, -2.9], [4, 1], [-4, 1]], 20.8, { ...C, over: 0.12 }), back = m.flatted([[-8.5, 17.8], [8.5, 17.8], [8.5, 19.8], [4.7, 19.9], [3.2, 22.4], [-3.3, 22.4], [-4.8, 19.9], [-8.5, 19.8]], 15, { ...C, over: 0.12 });
  // The crown of chimneys.
  m.box('stone', [-4.4, 6, 4.4, 10.4], m.h(23), m.h(25.4), '#6d6f70'); for (const u of [-3, 0, 3]) m.chimney(u, 8.2, 25.2, 27, '#c07a66', 1, 0.9);
  // A gable that curves in from both sides to a small round top.
  const bell = (f: Face): void => { const c = f.len / 2, half: [number, number][] = [[c + 0.2, 17.2], [c + 0.2, 18.3], [c - 1, 18.6], [4.2, 20.1], [2.6, 21.7], [1.3, 23], [1.15, 24.2]], arc = [1, 2, 3, 4, 5].map((i): [number, number] => [1.15 * Math.cos((i / 6) * Math.PI), 24.2 + 1.15 * Math.sin((i / 6) * Math.PI)]), p: [number, number][] = [...half, ...arc, ...half.map(([x, y]): [number, number] => [-x, y]).reverse()]; m.shape('brick', f, p.map(([x, y]): [number, number] => [c + x, m.h(y)]), 0.12, C.wall); m.shape('brick', f, p.map(([x, y]): [number, number] => [c + x, m.h(y)]).reverse(), -0.3, C.wall); for (let i = 1; i + 1 < p.length; i++) { const a = p[i]!, b = p[i + 1]!; m.rake('stone', f, [c + b[0], m.h(b[1])], [c + a[0], m.h(a[1])], 0.2, -0.32, 0.2, T); } };
  const storeys = (f: Face, x0: number, x1: number): void => {
    const n = Math.max(1, Math.round((x1 - x0) / 3.15)); m.panel('stone', f, 0, f.len, m.h(0.3), m.h(4.1), 0.03, S, 1, PLAIN); for (const y of [1.2, 2.2, 3.2]) m.panel('stone', f, 0, f.len, m.h(y), m.h(y + 0.06), 0.05, S, 0.78, PLAIN); m.slab('stone', f, 0, f.len, m.h(4.1), m.h(4.4), 0, 0.14, T); m.slab('stone', f, 0, f.len, m.h(13.4), m.h(13.6), 0, 0.12, T); m.slab('stone', f, 0, f.len, m.h(16.9), m.h(17.4), 0, 0.25, T);
    for (const [y, z] of [[1.4, 3.3], [5.2, 7.3], [8.1, 10.1], [10.9, 12.9]]) m.lights(f, x0, x1, n, 1.2, y, z, PANE.nine, T); for (let i = 0; i < n; i++) m.arched(f, x0 + ((i + 0.5) / n) * (x1 - x0), 1.1, 14.2, 16.4, PANE.nine, T);
  };
  storeys(main[0], 2, 32.5); storeys(main[0], 61.5, 92); storeys(main[2], 2, 32); storeys(main[2], 62, 92);
  for (const [i, w] of wings.entries()) { storeys(w[1], i ? 1 : 1, i ? 36.4 : 23); storeys(w[3], i ? 14.4 : 1, i ? 36.4 : 36.4); for (const f of [w[0], w[2]]) { storeys(f, 1, 12.5); bell(f); for (const x of [5.2, 8.3]) m.arched(f, x, 1.1, 18, 20, PANE.nine, T, 0.17); } { const f = w[0], x = f.len / 2; for (const y of [4.6, 7.6, 10.6]) { m.slab('stone', f, x - 1.6, x + 1.6, m.h(y), m.h(y + 0.2), 0, 1.1, T); m.slab('stone', f, x - 1.6, x + 1.6, m.h(y + 0.2), m.h(y + 1.1), 1.02, 1.1, T, 0.95); } } }
  storeys(mid[0], 1, 9.5); storeys(mid[0], 18.7, 27.2); storeys(mid[2], 1, 5.4); storeys(mid[2], 22.8, 27.2); for (const f of [mid[1], mid[3]]) m.slab('stone', f, 0, f.len, m.h(16.9), m.h(17.4), 0, 0.25, T);
  { const f = bay[0], x = f.len / 2; m.panel('stone', f, 0, f.len, m.h(-0.4), m.h(5.2), 0.05, S, 1, PLAIN); m.arched(f, x, 3.4, 0.3, 4.1, '#4a3527', T, 0.1); for (const [y, z] of [[6.2, 9.4], [10, 13.2], [13.8, 17]]) m.lights(f, 1.4, f.len - 1.4, 3, 1.35, y, z, PANE.nine, T); m.slab('stone', f, 0, f.len, m.h(17.8), m.h(18.1), 0, 0.2, T); for (let i = 0; i < 4; i++) m.slab('stone', f, x - 3, x + 3, m.h(-0.9), m.h(0.2 - i * 0.2), i * 0.35, i * 0.35 + 0.35, S); }
  for (const f of back) if (f.len > 2) for (const y of [1.4, 5.2, 8.1, 10.9]) m.lights(f, 0.4, f.len - 0.4, Math.max(1, Math.round(f.len / 2.2)), 1.1, y, y + 2, PANE.nine, T);
  for (const x of [8, 18, 28, 66, 76, 86]) { m.dormer(main[0], x, 1.5, 18, 19.8, -0.8, 2.6, { ...C, layer: undefined, wall: '#8b8d8c' }, PANE.nine, T); m.dormer(main[2], x, 1.5, 18, 19.8, -0.8, 2.6, { ...C, layer: undefined, wall: '#8b8d8c' }, PANE.nine, T); } for (const u of [-36, -25, 25, 36]) m.chimney(u, 8.3, 21.6, 23.4, '#c07a66'); return m;
}

/** Lørenhallen: ribbed metal in pale and dark blue over a grey foot, under a low roof. */
export function loren(site: Site): House {
  const m = new House(site), W = '#8db2cd', N = '#26323f', C: Coat = { wall: W, roof: '#8d9498', metal: true, edge: '#dfe5e8', over: 0.25, foot: '#a7abac' }; m.deep = 3;
  const a = m.pitched([-36.3, -20, 36.3, 20], 5.8, 10, 'u', C); m.box('stone', [-8, 6, -2, 10], m.h(8.4), m.h(9.6), '#a7abac');
  for (const [i, f] of a.entries()) { const end = i % 2 === 1, y = (x: number): number => 5.75 + (end ? (1 - Math.abs(x - f.len / 2) / (f.len / 2)) * 4.2 : 0); for (const x of end ? [2.6, 13.5, 30.5] : [5, 26, 47, 66]) { const q = x + 5; m.shape('stone', f, [[x, m.h(1.7)], [q, m.h(1.7)], [q, m.h(y(q))], ...(end && x < f.len / 2 && q > f.len / 2 ? [[f.len / 2, m.h(y(f.len / 2))] as [number, number]] : []), [x, m.h(y(x))]], 0.03, N); } m.panel('stone', f, 0, f.len, m.h(0), m.h(1.7), 0.05, '#a7abac', 1, PLAIN); for (let x = 0.4; x < f.len; x += 0.8) m.slab('stone', f, x, x + 0.08, m.h(1.7), m.h(Math.min(y(x), y(x + 0.08)) - 0.1), 0, 0.06, W, 0.8, false); }
  for (const f of [a[1], a[3]]) { m.panel('stone', f, 0.6, 1.9, m.h(-0.1), m.h(2.2), 0.09, '#a8322c', 1, PLAIN); m.panel('stone', f, 23, 26.6, m.h(-0.1), m.h(3.6), 0.09, '#d9dfe2', 1, PLAIN); } m.sign(a[1], 10.5, 5, 0.8, 'LØRENHALLEN', '#f4f6f7', { middle: true, bold: 0.7, out: 0.09 }); return m;
}
