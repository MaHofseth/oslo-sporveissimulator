/** Lilloseter, the lodge on the hill in Lillomarka: dark boards under red bargeboards and tiles, a low hall with a wide gable and a taller house behind it. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

export function lilloseter(site: Site): House {
  const m = new House(site), W = '#eceae2', RED = '#a5392c', C: Coat = { wall: '#38393a', roof: '#b0563a', edge: RED, over: 0.7, foot: '#a7a39a' }, K = '#262728', OCHRE = '#c99b3f'; m.deep = 3;
  const hall = m.pitched([-5.45, -13.3, 5.9, -3], 3.5, 5.3, 'v', C), tall = m.pitched([-5.35, -3.2, 5.7, 8], 5.2, 8.4, 'u', C), porch = m.pitched([-8.1, -6.5, -5.4, 1.7], 2.8, 4.2, 'v', { ...C, over: 0.5 }), side = m.pitched([5.8, -4.3, 8.1, 0.7], 2.9, 4.2, 'v', { ...C, over: 0.4 }), a = m.lean([-4.9, 8, 5.3, 10.3], 4.6, 2.8, 'v', { ...C, over: 0.2 }), b = m.lean([1, 10.3, 5.3, 13.3], 3.3, 2.2, 'v', { ...C, over: 0.2 });
  for (const [w, y] of [[hall, 3.4], [tall, 5], [porch, 2.7], [side, 2.8], [a, 2.7], [b, 2.1]] as const) for (const f of w) m.boards(f, 0.5, y, K, { step: 0.4 }); for (const f of [tall[1], tall[3]]) for (let x = 1.2; x < f.len - 1; x += 0.4) m.panel('stone', f, x, x + 0.07, m.h(5.1), m.h(5.2 + 3.2 * (1 - Math.abs(x / f.len - 0.5) * 2) - 0.25), 0.016, K);
  const win = (f: Face, x: number, n: number, y0: number, y1: number, w = 0.85): void => m.lights(f, x - (n * w) / 2, x + (n * w) / 2, n, w - 0.12, y0, y1, PANE.nine, W, 0.05);
  // The wide gable towards the road, and the long sides.
  win(hall[0], hall[0].len / 2, 4, 1.2, 2.6, 1); win(hall[3], 1.8, 2, 1.2, 2.4); win(hall[3], 4.9, 2, 1.2, 2.4); for (const x of [1.8, 4.4, 7]) win(hall[1], x, 2, 1.2, 2.4);
  for (const f of [tall[1], tall[3]]) for (const [x, y] of [[3.2, 5.3], [7.6, 5.3]]) win(f, x, 2, y, y + 1.1); for (const x of [6.5, 9.4]) win(tall[1], x, 2, 1.2, 2.4); for (const x of [1.8, 4.6]) win(tall[3], x, 2, 1.2, 2.4); for (const x of [2.2, 5.6, 8.6]) win(a[2], 10.2 - x, 2, 1.1, 2.2); win(b[3], 1.5, 1, 1, 1.8);
  // The way in at the west, open under its roof between yellow posts.
  { const f = porch[0]; m.panel('stone', f, 0.75, 1.85, m.h(0.1), m.h(2.2), 0.05, RED); win(porch[3], 6.4, 2, 1.2, 2.3); win(porch[3], 1.7, 2, 1.2, 2.3); for (const u of [-8, -5.7]) { m.post(u, -8, m.h(-0.6), m.h(2.75), 0.1, OCHRE, 8); m.tube([{ p: [u, m.h(2), -8], r: 0.06 }, { p: [u, m.h(2.75), -7.2], r: 0.06 }], OCHRE, 6); } m.tilt([[-8.6, -8.6, 2.75], [-6.75, -8.6, 4.35], [-6.75, -7, 4.35], [-8.6, -7, 2.75]], '#b0563a'); m.tilt([[-6.75, -8.6, 4.35], [-5.4, -8.6, 3.2], [-5.4, -7, 3.2], [-6.75, -7, 4.35]], '#b0563a');
    m.shape('stone', House.face([-8.3, -8.5], [-5.4, -8.5]), [[0, m.h(2.75)], [2.9, m.h(3)], [1.55, m.h(4.25)]], 0, '#38393a'); for (let i = 0; i < 4; i++) m.box('stone', [-8.2, -9.6 + i * 0.35, -5.6, -6.5], m.h(-1), m.h(-0.36 + i * 0.13), '#a7a39a'); }
  m.chimney(0.8, -4.2, 4.8, 7.4, '#b9a48f', 0.5); m.chimney(-1.8, 2.6, 8, 9.4, '#b9a48f', 0.4); m.chimney(3.2, 3.6, 7.8, 9.1, '#8d8f90', 0.3); return m;
}
