/** The national archives by Sognsvann: long white offices with bands of windows, and the low new part whose glass front looks down to the station. Most of it lies in the rock. */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function archives(site: Site): House {
  const WHITE = '#e6e7e5', m = new House(site), C: Coat = { wall: WHITE, roof: '#8b8e8d', edge: '#d3d5d4', over: 0.03 }, TURQ = '#5fb7b5'; m.deep = 8;
  // Two office wings that meet at an angle, four storeys of windows in bands.
  const wings: Plan = [[4.6, -1.5], [37.3, -20.4], [43.6, -9.8], [9.9, 9.5], [1, 18.3], [-12.1, 41.5], [-22.7, 35.5], [-9.9, 13], [-8, 4.4], [-3, -1.5]], w = m.flatted(wings, 13.1, C);
  const band = (f: Face, y: number, x0 = 0.8, x1 = f.len - 0.8): void => { if (x1 - x0 < 2) return; const n = Math.max(1, Math.round((x1 - x0) / 3.6)), s = (x1 - x0) / n; m.panel('stone', f, x0 - 0.1, x1 + 0.1, m.h(y - 0.1), m.h(y + 1.45), 0.03, '#565b5e', 1, PLAIN); for (let i = 0; i < n; i++) for (const k of [0, 1, 2]) m.panel('glass', f, x0 + i * s + (k * s) / 3 + 0.05, x0 + i * s + ((k + 1) * s) / 3 - 0.05, m.h(y), m.h(y + 1.35), 0.06, '#ffffff', 0.84 + 0.05 * ((i * 2 + k) % 4), PANE.dark); };
  for (const [i, ys] of [[0, [4.4, 7.4, 10.5]], [2, [4.4, 7.4, 10.5]], [3, [1.4, 4.4, 7.4, 10.5]], [4, [1.4, 4.4, 7.4, 10.5]], [6, [4.4, 7.4, 10.5]]] as const) for (const y of ys) band(w[i]!, y); for (const i of [1, 5]) m.lights(w[i]!, 4, w[i]!.len - 4, 1, 1.4, 5, 12, PANE.strip, '#565b5e'); m.flatted(box(-8.4, -0.6, -3, 6), 18.4, C, 7);
  // The lower parts behind the front, and the roof that climbs over the reading room.
  const deck = m.flatted([[-43.5, -19.2], [-2.8, -19.2], [-2.9, -8.9], [2, -4], [-8, 4.4], [-43.4, 4.4]], 4.2, C); m.flatted(box(-43.2, -7.6, -27, 10.2), 7.2, C); m.flatted([[-27.2, -7.6], [-14, -7.6], [-14, -19.4], [-2.9, -19.4], [-2.9, -8.9], [1, -5], [-8, 4.4], [-27.2, 4.4]], 7.2, C, 4); const top = m.flatted(box(-31, -20.2, -13.4, 3.4), 9, C, 4); m.sided(box(-31, -35.5, -13.4, -20.1), [4.4, 4.4, 9, 9], C, 4); m.tilt([[-31.1, -35.6, 4.5], [-13.3, -35.6, 4.5], [-13.3, -20.1, 9.1], [-31.1, -20.1, 9.1]], '#9a9d9c', 5); m.lights(top[3]!, 1, 22, 8, 1.6, 7.6, 8.5, PANE.dark, '#565b5e'); void deck;
  // The front: a white frame of one storey that stands out over a storey of glass on pillars.
  const under = m.flatted(box(-41.8, -39.2, -4.4, -19), -0.6, { ...C, wall: '#7f8b90' }), over = m.flatted(box(-43.6, -41.5, -2.7, -19), 4.3, C, -0.9); m.cap(box(-43.6, -41.5, -2.7, -39), m.h(-0.88), '#cfd2d1');
  { const f = over[0]!, a = 0.9, b = f.len - 0.9; m.panel('stone', f, a, b, m.h(-0.2), m.h(3.5), 0.02, TURQ, 1, PLAIN); const n = 18, s = (b - a - 0.8) / n; for (let i = 0; i < n; i++) { const blind = ![7, 8, 13, 14].includes(i); m.panel('glass', f, a + 0.4 + i * s + 0.05, a + 0.4 + (i + 1) * s - 0.05, m.h(0.3), m.h(3.1), 0.05, '#ffffff', 0.95, PANE.dark); if (blind) m.panel('stone', f, a + 0.4 + i * s + 0.08, a + 0.4 + (i + 1) * s - 0.08, m.h(0.3), m.h(3.1), 0.08, '#b9bfc1', 0.94 + 0.06 * (i % 2), PLAIN); } for (const [x0, x1, y0, y1] of [[0, f.len, 3.6, 4.3], [0, f.len, -0.9, -0.3], [0, 0.8, -0.9, 4.3], [f.len - 0.8, f.len, -0.9, 4.3]] as const) m.slab('stone', f, x0, x1, m.h(y0), m.h(y1), -0.1, 0.45, WHITE); }
  { const f = under[0]!, n = 12, s = f.len / n; for (let i = 0; i < n; i++) { m.panel('glass', f, i * s + 0.06, (i + 1) * s - 0.06, m.h(-6), m.h(-1), 0.05, '#ffffff', 0.95, PANE.curtain); } for (let i = 0; i <= 8; i++) { const p = m.at(f, (i * f.len) / 8, 0, 1.4); m.post(p[0], p[2], m.h(-7), m.h(-0.9), 0.17, '#dfe1e0', 8); } }
  // The way in on the south side, between dark blue and pine.
  { const f = over[1]!; band(f, 1.4, 6, 14); m.panel('glass', f, 16, 21, m.h(0.6), m.h(3.4), 0.06, '#ffffff', 0.95, PANE.dark); const g = under[1]!; m.panel('stone', g, 12, 15, m.h(-5), m.h(-1), 0.2, '#2c3370', 1, PLAIN); m.panel('stone', g, 16.4, 18.4, m.h(-5), m.h(-2), 0.12, '#b8803f', 1, PLAIN); }
  for (const [u, v] of [[18, -7], [28, -13], [-10, 28]] as const) m.box('stone', [u - 2, v - 1.4, u + 2, v + 1.4], m.h(13), m.h(14.6), '#c9cccb'); return m;
}
