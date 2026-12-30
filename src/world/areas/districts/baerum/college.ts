/** Høyskolen for ledelse og teologi at Stabekk, the Baptists' centre of the 1970s: red brick in a frame of rough concrete, with ribbons of glass under the slabs. The north side of the long wing is from a photograph, and the rest follows it. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function college(site: Site): House {
  const m = new House(site, false), H = (y: number): number => m.h(y), RAW = '#a19c90', DARK = '#4a3d36', WHITE = '#dcdcd6', C: Coat = { wall: '#dc8b70', layer: 'brick', roof: '#66686a', edge: '#54585b' };
  const wing = m.flatted(box(-7.3, -7.5, 8.3, 19.4), 9.1, C), low = m.flatted(box(-9.4, -7.5, -7.25, 12.6), 6.1, C), corner = m.flatted(box(-11, 12.6, -7.25, 19.7), 9.1, C), main = m.flatted(box(-19.7, -19.7, 19.7, -7.4), 9.3, C), top = m.flatted(box(-9.8, -15.2, 4.6, -7), 12.2, C, 9);
  const bar = (f: Face, x0: number, x1: number, y0: number, y1: number, out: number, css: string): void => m.slab('stone', f, x0, x1, H(y0), H(y1), 0, out, css), glass = (f: Face, x0: number, x1: number, y0: number, y1: number, cell: typeof PANE.one): void => { bar(f, x0 - 0.07, x1 + 0.07, y0 - 0.07, y1 + 0.07, 0.05, DARK); m.panel('glass', f, x0, x1, H(y0), H(y1), 0.07, '#ffffff', 0.9, cell); };
  /** A front from `a` to `b`: slabs of concrete over each storey, a tall narrow window at every fifth metre, and a ribbon under the slab between them. `foot`: where the brick begins. */
  const front = (f: Face, a: number, b: number, n: number, foot = 2.6, plain = 0): void => {
    const d = (b - a) / n; bar(f, a, b, 8.15, 8.95, 0.3, RAW); bar(f, a, b, 4.85, 5.15, 0.3, RAW); bar(f, a, b, foot - 0.3, foot, 0.3, RAW); bar(f, a, b, -4, foot - 0.3, 0.06, RAW); for (const x of [a + 0.2, b - 0.2]) bar(f, x - 0.2, x + 0.2, foot - 0.3, 8.9, 0.3, RAW);
    for (let i = 0; i < n; i++) for (const [y0, y1] of foot < 4 ? [[5.15, 8.15], [foot, 4.85]] : [[5.15, 8.15]]) {
      const x = a + (i + 1) * d - 0.75, l = a + i * d + (i ? 0 : 0.35); if (y0 < 5 && i < plain) { bar(f, l, x + 0.7, y0, y1, 0.08, RAW); for (let k = 0; k < 3; k++) glass(f, l + 0.3 + (k * (d - 0.9)) / 3, l + 0.1 + ((k + 1) * (d - 0.9)) / 3, y1 - 1.35, y1 - 0.15, PANE.room); continue; }
      const h = y1 - y0 > 2.6 ? 0.75 : 0.5; for (const [p, q] of [[l + 0.1, (l + x) / 2 - 0.4], [(l + x) / 2 - 0.25, x - 0.75]]) glass(f, p, q, y1 - 0.1 - h, y1 - 0.1, PANE.ribbon); glass(f, x - 0.52, x + 0.52, y0 + 0.35, y1 - 0.1, PANE.one); bar(f, x - 0.55, x + 0.55, y1 - 0.95, y1 - 0.87, 0.11, WHITE); bar(f, x - 0.62, x + 0.62, y0, y0 + 0.28, 0.06, DARK);
    }
  };
  front(wing[1], 4.6, wing[1].len, 4, 2.6, 1); front(main[0], 0, 39.4, 8, 2.8); front(main[2], 0, 10.8, 2, 3.2); front(main[2], 29.4, 39.4, 2, 2.6);
  // The end walls: blank brick over a foot of concrete, with a window in the basement.
  for (const f of [wing[2], corner[2], corner[3], main[1], main[3]]) { bar(f, 0, f.len, -4, f === main[1] ? 3 : 2.3, 0.06, RAW); bar(f, 0, f.len, 8.75, 9.15, 0.08, '#54585b'); } glass(wing[2], 1.2, 4.6, 0.6, 1.8, PANE.room); glass(wing[2], 8, 11.4, 0.6, 1.8, PANE.room);
  // The south side: the ground floor stands out, with a terrace on its roof.
  { const f = low[3]; bar(f, 0, f.len, -4, 2.3, 0.06, RAW); bar(f, 0, f.len, 5.2, 6.1, 0.2, RAW); for (let i = 0; i < 6; i++) glass(f, 0.6 + i * 3.3, 3.2 + i * 3.3, 3, 5, PANE.room); const g = wing[3]; bar(g, 6.9, g.len, 8.2, 9, 0.2, RAW); for (let i = 0; i < 6; i++) glass(g, 7.4 + i * 3.25, 10 + i * 3.25, 6.35, 8.1, PANE.room); }
  { const f = corner[0]; bar(f, 0, f.len, -4, 2.3, 0.06, RAW); }
  // The tall part in the middle, and the way in under a slab beside it, in the north.
  for (const f of top) { bar(f, 0, f.len, 11.4, 12.2, 0.12, RAW); const n = Math.floor(f.len / 3.4); for (let i = 0; i < n; i++) glass(f, 0.5 + i * 3.3, 3.2 + i * 3.3, 10.4, 11.3, PANE.ribbon); }
  { const f = wing[1]; bar(f, 0.2, 4.4, -2, 4.6, 0.04, '#2f2a27'); glass(f, 0.5, 4.1, 1.8, 4.4, PANE.curtain); bar(f, 0.2, 4.4, 5.6, 8.2, 0.04, '#2f2a27'); glass(f, 0.5, 4.1, 5.8, 8, PANE.curtain); m.box('stone', [8.2, -7.4, 11.3, -3], H(-2), H(1.75), RAW); m.box('stone', [8.2, -7.4, 11.3, -3], H(4.7), H(5.05), RAW); m.box('stone', [10.9, -3.4, 11.2, -3.1], H(1.7), H(4.7), RAW); }
  return m;
}
