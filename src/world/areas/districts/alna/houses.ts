/** Houses one knows in Groruddalen: the villa of Trosterud (1901) and the gurdwara at Alnabru, the temple of Oslo's sikhs. */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function trosterud(site: Site): House {
  const m = new House(site), W = '#f0f1ee', TILE = '#3c4048', C: Coat = { wall: W, roof: TILE, edge: '#e6e7e2', over: 0.6, foot: '#9a9b98' }, FRAME = '#f8f8f5';
  const a = m.shell(box(-8.7, -9.3, 8.7, 3.8), 7, C); m.block([-8.7, -9.3, 8.7, 3.8], m.h(-4), m.h(7)); const ring = (d: number): Plan => box(-8.7 + d, -9.3 + d, 8.7 - d, 3.8 - d); m.loft(ring(-0.6), m.h(6.8), ring(3.9), m.h(11), TILE); m.loft(ring(3.9), m.h(11), box(-4.4, -2.8, 4.4, -2.7), m.h(12.4), TILE); m.cap(box(-4.4, -2.8, 4.4, -2.7), m.h(12.4), TILE); for (const f of a) m.slab('stone', f, -0.6, f.len + 0.6, m.h(6.6), m.h(6.85), 0, 0.6, C.edge!);
  const b = m.hipped([-8.7, 3.6, 2.7, 7.9], 6.4, 9.9, C); m.pitched([-2, 7.7, 0.7, 9.3], 3, 4.4, 'v', C);
  for (const f of [...a, ...b]) m.boards(f, 0.55, 6.5, W, { step: 0.22, lying: true, k: 0.86, wide: 0.03 });
  // The front to the garden: a deep porch between slim columns, and three gables under curved eaves.
  { const f = a[0], x = f.len / 2; m.panel('stone', f, x - 4, x + 4, m.h(0.3), m.h(3.4), 0.03, W, 0.62, PLAIN); m.lights(f, x - 3.8, x - 0.9, 2, 1.2, 1, 2.9, PANE.nine, FRAME, 0.06); m.lights(f, x + 0.9, x + 3.8, 2, 1.2, 1, 2.9, PANE.nine, FRAME, 0.06); m.panel('glass', f, x - 0.6, x + 0.6, m.h(0.4), m.h(2.9), 0.07, '#ffffff', 1, PANE.nine); for (const d of [-3.9, -2.4, -1.1, 1.1, 2.4, 3.9]) { const p = m.at(f, x + d, 0, 0.75); m.post(p[0], p[2], m.h(-1), m.h(3.4), 0.15, FRAME, 10); } m.slab('stone', f, x - 4.3, x + 4.3, m.h(3.4), m.h(3.9), 0, 0.95, FRAME); m.slab('stone', f, x - 4.3, x + 4.3, m.h(-1.5), m.h(0.3), 0, 1, '#a8a9a5');
    m.lights(f, 1, 3.6, 2, 1, 1, 2.7, PANE.nine, FRAME); m.lights(f, f.len - 3.6, f.len - 1, 2, 1, 1, 2.7, PANE.nine, FRAME);
    for (const [d, w, t] of [[-6.4, 1.9, 7.5], [0, 2.3, 8.7], [6.4, 1.9, 7.5]] as const) { const c = x + d, top = m.h(t); m.shape('stone', f, [[c - w, m.h(6.5)], [c + w, m.h(6.5)], [c + w * 0.55, top], [c - w * 0.55, top]], 0.12, W); m.rake('stone', f, [c - w - 0.5, m.h(6.55)], [c - w * 0.5, top], 0.22, 0, 0.75, FRAME); m.rake('stone', f, [c + w * 0.5, top], [c + w + 0.5, m.h(6.55)], 0.22, 0, 0.75, FRAME); m.slab('stone', f, c - w * 0.55, c + w * 0.55, top, m.h(t + 0.22), 0, 0.75, FRAME); { const p = (s: number, y: number, o: number) => m.at(f, c + s, m.h(y), o); m.slope(p(-w * 0.55, t + 0.2, 0.75), p(w * 0.55, t + 0.2, 0.75), p(w * 0.4, t + 0.9, -2.4), p(-w * 0.4, t + 0.9, -2.4), TILE); m.slope(p(-w - 0.4, 6.8, -0.2), p(-w * 0.55, t + 0.2, 0.75), p(-w * 0.4, t + 0.9, -2.4), p(-w * 0.4, t + 0.9, -2.4), TILE); m.slope(p(w * 0.55, t + 0.2, 0.75), p(w + 0.4, 6.8, -0.2), p(w * 0.4, t + 0.9, -2.4), p(w * 0.4, t + 0.9, -2.4), TILE); } m.lights(f, c - 1, c + 1, d ? 2 : 3, d ? 0.85 : 0.62, d ? 4.7 : 5, d ? 6 : 7.4, PANE.nine, FRAME, 0.16); } }
  for (const f of [a[1], a[3]]) for (const y of [1, 4.4]) m.lights(f, 1, f.len - 1, 4, 1.1, y, y + 1.7, PANE.nine, FRAME); for (const y of [1, 4.2]) { m.lights(b[2], 1, 6, 2, 1.1, y, y + 1.6, PANE.nine, FRAME); m.lights(b[3], 0.6, 3.8, 1, 1.1, y, y + 1.6, PANE.nine, FRAME); m.lights(a[2], 1, 5, 2, 1.1, y, y + 1.6, PANE.nine, FRAME); }
  for (const u of [-4.2, 4.2]) m.chimney(u, -2.75, 11.6, 13.4, '#3d3f42', 0.5); return m;
}

export function gurdwara(site: Site): House {
  const m = new House(site), Y = '#dfa33a', C: Coat = { wall: Y, roof: '#a94a32', edge: '#4a4038', over: 0.7, foot: '#cfd0cb' }, FRAME = '#3d2f26';
  const a = m.pitched([-6.6, -5.8, 8, 5.1], 7, 10.1, 'u', C), b = m.pitched([-5.7, -14.7, 7.8, -5.6], 5.6, 9.2, 'v', C), c = m.lean([-7.6, 4.9, 7.5, 14.7], 4.4, 3.1, 'v', C); m.lean([7.8, -5.8, 8.15, 5], 3.8, 3.5, 'u', C); m.flatted(box(-8.1, 4.4, -7.4, 9.5), 2.6, C);
  for (const f of [...a, ...b, ...c]) m.boards(f, 0.55, f === c[2] ? 3 : f === c[1] || f === c[3] ? 3.1 : 5.5, Y, { step: 0.22, lying: true, k: 0.86, wide: 0.03 });
  for (const f of [a[3], a[1]]) { m.lights(f, 1.4, f.len - 1.4, 3, 1.1, 4.2, 5.8, PANE.nine, FRAME); m.lights(f, f.len / 2 - 0.7, f.len / 2 + 0.7, 1, 1.1, 7.3, 8.6, PANE.nine, FRAME); } m.lights(a[3], 1, 4.4, 2, 1.1, 1.1, 2.6, PANE.nine, FRAME); { const f = a[3]; for (const x of [6.4, 8.6]) { m.panel('stone', f, x - 0.6, x + 0.6, m.h(0.1), m.h(2.5), 0.06, '#f0efe9', 1, PLAIN); m.lights(f, x - 0.35, x + 0.35, 1, 0.6, 1.4, 2.2, PANE.nine, undefined, 0.08); } }
  for (const f of [b[1], b[3]]) for (const y of [1.1, 3.7]) m.lights(f, 1, f.len - 1, 3, 1.2, y, y + 1.4, PANE.nine, FRAME); for (const y of [1.1, 3.7, 6.3]) m.lights(b[0], y > 6 ? 4.6 : 1.2, b[0].len - (y > 6 ? 4.6 : 1.2), y > 6 ? 2 : 4, 1.2, y, y + 1.4, PANE.nine, FRAME); m.lights(c[2], 1.4, 13.6, 5, 1.2, 1, 2.2, PANE.nine, FRAME); m.lights(c[3], 1, 8, 3, 1.2, 1, 2.2, PANE.nine, FRAME); m.lights(c[1], 1, 8, 3, 1.2, 1, 2.2, PANE.nine, FRAME);
  // The Nishan Sahib: a pole dressed in saffron cloth, with the flag of the sikhs.
  m.box('stone', [-9.4, -1, -8.3, 0.1], m.h(-3), m.h(0.7), '#d9d6cd'); m.post(-8.85, -0.45, m.h(0.5), m.h(15), 0.13, '#e08a1e', 8); m.egg([-8.85, m.h(15.2), -0.45], [0.16, 0.3, 0.16], '#c9ccd0', 0, 6); m.tilt([[-8.85, -0.4, 14.6], [-8.85, 1.7, 14], [-8.85, -0.4, 13.2]], '#e98f1c'); m.chimney(1, -0.35, 9.4, 11.2, '#b9614b', 0.45); return m;
}
