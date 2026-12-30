/** Fjernsynshuset at Marienlyst, Døvekirken with its bells (1974), and Villa Stenersen (Arne Korsmo, 1939). */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat, box } from '../kit';
import { strips } from '../blindern/campus';

/** Fjernsynshuset: the great block of the studios, offices round it, and the news wing with its hollow white front and a mast with a clock. */
export function television(site: Site): House {
  const m = new House(site, false), W = '#dcddd8', C: Coat = { wall: W, edge: '#b9bcb8', roof: '#74787a' }, GREY: Coat = { wall: '#b5b8b4', edge: '#8d9190', roof: '#74787a' }, STEEL = '#4b5553', TEAL = '#2f5a55'; m.deep = 8;
  const low = m.flatted([[-66.9, -42.5], [-58.3, -42.5], [-58.3, -53.1], [35.2, -53.1], [35.2, 25.9], [-57.9, 25], [-57.9, -9], [-66.9, -9]], 9.7, C), main = m.flatted(box(-49, -44.6, 29.6, 21), 20.6, C, 9.4); m.flatted(box(-47.7, -71.3, 0.6, -53), 4.3, GREY);
  const tower = m.flatted([[-75.5, -0.6], [-67, -9], [-57.9, -9], [-57.9, 48.1], [-63.4, 48.1], [-75.6, 35.9]], 20.2, C); m.flatted(box(-70, 6, -62.6, 26), 22.6, GREY, 19.8);
  m.flatted(box(-39.6, -21, 22.6, -14.4), 23.3, GREY, 20.2); m.flatted(box(-20.6, 3.4, -16.4, 19.6), 24.2, GREY, 20.2); m.flatted(box(8, 13, 13, 18), 23, GREY, 20.2);
  for (const f of [main[0], main[1], main[2], main[3]]) strips(m, f, 10.4, 3, 3.35, { band: STEEL, sill: 0.9, w: 1.5, from: 2, to: f.len - 2 }); for (const f of [low[2], low[3], low[4], low[0], low[7]]) strips(m, f, 0.4, 2, 4.4, { band: STEEL, sill: 1, w: 1.6, from: 1.5, to: f.len - 1.5 }); for (const f of tower) if (f.len > 9) strips(m, f, 0.4, 5, 3.9, { band: STEEL, sill: 1, w: 1.5, from: 1.4, to: f.len - 1.4 });
  // The news wing. Its front is a hollow curve towards the drive, all glass below, with a row of windows over it.
  const curve: [number, number][] = [[41.5, -1], [45.6, -0.1], [51.6, 0.5], [57.9, 0.6], [61.2, 0.3], [66.5, -0.7], [70.5, -1.8]], p: Plan = [...curve, [72.6, -2.6], [72.9, 5.9], [72.2, 36.7], [74.7, 36.8], [74.7, 44.1], [73.9, 50.6], [75.6, 50.6], [75.6, 67.4], [72.3, 68.4], [60.8, 68.5], [59, 70.8], [56.8, 71.4], [54.4, 70.4], [53, 68.4], [41.6, 68.5]], w = m.flatted(p, 9.9, C); m.flatted(box(35, 0.4, 41.8, 12.4), 9.8, C); m.flatted(box(47, 14, 66, 56), 11, GREY, 9.6);
  for (let i = 0; i < 6; i++) { const f = w[i]; if (i < 5) { m.panel('stone', f, i ? 0 : 1.6, f.len, m.h(0.9), m.h(5.9), 0.03, TEAL, 1, PLAIN); const n = Math.max(1, Math.round(f.len / 2.2)); for (const [y, z] of [[1.1, 3.3], [3.6, 5.7]]) m.lights(f, i ? 0 : 1.6, f.len, n, (f.len - (i ? 0 : 1.6)) / n - 0.14, y, z, PANE.curtain, undefined, 0.05); m.slab('stone', f, f.len - 0.3, f.len + 0.3, m.h(0.4), m.h(6), 0, 0.3, W, 1, false); m.slab('stone', f, 0, f.len, m.h(5.9), m.h(6.2), 0, 0.12, W); m.lights(f, 0.3, f.len - 0.3, Math.max(1, Math.round(f.len / 4)), Math.min(3.2, f.len - 1), 7.1, 8.5, PANE.ribbon, '#c9ccc8', 0.03); } else m.lights(f, 1.4, 2.8, 1, 1, 4.2, 5.2, PANE.dark, '#c9ccc8'); }
  { const f = w[3], x = 0; m.slab('stone', f, x - 4, x + 3, m.h(3.6), m.h(3.72), 0, 3.4, '#8ea09c'); for (const d of [-3.8, 2.8]) { const q = m.at(f, x + d, 0, 3.2); m.post(q[0], q[2], m.h(-1), m.h(3.6), 0.07, '#8ea09c', 6); } }
  for (const i of [7, 8, 12, 14, 17, 18, 19]) if (w[i] && w[i].len > 5) strips(m, w[i], 1.4, 2, 4, { band: STEEL, sill: 1, w: 1.5, from: 1, to: w[i].len - 1 });
  { const u = 69.4, v = -2.7; m.box('stone', [u - 0.85, v - 0.45, u + 0.85, v + 0.45], m.h(5.8), m.h(13.4), '#a3a9a9'); const f = House.face([u - 0.85, v - 0.45], [u + 0.85, v - 0.45]), g = House.face([u + 0.85, v + 0.45], [u - 0.85, v + 0.45]); for (const s of [f, g]) { for (let y = 6; y < 10.8; y += 0.42) m.slab('stone', s, -0.1, 1.8, m.h(y), m.h(y + 0.1), 0, 0.14, '#7d8584', 1, false); m.shape('stone', s, Array.from({ length: 16 }, (_, i): [number, number] => [0.85 + 0.72 * Math.cos((i / 8) * Math.PI), m.h(12.1) + 0.72 * Math.sin((i / 8) * Math.PI)]), 0.05, '#f2f2ee'); m.panel('stone', s, 0.82, 0.89, m.h(12.1), m.h(12.65), 0.07, '#202323', 1, PLAIN); m.panel('stone', s, 0.85, 1.25, m.h(12.06), m.h(12.13), 0.07, '#202323', 1, PLAIN); } m.sign(f, 0.85, 13, 0.3, 'NRK', '#2b5f9e', { middle: true }); m.post(u, v, m.h(13.3), m.h(17.5), 0.04, '#c9cccb', 5); }
  return m;
}

/** Døvekirken: two storeys of red brick with rows of windows, and the room for the services a little higher in the middle of it. */
export function deaf(site: Site): House {
  const m = new House(site), C: Coat = { wall: '#e3a591', layer: 'brick', edge: '#5d6462', roof: '#6d706e', over: 0.05 }, FRAME = '#4c3b34', p: Plan = [[-13.7, -10.8], [4.2, -10.8], [16.8, 1.7], [8.1, 9.1], [-2.3, 9.3], [-13.6, 9.5]]; m.deep = 3;
  const w = m.flatted(p, 7.1, C); m.pitched([-13.6, -5.4, 3.9, 5], 8.2, 9.9, 'u', { ...C, metal: true, over: 0.1 }, 6.9); m.flatted(box(-16.8, -4, -13.4, 3), 11.4, C); const porch = m.flatted(box(-6.8, 9.2, -2.3, 10.8), 3.2, C);
  for (const [f, n, a, b] of [[w[0], 7, 0.6, 17.4], [w[1], 7, 0.7, 17], [w[2], 4, 0.8, 10.6], [w[3], 4, 0.6, 9.8], [w[4], 3, 4.8, 11]] as const) for (const [y, z] of [[1, 2.5], [4.4, 5.9]]) m.lights(f, a, b, n, 1.75, y, z, PANE.wide, FRAME);
  { const f = w[1]; m.panel('stone', f, 0.9, 5.2, m.h(-0.6), m.h(2.7), 0.09, '#5a3b2a', 1, PLAIN); m.lights(f, 1, 5.1, 3, 1.1, -0.4, 2.5, PANE.curtain, '#7b5236', 0.12); m.slab('stone', f, 0.5, 5.6, m.h(2.8), m.h(3), 0, 1.2, '#8b8d88'); m.sign(f, 3, 3.3, 0.36, 'DØVEKIRKEN', '#ddd8cc', { middle: true }); } m.lights(porch[2], 0.4, 4.1, 2, 1.2, 0, 2.5, PANE.curtain, FRAME); return m;
}

/** The bells of Døvekirken: four legs of concrete that lean together, with a wedge of brick between them. */
export function bells(site: Site): House {
  const m = new House(site), GREY = '#b9b6ae', at = (y: number): number => 1.42 - 0.62 * Math.max(0, Math.min(1, y / 10)); m.deep = 3;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.box('stone', [a * 1.42 - 0.24, b * 1.42 - 0.24, a * 1.42 + 0.24, b * 1.42 + 0.24], m.h(-3), m.h(0.15), GREY);
  const slant = (su: number, sv: number, y0: number, y1: number, r: number): void => m.tube([{ p: [su * at(y0), m.h(y0), sv * at(y0)], r }, { p: [su * at(y1), m.h(y1), sv * at(y1)], r }], GREY, 4);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) slant(a, b, -0.8, 10, 0.2); for (const y of [2.6, 6.6, 7.6, 9.9]) { const q = at(y) + 0.1; for (const f of [...m.shell(box(-q, -q, q, q), y + 0.22, { wall: GREY }, y)]) void f; m.cap(box(-q, -q, q, q), m.h(y + 0.22), GREY); }
  { const a = at(2.8) * 0.8, b = at(6.6) * 0.62; m.loft(box(-a, -a, a, a), m.h(2.8), box(-b, -b, b, b), m.h(6.6), '#8f4a3a'); }
  m.prism(box(-1.4, -1.4, 1.4, 1.4), m.h(-1), m.h(7));
  m.lathe('stone', [0, 0], [[0.5, m.h(8.2)], [0.42, m.h(8.5)], [0.3, m.h(9)], [0, m.h(9.1)]], '#8a7440', 10); m.spire(box(-1.05, -1.05, 1.05, 1.05), m.h(10.1), m.h(11.2), '#6c6a66', [0, 0]); return m;
}

/** Villa Stenersen: a white frame with a blue wall behind a balcony at the top, a storey of glass bricks under it, and glass behind round columns at the ground. */
export function stenersen(site: Site): House {
  const m = new House(site), W = '#f1f0ea', C: Coat = { wall: W, edge: '#d9d8d2', roof: '#6f7170' }, BLUE = '#6f86cc', FRAME = '#f6f5f0'; m.deep = 5;
  const w = m.flatted(box(-10.1, -1.5, 8.6, 6), 10.6, C), stair = m.flatted(box(0.9, 5.8, 4.9, 9.5), 10.7, C), f = w[0], L = f.len;
  // Out from the wall: the storey of glass bricks, the slab under the balcony, the roof, and the wings at both ends.
  const g = m.shell(box(-10.1, -3.1, 8.6, -1.4), 7.2, C, 3.9); m.cap(box(-10.1, -3.1, 8.6, -1.4), m.h(7.2), '#c9c8c2'); m.slab('stone', g[0], 0, L, m.h(3.75), m.h(4.1), -1.6, 0.05, W); m.slab('stone', g[0], 0, L, m.h(10), m.h(10.66), -1.6, 0.05, W); for (const x of [0, L - 0.3]) m.slab('stone', g[0], x, x + 0.3, m.h(3.9), m.h(10.2), -1.6, 0.05, W);
  m.panel('stone', f, 0.3, L - 0.3, m.h(7.2), m.h(10), 0.03, BLUE, 1, PLAIN); m.lights(f, 0.6, L - 0.6, 5, 1.7, 7.9, 9.3, PANE.wide, FRAME, 0.05); for (let i = 1; i < 5; i++) { const q = m.at(g[0], (i / 5) * L, 0, -0.3); m.post(q[0], q[2], m.h(7.2), m.h(10), 0.11, W, 8); } m.slab('stone', g[0], 0.3, L - 0.3, m.h(8), m.h(8.05), -0.08, -0.03, W, 1, false); for (let x = 0.4; x < L - 0.3; x += 0.3) m.slab('stone', g[0], x, x + 0.03, m.h(7.2), m.h(8), -0.07, -0.04, W, 1, false);
  m.panel('stone', g[0], 4.2, L - 0.35, m.h(4.25), m.h(6.85), 0.06, '#a9b0a8', 1, PLAIN); for (let x = 4.2; x < L - 0.3; x += 0.28) m.panel('stone', g[0], x, x + 0.05, m.h(4.25), m.h(6.85), 0.075, '#dcdcd4', 1, PLAIN); for (let y = 4.25; y < 6.9; y += 0.28) m.panel('stone', g[0], 4.2, L - 0.35, m.h(y), m.h(y + 0.05), 0.08, '#dcdcd4', 1, PLAIN); m.lights(g[0], 5.2, L - 0.8, 4, 1.5, 5.1, 6.2, PANE.wide, FRAME, 0.09); m.lights(g[0], 0.4, 4, 2, 1.7, 4.3, 6.8, PANE.curtain, FRAME, 0.06); m.slab('stone', g[0], 0.3, L - 0.3, m.h(6.92), m.h(7.12), 0.03, 0.2, '#c9542c');
  m.lights(f, 0.4, L - 0.4, 9, 1.9, 0.6, 3.5, PANE.curtain, FRAME, 0.04); for (const x of [0.3, 4.6, 9.2, 13.8, L - 0.3]) { const q = m.at(g[0], x, 0, -0.25); m.post(q[0], q[2], m.h(-2), m.h(3.9), 0.16, W, 10); }
  // The garage in front, and the terrace on legs at the west end with its stair.
  m.flatted([[-2.1, -7.4], [-0.3, -9.6], [2.4, -6.6], [1.2, -4.4], [1.2, -1.6], [-0.4, -1.6], [-0.4, -3.8]], 1.3, C); { const s = m.shell(box(-13.6, -4.4, -9.4, 0.4), 4.15, C, 3.8); m.cap(box(-13.6, -4.4, -9.4, 0.4), m.h(4.15), '#c9c8c2'); m.cap(box(-13.6, -4.4, -9.4, 0.4), m.h(3.8), W); for (const q of s) for (const y of [4.5, 4.95]) m.slab('stone', q, 0, q.len, m.h(y), m.h(y + 0.04), -0.05, 0, W, 1, false); for (const [u, v] of [[-13.4, -4.2], [-9.6, -4.2], [-13.4, 0.2]]) m.box('stone', [u - 0.2, v - 0.2, u + 0.2, v + 0.2], m.h(-1), m.h(3.85), W); }
  m.flatted([[8.5, 0.1], [10.2, 1.9], [8.5, 3.2]], 3.2, C, 2.95); m.post(9.7, 1.9, m.h(-1), m.h(3), 0.07, W, 6);
  m.lights(w[1], 1, 6.4, 2, 0.9, 8, 9.2, PANE.room, FRAME); m.lights(w[3], 1, 6.4, 2, 1.1, 8, 9.2, PANE.room, FRAME); for (const y of [4.6, 7.8]) { m.lights(w[2], 0.4, 3.4, 2, 1, y, y + 1.3, PANE.room, FRAME); m.lights(w[2], 8.2, 18.2, 6, 1, y, y + 1.3, PANE.room, FRAME); } m.panel('stone', stair[2], 0.7, 3.3, m.h(4), m.h(10.2), 0.04, '#a9b0a8', 1, PLAIN); for (let y = 4; y < 10.2; y += 0.3) m.panel('stone', stair[2], 0.7, 3.3, m.h(y), m.h(y + 0.05), 0.05, '#dcdcd4', 1, PLAIN); for (let x = 0.7; x < 3.3; x += 0.3) m.panel('stone', stair[2], x, x + 0.05, m.h(4), m.h(10.2), 0.055, '#dcdcd4', 1, PLAIN); return m;
}
