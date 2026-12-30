/** Dragon style on the hill: the restaurant at Frognerseteren (Holm Munthe, 1891) and Kongsseteren (Hjalmar Welhaven, 1910). */
import { PLAIN, face } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

const LOG = '#5e3d27', DARK = '#33261d', SLATE = '#8a9088', RED = '#a5382a', STONE = '#a79a8c';
/** A gallery of carved posts before a wall, from y0 to y1, `d` metres deep. */
function gallery(m: House, f: Face, x0: number, x1: number, y0: number, y1: number, d: number, css: string): void {
  m.slab('stone', f, x0, x1, m.h(y0 - 0.25), m.h(y0), 0, d, css); m.slab('stone', f, x0, x1, m.h(y0), m.h(y0 + 0.95), d - 0.12, d, css); for (let x = x0 + 0.25; x < x1; x += 0.3) m.slab('stone', f, x, x + 0.06, m.h(y0 + 0.08), m.h(y0 + 0.88), d, d + 0.02, css, 0.6, false);
  const n = Math.max(2, Math.round((x1 - x0) / 2.4)); for (let i = 0; i <= n; i++) { const p = m.at(f, x0 + 0.12 + ((x1 - x0 - 0.24) * i) / n, 0, d - 0.06); m.post(p[0], p[2], m.h(y0), m.h(y1), 0.1, css, 6); m.egg([p[0], m.h(y0 + 1.5), p[2]], [0.16, 0.2, 0.16], css, 0, 6); } m.slab('stone', f, x0, x1, m.h(y1 - 0.3), m.h(y1), d - 0.16, d + 0.04, css);
}

export function frognerseteren(site: Site): House {
  const m = new House(site), C: Coat = { wall: LOG, roof: SLATE, edge: DARK, over: 0.9, foot: STONE }, B: Coat = { wall: '#3a3633', roof: SLATE, edge: '#2b2826', over: 0.4, foot: STONE }, WHITE = '#e9e6de'; m.deep = 6;
  // The hall with the gable of glass, the wing to the right with its room over the terrace, and what ties them together.
  const h = m.pitched([-13.8, -17.4, -3.4, 4.7], 5.3, 8, 'v', C), r = m.pitched([7.2, -18.8, 17.7, 3.9], 6.5, 10, 'v', C), c = m.pitched([-4, -11.6, 7.6, -1.6], 5.7, 8.2, 'u', C), w = m.lean([-19.5, -13, -13.6, 3.6], 4, 5.7, 'u', B), t = m.flatted(box(-13, -1.7, 14.6, 4.6), 5.2, B);
  for (const f of [...h, r[0], r[1], c[0]]) m.boards(f, 0.6, 5.2, LOG, { step: 0.32, lying: true, k: 0.62, wide: 0.08 }); for (const f of [w[0], w[2], w[3]]) m.boards(f, 0.6, 3.9, '#3a3633', { k: 0.6 });
  { const f = h[0], x = f.len / 2; m.panel('stone', f, 0.7, f.len - 0.7, m.h(1.7), m.h(4.7), 0.04, DARK, 1, PLAIN); m.lights(f, 0.9, f.len - 0.9, 7, 1.05, 1.9, 3.5, PANE.nine, RED, 0.08); m.lights(f, 0.9, f.len - 0.9, 7, 1.05, 3.75, 4.5, PANE.sky, RED, 0.08); m.lights(f, x - 1.6, x + 1.6, 3, 0.8, 5.7, 6.7, PANE.sky, DARK, 0.06); m.slab('stone', f, 0.4, f.len - 0.4, m.h(1.2), m.h(1.45), 0, 0.5, DARK); m.slab('stone', f, -0.6, f.len + 0.6, m.h(4.9), m.h(5.15), 0, 0.9, DARK); }
  for (const x of [3, 6.4]) m.lights(h[3], x, x + 2.4, 2, 1, 1.8, 3.7, PANE.nine, RED, 0.08); gallery(m, h[3], 14, 21.5, 0.8, 4.4, 1.6, LOG); m.lights(w[3], 2, 15, 5, 0.9, 1.7, 2.8, PANE.nine, RED); m.lights(w[0], 2.4, 3.5, 1, 0.9, 1.6, 2.7, PANE.nine, RED);
  // The upper room of the right wing stands out over the logs under it.
  { const over = m.shell(box(6.8, -20.9, 18.1, -18.6), 6.6, C, 4.1); m.pitched([6.8, -20.9, 18.1, -18.5], 6.6, 10, 'v', C, 6.2); const f = over[0], x = f.len / 2; m.boards(f, 4.2, 5.2, LOG, { step: 0.3, k: 0.6 }); m.panel('stone', f, 0.3, f.len - 0.3, m.h(5.2), m.h(6.6), 0.04, DARK, 1, PLAIN); m.lights(f, 0.5, f.len - 0.5, 9, 0.95, 5.3, 6.5, PANE.sky, LOG, 0.08); m.lights(f, x - 2.6, x + 2.6, 5, 0.8, 7, 8, PANE.sky, LOG, 0.08); for (const u of [7.6, 10.7, 14.2, 17.3]) m.rod([u, m.h(4.1), -20.5], [u, m.h(2.4), -18.7], 0.18, LOG); m.lights(r[0], 1.6, 8.9, 3, 1.5, 1.4, 3.4, PANE.nine, RED, 0.08); }
  for (const f of [r[1], r[3]]) { m.lights(f, 1.5, 19, 7, 1.1, 1.5, 3.2, PANE.nine, RED, 0.08); m.lights(f, 1.5, 19, 7, 1.1, 4.5, 5.8, PANE.nine, RED, 0.08); } m.lights(c[0], 0.8, c[0].len - 0.8, 4, 1.6, 1.7, 3.8, PANE.nine, RED, 0.08); m.lights(t[2], 2, 26, 9, 1.2, 1.6, 3, PANE.nine, RED);
  // The terrace of rough granite before it, and the kitchens dug into the hill behind.
  const T = m.shell(box(-3.4, -17, 7.2, -11.5), 1.1, { wall: STONE, layer: 'yellow' }); m.cap(box(-3.4, -17, 7.2, -11.5), m.h(1), '#b3a99c'); for (const f of T.slice(0, 1)) m.slab('yellow', f, 0, f.len, m.h(1), m.h(1.9), -0.5, 0, STONE); for (const [u, v] of [[-1, -15], [2, -14], [5, -15.2], [0.6, -12.6], [4, -12.8]]) { m.post(u, v, m.h(1), m.h(3.4), 0.04, '#d8d4cc', 5); m.spire([[u - 1.2, v - 1.2], [u + 1.2, v - 1.2], [u + 1.2, v + 1.2], [u - 1.2, v + 1.2]], m.h(3), m.h(3.7), '#d9542c'); }
  m.flatted([[-4, 4.5], [14.8, 4.5], [14.6, 19], [14, 21], [5.6, 21], [5.6, 19], [-13.6, 19], [-16.6, 15.8], [-12, 15.4], [-12.1, 13.2], [-8, 13], [-8, 12], [-4.1, 11.5]], 4.9, { wall: STONE, layer: 'yellow', edge: '#8b8378', roof: '#7d8a5a' });
  for (let v = -17; v < 4; v += 0.7) m.slab('stone', face([-8.6, v], [-8.6, v + 0.4]), 0, 0.4, m.h(8.1), m.h(8.42), -0.04, 0.04, DARK, 1, false); for (const [u, v, a, b] of [[-11.6, -6, 6.4, 10], [-6.4, -9.5, 7, 10.4], [10.9, -8, 9, 12.4], [-15.6, 1, 5, 8.4]]) m.chimney(u, v, a, b, WHITE, 0.55);
  m.dragon(12.45, -21.6, 10, 0, -1, DARK, 1.15); m.dragon(-8.6, 5.4, 8, 0, 1, DARK); m.dragon(12.45, 4.6, 10, 0, 1, DARK); m.post(-8.6, -18.2, m.h(7.9), m.h(12.2), 0.06, DARK, 5); m.slab('stone', face([-8.6, -18.2], [-8.6, -17.2]), 0, 1, m.h(11.4), m.h(11.8), -0.03, 0.03, '#b98a3a');
  return m;
}

export function kongsseteren(site: Site): House {
  const m = new House(site), PALE = '#8a6442', C: Coat = { wall: LOG, roof: '#6f746e', edge: PALE, over: 0.9, foot: STONE }; m.deep = 5;
  const a = m.pitched([-13, -10.5, 19, -0.8], 7.1, 9.6, 'u', C), e = m.pitched([6.8, -12.3, 18.4, 12.3], 6.9, 9.7, 'v', C), n = m.pitched([-10.2, -1.2, -1.2, 6.9], 6.6, 9.3, 'v', C), g = m.pitched([-9.6, -11.8, -2.2, -4], 6.8, 9.5, 'v', C), w = m.hipped([-19.1, -11.8, -12.8, 0.7], 3.3, 5.6, { ...C, over: 0.7 }); m.hipped([-7.8, 6.7, -4.1, 8.6], 3.4, 4.7, C);
  for (const f of [...a, ...e, ...n, g[0], ...w]) m.boards(f, 0.6, f === w[0] || f === w[1] || f === w[2] || f === w[3] ? 3.2 : 6.5, LOG, { step: 0.32, lying: true, k: 0.62, wide: 0.08 });
  // Windows below, and above them carved galleries in a paler wood.
  gallery(m, a[0], 11, 19.6, 3.9, 6.7, 1.3, PALE); gallery(m, e[0], 1, 10.6, 3.9, 6.5, 1.1, PALE); gallery(m, g[0], 0.6, 6.8, 3.9, 6.5, 0.9, PALE); gallery(m, a[0], 27.2, 31.8, 3.9, 6.7, 1.3, PALE); gallery(m, e[2], 1, 10.6, 3.9, 6.5, 1.1, PALE); gallery(m, n[2], 1.4, 7.6, 3.9, 6.2, 1, PALE); gallery(m, w[0], 0.4, 5.9, 0.7, 3.2, 0.9, PALE);
  for (const [f, x0, x1, k] of [[a[0], 12, 19, 4], [e[0], 1.4, 10.2, 4], [g[0], 1, 6.4, 3], [e[2], 1.4, 10.2, 4], [e[1], 2, 23, 8], [a[2], 13.4, 20, 3], [n[3], 1, 7, 3], [n[1], 1, 7, 3], [e[3], 1, 6.4, 3], [n[2], 1.4, 7.6, 2]] as const) for (const y of [1.2, 4.3]) m.lights(f, x0, x1, k, 1, y, y + 1.6, PANE.nine, '#dcd3bd', 0.06); m.lights(w[0], 0.6, 5.7, 3, 1, 1, 2.5, PANE.nine, '#dcd3bd', 0.06); m.lights(w[3], 1, 11.5, 5, 1, 1, 2.5, PANE.nine, '#dcd3bd', 0.06);
  // The porch: a round arch of wood under a little gable.
  { const f = a[0], x = 14.2; m.slab('stone', f, x - 1.6, x + 1.6, m.h(-0.2), m.h(0.3), 0, 1.6, STONE); m.panel('stone', f, x - 0.8, x + 0.8, m.h(0.3), m.h(2.6), 0.08, '#6e4d33', 1, PLAIN); m.archivolt('stone', f, x, m.h(2.2), 1.05, 0.3, 1, PALE); for (const s of [-1.2, 1.2]) { const p = m.at(f, x + s, 0, 0.9); m.post(p[0], p[2], m.h(0), m.h(2.2), 0.14, PALE, 6); } m.rake('stone', f, [x - 1.7, m.h(2.6)], [x, m.h(3.7)], 0.16, 0, 1.2, PALE); m.rake('stone', f, [x, m.h(3.7)], [x + 1.7, m.h(2.6)], 0.16, 0, 1.2, PALE); }
  for (const [u, v] of [[-7, -5.6], [1.5, -5.6], [12.6, -4], [12.6, 6]]) m.chimney(u, v, 8.8, 11, STONE, 0.6); for (const [u, v, a1, b1] of [[12.6, -13.2, 0, -1], [12.6, 13.2, 0, 1], [-5.9, -12.7, 0, -1], [19.9, -5.65, 1, 0]]) m.dragon(u, v, 9.5, a1, b1, PALE, 0.55);
  return m;
}
