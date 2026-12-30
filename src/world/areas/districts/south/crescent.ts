/** Søndre Nordstrand Muslimske Senter at Mortensrud: folded walls of pale brown brick, tall slots of green glass between them, and a lantern of glass on the roof. The curved wall at the back is guessed. */
import type { Face } from '../../../landmarks/builder';
import type { Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box } from '../kit';

export function crescent(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), BRICK = '#c4a57c', GREEN = '#2a9a6e', PALE = '#7fc3a4', FRAME = '#dfe2dd', TOP = 6.95;
  const P: Plan = [[-10.1, 7.6], [-17.6, 2.5], [-5.4, 2.5], [-5.3, -3.1], [-6.1, -3.9], [2.3, -12], [5.8, -13.6], [8.4, -10.9], [10.8, -11], [10.8, -8.5], [15.7, -3.7], [14.9, -2.9], [15, -2.1], [17.6, 0.6], [14.9, 3.2], [14.6, 9.3], [10.4, 11.4], [8.1, 12.5], [6.4, 13.2], [4.5, 13.5], [2.7, 13.6], [0.8, 13.5], [-1, 13], [-2.8, 12.2], [-4.8, 11.1], [-7.5, 9.3], [-10.1, 9.3]];
  const w = m.flatted(P, TOP, { wall: BRICK, roof: '#77797a', edge: '#e3e2dc', over: 0.04 }); for (const f of w) if (f.len > 1.5) m.boards(f, -3, TOP - 0.35, BRICK, { lying: true, step: 0.28, wide: 0.03, k: 0.84 });
  /** Glass from x0 to x1 in `n` lights, with bars across at `ys`: green over `door`, and dark below it. */
  const glass = (f: Face, x0: number, x1: number, n: number, y1: number, ys: readonly number[], door: number): void => {
    m.slab('stone', f, x0 - 0.06, x1 + 0.06, H(0), H(y1 + 0.06), 0, 0.05, FRAME); m.panel('glass', f, x0, x1, H(0.08), H(door), 0.07, '#ffffff', 0.85, PANE.dark); const d = (x1 - x0) / n;
    for (let i = 0; i < n; i++) { let y = door; for (const [k, z] of [...ys, y1].entries()) { m.panel('stone', f, x0 + i * d, x0 + (i + 1) * d, H(y), H(z), 0.07, (i + k) % 3 === 1 ? PALE : GREEN, 0.86 + 0.07 * ((i * 2 + k) % 3)); y = z; } }
    for (let i = 0; i <= n; i++) m.slab('stone', f, x0 + i * d - 0.035, x0 + i * d + 0.035, H(0), H(y1), 0, 0.12, FRAME); for (const y of [0.06, door, ...ys]) m.slab('stone', f, x0, x1, H(y - 0.04), H(y + 0.04), 0, 0.11, FRAME);
  };
  const [, left, turn, , prow] = w; glass(left, 8.3, 10.5, 2, 6.6, [3.1, 5.2], 2.4); glass(turn, 0.15, 5.35, 4, 6.6, [2.6, 4, 5.4], 2.45); glass(prow, 5.1, 10, 4, 5.4, [3.1], 2.4);
  for (const [f, a, b] of [[left, 7.6, 11.2], [turn, 0.3, 5.2]] as const) m.slab('stone', f, a, b, H(3.02), H(3.08), 0.1, 1.5, '#9fc4b6'); // the small roofs of glass over the doors
  m.slab('stone', left, 3.9, 6.5, H(0), H(2.5), 0, 0.04, '#4b443c'); m.slab('stone', left, 4.1, 5, H(0), H(2.2), 0, 0.08, '#8d8f8c'); m.slab('stone', left, 5.3, 6.4, H(1.2), H(2.1), 0, 0.09, '#e8e6df');
  // The back: tall slits of green glass round the hall of prayer, and plain windows in the rooms to the east.
  for (const i of [15, 17, 19, 21, 23]) { const f = w[i], x = f.len / 2; glass(f, x - 0.35, x + 0.35, 1, 5.6, [3.4], 1.2); } for (const i of [9, 13, 14]) m.lights(w[i], 0.6, w[i].len - 0.6, 2, 1, 3.6, 5.4, PANE.two, FRAME, 0.05);
  // The lantern.
  { const q = m.flatted(box(-10, 6.2, -7, 9.2), 10.2, { wall: '#ecebe5', roof: '#8d8f8f', edge: '#ecebe5', over: 0.16 }, TOP - 0.4); for (const f of q) for (const [a, b] of [[0.3, 1.35], [1.65, 2.7]] as const) { m.panel('stone', f, a, b, H(7.3), H(9.6), 0.03, GREEN, 0.95); m.panel('stone', f, a, b, H(8.7), H(8.78), 0.05, FRAME); } }
  for (const u of [-17, -15, -13]) { m.post(u, 0.9, H(-1.5), H(7.6), 0.05, '#e6e6e2', 6); m.egg([u, H(7.65), 0.9], [0.09, 0.09, 0.09], '#c9b160', 0, 6); } // flagpoles
  return m;
}
