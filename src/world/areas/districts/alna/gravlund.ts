/** The chapels of Østre gravlund: two boxes clad in green copper stand up from low houses of brick, with a covered walk along the front. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat, box } from '../kit';

export function chapels(site: Site): House {
  const m = new House(site), C: Coat = { wall: '#c9a08c', layer: 'brick', edge: '#5f6f62', roof: '#6b7069', over: 0.1 }, COPPER = '#7f9474', SEAM = '#6d8265', OAK = '#a4502f'; m.deep = 3;
  const body = m.flatted([[-15.8, -20.7], [27.2, -20.7], [27.2, 14.7], [-15.8, 14.7]], 4.2, C), west = m.flatted([[-40.3, -9.3], [-28, -9.3], [-28, -5.8], [-15.7, -5.8], [-15.7, 18.7], [-32.2, 18.7], [-32.2, 14.8], [-36.2, 14.8], [-36.2, 2.8], [-40.3, 2.8]], 3.4, C), n1 = m.flatted(box(-16, 14.6, -9.5, 20.7), 3.7, C), n2 = m.flatted([[19, 14.6], [27.1, 11.3], [40.3, 11.3], [40.3, 18.7], [35.5, 18.7], [35.5, 20.7], [27, 20.7], [27, 18.7], [19, 18.7]], 3.6, C);
  for (const r of [box(-10.8, -17, 1.4, 4.8), box(10.8, -17, 22.4, 4.8)]) for (const f of m.flatted(r, 8.7, { wall: COPPER, edge: SEAM, roof: '#7b8a74' }, 4)) { for (let x = 0.55; x < f.len; x += 0.55) m.panel('stone', f, x, x + 0.05, m.h(4.2), m.h(8.4), 0.03, SEAM, 1, PLAIN); if (f.len > 15) { m.lights(f, 1, f.len * 0.62, 7, 1.5, 6.4, 8, PANE.curtain, '#5c4a3c', 0.05); } }
  // The walk: posts and red doors in its shade.
  { const f = body[0]; m.panel('stone', f, 0.6, f.len - 14, m.h(-0.5), m.h(3.5), 0.04, '#4b3b33', 1, PLAIN); for (let x = 0.6; x < f.len - 14; x += 3.1) m.slab('brick', f, x, x + 0.5, m.h(-1), m.h(3.6), 0, 2.4, C.wall); m.slab('stone', f, 0.2, f.len - 13.5, m.h(3.5), m.h(4.2), 0, 2.6, '#6f7a69'); for (let x = 2.2; x < f.len - 16; x += 6.2) m.lights(f, x, x + 2.4, 1, 2, -0.2, 2.9, PANE.oak, OAK, 0.07); m.lights(f, f.len - 12, f.len - 1, 8, 1.1, 0.6, 3.3, PANE.curtain, OAK, 0.05); }
  m.lights(body[2], 7, body[2].len - 9, 8, 1.6, 1.4, 3, PANE.room, '#5c4a3c'); m.lights(body[1], 1, 25, 8, 1.3, 0.6, 3.3, PANE.curtain, OAK); for (const g of [...west, ...n1, ...n2]) if (g.len > 5) m.lights(g, 0.8, g.len - 0.8, Math.round(g.len / 3), 1.5, 1.1, 2.6, PANE.room, '#5c4a3c'); return m;
}
