/** The American Lutheran church in Fritzners gate: a ring of folded concrete panels with slits of glass between them, over a low glazed foot, and a low parish hall behind. */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

/** The panels and the slits between them, as the map draws them. */
const RING: Plan = [[3.5, -3.9], [4.8, -3.6], [4.5, -2.9], [4.9, -2.7], [5.3, -3.2], [6.5, -2.5], [6.9, -1.3], [6.4, -0.9], [6.7, -0.5], [7.2, -0.7], [8, 0.3], [7.9, 1.6], [7.3, 1.7], [7.2, 2.1], [7.8, 2.4], [7.7, 3.6], [6.7, 4.5], [6.2, 4.2], [5.9, 4.8], [6.4, 5], [6.2, 6.4], [5.3, 7.1], [4.7, 6.8], [4.4, 7.4], [4.9, 7.7], [4.7, 8.9], [3.7, 9.7], [3.1, 9.4], [2.8, 9.9], [3.3, 10.2], [3.1, 11.4], [2, 12.2], [1.4, 11.8], [1, 12.4], [1.5, 12.8], [1.3, 13.9], [0.1, 14.6], [-0.3, 14.2], [-0.8, 14.7], [-0.4, 15.1], [-0.7, 16.2], [-2, 16.8], [-2.4, 16.4], [-2.9, 16.7], [-2.5, 17.3], [-3.3, 18.3], [-4.6, 18.5], [-4.9, 17.9], [-5.3, 17.9], [-5.3, 18.6], [-6.6, 18.8], [-7.7, 18.1], [-7.5, 17.5], [-7.9, 17.2], [-8.4, 17.7], [-9.4, 17], [-9.9, 15.7], [-9.3, 15.4], [-9.6, 14.8], [-10.2, 15.1], [-11, 14.3], [-11.1, 12.9], [-10.4, 12.6], [-10.6, 12], [-11.2, 12.2], [-12, 11.3], [-11.9, 10], [-11.2, 9.7], [-11.3, 9.2], [-12, 9.3], [-12.6, 8.2], [-12.4, 7], [-11.7, 6.8], [-11.8, 6.2], [-12.5, 6.3], [-13.1, 5.3], [-12.9, 4], [-12.2, 3.8], [-12.2, 3.3], [-12.9, 3.4], [-13.5, 2.2], [-13.2, 1.2], [-13.2, 1], [-12.6, 0.9], [-12.6, 0.3], [-13.2, 0.3], [-13.7, -0.9], [-13.3, -2.1], [-12.6, -2.4], [-13.2, -2.8], [-12.7, -4], [-11.7, -4.6], [-11.2, -4.2], [-10.8, -4.5], [-11, -5.1], [-10.2, -5.9], [-9, -6.1], [-8.8, -5.5], [-8.3, -5.6], [-8.3, -6.2], [-7.1, -6.1]];

export function american(site: Site): House {
  const m = new House(site), W = '#a8a49b', C: Coat = { wall: W, roof: '#6f7272', edge: '#97938b', over: 0 }; m.deep = 3;
  const mid: [number, number] = [-3.2, 5.6], inner = RING.map(([u, v]): [number, number] => [mid[0] + (u - mid[0]) * 0.9, mid[1] + (v - mid[1]) * 0.92]).filter((_, i) => i % 4 === 0), base = m.shell(inner, 2, { ...C, wall: '#5f5c57' }); for (const f of base) if (f.len > 1.2) m.panel('glass', f, 0.2, f.len - 0.2, m.h(0.4), m.h(1.8), 0.04, '#ffffff', 0.85, PANE.dark);
  const ring = m.flatted(RING, 12.7, C, 1.7), n = ring.length, turn = (i: number): number => { const a = ring[i % n]!, b = ring[(i + 1) % n]!; return a.du * b.dv - a.dv * b.du; };
  // A slit of dark glass wherever the wall is bent inwards at both ends.
  ring.forEach((f, i) => { if (f.len < 0.8 && turn(i + n - 1) < 0 && turn(i) < 0) m.panel('stone', f, 0, f.len, m.h(1.9), m.h(12.3), 0.03, '#23282c', 1, PLAIN); });
  // Christ in bronze on the panel over the corner of the streets.
  { const f = ring.reduce((a, b) => (m.at(b, b.len / 2, 0, 0)[2] > m.at(a, a.len / 2, 0, 0)[2] && b.len > 1 ? b : a)), x = f.len / 2, B = '#39413d'; m.shape('stone', f, [[x - 0.22, m.h(7.2)], [x + 0.22, m.h(7.2)], [x + 0.5, m.h(9.4)], [x + 0.46, m.h(10.3)], [x + 0.2, m.h(10.6)], [x - 0.2, m.h(10.6)], [x - 0.46, m.h(10.3)], [x - 0.5, m.h(9.4)]], 0.4, B); m.slab('stone', f, x - 0.3, x + 0.3, m.h(7.2), m.h(10.4), 0.02, 0.38, B); m.slab('stone', f, x - 0.17, x + 0.17, m.h(10.6), m.h(11.05), 0.1, 0.42, B); }
  const hall = m.flatted([[-13.9, -9.9], [-14.9, -14.4], [-13.9, -18.8], [1.2, -18.8], [14.9, -12.8], [14, -8.4], [11.3, -4.6], [5.1, -7.4], [3.5, -3.6], [-1, -2], [-7.1, -5.5], [-7.1, -9.9]], 7.2, { ...C, foot: '#7d7a74' }); for (const f of hall) if (f.len > 3.5) for (const y of [1, 4.3]) m.lights(f, 0.6, f.len - 0.6, Math.max(1, Math.round(f.len / 2.6)), 1.6, y, y + 1.8, PANE.room, '#4a4744'); return m;
}
