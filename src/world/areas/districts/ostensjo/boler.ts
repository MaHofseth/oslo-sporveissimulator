/** The middle of Bøler: the community house, the library and the baths, all of red brick with bands of glass in brown frames. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

const BRICK = '#e0785c', BROWN = '#4a3529', C: Coat = { wall: BRICK, layer: 'brick', roof: '#5f6468', edge: BROWN, over: 0.1, foot: '#3f3b38' };

/** A band of glass from y0 to y1 along a wall, in a net of brown bars. */
function grid(m: House, f: Face, y0: number, y1: number, rows: number, step = 1.5, x0 = 0.35, x1 = f.len - 0.35): void {
  m.panel('stone', f, 0, f.len, m.h(y0 - 0.12), m.h(y1 + 0.1), 0.03, BROWN, 1, PLAIN); const n = Math.max(1, Math.round((x1 - x0) / step)), w = (x1 - x0) / n, h = (y1 - y0) / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i += 4) m.panel('glass', f, x0 + i * w, x0 + Math.min(n, i + 4) * w, m.h(y0 + j * h + 0.04), m.h(y0 + (j + 1) * h - 0.04), 0.06, '#ffffff', 0.86 + 0.14 * ((i * 3 + j * 5) % 4) / 3, PANE.dark);
  for (let i = 0; i <= n; i++) m.slab('stone', f, x0 + i * w - 0.045, x0 + i * w + 0.045, m.h(y0), m.h(y1), 0.05, 0.12, BROWN, 1, false);
}

export function community(site: Site): House {
  const m = new House(site), a = m.flatted([[-23.9, -11.9], [23.9, -11.9], [23.9, 8.3], [-23.9, 8.3]], 6.1, C); m.deep = 4;
  grid(m, a[0]!, 2.4, 5.7, 3); grid(m, a[1]!, 1.9, 5.7, 4); grid(m, a[2]!, 1.6, 5.7, 5); grid(m, a[3]!, 2.4, 5.7, 3);
  for (const f of [a[1]!, a[2]!, a[3]!]) for (let x = 1.85; x < f.len; x += 1.5) m.slab('stone', f, x - 0.03, x + 0.03, m.h(0), m.h(2), 0, 0.05, BROWN, 1, false);
  // The yard side has pairs of white doors with crossed bars, and the way into the youth club at the corner.
  { const f = a[0]!; for (const x of [6, 13, 20, 27, 34, 41]) { m.panel('stone', f, x - 1.5, x + 1.5, m.h(0), m.h(2.25), 0.05, '#d8dad6', 1, PLAIN); for (const s of [-1, 1]) { m.panel('glass', f, x + s * 0.72 - 0.6, x + s * 0.72 + 0.6, m.h(0.15), m.h(2.1), 0.07, '#ffffff', 0.9, PANE.dark); m.rake('stone', f, [x + s * 0.72 - 0.6, m.h(s > 0 ? 0.15 : 2)], [x + s * 0.72 + 0.6, m.h(s > 0 ? 2 : 0.15)], 0.08, 0.07, 0.11, '#d8dad6'); } } m.panel('glass', f, f.len - 2.6, f.len - 0.6, m.h(0), m.h(2.3), 0.07, '#ffffff', 0.9, PANE.dark); }
  m.panel('stone', a[1]!, 0.5, 2, m.h(2.95), m.h(3.75), 0.13, '#1f2a24', 1, PLAIN); m.sign(a[1]!, 1.25, 3.42, 0.24, 'BØLER', '#e8ece6', { middle: true, out: 0.15 }); m.sign(a[1]!, 1.25, 3.05, 0.24, 'KLUBBEN', '#e8ece6', { middle: true, out: 0.15 });
  { const f = a[2]!; m.slab('stone', f, 0.3, 7.3, m.h(5.75), m.h(6.45), 0.12, 0.2, '#4c4f52'); m.sign(f, 3.8, 5.86, 0.46, 'BØLER SAMFUNNSHUS', '#e6e7e3', { middle: true, out: 0.22 });
    // A ramp down to the cellar between low walls, and a winding stair of steel in the middle.
    for (const x of [6.5, 12.4]) m.slab('stone', f, x, x + 0.25, m.h(-1.8), m.h(0.9), 0, 3.5, '#8d8b86'); m.slab('stone', f, 6.5, 12.65, m.h(-1.8), m.h(0.9), 3.3, 3.55, '#8d8b86'); const p = m.at(f, 25.5, 0, 1.5); m.post(p[0], p[2], m.h(-2), m.h(4.2), 0.08, '#9ba1a4', 6); for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2.4, q = (r: number, s: number): [number, number] => [p[0] + r * Math.cos(t + s), p[2] + r * Math.sin(t + s)]; m.prism([q(0.08, 0), q(1.15, -0.2), q(1.15, 0.24)], m.h(-0.6 + i * 0.24), m.h(-0.55 + i * 0.24)); m.loft([q(0.08, 0), q(1.15, -0.2), q(1.15, 0.24)], m.h(-0.62 + i * 0.24), [q(0.08, 0), q(1.15, -0.2), q(1.15, 0.24)], m.h(-0.55 + i * 0.24), '#9ba1a4'); } m.slab('stone', f, 22.6, 25, m.h(3.1), m.h(3.25), 0, 1.6, '#9ba1a4'); }
  m.box('stone', [-22, -2.4, 22, -1.9], m.h(5.8), m.h(6.2), '#4d5256'); for (const [u, v] of [[-16, 2], [-4, -6], [8, 3], [17, -7]] as const) m.box('stone', [u - 0.5, v - 0.4, u + 0.5, v + 0.4], m.h(5.8), m.h(6.8), '#9c4f3c'); return m;
}

export function library(site: Site): House {
  const m = new House(site), P: Coat = { ...C, wall: '#a8443a', layer: undefined }; m.deep = 3; const a = m.flatted([[-9.4, -9.4], [9.4, -9.4], [9.4, 9.4], [-9.4, 9.4]], 5.2, P);
  for (const f of a) { grid(m, f, 2.7, 4.8, 2, 1.55); for (let x = 0.4; x < f.len; x += 0.3) m.slab('stone', f, x, x + 0.04, m.h(0.4), m.h(2.55), 0, 0.03, '#a8443a', 0.75, false); } { const f = a[2]!; m.panel('glass', f, 8, 10.8, m.h(0), m.h(2.4), 0.06, '#ffffff', 0.9, PANE.dark); m.slab('stone', f, 7.6, 11.2, m.h(2.45), m.h(2.65), 0, 1.6, BROWN); m.sign(f, 4, 1.7, 0.4, 'DEICHMAN', '#ece9e2', { middle: true }); }
  m.box('stone', [-6, 3, -3.4, 5.4], m.h(4.9), m.h(6), '#9c4f3c'); return m;
}

export function bath(site: Site): House {
  const m = new House(site), R = '#7d3a38', H: Coat = { ...C, wall: '#e58563' }; m.deep = 4;
  const hall = m.flatted([[-17.4, -16.1], [16, -16.1], [16, 1.6], [-17.4, 1.6]], 5.4, H), low = m.flatted([[-17.4, 1.5], [16, 1.5], [16, 13], [17.4, 13], [17.4, 16.1], [-4.5, 16.1], [-4.5, 13], [-17.4, 13]], 4.4, H), top = m.flatted([[-6, 0.9], [3.6, 0.9], [3.6, 12.8], [-4.4, 12.8], [-4.4, 6], [-6, 6]], 8.3, { ...C, wall: R, layer: undefined, foot: undefined }, 4);
  for (const f of top) for (let x = 0.3; x < f.len; x += 0.45) m.slab('stone', f, x, x + 0.08, m.h(4.3), m.h(8), 0, 0.06, R, 0.75, false);
  grid(m, hall[0]!, 4, 4.9, 1, 1.4); grid(m, hall[1]!, 4, 4.9, 1, 1.4, 6, hall[1]!.len - 0.4); m.lights(low[7]!, 1, 10, 5, 1, 2.6, 3.4, PANE.nine, BROWN); m.lights(low[4]!, 9, 20, 5, 1.4, 1.2, 2.9, PANE.nine, BROWN); m.panel('glass', low[4]!, 2, 7, m.h(0), m.h(2.6), 0.05, '#ffffff', 0.9, PANE.ribbon); m.slab('stone', low[4]!, 1.4, 7.6, m.h(2.7), m.h(2.95), 0, 1.8, BROWN); m.sign(low[4]!, 14.5, 3.3, 0.5, 'BØLER BAD', '#ece9e2', { middle: true }); return m;
}
