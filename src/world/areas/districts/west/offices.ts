/** Offices of the west: Hydro's at Vækerø, a comb of five wings with halls of glass between them. */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House } from '../kit';

export function vaekero(site: Site): House {
  const m = new House(site, false), C = { wall: '#a7abab', edge: '#7c8182', roof: '#8d9293' }, FRAME = '#5c6263'; m.deep = 5;
  const P: Plan = [[-23.6, -12.7], [-10.4, -4.6], [-11.8, -2.4], [-8.7, -0.5], [-3.6, -8.5], [0.4, -6], [6.3, -15.3], [-1.7, -20.4], [3.9, -29.4], [16.1, -21.7], [19.9, -27.8], [39.6, -15.1], [38.5, -13.3], [40, -12.3], [41.2, -14.2], [47.2, -10.7], [22.5, 28.5], [15.6, 24.3], [12.3, 29.4], [-44.6, 29.4], [-42.1, 25.2], [-47.2, 21.9], [-29.2, -6.3], [-28.1, -5.6]], w = m.flatted(P, 19.2, C);
  // Five bands of windows round it all, with plates between.
  for (const f of w) { for (let y = 0.7; y < 18; y += 0.62) m.slab('stone', f, 0, f.len, m.h(y), m.h(y + 0.025), 0, 0.02, '#8b9091', 1, false); if (f.len < 5) continue; for (let k = 0; k < 5; k++) { const y = 1.2 + k * 3.7, x1 = f.len - (f.len > 20 ? 3 : 1); m.panel('stone', f, 1, x1, m.h(y - 0.08), m.h(y + 1.78), 0.03, FRAME, 1, PLAIN); m.lights(f, 1, x1, Math.max(1, Math.round((x1 - 1) / 1.5)), 1.36, y, y + 1.7, PANE.sky, undefined, 0.05); } }
  // The glass over the halls, and the rooms for machines.
  for (const [a, b, c, d] of [[-27, 1.5, 6.5, 12.6], [8, -14, 13, 9]] as const) { const g = a < 0 ? ([[a, b], [c - 1.5, b], [c, d], [a, d]] as Plan) : ([[5.5, 4.5], [17, -15], [22.5, -11.5], [10.5, 8.5]] as Plan), up = 21.6, f = m.shell(g, up, { wall: '#8fa3a8' }, 19); for (const q of f) m.lights(q, 0.2, q.len - 0.2, Math.max(2, Math.round(q.len / 1.6)), 1.4, 19.3, up - 0.2, PANE.sky); m.cap(g, m.h(up), '#9fb4b8'); }
  for (const [u, v] of [[-34, 15], [-10, 21], [27, -4], [30, 4]]) { const g: Plan = [[u - 2.5, v - 2], [u + 2.5, v - 2], [u + 2.5, v + 2], [u - 2.5, v + 2]]; m.flatted(g, 20.6, { wall: '#8b9091', edge: '#6f7475', roof: '#8d9293' }, 19); } m.post(-20, 17, m.h(19), m.h(25), 0.05, '#9a9e9e', 5);
  return m;
}
