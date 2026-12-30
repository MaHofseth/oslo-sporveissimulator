/** Teisen farm: a long low house of grey-white boards under orange tiles, with small dormers over the garden. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

export function teisen(site: Site): House {
  const m = new House(site), GREY = '#cfd3d6', WHITE = '#eef0ef', C: Coat = { wall: GREY, roof: '#c4532c', edge: WHITE, over: 0.4, foot: '#e4e3dd' }; m.deep = 2.5;
  const w = m.hipped([-10.8, -3.7, 10.8, 3.7], 3.5, 7, C, undefined, 17); for (const f of w) m.boards(f, 0.5, 3.4, GREY, { step: 0.42, k: 0.88 });
  m.lights(w[0]!, 0.9, 8.4, 3, 0.95, 1.2, 2.5, PANE.nine, WHITE); m.lights(w[0]!, 13, 20.6, 3, 0.95, 1.2, 2.5, PANE.nine, WHITE); m.lights(w[2]!, 0.8, 8.2, 3, 0.95, 1.2, 2.5, PANE.nine, WHITE); m.lights(w[2]!, 12.6, 20.8, 3, 0.95, 1.2, 2.5, PANE.nine, WHITE); for (const f of [w[1]!, w[3]!]) { m.lights(f, 0.7, 6.7, 2, 0.9, 1.2, 2.5, PANE.nine, WHITE); }
  // Green doors on both sides; to the garden a stair with white rails.
  for (const f of [w[0]!, w[2]!]) { m.panel('stone', f, 9.8, 11, m.h(0.4), m.h(2.5), 0.06, '#4d6b50', 1); m.slab('stone', f, 9.65, 11.15, m.h(2.5), m.h(2.65), 0, 0.12, WHITE); } { const f = w[2]!; m.slab('stone', f, 9.2, 11.6, m.h(-1), m.h(0.35), 0, 1.5, '#b9bcbb'); for (let i = 0; i < 4; i++) m.slab('stone', f, 11.6 + i * 0.35, 11.95 + i * 0.35, m.h(-1), m.h(0.2 - i * 0.2), 0.3, 1.5, '#b9bcbb'); m.slab('stone', f, 9.2, 11.6, m.h(1.2), m.h(1.28), 1.42, 1.5, WHITE); for (let x = 9.2; x < 11.7; x += 0.24) m.slab('stone', f, x, x + 0.05, m.h(0.35), m.h(1.2), 1.43, 1.49, WHITE, 1, false); }
  const D: Coat = { wall: '#bfc5c8', roof: '#8d9496', edge: WHITE }; for (const x of [4.6, 16.2]) m.dormer(w[2]!, x, 1.5, 4.2, 5.8, -0.5, 1.5, D, PANE.nine, WHITE); m.dormer(w[2]!, 10.4, 1.7, 4.2, 5.1, -0.5, 1.2, D, PANE.dark, WHITE); m.chimney(-5, 0, 6.5, 8.1, '#5e6163', 0.4); m.chimney(5.4, 0, 6.5, 8.1, '#5e6163', 0.4); return m;
}
