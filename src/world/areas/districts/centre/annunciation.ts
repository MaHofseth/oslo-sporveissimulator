/** The church of the Annunciation in Thor Olsens gate: red plaster, pointed windows between buttresses, a green roof, and a small porch with pinnacles. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

export function annunciation(site: Site): House {
  const m = new House(site), W = '#b8483f', G = '#6d7550', T = '#e6dfc9', S = '#9a8f80', C: Coat = { wall: W, roof: G, metal: true, edge: '#8f3a33', over: 0.25, foot: '#8d8880' }; m.deep = 3;
  const n = m.pitched([-9, -4.9, 11.6, 7.8], 9, 15.2, 'u', C), porch = m.pitched([11.5, -1.7, 13.4, 4.1], 6.2, 9.3, 'u', { ...C, over: 0.05 }), choir = m.pitched([-13.4, -3.3, -8.9, 5.9], 8, 12, 'u', C), side = m.lean([-9, -7.8, -4.3, -4.8], 6, 8.2, 'v', C);
  // Five tall windows between buttresses along the street, and four along the yard.
  for (const [f, x0, x1, k] of [[n[2], 0.4, n[2].len - 0.4, 5], [n[0], 5.2, n[0].len - 0.4, 4]] as const) { const w = (x1 - x0) / k; for (let i = 0; i <= k; i++) m.buttress('stone', f, x0 + i * w, 0.7, m.h(-1), m.h(3.4), m.h(7.6), 0.65, 0.35, W, W); for (let i = 0; i < k; i++) { m.window(f, x0 + (i + 0.5) * w, 1.45, m.h(3), m.h(7.6), PANE.three, T, '#7d2f2a', 0.12); m.slab('stone', f, x0 + (i + 0.5) * w - 0.95, x0 + (i + 0.5) * w + 0.95, m.h(2.75), m.h(2.95), 0, 0.2, W); } m.slab('stone', f, 0, f.len, m.h(8.5), m.h(8.9), 0, 0.25, W); }
  const round = (f: Face, x: number, y: number, r: number, css: string, out: number): void => m.shape('stone', f, Array.from({ length: 16 }, (_, i): [number, number] => [x + r * Math.cos((i / 8) * Math.PI), m.h(y) + r * Math.sin((i / 8) * Math.PI)]), out, css);
  { const f = n[1], c = f.len / 2; for (const x of [c - 4.4, c + 4.4]) m.window(f, x, 1.15, m.h(4.6), m.h(8.6), PANE.three, T, '#7d2f2a', 0.12); round(f, c, 12, 0.5, '#8f3a33', 0.04); round(f, c, 12, 0.34, '#33302e', 0.06);
    for (const [p, q] of [[[-0.3, 8.9], [c, 15.35]], [[c, 15.35], [f.len + 0.3, 8.9]]] as [[number, number], [number, number]][]) m.rake('stone', f, [p[0], m.h(p[1])], [q[0], m.h(q[1])], 0.3, 0, 0.3, G); for (const x of [0.4, f.len - 0.4]) { m.buttress('stone', f, x, 0.8, m.h(-1), m.h(4), m.h(8.2), 0.7, 0.4, W, W); m.slab('stone', f, x - 0.5, x + 0.5, m.h(8.2), m.h(10), -0.6, 0.35, W); } }
  // The porch: a flight of steps, a brown door under a point, a cross over it, and a pinnacle on each side.
  { const f = porch[1], c = f.len / 2; m.window(f, c, 1.8, m.h(1), m.h(4.8), PANE.oak, '#5a2a26', '#3d2a22', 0.2); m.panel('stone', f, c - 0.06, c + 0.06, m.h(6), m.h(7.6), 0.06, '#7d2f2a', 1, PLAIN); m.panel('stone', f, c - 0.45, c + 0.45, m.h(7), m.h(7.12), 0.06, '#7d2f2a', 1, PLAIN); for (const [p, q] of [[[0.6, 6], [c, 9.7]], [[c, 9.7], [f.len - 0.6, 6]]] as [[number, number], [number, number]][]) m.rake('stone', f, [p[0], m.h(p[1])], [q[0], m.h(q[1])], 0.35, 0, 0.35, S);
    for (const x of [0.4, f.len - 0.4]) { m.slab('stone', f, x - 0.4, x + 0.4, m.h(-1), m.h(7.4), -0.4, 0.3, W); const p = m.at(f, x, 0, -0.05), u = p[0], v = p[2]; m.spire([[u - 0.42, v - 0.42], [u + 0.42, v - 0.42], [u + 0.42, v + 0.42], [u - 0.42, v + 0.42]], m.h(7.4), m.h(9.6), S); } for (let i = 0; i < 6; i++) m.slab('stone', f, c - 1.6, c + 1.6, m.h(-1), m.h(1 - i * 0.18), i * 0.3, i * 0.3 + 0.3, '#8d8880'); }
  for (const u of [11.45, -8.9]) { m.box('stone', [u - 0.2, 1.25, u + 0.2, 1.65], m.h(14.9), m.h(15.6), G); if (u > 0) { m.box('stone', [u - 0.05, 1.4, u + 0.05, 1.5], m.h(15.6), m.h(17.3), '#3b3a38'); m.box('stone', [u - 0.05, 0.95, u + 0.05, 1.95], m.h(16.55), m.h(16.65), '#3b3a38'); } }
  for (const f of [choir[0], choir[2]]) m.window(f, f.len / 2, 1.2, m.h(3), m.h(7), PANE.three, T, '#7d2f2a', 0.12); m.lights(side[0], 0.6, side[0].len - 0.6, 2, 0.8, 2, 3.6, PANE.nine, T); m.chimney(-7.5, -3.5, 9, 12.4, W); return m;
}
