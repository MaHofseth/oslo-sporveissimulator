/** Emanuel Vigelands museum at Slemdal: a high hall of red brick that has had its windows walled up, with a low porch where one has to bow to come in. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

export function tomba(site: Site): House {
  const m = new House(site, false), RED = '#cc7f69', COPPER = '#6f9a88', GREY = '#8a857d', C: Coat = { wall: RED, layer: 'brick', roof: COPPER, metal: true, edge: '#5d8576', over: 0.15 }, H = (y: number): number => m.h(y), hall = m.pitched([-10, -3.5, 12.9, 7.8], 11.5, 15, 'u', C), [, south, east, north] = hall;
  for (const f of hall) m.panel('stone', f, -0.02, f.len + 0.02, H(-4), H(0.35), 0.04, GREY);
  // Buttresses with sloping heads, and long blind windows between them.
  for (const x of [0.6, 6.2, 10.9, 12.5, 17.2, 22.3]) m.buttress('brick', east, x, x > 10 && x < 13 ? 0.7 : 1.2, H(-4), H(9.4), H(10), 0.55, 0.5, RED, COPPER);
  for (const x of [3.4, 8.6, 14.8, 19.8]) m.panel('brick', east, x - 0.8, x + 0.8, H(2.4), H(8.8), 0.02, '#b96f5b'); m.panel('stone', east, 11.4, 12, H(2.6), H(8.6), 0.03, '#2e2b2a'); m.box('stone', [-0.4, 7.8, 0.4, 8], H(8), H(8.4), '#2e2b2a');
  // The south gable: a cross in a ring, and a small opening under the ridge.
  { const x = south.len / 2; for (const [a, b, c, d] of [[-0.24, 0.24, -0.05, 0.05], [-0.05, 0.05, -0.24, 0.24]]) m.panel('stone', south, x + a, x + b, H(8.6 + c), H(8.6 + d), 0.06, '#d9c58a'); m.panel('stone', south, x - 0.3, x + 0.3, H(13.5), H(13.95), 0.04, GREY); m.panel('stone', south, x - 0.2, x + 0.2, H(13.58), H(13.87), 0.06, '#24211f'); }
  // The north gable: a pipe from the ridge to a ledge of stone, two beasts in the brick beside it, lamps, and a gilt figure on the top.
  { const x = north.len / 2; m.slab('stone', north, x - 0.12, x + 0.12, H(5.1), H(15.2), 0, 0.22, '#77736d'); m.slab('stone', north, x - 1.9, x + 1.9, H(4.95), H(5.15), 0, 0.16, '#77736d'); m.slab('stone', north, x - 0.22, x + 0.22, H(4.7), H(5.3), 0, 0.3, '#6a665f');
    for (const s of [-1, 1]) { m.shape('stone', north, (s > 0 ? [[0.35, 5.15], [1.5, 5.15], [1.2, 5.5], [0.8, 6.1], [0.75, 6.7], [0.4, 6.7]] : [[-1.5, 5.15], [-0.35, 5.15], [-0.4, 6.7], [-0.75, 6.7], [-0.8, 6.1], [-1.2, 5.5]]).map(([a, y]): [number, number] => [x + a, H(y)]), 0.03, '#8c5a49'); m.slab('stone', north, x + s * 1.9 - 0.12, x + s * 1.9 + 0.12, H(10.4), H(11.1), 0, 0.25, '#26282a'); }
    m.lathe('stone', [-10.05, 2.15], ([[0.07, 15.1], [0.07, 15.6], [0.16, 15.7], [0.1, 16.1], [0.05, 16.5]] as const).map(([r, y]): [number, number] => [r, H(y)]), '#c9a13c', 6); for (const v of [1.85, 2.45]) m.box('stone', [-10.08, Math.min(v, 2.15), -10.02, Math.max(v, 2.15)], H(16.05), H(16.15), '#c9a13c'); }
  // The porch, with its frame of rough granite in three steps, and round flagstones before it.
  { const p = m.lean([-12.9, -1, -10, 5.2], 3.3, 4.7, 'u', C), f = p[3], x = f.len / 2; for (const g of [p[0], p[2], f]) m.panel('stone', g, 0, g.len, H(-4), H(0.3), 0.04, GREY);
    for (const [r, y, o, css] of [[1.6, 2.95, 0.1, '#9a968e'], [1.25, 2.6, 0.24, '#857f77'], [0.95, 2.2, 0.38, '#918b82']] as const) { for (const s of [-1, 1]) m.slab('stone', f, x + s * r - 0.18, x + s * r + 0.18, H(-0.3), H(y), 0, o, css); m.slab('stone', f, x - r - 0.18, x + r + 0.18, H(y - 0.36), H(y), 0, o, css); } m.panel('stone', f, x - 0.8, x + 0.8, H(0), H(1.85), 0.05, '#2b211b'); m.panel('stone', f, x - 0.75, x - 0.1, H(0.1), H(1.75), 0.07, '#4a4238'); m.panel('stone', p[2], 1.2, 1.35, H(1.2), H(2.1), 0.03, '#26282a');
    const ring = (r: number): [number, number][] => Array.from({ length: 11 }, (_, i): [number, number] => { const a = (i / 10) * Math.PI; return [-12.9 - r * Math.sin(a), 2.1 - r * Math.cos(a)]; }).reverse(); m.loft(ring(2.2), H(-0.6), ring(2.2), H(0.12), '#8e979c'); m.cap(ring(2.2), H(0.12), '#97a1a6'); }
  // The low wing to the west, where the painter's rooms were, and the shed by the east wall.
  { const w = m.lean([-8.2, -9.2, 10, -3.5], 6.1, 9, 'v', C); m.lights(w[0], 1.5, 16.7, 5, 1.1, 1.2, 2.6, PANE.two, '#e4ddd0'); m.lights(w[0], 1.5, 16.7, 5, 1.1, 3.9, 5.2, PANE.two, '#e4ddd0'); m.lights(w[1], 1, 4.7, 1, 1.1, 3.9, 5.2, PANE.two, '#e4ddd0'); m.lean([10, -9, 11.9, -3.4], 2.2, 3.6, 'v', { ...C, roof: '#4a4c4e', edge: '#3c3e40' }); m.lean([-3.4, 7.8, 1.2, 9.2], 2.9, 2.2, 'v', { ...C, roof: '#4a4c4e', edge: '#3c3e40' }); }
  return m;
}
