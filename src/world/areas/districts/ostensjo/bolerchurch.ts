/** Bøler church of dark long bricks round a yard, with its slim bell tower, and Bøler senter: flats of yellow brick over the shops. */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

const DARK = '#6f6a65', COPPER = '#6d4336', TILE = '#8f897e', WOOD = '#b06a35', FRAME = '#33302e';
const C: Coat = { wall: DARK, roof: TILE, metal: true, edge: COPPER, over: 0.25 };

/** Long thin bricks: lines of shadow along a wall. */
const courses = (m: House, f: Face, y0: number, y1: number): void => m.boards(f, y0, y1, DARK, { lying: true, step: 0.55, k: 0.84, wide: 0.1 });
/** Glass from x0 to x1 and y0 to y1 behind bars of dark metal. */
function glazed(m: House, f: Face, x0: number, x1: number, y0: number, y1: number, across: number, up: number, out = 0.05): void {
  m.panel('glass', f, x0, x1, m.h(y0), m.h(y1), out, '#ffffff', 0.95, PANE.dark); for (let i = 0; i <= across; i++) { const x = x0 + ((x1 - x0) * i) / across; m.slab('stone', f, x - 0.05, x + 0.05, m.h(y0), m.h(y1), 0, out + 0.07, FRAME, 1, false); }
  for (let i = 0; i <= up; i++) { const y = y0 + ((y1 - y0) * i) / up; m.slab('stone', f, x0, x1, m.h(y - 0.04), m.h(y + 0.04), 0, out + 0.06, FRAME, 1, false); }
}

export function church(site: Site): House {
  const m = new House(site); m.deep = 6;
  // The long low wing along the road, the hall of the church at the south end, and the hall of the parish across the yard.
  const road = m.flatted([[-43.5, -14.7], [46.5, -14.7], [46.5, -8], [-43.5, -8]], 7.2, { ...C, over: 0.05, roof: '#77736c' }), nave = m.lean([-46.5, -8, -12.5, 8], 13.2, 7.9, 'u', C), low = m.flatted([[-43.3, 8], [-9.9, 8], [-9.9, 14.7], [-43.3, 14.7]], 4.5, { ...C, over: 0.05, roof: '#77736c' });
  const hall = m.flatted(box(8.5, -8, 26.4, 7.9), 7.7, { ...C, over: 0.05, roof: '#77736c' }), lid = m.lean([13.6, -7.2, 26.2, 7.2], 10.2, 8, 'u', C, 7.6), east = m.flatted(box(32.5, -8.1, 40.4, 7.7), 7.7, { ...C, over: 0.05, roof: '#77736c' });
  for (const f of [road[0]!, road[1]!, road[3]!]) courses(m, f, 0.2, 7); for (const f of [low[1]!, low[2]!, low[3]!]) courses(m, f, -3.4, 4.2); for (const f of [hall[1]!, hall[2]!, east[1]!, east[2]!, east[3]!]) courses(m, f, 0.2, 7.3); courses(m, nave[2]!, 5, 7.6);
  { const f = road[0]!; // Slits high up in groups, a deep opening into the yard, doors of copper, and the name.
    for (const [x, w] of [[3, 0.9], [5, 2.4], [8, 0.9], [22.5, 0.9], [24.3, 0.9], [27.4, 3], [30.8, 0.9], [57, 1.4], [59.6, 1.4], [62.2, 0.9], [66.8, 1.6], [70, 1.6], [73.6, 0.9], [77.4, 1.6], [80.6, 1.6], [84, 0.9], [87, 1.6]] as const) glazed(m, f, x - w / 2, x + w / 2, 4, 6.7, w > 2 ? 2 : 1, 1);
    m.panel('stone', f, 14.4, 17.8, m.h(-1.4), m.h(5.4), 0.04, '#1f1e1d', 1, PLAIN); for (const x of [14.3, 17.7]) m.slab('stone', f, x, x + 0.16, m.h(-1.6), m.h(5.5), 0, 0.12, COPPER); m.slab('stone', f, 14.3, 17.9, m.h(5.4), m.h(5.6), 0, 0.12, COPPER);
    m.panel('stone', f, 18.4, 21.4, m.h(-1.2), m.h(1.4), 0.06, WOOD, 0.8, PLAIN); m.panel('stone', f, 52, 54.6, m.h(0.2), m.h(2.8), 0.06, WOOD, 0.8, PLAIN); glazed(m, f, 45, 49, 1, 2, 3, 1); glazed(m, f, 4, 9, -1.6, -0.6, 3, 1); m.sign(f, 46, 5, 0.7, 'BØLER KIRKE', '#9a8f7c', { middle: true }); }
  { const f = nave[1]!; glazed(m, f, 0.4, f.len - 0.4, 0, 7.6, 3, 7); m.slab('stone', f, 4.4, 9.6, m.h(0), m.h(3.3), 0, 0.7, '#b9b6af'); m.panel('stone', f, 4.9, 9.1, m.h(0), m.h(2.8), 0.73, WOOD, 1, PLAIN); m.sign(f, 7, 2.87, 0.26, 'KIRKESAL', '#4a4642', { middle: true, out: 0.74 }); }
  { const f = nave[3]!; courses(m, f, -3.4, 7.6); glazed(m, f, 0.5, f.len - 0.5, 8.6, 12.7, 8, 3); for (const [x, y, w] of [[2.4, 3.4, 1.4], [8, 2.6, 1.6], [12.6, 4.2, 1.4]] as const) glazed(m, f, x - w / 2, x + w / 2, y, y + 3, 1, 1); glazed(m, f, 5, 10, -1.8, -0.8, 3, 1); }
  // Glass under the slope along both sides of the nave, higher to the south.
  for (const [f, s] of [[nave[0]!, 1], [nave[2]!, -1]] as const) { const y = (u: number): number => 13.2 - ((u + 46.5) / 34) * 5.3 - 0.35, x = (u: number): number => (s > 0 ? u + 46.5 : f.len - u - 46.5), p: [number, number][] = [[x(-46), m.h(8.6)], [x(-19), m.h(8.6)], [x(-46), m.h(y(-46))]]; m.shape('stone', f, s > 0 ? p : [p[1]!, p[0]!, p[2]!], 0.05, '#4b5a63'); for (let u = -46; u < -20; u += 3.2) m.slab('stone', f, x(u) - 0.05, x(u) + 0.05, m.h(8.6), m.h(y(u)), 0, 0.12, FRAME, 1, false); m.slab('stone', f, Math.min(x(-46), x(-19)), Math.max(x(-46), x(-19)), m.h(8.5), m.h(8.7), 0, 0.13, FRAME, 1, false); }
  { const f = hall[3]!; glazed(m, f, 0.4, f.len - 0.4, 0.1, 3, 9, 1); m.panel('stone', f, 0, f.len, m.h(3.1), m.h(7.4), 0.04, WOOD, 1, PLAIN); m.boards(f, 3.1, 7.4, WOOD, { lying: true, step: 0.3, k: 0.82 }); m.panel('stone', f, 6.6, 9.2, m.h(0), m.h(2.9), 0.14, '#c8924e', 1, PLAIN); glazed(m, f, 2.4, f.len - 2, 4.7, 5.6, 7, 1, 0.09); m.slab('stone', f, 0, f.len, m.h(3), m.h(3.16), 0, 0.5, COPPER); }
  { const f = lid[3]!; glazed(m, f, 0.4, f.len - 0.4, 7.8, 9.9, 8, 1); } for (const [f, x, w] of [[hall[2]!, 4, 3], [hall[2]!, 11, 3], [east[2]!, 4, 3], [east[1]!, 5, 2], [east[1]!, 11, 2], [road[1]!, 3.3, 2]] as const) glazed(m, f, x - w / 2, x + w / 2, 4, 6.4, 2, 1);
  for (let i = 0; i < 5; i++) glazed(m, low[2]!, 3 + i * 6.4, 5.4 + i * 6.4, 0.4, 2.8, 2, 1);
  // The bell tower: open on two sides at the top behind a grille, with a small cross.
  const T = m.flatted(box(-10.2, 8.5, -6.9, 11.1), 21.4, { ...C, over: 0.02 }); for (const f of T) courses(m, f, 0.2, 21); for (const i of [0, 1]) { const f = T[i]!; m.panel('stone', f, f.len - 1.5, f.len, m.h(14), m.h(20.8), 0.05, '#3a2a24', 1, PLAIN); for (let y = 14.3; y < 20.7; y += 0.45) m.slab('stone', f, f.len - 1.5, f.len, m.h(y), m.h(y + 0.12), 0, 0.14, COPPER, 1, false); }
  m.box('stone', [-8.6, 9.75, -8.52, 9.83], m.h(21.4), m.h(23.4), '#4b4b4b'); m.box('stone', [-8.9, 9.75, -8.22, 9.83], m.h(22.6), m.h(22.7), '#4b4b4b'); for (const [u, v] of [[-20, -11.5], [4, -11], [30, -11.6]] as const) m.box('stone', [u - 1, v - 0.7, u + 1, v + 0.7], m.h(7), m.h(7.9), '#6d6a66'); return m;
}

export function senter(site: Site): House {
  const m = new House(site), Y: Coat = { wall: '#d6b27c', layer: 'yellow', roof: '#707271', edge: '#8f9294', over: 0.05, foot: '#5f6163' }, S: Coat = { ...Y, wall: '#b9bcbd', layer: undefined, foot: undefined }, WHITE = '#d9dbdb'; m.deep = 5;
  const mall = m.flatted([[-22, -37.6], [33.7, -37.9], [33.6, 10.2], [32, 17.6], [-22, 17.6]], 7, S), west = m.flatted([[-36.3, -32.2], [-21.8, -32.2], [-21.8, 28], [-36.2, 28.1]], 13.9, Y);
  // Flats in steps: lower to the west, with a white top set back over the whole.
  const a = m.flatted([[-29.1, 17.5], [-11.8, 17.5], [-11.8, 36.2], [-29.1, 36.2]], 23, Y), b = m.flatted([[-11.8, 19.5], [8.8, 19.5], [8.8, 36.4], [-11.8, 36.4]], 27.8, Y), c = m.flatted([[8.8, 18.6], [35.4, 18.6], [35.4, 29.1], [36.2, 36.7], [8.8, 36.7]], 31, Y); m.flatted(box(-7.5, 25.6, 34.6, 33.4), 33.2, { ...S, wall: WHITE }, 27.6); m.flatted(box(8, 26, 15, 33), 36, { ...S, wall: WHITE }, 33.4);
  const rows = (f: Face, y0: number, y1: number, step: number, w = 1.3, x0 = 0.8, x1 = f.len - 0.8): void => { for (let y = y0; y + 2 < y1; y += 2.9) m.lights(f, x0, x1, Math.max(1, Math.round((x1 - x0) / step)), w, y + 0.9, y + 2.3, PANE.wide, '#e4e4e0'); };
  // Bays of white panels up the long side, with balconies between.
  const bays = (f: Face, y0: number, y1: number, at: readonly number[]): void => { for (const x of at) { m.slab('stone', f, x - 1.9, x + 1.9, m.h(y0), m.h(y1), 0, 0.9, WHITE); for (let y = y0 + 0.4; y + 2 < y1; y += 2.9) m.panel('glass', f, x - 1.7, x + 1.7, m.h(y + 0.5), m.h(y + 2.1), 0.94, '#ffffff', 0.95, PANE.wide); for (let y = y0; y + 2 < y1; y += 2.9) { m.slab('stone', f, x + 2.2, x + 5.6, m.h(y), m.h(y + 0.18), 0, 1.5, '#c3c5c4'); m.slab('stone', f, x + 2.2, x + 5.6, m.h(y + 0.2), m.h(y + 1.05), 1.42, 1.48, '#a9b6ba'); m.panel('glass', f, x + 2.8, x + 5, m.h(y + 0.2), m.h(y + 2.2), 0.05, '#ffffff', 0.9, PANE.dark); } } };
  bays(a[2]!, 4.6, 22.4, [3, 10.4]); bays(b[2]!, 4.6, 27.2, [3, 10.4]); bays(c[3]!, 4.6, 30.4, [3, 10.4, 17.8]); rows(c[1]!, 1.8, 30.6, 3); rows(c[2]!, 1.8, 30.6, 3.4); rows(a[0]!, 14, 22.6, 3.4); rows(b[0]!, 7.4, 27.4, 4); rows(c[0]!, 7.4, 30.6, 4); rows(a[3]!, 14, 22.6, 4); rows(west[3]!, 1.6, 13.4, 4.2); rows(west[1]!, 7.4, 13.4, 4.2); rows(west[0]!, 1.6, 13.4, 3.4);
  { const f = mall[1]!; m.panel('glass', f, 6, 40, m.h(0), m.h(2.8), 0.05, '#ffffff', 0.95, PANE.dark); for (let x = 6; x <= 40; x += 3.4) m.slab('stone', f, x - 0.08, x + 0.08, m.h(0), m.h(2.8), 0, 0.14, '#5a5d5f', 1, false); m.slab('stone', f, 4, 42, m.h(3), m.h(3.25), 0, 2, '#7d8284'); m.sign(f, 24, 4, 1.5, 'BØLER SENTER', '#b3262b', { middle: true, bold: 0.6 }); }
  { const f = mall[0]!; for (let x = 4; x < f.len - 4; x += 8) m.panel('glass', f, x, x + 5, m.h(0.3), m.h(2.6), 0.05, '#ffffff', 0.9, PANE.dark); m.sign(f, 28, 4.2, 1.2, 'BØLER SENTER', '#b3262b', { middle: true, bold: 0.6 }); }
  for (const f of [a[2]!, b[2]!, c[3]!]) { m.panel('glass', f, 0.6, f.len - 0.6, m.h(0.2), m.h(3), 0.05, '#ffffff', 0.9, PANE.dark); m.slab('stone', f, 0, f.len, m.h(3.1), m.h(3.9), 0, 0.12, '#a3392f'); } for (const [u, v] of [[-10, -25], [6, -27], [20, -26], [2, -6], [18, 2]] as const) m.box('stone', [u - 2.5, v - 1.6, u + 2.5, v + 1.6], m.h(6.9), m.h(9), '#8e9294'); const lid: Plan = box(-19, -30, 30, -24); m.cap(lid, m.h(7.1), '#7a7d7c'); return m;
}
