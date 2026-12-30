/** Hammeren kraftverk in Maridalen: a power station of 1901 and 1927 in pale plaster, with a high hall of machines, a tower for the lines, and a small house for the valves on the lawn before it. The back is guessed. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

const WALL = '#e6cda4', PINK = '#e0bfa2', TRIM = '#eee9dc', DARK = '#2f3335';

export function hammeren(site: Site): House {
  const m = new House(site), C: Coat = { wall: WALL, roof: '#55585a', edge: TRIM, over: 0.05 }, LOW: Coat = { wall: PINK, roof: '#4b4e50', edge: DARK, over: 0.15 }, H = (y: number): number => m.h(y); m.deep = 5;
  const hall = m.flatted(box(-19.8, -7.8, 15.6, 2.9), 9.2, C), side = m.flatted(box(-10.2, 2.9, 10.6, 7.2), 8.3, C), back = m.flatted(box(-10, 3, 2.4, 6.6), 9.2, C, 8);
  for (const w of [...hall, side[0], side[1], side[2], side[3]]) { const y = hall.includes(w) ? 7.55 : 6.9; m.slab('stone', w, -0.1, w.len + 0.1, H(y), H(y + 0.22), 0, 0.2, TRIM); m.slab('stone', w, -0.05, w.len + 0.05, H(y - 0.3), H(y), 0, 0.08, '#efe0c4'); } void back;
  // Tall windows with small panes along the river, and a gate for the machines at the far end.
  for (let i = 0; i < 9; i++) { const x = 2.4 + i * 3.8; m.lights(hall[0], x - 0.1, x + 0.1, 1, 1.7, 1.6, 6.1, PANE.nine, '#d9c9a8'); m.panel('stone', hall[0], x - 0.8, x + 0.8, H(3.8), H(3.95), 0.05, DARK); } m.lights(hall[3], 3, 7.7, 1, 3.4, 0.2, 4, PANE.oak, '#d9c9a8');
  m.lights(side[2], 1, 19.8, 5, 1.4, 3.8, 6, PANE.nine, '#d9c9a8'); m.lights(side[1], 1.4, 3, 1, 0.8, 3.6, 5, PANE.nine, '#d9c9a8');
  // The tower where the lines came in, with its insulators under a low hipped roof.
  { const w = m.hipped([-3.4, 3.4, -0.4, 6.4], 11.9, 12.6, { wall: WALL, roof: '#8d9092', metal: true, edge: TRIM, over: 0.55 }, 9); for (const f of w) for (let i = 0; i < 3; i++) { const p = m.at(f, 0.6 + i * 0.9, H(11.2), 0.18); m.egg([p[0], p[1], p[2]], [0.13, 0.17, 0.13], '#6b3a2c'); m.slab('stone', f, 0.5 + i * 0.9, 0.7 + i * 0.9, H(10.7), H(11), 0, 0.12, DARK); } }
  // The low rooms at the end towards the lawn: a sloping roof, barred windows, and two doors.
  { const a = m.lean([15.6, -7.1, 19.6, 2.9], 3.5, 2, 'u', LOW), f = a[1]; m.lights(f, 0.6, 6, 2, 1.2, -1.2, 0.9, PANE.nine, '#cdb394'); m.lights(f, 6.4, 7.8, 1, 0.8, -0.6, 0.6, PANE.nine, '#cdb394'); m.panel('stone', f, 8.1, 9.5, H(-2.2), H(0.5), 0.05, '#8c4a2c'); for (const d of [8.35, 8.8, 9.25]) m.panel('stone', f, d - 0.02, d + 0.02, H(-2.1), H(0.4), 0.06, '#5e3120'); m.slab('stone', f, 0, 10, H(1.45), H(1.7), 0, 0.1, TRIM);
    const b = m.lean([10.6, 2.9, 19.8, 7.5], 3.9, 3.2, 'v', LOW); m.panel('stone', b[1], 1.6, 2.5, H(-1.6), H(0.8), 0.05, '#4a5a68'); m.flatted(box(-19.3, 2.9, -10.2, 7.8), 3.3, LOW); m.flatted(box(2.4, 6.9, 10.6, 7.5), 4, LOW); }
  // A pipe from the hill.
  m.tube([{ p: [-12, H(3.2), 12], r: 0.9 }, { p: [-12, H(2.4), 9], r: 0.9 }, { p: [-12, H(1.2), 6], r: 0.9 }], '#4c5a52', 10); return m;
}

/** The house for the valves: brick painted pale yellow, under a dark roof with four sides. */
export function valves(site: Site): House {
  const m = new House(site), W = '#ece2ac', w = m.hipped([-1.75, -1.75, 1.75, 1.75], 2.4, 4.1, { wall: W, roof: '#3d4043', edge: '#35383a', over: 0.4 }); for (let y = 0.2; y < 2.3; y += 0.22) for (const f of w) m.panel('stone', f, 0, f.len, m.h(y), m.h(y + 0.02), 0.01, '#d2c88f');
  m.arched(w[1], 1.75, 0.75, 1, 2.05, PANE.nine, '#ddd29a'); m.panel('stone', w[2], 1.2, 2.2, m.h(-0.2), m.h(1.95), 0.03, '#4a4e50'); m.arched(w[3], 1.75, 0.75, 1, 2.05, PANE.nine, '#ddd29a');
  // A knob on the top, bars before the windows, a frame round the door, and a step.
  m.lathe('stone', [0, 0], ([[0.14, 4], [0.05, 4.2], [0.09, 4.3], [0, 4.45]] as const).map(([r, y]): [number, number] => [r, m.h(y)]), '#2f3234', 6); for (const f of [w[1], w[3]]) for (const d of [-0.18, 0, 0.18]) m.slab('stone', f, 1.73 + d, 1.77 + d, m.h(1), m.h(1.95), 0.05, 0.09, DARK);
  for (const [a, b, y0, y1] of [[1.08, 1.2, -0.2, 2.05], [2.2, 2.32, -0.2, 2.05], [1.08, 2.32, 1.95, 2.07]]) m.slab('stone', w[2], a, b, m.h(y0), m.h(y1), 0, 0.07, '#ddd29a'); m.slab('stone', w[2], 1, 2.4, m.h(-0.8), m.h(-0.15), 0, 0.6, '#a5a39c'); return m;
}
