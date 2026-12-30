/** The first buildings of the university at Blindern (Finn Bryn and Johan Ellefsen, 1931-1935) and later ones in brick, the brick tower of the students' services, and Villa Eika. */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';
import { BRICK, STEEL, rows, strips } from './campus';

const OLD = '#cf9d8c', B: Coat = { wall: OLD, layer: 'brick', edge: '#5d4a42', roof: '#6c6f6c' }, PALE = '#d9d3c5', SHED: Coat = { wall: '#8b8f8d', edge: '#6d7170', roof: '#74787a' };

/** Farmasibygningen: a square of dark brick about a yard, with a round bay to the park. */
export function pharmacy(site: Site): House {
  const m = new House(site), H = 19.3, a = m.flatted(box(-22.1, -20.9, -11, 20.9), H, B), b = m.flatted(box(-11, -20.9, 6.5, -11.4), H, B), c = m.flatted(box(-11, 10.8, 6.5, 20.9), H, B), d = m.flatted(box(6.5, -20.9, 19.7, 20.9), H, B);
  const bay = m.flatted([[19.5, -14], [20.9, -14], [20.8, -7.4], [21.4, -5.5], [21.8, -3.6], [22.1, 0.1], [21.7, 4.2], [21.3, 5.9], [20.8, 7.5], [20.9, 14.2], [19.5, 14.2]], 12, B);
  for (const f of [a[0], a[3], a[2], b[0], c[2], d[0], d[2]]) rows(m, f, 1, 5, 3.75, 1.9, 1.7, 3.1, PANE.wide, PALE, 0.9); for (const [x, y] of [[0.4, 6.4], [35.4, 41.4]]) for (let i = 0; i < 5; i++) m.lights(d[1], x, y, 2, 1.9, 1 + i * 3.75, 2.7 + i * 3.75, PANE.wide, PALE); m.lights(d[1], 7, 34.8, 9, 1.9, 12.6, 14, PANE.wide, PALE); m.lights(d[1], 7, 34.8, 9, 1.9, 16, 17.7, PANE.wide, PALE);
  bay.forEach((f, i) => { if (i > 0 && i < 9) for (const y of [1, 4.75, 8.5]) m.lights(f, 0.1, f.len - 0.1, Math.max(1, Math.round(f.len / 2.3)), Math.min(1.8, f.len - 0.25), y, y + 2, PANE.wide, PALE); });
  for (const f of [a[1], b[2], c[0], d[3]]) m.lights(f, 1, f.len - 1, Math.round(f.len / 3.4), 1.9, 16, 17.7, PANE.wide); m.flatted(box(-11, -8, -5, 8), 16, B); { const f = a[3], x = f.len / 2; m.panel('stone', f, x - 1.6, x + 1.6, m.h(-0.6), m.h(3.4), 0.12, PALE, 1, PLAIN); m.panel('glass', f, x - 1.1, x + 1.1, m.h(-0.3), m.h(3), 0.15, '#ffffff', 0.9, PANE.oak); } return m;
}
/** Svein Rosselands hus: the astronomers' house of 1934, with a tower for the instruments. */
export function rosseland(site: Site): House {
  const m = new House(site); m.deep = 4; const l = m.flatted(box(-24.4, -11.7, 26.1, -2.9), 10.4, B), t = m.flatted(box(-24.4, -11.7, -19.4, -2.9), 21, B), c = m.flatted(box(-6.9, -3.4, 8.6, 4.9), 19.5, B), n = m.flatted(box(-6.9, 4.7, 5.6, 11.7), 14.7, B);
  rows(m, l[0], 1.2, 3, 3.1, 1.7, 1.5, 3, PANE.wide, PALE, 5.6); rows(m, l[1], 1.2, 3, 3.1, 1.7, 1.5, 2.9, PANE.wide, PALE); m.lights(l[2], 0.6, 16.6, 5, 1.7, 7.4, 8.9, PANE.wide, PALE); m.lights(l[2], 0.6, 16.6, 5, 1.7, 4.3, 5.8, PANE.wide, PALE); m.lights(l[2], 34, 45, 4, 1.7, 7.4, 8.9, PANE.wide, PALE); m.lights(l[2], 34, 45, 4, 1.7, 4.3, 5.8, PANE.wide, PALE);
  for (const f of [t[0], t[3]]) rows(m, f, 1.2, 6, 3.2, 1.1, 1.5, 2.8, PANE.room, PALE); for (const f of [c[1], c[3]]) rows(m, f, 1.2, 6, 3.05, 1.7, 1.5, 2.9, PANE.wide, PALE); for (const f of [n[1], n[2], n[3]]) rows(m, f, 1.2, 4, 3.2, 1.7, 1.5, 3, PANE.wide, PALE); m.lights(c[0], 0.6, 14.9, 5, 1.7, 13.4, 14.9, PANE.wide, PALE); m.lights(c[0], 0.6, 14.9, 5, 1.7, 16.5, 18, PANE.wide, PALE);
  m.flatted([[-26.1, -4.4], [-25.7, -5.5], [-24.9, -6.1], [-24, -6.1], [-24, -2.9], [-24.8, -3], [-25.9, -3.8]], 3.4, B); m.post(-22, -7.4, m.h(20.8), m.h(24), 0.08, '#7a7f80', 6); return m;
}
/** Kristine Bonnevies hus: the biologists' great square of brick, whose upper floors reach out over the lowest. */
export function bonnevie(site: Site): House {
  const m = new House(site), H = 20.5, C: Coat = { ...BRICK, edge: '#7b4a3c' }, a = m.flatted(box(-32.4, -63.2, -15, 63.3), H, C), b = m.flatted(box(25.6, -60.4, 42.2, 63.3), H, C), c = m.flatted(box(-15, -59.4, 25.6, -42), H, C), d = m.flatted(box(-15, 43, 25.6, 63.3), H, C); m.deep = 6;
  for (const f of [a[0], a[2], a[3], b[0], b[1], b[2], c[0], d[2]]) { m.panel('stone', f, 0, f.len, m.h(-1), m.h(3.6), 0.04, '#6d6963', 1, PLAIN); m.lights(f, 1, f.len - 1, Math.round(f.len / 5), 3.4, 1.2, 2.9, PANE.ribbon, STEEL); for (let i = 0; i < 4; i++) { const k = Math.round(f.len / 5.2), y = 5.6 + i * 3.9; m.slab('stone', f, 0.6, f.len - 0.6, m.h(y - 0.12), m.h(y), 0, 0.14, STEEL, 1, false); m.lights(f, 0.6, f.len - 0.6, k, (f.len - 1.2) / k - 0.12, y, y + 1.7, PANE.ribbon); } }
  for (const f of [a[1], b[3], c[2], d[0]]) for (let i = 1; i < 4; i++) { const k = Math.round(f.len / 5.2), y = 5.6 + i * 3.9; m.lights(f, 0.6, f.len - 0.6, k, (f.len - 1.2) / k - 0.12, y, y + 1.7, PANE.ribbon); }
  for (const p of [box(-27.6, -57, -17, 57), box(28, -57, 38, 57), box(-17, -54, 28, -44), box(-17, 45, 28, 57)]) m.flatted(p, 22.2, SHED, H - 0.2); m.flatted(box(-15, -7, 25.6, 27.6), 8.4, { ...C, roof: '#7f8779' }); for (let u = -10; u < 22; u += 8) for (const v of [2, 16]) m.box('stone', [u, v, u + 3, v + 3], m.h(8.2), m.h(8.9), '#b4c2c8');
  m.flatted(box(-4, 27.6, 11.5, 38), 25, C); m.lean([-9, -31, 14, -13], 19.5, 17, 'v', { ...C, metal: true }); m.flatted(box(-42.4, -63.2, -32.4, -29.6), 4.4, C); m.flatted(box(-35.3, -5.3, -32.4, 26.5), 6.5, C); m.flatted(box(-8.7, -62.3, 22.6, -59.2), 4.2, C); return m;
}
/** Helga Engs hus: five storeys of brick with a storey of plant on the roof. */
export function eng(site: Site): House {
  const m = new House(site), w = m.flatted(box(-22.2, -22.2, 22.2, 22.2), 18.9, { ...BRICK, wall: '#cd8068' }); for (const f of w) { rows(m, f, 4.6, 4, 3.6, 2, 1.8, 3, PANE.wide, '#e8e4da', 1.6); m.panel('stone', f, 0, f.len, m.h(-1), m.h(3.9), 0.05, '#b6aca0', 1, PLAIN); m.lights(f, 1, f.len - 1, 12, 2.6, 0.4, 3.1, PANE.front, '#53585a'); m.slab('stone', f, 0, f.len, m.h(18.2), m.h(19), 0, 0.45, '#8c9294'); }
  const t = m.flatted(box(-14.2, -14.6, 6.6, 14.6), 22.1, SHED, 18.7); strips(m, t[1], 19.4, 1, 2.3, { sill: 0.7, band: '#7d8381' }); strips(m, t[3], 19.4, 1, 2.3, { sill: 0.7, band: '#7d8381' }); return m;
}
/** Lucy Smiths hus: the tower of the university's board, bands of brick and white windows round all four sides. */
export function smith(site: Site): House {
  const m = new House(site), C: Coat = { ...BRICK, edge: '#dcd8ce', over: 0.25 }, w = m.flatted(box(-13.6, -13.6, 13.6, 13.6), 33.2, C); m.deep = 4;
  for (const f of w) { m.panel('stone', f, 0, f.len, m.h(-1), m.h(3.1), 0.03, '#3a3f42', 1, PLAIN); m.lights(f, 0.4, f.len - 0.4, 8, 3, 0.1, 2.7, PANE.front); for (let i = 0; i < 10; i++) { const y = 4.4 + i * 2.95; m.slab('stone', f, 0, f.len, m.h(y - 0.12), m.h(y), 0, 0.12, '#e6e2d8', 1, false); m.lights(f, 0.05, f.len - 0.05, 9, 2.94, y, y + 1.55, PANE.wide, undefined); m.slab('stone', f, 0, f.len, m.h(y + 1.55), m.h(y + 1.65), 0, 0.1, '#e6e2d8', 1, false); } }
  const t = m.flatted(box(-8.7, -8.9, 8.7, 9), 36.4, { wall: '#40464a', edge: '#dcd8ce', roof: '#686b69', over: 1.1 }, 33); for (const f of t) m.lights(f, 0.1, f.len - 0.1, 6, 2.8, 33.4, 35.8, PANE.front); m.post(-3, 2, m.h(36.3), m.h(38.6), 0.09, '#6b7174', 6); return m;
}
/** Villa Eika (about 1890): brown timber with red windows and carved gables, among the later blocks. */
export function eika(site: Site): House {
  const m = new House(site, false), W = '#5a3d2d', RED = '#a8362c', TRIM = '#3f2a20', C: Coat = { wall: W, roof: '#6e7472', edge: TRIM, over: 0.8, foot: '#8e8a83' }; m.deep = 3;
  const a = m.pitched([-6.5, -9.6, 7.4, 9.6], 6.2, 10.3, 'v', C), b = m.pitched([-8.7, -4.6, 8.7, 4.7], 6.4, 10.2, 'u', C); for (const f of [...a, ...b]) m.boards(f, 0.6, 6.2, W, { lying: true, step: 0.3, k: 0.78 });
  for (const f of [a[0], a[2]]) { m.lights(f, 1, f.len - 1, 4, 1.05, 1.2, 2.9, PANE.room, RED); m.lights(f, 2.5, f.len - 2.5, 3, 1, 4.2, 5.8, PANE.room, RED); m.lights(f, f.len / 2 - 0.6, f.len / 2 + 0.6, 1, 0.8, 7.2, 8.3, PANE.room, RED); } for (const f of [b[1], b[3]]) { m.lights(f, 0.8, f.len - 0.8, 3, 1.05, 1.2, 2.9, PANE.room, RED); m.lights(f, 1.6, f.len - 1.6, 3, 1, 4.2, 5.8, PANE.room, RED); }
  for (const f of [a[1], a[3]]) for (const [x, y] of [[0.5, 4.4], [14.8, 18.7]]) { m.lights(f, x, y, 2, 1, 1.2, 2.9, PANE.room, RED); m.lights(f, x, y, 2, 1, 4.2, 5.7, PANE.room, RED); }
  for (const f of [a[0], a[2], b[1], b[3]]) { const x = f.len / 2, h = f === a[0] || f === a[2] ? 10.3 : 10.2; m.slab('stone', f, x - 2.4, x + 2.4, m.h(h - 1.9), m.h(h - 1.72), 0.6, 0.76, TRIM); m.slab('stone', f, x - 0.08, x + 0.08, m.h(h - 2.5), m.h(h + 0.7), 0.62, 0.78, TRIM); }
  { const f = b[3]; m.porch(f, 0.6, f.len - 0.6, 3.5, 2.4, TRIM, TRIM, 0.2); for (let x = 0.8; x < f.len - 0.6; x += 0.3) m.slab('stone', f, x, x + 0.07, m.h(3.5), m.h(4.4), 2.25, 2.32, TRIM, 1, false); m.slab('stone', f, 0.6, f.len - 0.6, m.h(4.4), m.h(4.5), 2.2, 2.38, TRIM); } m.chimney(0.4, 6, 8.4, 11.3, '#a4604a'); m.chimney(0.4, -3, 8.4, 11.3, '#a4604a'); return m;
}

const Y: Coat = { wall: '#e8cd92', roof: '#3d434a', edge: '#e9e2cf', foot: '#85837e', over: 0.45 }, WHITE = '#f3f0e7';
/** Blindern studenthjem (1926): the main house, two wings with a court between them, and the dining hall. */
export function students(site: Site): House {
  const m = new House(site), a = m.pitched([-34.1, -16.1, -19.6, 9.3], 8.6, 13.3, 'v', Y), b = m.pitched([-4.5, -16.1, 9.8, 9.3], 8.6, 13.3, 'v', Y), c = m.pitched([-19.8, -15.4, -4.3, -1.1], 8.8, 13.4, 'u', Y), h = m.hipped([11.7, 2.9, 34.1, 16.1], 4.4, 8.3, Y); m.flatted(box(9.7, 3.5, 11.8, 8.6), 3.6, Y); m.flatted(box(-16.5, -1.3, -7.7, 0), 4, Y);
  for (const f of [a[0], a[1], a[2], a[3], b[0], b[1], b[2], b[3], c[0], c[2]]) { const cut = f === a[1] || f === b[3]; for (const y of [1, 4.3]) if (!cut) rows(m, f, y, 1, 1, 1.2, 1.8, 2.7, PANE.room, WHITE, 1); else { const [p, q] = f === a[1] ? [15.6, f.len] : [0, f.len - 15.6]; m.lights(f, p + 0.4, q - 0.4, 3, 1.2, y, y + 1.8, PANE.room, WHITE); } if (!cut) rows(m, f, 7, 1, 1, 1, 0.9, 2.7, PANE.room, WHITE, 1); }
  for (const f of [a[0], a[2], b[0], b[2]]) m.lights(f, f.len / 2 - 2, f.len / 2 + 2, 2, 1.1, 9.8, 11.3, PANE.room, WHITE); for (const f of h) m.lights(f, 0.8, f.len - 0.8, Math.round(f.len / 2.8), 1.4, 1, 3.4, PANE.wide, WHITE); for (const [u, v] of [[-26.8, -9], [-26.8, 2], [2.6, -9], [2.6, 2]]) m.chimney(u, v, 12, 14.9, '#d9c08a'); { const f = c[2]; m.panel('stone', f, f.len / 2 - 1.2, f.len / 2 + 1.2, m.h(-0.5), m.h(3.1), 1.4, WHITE, 1, PLAIN); m.panel('glass', f, f.len / 2 - 0.8, f.len / 2 + 0.8, m.h(-0.3), m.h(2.7), 1.44, '#ffffff', 0.9, PANE.oak); } return m;
}
/** A wing of the students' home under a tiled roof with four sides; `nose`, a lower part at one end. */
function wing(site: Site, r: readonly [number, number, number, number], eaves: number, ridge: number, nose?: Plan): House {
  const m = new House(site), w = m.hipped([r[0], r[1], r[2], r[3]], eaves, ridge, Y); m.deep = 6; for (const f of w) for (let y = 1; y + 1.7 < eaves; y += 2.7) rows(m, f, y, 1, 1, 1.15, 1.5, 2.6, PANE.room, WHITE, 1);
  if (nose) for (const f of m.flatted(nose, 7, { ...Y, roof: '#4b5157' })) if (f.len > 3) for (const y of [1, 3.9]) m.lights(f, 0.4, f.len - 0.4, Math.round(f.len / 2.6), 1.1, y, y + 1.5, PANE.room, WHITE);
  const v = (r[1] + r[3]) / 2; for (const u of [-14, 0, 14]) m.chimney(u, v, ridge - 1, ridge + 1.3, '#d9c08a'); return m;
}
export const east = (s: Site): House => wing(s, [-25.3, -8.4, 24.4, 5.3], 8.2, 12.7, [[19.5, -4.7], [25.3, -4.7], [25.2, 8.4], [19.5, 8.4]]);
export const west = (s: Site): House => wing(s, [-25.2, -5.4, 24.5, 8.5], 8, 12.4, [[19.7, -8.5], [25.2, -8.5], [25.2, 4.5], [19.7, 4.5]]);
export const north = (s: Site): House => wing(s, [-24.4, -6.1, 24.4, 6.1], 8.4, 13);
/** The gatehouse: two cottages and the way in between them, under an arch with a pillar on each side. */
export function gate(site: Site): House {
  const m = new House(site), a = m.pitched([-16, -8, -6.4, 8], 5.4, 8.6, 'v', Y), b = m.pitched([6.4, -8, 16, 7.8], 5.4, 8.6, 'v', Y), c = m.pitched([-6.6, -8, 6.6, -2.2], 4.5, 6.8, 'u', Y);
  for (const f of [a[0], a[2], b[0], b[2]]) { m.lights(f, 0.8, f.len - 0.8, 3, 1.3, 1, 2.6, PANE.wide, WHITE); m.lights(f, f.len / 2 - 1.8, f.len / 2 + 1.8, 2, 1, 4.6, 6, PANE.room, WHITE); } for (const f of [a[3], b[1]]) rows(m, f, 1, 1, 1, 1.3, 1.6, 3, PANE.wide, WHITE, 1); for (const f of [a[1], b[3]]) m.lights(f, f === a[1] ? 6.4 : 0.6, f === a[1] ? f.len - 0.6 : f.len - 6.4, 3, 1.3, 1, 2.6, PANE.wide, WHITE);
  for (const f of [c[0], c[2]]) { const x = f.len / 2; m.lights(f, 0.4, x - 3, 2, 0.9, 1.1, 2.5, PANE.room, WHITE); m.lights(f, x + 3, f.len - 0.4, 2, 0.9, 1.1, 2.5, PANE.room, WHITE); m.panel('stone', f, x - 1.6, x + 1.6, m.h(-0.6), m.h(3.4), 0.05, '#26221d', 1, PLAIN); for (const s of [-1, 1]) { m.slab('stone', f, x + s * 2.3 - 0.65, x + s * 2.3 + 0.65, m.h(-1), m.h(4), 0, 0.22, '#eed6a0'); m.slab('stone', f, x + s * 2.3 - 0.75, x + s * 2.3 + 0.75, m.h(-1), m.h(0.7), 0, 0.28, '#77756f'); } m.slab('stone', f, x - 3.1, x + 3.1, m.h(3.7), m.h(4.3), 0, 0.42, '#efdcae'); }
  m.chimney(-11.2, -4, 7.6, 9.9, '#d9c08a'); m.chimney(11.2, -4, 7.6, 9.9, '#d9c08a'); return m;
}
