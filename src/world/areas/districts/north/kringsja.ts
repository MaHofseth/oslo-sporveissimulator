/** The two schools at Kringsjå, side by side and much alike: orange brick, windows in blue frames, blue boards here and there, and long roofs of sheet metal. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

type Pt = [number, number];
const BLUE = '#3f6fa8', BOARDS = '#8fa9c0', SHEET = '#8d979c', BRICK: Coat = { wall: '#ffd394', layer: 'brick', roof: SHEET, edge: '#7f8a90', over: 0.25 };
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

class School extends House {
  /** Rows of windows in blue frames, with a sill of `foot` metres, one row for each floor of `floor`. */
  panes(f: Face, rows: number, y0 = 0, floor = 3.4, a = 0.8, b = f.len - 0.8): void { const n = Math.floor((b - a) / 3.3); if (n > 0) for (let i = 0; i < rows; i++) this.lights(f, a, b, n, 2.3, y0 + 0.9 + i * floor, y0 + 2.5 + i * floor, PANE.two, BLUE); }
  /** A body with four corners or more under one tilted roof; `ys`: how high its walls are at the corners. */
  slant(p: Pt[], ys: number[], rows: number, blind: readonly number[] = []): Face[] {
    const w = this.sided(p, ys, BRICK), n = p.length; this.tilt(p.map(([u, v], i): [number, number, number] => [u, v, ys[i] + 0.14]), SHEET, n < 5 ? Math.round(Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) / 1.2) : 0);
    w.forEach((f, i) => { this.rake('stone', f, [0, this.h(ys[i] + 0.16)], [f.len, this.h(ys[(i + 1) % n] + 0.16)], 0.3, -0.15, 0.35, '#7f8a90'); if (!blind.includes(i)) this.panes(f, rows); }); return w;
  }
  /** A low wing. */
  low(p: Pt[], y: number, blind: readonly number[] = []): void { this.flatted(p, y, BRICK).forEach((f, i) => { if (!blind.includes(i)) this.panes(f, 1); }); }
}

/** Kringsjå skole: one long bent house of two floors, higher towards the south, with low wings on that side and a hall in the east. */
export function kringsjaSkole(site: Site): House {
  const m = new School(site);
  // The long house, from the north-west round to the hall, and the arm to the south.
  m.slant([[-39.8, 30.6], [-22.7, 5.4], [-15.1, 10.6], [-32.2, 35.8]], [8.8, 8.8, 7, 7], 2, [1]);
  m.slant([[-22.7, 5.4], [-7, -5], [-2.8, 4.6], [-15.1, 10.6]], [8.8, 8.8, 7, 7], 2, [1, 3]);
  m.slant([[-7, -5], [28.4, -2.8], [26.9, 6.8], [-2.8, 4.6]], [8.9, 8.9, 7, 7], 2, [1, 3]);
  m.slant([[18.2, -29.5], [26.1, -28.8], [27.8, -3], [17, -3.6]], [9, 7.7, 7.7, 9], 2, [2]);
  m.slant([[38.8, 14.5], [47, 10.7], [59.5, 36.9], [51.3, 40.7]], [7.2, 9, 9, 7.2], 2, [0]);
  // The hall, whose roof climbs to the south-east; the name is on its blind wall.
  const hall: Pt[] = [[28.4, -5.2], [42.8, -4.2], [45.2, 8], [47, 10.7], [38.8, 14.5], [32.4, 17.5], [26.4, 13.6], [26.9, 6.8]], w = m.slant(hall, hall.map(([u, v]) => Math.min(11.2, 8 + 0.18 * (u - 24) - 0.2 * (v - 2))), 0); m.panes(w[1], 1, 5);
  for (const f of [w[5], w[0]]) { m.sign(f, f.len / 2, 5.9, 0.75, 'KRINGSJÅ', '#f2f1ec', { middle: true }); m.sign(f, f.len / 2, 4.9, 0.75, 'SKOLE', '#f2f1ec', { middle: true }); }
  // The low wings.
  m.low([[-58.8, 18.3], [-47.5, 1.6], [-36.1, 7.5], [-41.3, 14.9], [-35.8, 18.5], [-33, 20.6], [-39.8, 30.6]], 4.9, [4, 5]);
  m.low([[-37.1, -13.7], [-29.3, -17.2], [-26.3, -20.6], [-22.3, -12.3], [-16.4, -15.2], [-20.3, -23.6], [-16.7, -25.1], [-8.3, -27.6], [1.4, -7.8], [1.2, -4.6], [-7, -5], [-22.7, 5.4], [-27.4, 6.2]], 4.9, [8, 9, 10, 11]);
  m.low([[5.8, -14.4], [7.3, -34.3], [16, -35.1], [20, -34.8], [19.6, -29.4], [18.2, -29.5], [17.4, -13.5]], 4.9, [4, 5]);
  m.low([[26.1, -28.8], [26.5, -34.4], [39, -31.9], [39.5, -23.7], [37.6, -12.1], [27.2, -12.8]], 4.9, [5]);
  m.slant([[42.8, -3], [51.3, -5.3], [61.4, 15.4], [54.1, 18.9], [47, 10.7]], [5, 3.8, 3.8, 5, 5.2], 1, [3, 4]);
  // Glass and a porch at the way in from the yard, and one at the east end.
  m.flatted([[1.4, -7.8], [13.6, -6.8], [13.5, -4], [1.2, -4.8]], 3.6, { wall: BOARDS, roof: SHEET, edge: BLUE }).slice(0, 1).forEach((f) => m.lights(f, 0.4, f.len - 0.4, 4, 2.2, 0.2, 2.8, PANE.two, BLUE));
  m.pitched([57.6, 27.2, 61.4, 32.4], 2.8, 4.2, 'u', { wall: BOARDS, roof: SHEET, metal: true, edge: BLUE, over: 0.4 }); m.box('stone', [-19, -3, -17.6, -1.6], m.h(8), m.h(9.8), '#8b9194');
  return m;
}

/** Nordberg skole: three floors bent twice round a yard. The roof climbs from the eaves to a ridge near the outer side, and falls in two steps to a single floor by the yard. */
export function nordbergSkole(site: Site): House {
  const m = new School(site), Y = [11.2, 13.4, 9.4, 6.8], O: Pt[] = [[-37.4, -8.5], [-20.9, 25], [11.5, 25], [37.2, 6]], I: Pt[] = [[-17.8, -25], [-4.8, -2.5], [3.6, -2.5], [26.9, -16.2]], part = [[0.22, 0.48], [0.4, 0.62], [0.42, 0.62], [0.4, 0.58]];
  const line = O.map((o, i): Pt[] => [o, mix(o, I[i], part[i][0]), mix(o, I[i], part[i][1]), I[i]]), p: Pt[] = [...line[0], I[1], I[2], ...[...line[3]].reverse(), O[2], O[1]], ys = [...Y, Y[3], Y[3], ...[...Y].reverse(), Y[0], Y[0]], w = m.sided(p, ys, BRICK);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { const q: [number, number, number][] = [[...line[i][k], Y[k] + 0.14], [...line[i][k + 1], Y[k + 1] + 0.14], [...line[i + 1][k + 1], Y[k + 1] + 0.14], [...line[i + 1][k], Y[k] + 0.14]]; m.tilt([q[1], q[2], q[3], q[0]], SHEET, k === 1 ? 0 : 24); }
  w.forEach((f, i) => m.rake('stone', f, [0, m.h(ys[i] + 0.16)], [f.len, m.h(ys[(i + 1) % ys.length] + 0.16)], 0.32, -0.15, 0.4, '#7f8a90'));
  // Outer sides: windows on three floors under blue boards; in the west the two upper floors stand in boards altogether.
  for (const [i, f] of [w[9], w[10], w[11]].entries()) {
    if (i === 2) { m.slab('stone', f, 0.2, f.len - 0.2, m.h(3.5), m.h(10.9), 0, 0.5, BOARDS); m.boards(f, 3.5, 10.9, BOARDS, { step: 0.6 }); }
    const n = Math.floor((f.len - 1.6) / 3.5), x = (f.len - 1.6) / n; for (let k = 0; k < 3; k++) for (let j = 0; j < n; j++) { const a = 0.8 + j * x + 0.5, y = 0.9 + k * 3.5, out = i === 2 && k ? 0.54 : 0.04; m.lights(f, a, a + x - 1, 1, x - 1.2, y, y + 1.75, PANE.two, BLUE, out); if (k === 2 && i < 2) m.panel('stone', f, a + 0.1, a + x - 1.1, m.h(y + 1.95), m.h(10.9), 0.04, BOARDS); }
  }
  for (const f of [w[3], w[4], w[5]]) { m.panes(f, 1, 0.1); m.panel('stone', f, 0.2, f.len - 0.2, m.h(3.3), m.h(6.4), 0.04, BOARDS); m.lights(f, 0.8, f.len - 0.8, Math.floor((f.len - 1.6) / 3.3), 2.3, 3.9, 5.5, PANE.two, BLUE, 0.07); }
  for (const f of [w[0], w[1], w[7], w[8]]) m.panes(f, 2);
  m.sign(w[10], w[10].len / 2, 7.05, 0.7, 'NORDBERG SKOLE', '#f4f3ee', { middle: true });
  // The room for the machines on the ridge, stair towers at the ends, and the way in.
  m.flatted([[-21, 9.5], [-3, 9.5], [-3, 16], [-21, 16]], 15, { wall: '#6f8193', roof: SHEET, edge: '#5f6b74' }, 9); m.flatted([[-35.2, -13.3], [-31, -15.6], [-31.7, -16.9], [-24, -20.6], [-22, -16], [-33.6, -10.6]], 8.8, BRICK);
  for (const q of [[[20.4, 14], [26.6, 11], [28.4, 15.6], [21.6, 18.3]], [[29, 9], [34.5, 5], [37, 7.4], [33.3, 13], [31.7, 13.4]]] as Pt[][]) m.flatted(q, 11, BRICK).forEach((f, i) => { if (i === 2) m.lights(f, 0.5, f.len - 0.5, 1, 1.4, 1, 9.6, PANE.curtain, BLUE); });
  const d = w[10]; m.slab('stone', d, d.len * 0.62, d.len * 0.62 + 5, m.h(-0.5), m.h(3), 0, 1.6, BOARDS); m.slab('stone', d, d.len * 0.62 - 0.3, d.len * 0.62 + 5.3, m.h(3), m.h(3.25), 0, 2, SHEET); const e = House.face([m.at(d, d.len * 0.62, 0, 1.6)[0], m.at(d, d.len * 0.62, 0, 1.6)[2]], [m.at(d, d.len * 0.62 + 5, 0, 1.6)[0], m.at(d, d.len * 0.62 + 5, 0, 1.6)[2]]); m.lights(e, 0.6, e.len - 0.6, 3, 1, 0, 2.4, PANE.two, BLUE);
  return m;
}
