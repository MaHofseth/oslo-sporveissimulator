/** Tryvannstua by the water at Tryvann: a tarred house of logs and boards under a turf roof, with red boards along its gables, and in the north, where the ground falls, a lower floor of rough red stone. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

const TAR = '#37302b', RED = '#a3352c', WHITE = '#ecebe4', TURF = '#8c8a5c', C: Coat = { wall: TAR, roof: TURF, edge: RED, over: 0.7 }, LOW: Coat = { ...C, edge: '#4b4038', over: 0.4 };

export function tryvannstua(site: Site): House {
  const m = new House(site); m.deep = 6;
  const panes = (f: Face, x0: number, x1: number, n: number, y = 1, w = 1.5): void => m.lights(f, x0, x1, n, w, y, y + 1.25, PANE.two, WHITE);
  // The long house, whose roof runs on over a broader part in the south-west.
  const w = m.pitched([-16.3, -10.5, 14.8, 3.4], 3.9, 5.4, 'u', C); w.forEach((f) => m.boards(f, 0, 3.8, TAR, { step: 0.4, k: 0.7 }));
  const wide = m.lean([3.6, -14, 14.8, -10.5], 3, 3.8, 'v', LOW); wide.slice(0, 1).forEach((f) => { m.boards(f, 0, 2.9, TAR, { step: 0.4, k: 0.7 }); panes(f, 1, f.len - 1, 3); }); m.flatted([[0.1, -13], [3.6, -13], [3.6, -10.5], [0.1, -10.5]], 3, LOW);
  // The lower floor of stone, windows close together over it, and the red door.
  const stone = (f: Face, x0: number, x1: number): void => m.panel('yellow', f, x0, x1, m.h(-6), m.h(-0.1), 0.12, '#c99a8c');
  stone(w[0], 0, 16.4); stone(w[3], 0, w[3].len); stone(w[2], w[2].len - 10, w[2].len); panes(w[0], 0.8, 15.6, 8, 1.1, 1.35); for (const x of [1.6, 3.4, 5.2]) m.lights(w[0], x - 0.7, x + 0.7, 1, 1.2, -1.15, -0.3, PANE.two, WHITE, 0.14);
  m.panel('stone', w[0], 9.3, 10.4, m.h(-2.4), m.h(-0.35), 0.15, RED);
  panes(w[3], 1.5, w[3].len - 1.5, 5); panes(w[2], w[2].len - 17, w[2].len - 1, 7); panes(w[1], 2, w[1].len - 6, 3);
  // The red porch in the north, the one in the south, and the glazed one towards the yard.
  m.lean([-19, -9, -16.3, -2], 0.4, 1.1, 'u', { ...LOW, wall: RED }, 0.2); for (const v of [-8.7, -2.3]) m.post(-18.7, v, m.h(-4), m.h(0.4), 0.17, RED);
  m.lean([14.8, -4.1, 16.3, -0.5], 3.4, 3, 'u', LOW); m.flatted([[-11.3, 3.4], [-7.5, 3.4], [-7.5, 4.3], [-11.3, 4.3]], 2.6, LOW);
  // The old house of round logs across it, higher.
  const old = m.pitched([3.4, 3, 10.4, 14], 5, 6.7, 'v', C), gable = old[2]; for (const f of old) m.boards(f, 0, 5, TAR, { lying: true, step: 0.36, k: 0.55 }); m.slab('stone', gable, 0.2, gable.len - 0.2, m.h(0.75), m.h(1.05), 0, 0.1, RED);
  m.lights(gable, gable.len / 2 - 1.1, gable.len / 2 + 1.1, 1, 1.9, 1.3, 2.7, PANE.two, WHITE, 0.1); for (const [f, n] of [[old[1], 4], [old[3], 3]] as const) { m.lights(f, 1, f.len - 1, n, 1.4, 1.3, 2.6, PANE.two, WHITE, 0.1); }
  m.flatted([[10.4, 5.8], [11.1, 5.8], [11.1, 9.5], [10.4, 9.5]], 2.6, LOW);
  // Chimneys, slender and white with a hood of slate.
  for (const [u, v, y] of [[-3, -3.5, 5.2], [6, -2.6, 5.2], [7, 7.6, 6.5]]) m.chimney(u, v, y - 0.6, y + 1.5, '#d6d2c6', 0.5);
  return m;
}
