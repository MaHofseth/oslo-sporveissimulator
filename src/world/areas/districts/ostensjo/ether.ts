/** Den norske Eterfabrikk at Bøler, a works of red brick with a taller gable across one end, and a low wing of later days. The west side is guessed. */
import type { Face } from '../../../landmarks/builder';
import type { Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function ether(site: Site): House {
  const m = new House(site, false), H = (y: number): number => m.h(y), BRICK = '#bd6a53', DEEP = '#a25743', FRAME = '#e3ddd0', C: Coat = { wall: BRICK, layer: 'brick', roof: '#6b7073', edge: '#5b4038', over: 0.5 }; m.deep = 6;
  const pane = (f: Face, x: number, r: number, y0: number, y1: number): void => { m.lights(f, x - 0.1, x + 0.1, 1, r, y0, y1, PANE.nine, FRAME, 0.05); m.slab('brick', f, x - r / 2 - 0.2, x + r / 2 + 0.2, H(y1 + 0.1), H(y1 + 0.35), 0, 0.06, DEEP); };
  const w = m.pitched([10.1, -8, 17.8, 11.2], 7.4, 9.2, 'v', C), t = m.pitched([9.6, -12.9, 18, -7.3], 8.3, 10.4, 'u', C);
  // The long wall towards the road, with flat pillars between the windows.
  for (const f of [w[1], w[3]]) { m.slab('stone', f, 0, f.len, H(-6), H(-0.4), 0, 0.08, '#cfc8ba'); for (let i = 0; i <= 5; i++) m.slab('brick', f, Math.max(0, i * 3.84 - 0.25), Math.min(f.len, i * 3.84 + 0.25), H(-0.4), H(7.2), 0, 0.14, BRICK); m.slab('brick', f, 0, f.len, H(4), H(4.3), 0, 0.1, DEEP); m.slab('brick', f, 0, f.len, H(6.9), H(7.3), 0, 0.2, DEEP); for (let i = 0; i < 5; i++) { pane(f, i * 3.84 + 1.92, 1.9, 5, 6.5); if (f === w[3] || i < 2) pane(f, i * 3.84 + 1.92, 1.2, 1.2, 2.9); } }
  for (const f of [t[1], t[3]]) { m.slab('stone', f, 0, f.len, H(-6), H(-0.4), 0, 0.08, '#cfc8ba'); m.slab('brick', f, 0, f.len, H(4), H(4.3), 0, 0.1, DEEP); pane(f, f.len / 2, 1.3, 5, 7); pane(f, 1.5, 1.2, 1.2, 2.9); pane(f, f.len - 1.5, 1.2, 1.2, 2.9); m.arched(f, f.len / 2, 0.7, 8.3, 9.3, '#4b423d', DEEP); } for (const x of [2.5, 5.9]) pane(w[2], x, 1.2, 5, 6.5);
  // The lower house at the end, under a roof whose two sides are not alike.
  const L: Plan = [[5.4, -18.2], [14.3, -18.2], [17.9, -18.2], [17.9, -12.8], [14.3, -12.8], [5.4, -12.8]], l = m.sided(L, [3, 7, 5.5, 5.5, 7, 3], C); m.tilt([[18.3, -18.6, 5.45], [18.3, -12.8, 5.45], [14.3, -12.8, 7.15], [14.3, -18.6, 7.15]], '#6b7073'); m.tilt([[5, -12.8, 2.95], [5, -18.6, 2.95], [14.3, -18.6, 7.15], [14.3, -12.8, 7.15]], '#6b7073');
  m.slab('stone', l[2], 0, l[2].len, H(-6), H(-0.4), 0, 0.08, '#cfc8ba'); for (const x of [1.4, 4]) pane(l[2], x, 1.2, 1.2, 2.9); for (const x of [3, 6.4]) pane(l[0], x, 1.2, 0.8, 2.2); m.rake('stone', l[0], [-0.4, H(2.9)], [8.9, H(7.1)], 0.25, 0, 0.42, '#5b4038'); m.rake('stone', l[1], [0, H(7.1)], [4, H(5.4)], 0.25, 0, 0.42, '#5b4038');
  // The low wing, flat, with a band of green metal over its windows, and the doors at the corner.
  const F = m.flatted(box(-18.7, 7.4, 18.7, 18.2), 4.1, { ...C, edge: '#7d8d87', roof: '#73777a', over: 0.12 }); for (const f of [F[1], F[2], F[3]]) { m.slab('stone', f, 0, f.len, H(3), H(4.05), 0, 0.15, '#8b9b95'); m.slab('stone', f, 0.8, f.len - 0.8, H(1), H(2.85), 0, 0.05, FRAME); for (let n = Math.round((f.len - 1.6) / 1.6), i = 0; i < n; i++) m.panel('glass', f, 0.85 + (i / n) * (f.len - 1.7) + 0.05, 0.85 + ((i + 1) / n) * (f.len - 1.7) - 0.05, H(1.1), H(2.75), 0.07, '#ffffff', 0.95, PANE.one); }
  { const f = F[1]; m.slab('brick', f, 3.6, f.len, H(-6), H(2.95), 0, 0.12, BRICK); m.slab('stone', f, 0.7, 3.4, H(-3.2), H(0.4), 0, 0.1, '#3a3f41'); m.panel('glass', f, 0.9, 3.2, H(-3), H(0.2), 0.12, '#ffffff', 0.85, PANE.two); for (const y of [-2.2, 1]) { m.slab('stone', f, 5, f.len - 0.6, H(y), H(y + 1.5), 0, 0.16, FRAME); for (let x = 5.1; x < f.len - 1.3; x += 1.35) m.panel('glass', f, x, x + 1.2, H(y + 0.1), H(y + 1.4), 0.18, '#ffffff', 0.95, PANE.one); } }
  m.flatted(box(-9.2, 7.6, -3.2, 13), 6.2, { wall: '#7b8487', edge: '#8f989a' }, 4); m.flatted(box(11.6, 12.2, 15.4, 15), 5.8, { wall: '#7b8487', edge: '#8f989a' }, 4); m.flatted(box(5.6, -7.2, 10.1, 7.4), 0.6, { wall: '#a9a498', roof: '#8d8b85', edge: '#9d9a92' }); m.chimney(13, -10, 9.6, 11.6, '#a25743', 0.35); return m;
}
