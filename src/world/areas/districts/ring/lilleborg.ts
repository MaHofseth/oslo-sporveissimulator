/** Lilleborg kirke by Torshov, from 1966: a low square of dark brick, a steep roof like a tent, clad in zinc from the ridge to the walls, and the bell tower by itself at the corner. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function lilleborg(site: Site): House {
  const m = new House(site), W = '#7d4a3c', ZINC = '#a9b0b3', DARK = '#33302f', C: Coat = { wall: W, layer: 'brick', roof: '#6b6d6e', edge: '#5b4a43', over: 0.02 }, H = (y: number): number => m.h(y); m.deep = 4;
  const w = m.flatted(box(-18.3, -12.6, 18.3, 12.6), 6.2, C), south = w[3], east = w[0];
  // The tent over the church room, on a dark strip.
  m.shell(box(-17.9, -3.1, 9, 11.9), 7.1, { wall: '#6f6b66' }, 5.9); const t = m.pitched([-18.1, -3.4, 9.2, 12.2], 7.1, 19.4, 'u', { wall: ZINC, roof: ZINC, metal: true, edge: '#8b9295', over: 0.12 }, 7); m.tilt([[-18.1, 12.2, 7], [9.2, 12.2, 7], [9.2, -3.4, 7], [-18.1, -3.4, 7]], '#6f6b66');
  for (const g of [t[1], t[3]]) { const half = g.len / 2; for (let x = 0.6; x < g.len; x += 0.6) { const top = 7.1 + 12.3 * (1 - Math.abs(x - half) / half); if (top > 7.5) m.slab('stone', g, x - 0.02, x + 0.02, H(7.1), H(top - 0.15), 0, 0.05, '#93999c', 1, false); } for (let i = 0; i < 3; i++) m.slab('stone', g, half - 0.75 + i * 0.2, half + 0.75 - i * 0.2, H(17.05 + i * 0.42), H(17.2 + i * 0.42), 0, 0.09, DARK); }
  // The south wall to the park: the name, two small windows, and the cellar with its low windows and a roof over the door.
  m.sign(south, 16.6, 5.05, 0.62, 'LILLEBORG KIRKE', '#ecebe6', { out: 0.08 }); m.lights(south, 17.2, 21.4, 2, 0.85, 2.6, 3.6, PANE.room, DARK); m.lights(south, 5.8, 11.6, 4, 1.25, -0.9, -0.15, PANE.dark, '#8d8a85'); m.lights(south, 0.5, 1.9, 1, 1.2, -1.6, -0.2, PANE.dark, '#8d8a85'); m.panel('stone', south, 2.6, 4.4, H(-1.9), H(0.1), 0.04, DARK, 1, PLAIN); m.slab('stone', south, 0.6, 5.4, H(0.15), H(0.45), 0, 1.7, DARK);
  m.box('brick', [-19.8, -10.8, -18.3, 0.5], H(-4), H(-0.1), W); m.block([-19.8, -10.8, -18.3, 0.5], H(-4), H(-0.1));
  // The east wall, where the way in is.
  m.panel('stone', east, 21, 23, H(-0.5), H(2.6), 0.04, '#39444d', 1, PLAIN); m.slab('stone', east, 20.9, 23.1, H(2.6), H(2.75), 0, 0.12, DARK); m.sign(east, 27.4, 4.9, 0.62, 'LILLEBORG KIRKE', '#ecebe6', { out: 0.08 }); m.lights(w[1], 3, 22, 6, 1.4, 2, 3.8, PANE.room, DARK); m.lights(w[2], 3, 33, 8, 1.3, 1.6, 3.4, PANE.room, DARK);
  // The bell tower: four blocks of brick with slits between them, and a cross.
  for (const [a, b, c, d] of [[-19.5, -18.3, -16.7, -16.3], [-16.2, -18.3, -13.4, -16.3], [-19.5, -15.8, -16.7, -13.8], [-16.2, -15.8, -13.4, -13.8]] as const) m.flatted(box(a, b, c, d), 9.2, C);
  m.flatted(box(-19.1, -17.9, -13.8, -14.2), 8.9, { wall: DARK, roof: '#4b4a48', edge: DARK }); m.box('stone', [-19.45, -17.2, -19.37, -17.12], H(8.6), H(11.4), DARK); m.box('stone', [-19.45, -17.7, -19.37, -16.62], H(10.5), H(10.58), DARK);
  m.panel('stone', south, 25.2, 26.3, H(-1.6), H(2.2), 0.05, '#7b2f2b', 1, PLAIN); return m;
}
