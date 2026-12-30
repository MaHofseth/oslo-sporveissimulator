/** The ice hall at Jar: two halls of dark grey sheets under curved roofs, the older low and long, the newer high and wide, with the way in between them. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function jarhall(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), DARK = '#565a5e', GREY = '#8d9294', LINE = '#74797c', PALE = '#cfdadf', FOOT = '#a3a29c', WOOD = '#c98a45', EDGE = '#3f4346', C: Coat = { wall: DARK, roof: '#767c80', edge: EDGE, over: 0.35 };
  /** Sheets of metal in broad standing fields. */
  const sheets = (f: Face, y: number, step: number, css: string): void => { for (let x = step; x < f.len - 0.3; x += step) m.panel('stone', f, x - 0.03, x + 0.03, H(0.4), H(y), 0.02, css); m.panel('stone', f, 0, f.len, H(-4), H(0.4), 0.04, FOOT); };
  // The old hall: light comes in through tall fields of pale plastic along its side.
  const a = m.vaulted([-62.3, -20.5, -9.9, 3.8], 4.6, 8.4, 'u', C); sheets(a[0], 4.4, 3.3, '#484c50'); sheets(a[2], 4.4, 3.3, '#484c50'); sheets(a[3], 4.4, 4, '#484c50');
  { const f = a[2], L = f.len; m.slab('stone', f, L - 5.6, L - 0.4, H(0.7), H(4.2), 0, 0.06, PALE); for (let x = 9; x < L - 9; x += 6.6) m.slab('stone', f, x, x + 5.8, H(2.7), H(4.2), 0, 0.06, PALE); for (let x = 1; x < 5.2; x += 0.4) m.panel('stone', f, L - x - 0.4, L - x - 0.37, H(0.7), H(4.2), 0.07, '#a9b8be'); }
  { const f = a[3], x = 5.2; m.slab('stone', f, x, x + 1.9, H(-0.2), H(2.4), 0, 0.07, '#6d7276'); m.panel('stone', f, x + 0.94, x + 0.97, H(0), H(2.3), 0.08, EDGE); m.slab('stone', f, x + 2.2, x + 3.2, H(-0.2), H(2.2), 0, 0.06, '#7b8184'); m.lights(f, f.len / 2 - 1, f.len / 2 + 1, 1, 1.7, 5.4, 6.8, PANE.dark, '#9ba0a2'); }
  // The new hall, its end wall a bow of light grey.
  const b = m.vaulted([-9.9, -22.3, 57.5, 21.2], 6, 11.4, 'u', { ...C, wall: GREY }); for (const f of [b[0], b[2]]) { sheets(f, 5.8, 4.2, LINE); m.lights(f, 4, f.len - 4, 13, 3.2, 4.2, 5.2, PANE.dark, EDGE); } sheets(b[3], 6.5, 4.2, LINE); m.lights(b[3], 19, 25, 1, 5, 8.3, 9.6, PANE.three, EDGE);
  const c = m.vaulted([57.5, -13.6, 62.3, 10.2], 9, 11.2, 'u', { ...C, wall: GREY }); sheets(c[1], 9, 4, LINE); m.slab('stone', c[1], 9.5, 14, H(-0.3), H(4), 0, 0.08, '#6d7276');
  // The low house before it: changing rooms and a cafe, with two wide doors of wood.
  const w = m.flatted([[-18, 3.8], [-9.8, 3.8], [-9.8, 21.6], [-14.2, 21.6], [-17.1, 11.5]], 6.2, { ...C, wall: GREY, over: 0.1 }); for (const f of [w[2], w[3], w[4]]) { sheets(f, 6, 2.6, LINE); const n = Math.max(1, Math.floor(f.len / 2.2)); m.lights(f, 0.5, f.len - 0.5, n, 1.7, 3.9, 5.1, PANE.two, EDGE, 0.05); }
  { const f = w[3]; for (const x of [1.2, 5.8]) { m.slab('stone', f, x, x + 3.4, H(0), H(2.7), 0, 0.08, WOOD); for (let k = 1; k < 5; k++) m.panel('stone', f, x, x + 3.4, H(k * 0.54), H(k * 0.54 + 0.03), 0.09, '#a8702f'); } } m.lights(w[4], 0.8, w[4].len - 0.8, 3, 1.8, 0.3, 2.6, PANE.dark, EDGE, 0.05); m.flatted(box(-9.8, 21.1, -9.4, 22.4), 6, { ...C, wall: GREY, over: 0 }); return m;
}
