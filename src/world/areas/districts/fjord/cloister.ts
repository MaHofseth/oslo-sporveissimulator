/** The ruins of the Cistercians' cloister on Hovedøya (founded 1147), laid wall by wall from the laser's heights, and the seamen's church on Bygdøy, which was a church until 2014. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

/** Walls from corner to corner, u0, v0, u1, v1, and how high they stand over the floor of the tower. */
const WALLS: readonly (readonly [number, number, number, number, number])[] = [
  // The church: its two long walls, what is left of the west end, the piers, and the choir.
  [-1.9, 2.6, 0.5, 11, 2.3], [-1.9, 11, 0.5, 26, 3], [-4.4, 13.5, -1.9, 19, 2.5], [-10, 26, 2.8, 32, 5.2], [-9.2, 32, -6.6, 39, 1.9], [-6.6, 36, 1.4, 38.3, 2],
  [9, 22, 11, 30, 3], [8.6, 18.5, 12.5, 22, 4.8], [10.4, 2.5, 12.6, 18.5, 3], [9.6, -2, 12.3, 2.5, 4], [10.3, -6, 12.4, -2, 2.4], [8.9, -10.2, 12, -7, 3], [10.3, -13.4, 12.2, -10.2, 1.5],
  [4.3, 9.6, 6.9, 12.1, 1.2], [4.3, 4.3, 6.9, 6.7, 1.3], [2.8, -0.9, 9.4, 0.9, 2], [0.3, -10.4, 2.7, -3.6, 2.8], [5, -6.4, 6.6, -2, 2.6], [4.4, -10.2, 7.4, -7, 2.4],
  // The walk round the garden.
  [14.8, -2.2, 16.6, 18.1, 0.4], [28.5, -2.2, 30.3, 10.8, 0.3], [28.5, 13, 30.3, 18.1, 0.3], [16.6, 16.4, 28.5, 18.1, 0.4], [16.6, -2.2, 28.5, -0.2, 0.4],
  // The ranges of rooms round it.
  [17.8, 32.5, 19.4, 36.5, 1.9], [32.6, 9.8, 34.4, 19, 0.7], [32.6, -5.5, 34.4, 8, 0.6], [34.4, -0.9, 43.5, 0.5, 0.3], [35.4, -5.4, 46, -3.6, 0.4], [34.4, 10, 47.4, 11.3, 0.2], [34.4, 5.6, 36, 7.4, 0.5], [45, 5.6, 49, 7.7, 0.6], [46, -7.8, 47.9, 5.6, 0.5], [47.6, 7.7, 49.2, 14.4, 0.4], [44.6, 15.2, 47.4, 21, 1.4],
  [13, -6.2, 16.4, -4.6, 1.1], [19.5, -6.2, 26.4, -4.5, 1.1], [29, -6, 32.6, -4.3, 0.9], [25, -13.4, 26.9, -10, 0.7], [29.2, -13.4, 30.6, -10, 0.5], [12.3, -15, 17, -13.4, 0.7], [23, -14.2, 28.4, -13.4, 0.5], [30.6, -14.5, 40.6, -12.8, 0.4], [40.6, -13.4, 42.9, -8, 0.4],
  [36.4, 29.7, 51, 31.2, 1.6], [37.3, 22.5, 38.9, 29.7, 1], [32.6, 20.6, 39.4, 22.5, 1], [42.5, 20.8, 44.6, 22, 1],
];

export function hovedoya(site: Site): House {
  const m = new House(site, false), ROCK = '#aaa398', MOSS = '#86905f', T: Coat = { wall: ROCK, layer: 'yellow' }; m.deep = 5;
  // Pieces a pace or two long, each broken off at a height of its own, with grass on top.
  let n = 0; const wall = (u0: number, v0: number, u1: number, v1: number, h: number): void => {
    const along = u1 - u0 > v1 - v0, L = along ? u1 - u0 : v1 - v0, k = Math.max(1, Math.round(L / 1.9)); for (let i = 0; i < k; i++) { const a = (i * L) / k, b = ((i + 1) * L) / k, s = Math.sin(++n * 12.9898) * 43758.5453, y = h + (s - Math.floor(s) - 0.6) * Math.min(0.9, 0.3 + h * 0.16), p = along ? box(u0 + a, v0, u0 + b, v1) : box(u0, v0 + a, u1, v0 + b); m.shell(p, y, T); m.cap(p, m.h(y), n % 4 ? MOSS : '#9d9a8c'); m.prism(p, m.h(-3), m.h(y)); }
  }; for (const w of WALLS) wall(...w);
  // Earth that lies as high as the walls round it, by the garden.
  { const p = box(18, 20.4, 32.2, 32.5); m.shell(p, 1.2, T); m.cap(p, m.h(1.2), '#7f9550'); m.prism(p, m.h(-3), m.h(1.2)); }
  // The tower, under a point of tarred boards.
  const t = m.shell(box(-2.7, -2.3, 2.6, 2.3), 5.7, T); m.block([-2.7, -2.3, 2.6, 2.3], m.h(-3), m.h(5.7)); m.spire(box(-3, -2.6, 2.9, 2.6), m.h(5.6), m.h(8.3), '#5d5146'); for (const f of t) { m.slab('stone', f, -0.3, f.len + 0.3, m.h(5.5), m.h(5.7), -0.1, 0.3, '#4a4038'); m.blind('stone', f, f.len / 2, 0.45, m.h(3.6), m.h(4.8), PANE.slit, ROCK, 0.05); } { const f = t[1], x = f.len / 2; m.blind('stone', f, x, 1.5, m.h(-0.6), m.h(2.4), PANE.dark, ROCK, 0.06); m.archivolt('yellow', f, x, m.h(1.65), 1.1, 0.35, 0.12, ROCK); }
  return m;
}

export function sjomann(site: Site): House {
  const m = new House(site), W = '#ebe7da', TILE = '#b4583a', TAR = '#33271f', RED = '#a8322b', WHITE = '#f2efe6', ROCK = '#8e7f6c', C: Coat = { wall: W, roof: TILE, edge: '#5b4a3c', over: 0.45 }, B: Coat = { ...C, wall: TAR }; m.deep = 5;
  const a = m.pitched([-0.3, -7.5, 13.4, 7.6], 4.2, 11.7, 'u', C), k = m.shell(box(-6.2, -0.1, 0, 5.4), 4.4, C); m.pitched([-6.2, -0.1, 0, 5.4], 7, 9.3, 'u', B, 4.4); const t = m.shell(box(-11, -0.2, -6, 5.4), 4.4, C), T = m.hipped([-11, -0.2, -6, 5.4], 9.6, 11.6, { ...B, over: 0.55 }, 4.4); m.flatted(box(-10.7, -7.2, -0.2, 0), 5, { ...C, edge: '#8a877e', roof: '#8d8a80' }); m.flatted(box(-14.6, -7.6, -10.6, -1.9), 4.4, { ...C, edge: '#8a877e', roof: '#8d8a80' }); m.flatted(box(13.3, 4.6, 14.7, 7), 3, C);
  // Rubble along the foot, plaster over it, tarred boards over that.
  for (const f of [a[1], a[2], k[2], t[2], t[3]]) m.panel('yellow', f, 0, f.len, m.h(-5), m.h(0.6), 0.07, ROCK); for (const f of [...T]) m.boards(f, 4.5, 9.3, TAR, { step: 0.34, k: 0.6 });
  const f = a[2]; // the front, looked at from the street: from the left, u 13.4, to the right
  for (const x of [2.2, 5, 7.4]) m.lights(f, x - 0.55, x + 0.55, 1, 1.1, -1, 0.3, PANE.nine, WHITE, 0.1); m.lights(f, 1.7, 5.9, 4, 0.95, 1.6, 3.2, PANE.nine, WHITE); for (const x of [2.7, 3.75, 4.8]) m.panel('stone', f, x - 0.1, x + 0.1, m.h(1.6), m.h(3.2), 0.06, RED, 1, PLAIN); m.lights(f, 10.6, 12, 1, 1.3, 1.7, 3.3, PANE.nine, WHITE);
  { const x = 11.3; m.slab('stone', f, x - 1.6, x + 1.6, m.h(-5), m.h(-1.5), 0, 1.4, '#9b958a'); m.blind('stone', f, x, 1.5, m.h(-1.5), m.h(0.9), PANE.oak, '#b06a33', 0.1); m.archivolt('stone', f, x, m.h(0.2), 0.95, 0.3, 0.3, W); }
  // Dormers with round tops, painted red.
  for (const x of [2.2, 5, 8, 11.4]) { m.crate('stone', f, x - 0.8, x + 0.8, m.h(5), m.h(6.8), -3.2, -1.1, RED); m.lights(f, x - 0.6, x + 0.6, 1, 1.15, 5.4, 6.7, PANE.nine, WHITE, -1.04); const n = 6; for (let i = 0; i < n; i++) { const p = (j: number, o: number): readonly [number, number, number] => { const q = Math.PI * (1 - j / n); return m.at(f, x + Math.cos(q) * 0.95, m.h(6.75 + Math.sin(q) * 0.75), o); }; m.slope(p(i + 1, -0.9), p(i, -0.9), p(i, -3.6), p(i + 1, -3.6), RED); } m.shape('stone', f, [...Array(7)].map((_, i): [number, number] => [x - Math.cos((i / 6) * Math.PI) * 0.9, m.h(6.75 + Math.sin((i / 6) * Math.PI) * 0.7)]).reverse(), -1.08, RED); }
  for (const [g, n] of [[a[1], 4], [a[0], 6]] as const) for (const y of [-0.2, 2]) if (g === a[1] || y > 0) m.lights(g, 1.5, g.len - 1.5, n, 1.15, y + 0.4, y + 1.8, PANE.nine, WHITE, 0.1); m.lights(a[1], 5, 10, 3, 1.1, 6, 7.4, PANE.nine, WHITE); m.lights(a[1], 6.8, 8.3, 1, 1.1, 8.8, 9.9, PANE.nine, WHITE);
  { const g = k[2]; m.lights(g, 1, 5, 3, 1.1, -1, 0.2, PANE.nine, WHITE, 0.1); m.lights(g, 1.6, 4, 2, 1.1, 5, 6.2, PANE.nine, WHITE, 0.06); } { const g = t[2]; m.blind('stone', g, 2.5, 1.7, m.h(-2.6), m.h(0.1), PANE.dark, ROCK, 0.1); m.archivolt('yellow', g, 2.5, m.h(-0.75), 1.15, 0.35, 0.14, '#7d6a5c'); m.lights(g, 1.6, 3.4, 2, 0.8, 2, 3.2, PANE.nine, WHITE); m.lights(g, 1.2, 3.8, 3, 0.75, 5, 6.2, PANE.nine, WHITE, 0.06); m.lights(t[3], 1.6, 4, 2, 0.9, 5, 6.2, PANE.nine, WHITE, 0.06); }
  for (const [u, v, y] of [[5.4, 1.6, 13], [0.7, 2.6, 12.6]] as const) m.box('brick', [u - 0.5, v - 0.4, u + 0.5, v + 0.4], m.h(8.6), m.h(y), '#cf8f78'); return m;
}
