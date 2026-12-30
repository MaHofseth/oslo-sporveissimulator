/** Oslofjord folk high school: a white block of rooms with sides like the teeth of a saw, a lower front with a terrace and a little house under a black arch on top, and low wings of brick and black boards round its foot. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

type Plan = [number, number][];

export function folkhigh(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), WHITE = '#e9ebe8', COPPER = '#8db09c', BRICK = '#7d4a44', BLACK = '#2b2b2d', FRAME = '#f1f1ee', ROOF = '#6c6d6b', RAIL = '#c9ccca'; m.deep = 3;
  const C: Coat = { wall: WHITE, roof: ROOF, edge: COPPER, over: 0.25 }, B: Coat = { wall: BRICK, layer: 'brick', roof: ROOF, edge: COPPER, over: 0.3 }, D: Coat = { wall: BLACK, roof: ROOF, edge: BLACK, over: 0.35 };
  /** Copper that slopes out from the edge of a flat roof. */
  const lip = (f: Face, y: number, d = 0.75): void => m.slab('stone', f, -0.12, f.len + 0.12, H(y - d), H(y + 0.08), 0, 0.3, COPPER);
  // The rooms: a window and a dark board under it in every tooth that looks south, floor by floor.
  const low: Plan = [[10.35, -12], [9.8, -14], [11.2, -15.5], [12, -19.2], [17.4, -19.3], [22.1, -15.9], [21.5, -13.4], [21.97, -12]];
  const high: Plan = [[7.7, 1.2], [8.1, -0.7], [7.4, -3], [8.9, -4.6], [8.2, -6.6], [9.6, -8.2], [9, -10.2], [10.4, -11.9], [10.35, -12], [21.97, -12], [22.2, -11.3], [20.8, -9.7], [21.3, -7.5], [20, -6], [20.6, -3.9], [19.2, -2.4], [19.8, -0.2], [18.4, 1.5], [17.8, 5], [10.9, 5], [10.9, 1.2]];
  const a = m.flatted(low, 13.3, C), b = m.flatted(high, 16.1, C);
  const rooms = (f: Face, floors: number): void => { for (let i = 0; i < floors; i++) { const y = 0.55 + i * 2.65; m.panel('stone', f, 0.25, f.len - 0.25, H(y - 0.4), H(y + 0.75), 0.03, BLACK); m.lights(f, 0.25, f.len - 0.25, 1, f.len - 0.6, y + 0.85, y + 2.05, PANE.two, FRAME); } };
  for (const i of [1, 2]) { if (i === 2) rooms(a[2], 5); lip(a[i], 13.3); } for (const i of [0, 3, 4, 5]) lip(a[i], 13.3); for (const f of b) if (f.len > 1.2 && f.len < 6) lip(f, 16.1, 0.6);
  for (const i of [2, 4, 6]) rooms(b[i], 6); for (const i of [0]) rooms(b[i], 6); for (const i of [10, 12, 14, 16]) rooms(b[i], 6); rooms(a[5], 5); m.lights(b[18], 1, 6, 2, 1.1, 14, 15.2, PANE.two, FRAME); for (const y of [6, 8.65, 11.3]) m.lights(b[18], 1, 6, 2, 1.1, y, y + 1.2, PANE.two, FRAME);
  // The white front: small windows that climb with the stairs, and the door.
  { const p = a[3], q = a[4], one = (f: Face, x: number, y: number): void => m.lights(f, x - 0.5, x + 0.5, 1, 0.8, y, y + 0.8, PANE.one, FRAME); for (const y of [5.2, 8.1, 11]) one(p, 4, y); for (const y of [3.9, 6.8, 9.7]) one(q, 0.9, y); for (const y of [5.2, 8.1, 10.9]) one(q, 3, y);
    m.panel('stone', p, 3.4, 4.7, H(0), H(2.6), 0.05, '#c9c9c4'); m.panel('stone', p, 3.55, 4.55, H(0), H(2.4), 0.08, '#23282a'); m.slab('stone', p, 3.3, 4.8, H(2.7), H(2.8), 0, 0.7, BLACK); m.slab('stone', q, 0.1, 3.2, H(1.7), H(1.85), 0, 1.1, '#d9dad6'); }
  // On the terrace: a railing, the house of the stairs under its black arch, and the lift behind it.
  for (const f of [a[2], a[3], a[4], a[5]]) { for (const y of [13.75, 14.05, 14.35]) m.slab('stone', f, 0, f.len, H(y), H(y + 0.04), 0.1, 0.14, RAIL); const n = Math.max(2, Math.round(f.len / 1.3)); for (let i = 0; i <= n; i++) { const x = Math.min(f.len - 0.03, (i / n) * f.len); m.slab('stone', f, x, x + 0.04, H(13.3), H(14.4), 0.1, 0.14, RAIL); } }
  { const f = m.vaulted([14.9, -17.6, 18.1, -12], 15.4, 16.1, 'v', { wall: WHITE, roof: BLACK, edge: BLACK, over: 0.7 }, 2, 13); m.lights(f[0], 1.1, 2.1, 1, 0.8, 14.1, 14.9, PANE.one, FRAME); for (const s of [f[1], f[3]]) m.slab('stone', s, -0.6, s.len, H(14.6), H(15.45), 0.55, 0.75, BLACK); }
  m.flatted(box(15.6, -7.6, 18.4, -4.6), 17.8, { ...C, over: 0.05, edge: '#7b7f7c' }, 16);
  // The low wing of brick beside the front, with the deck of wood before it.
  { const f = m.flatted([[18.5, -18.8], [20.7, -29.2], [24.8, -29.3], [28.7, -27.6], [26.2, -15.9], [22.1, -15.9]], 4.1, B); for (const q of f.slice(0, 5)) lip(q, 4.15, 0.65); m.panel('stone', f[0], 0.5, 6, H(1.4), H(3.1), 0.03, BLACK); for (const x of [1.15, 2.6, 4.05, 5.35]) m.lights(f[0], x - 0.55, x + 0.55, 1, 1.05, 1.5, 3, PANE.one, FRAME, 0.05); m.lights(f[3], 1.5, 10, 4, 1.4, 1.5, 3, PANE.one, FRAME);
    m.loft([[12.2, -20], [18.3, -20], [20.3, -28.6], [13.5, -28.6]], H(-1.5), [[12.2, -20], [18.3, -20], [20.3, -28.6], [13.5, -28.6]], H(0.55), '#5d534b'); m.cap([[12.2, -20], [18.3, -20], [20.3, -28.6], [13.5, -28.6]], H(0.55), '#6d635a'); }
  // The school itself: black boards with a band of windows between piers of brick, and the way in between two walls of brick.
  { const f = m.flatted(box(-28.7, 0, -8.1, 17.4), 5, D), g = m.flatted([[-8.1, 1.2], [10.9, 1.2], [10.9, 5], [15.8, 5], [15.8, 9.7], [6, 9.7], [6, 16.7], [-8.1, 16.7]], 4.3, D);
    for (const q of [f[0], f[2], f[3], g[0], g[6]]) { const n = Math.max(1, Math.round(q.len / 7)), s = q.len / n; for (let i = 0; i <= n; i++) { const x = Math.max(0, Math.min(q.len - 0.6, i * s - 0.3)); m.slab('brick', q, x, x + 0.6, H(-3), H(3.9), 0, 0.25, BRICK); }
      for (let i = 0; i < n; i++) if (q !== g[0] || i !== 0) { m.panel('stone', q, i * s + 0.5, (i + 1) * s - 0.5, H(1.55), H(3), 0.03, FRAME); m.lights(q, i * s + 0.6, (i + 1) * s - 0.6, 5, (s - 1.9) / 5, 1.65, 2.9, PANE.one, FRAME, 0.05); } }
    const q = g[0]; m.panel('stone', q, 0.4, 6, H(0), H(3.4), 0.05, '#d4d2ca'); m.lights(q, 0.6, 4.2, 4, 0.75, 0.2, 2.7, PANE.one, FRAME, 0.08); m.panel('stone', q, 4.5, 5.6, H(0), H(2.5), 0.1, '#7a4a2f'); m.slab('stone', q, 0, 6.6, H(3.5), H(3.8), 0, 1.6, BLACK); for (let i = 0; i < 3; i++) m.slab('stone', q, 0.3, 6.2, H(-1.5), H(-0.05 - i * 0.17), 0, 1.5 + i * 0.35, '#9b9a95'); }
  // The hall behind, its roof rising to the north.
  { const p: Plan = [[6, 9.7], [15.8, 9.7], [23.7, 24.3], [6, 29.3]], y = p.map(([, v]) => 5 + 0.19 * (v - 9.7)), f = m.sided(p, y, B); m.tilt([[5.7, 9.4, 5], [16, 9.4, 5], [24.1, 24.4, 7.85], [5.7, 29.7, 8.86]], ROOF); f.forEach((q, i) => m.rake('stone', q, [-0.2, H(y[i])], [q.len + 0.2, H(y[(i + 1) % 4])], 0.45, 0, 0.25, COPPER)); m.lights(f[1], 1.5, 15, 5, 1.6, 2, 4.4, PANE.one, FRAME); m.lights(f[3], 1, 11.5, 4, 1.6, 2, 4.4, PANE.one, FRAME); }
  return m;
}
