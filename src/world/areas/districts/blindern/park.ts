/** Forskningsparken, the science park by the tram stop of that name: two dark laboratories with a glass court between them, one with panels in many colours; the white and glazed house with the tower; and the brown brick house on its deck. All follow one grid. Sides away from the road are guessed. */
import type { Face } from '../../../landmarks/builder';
import type { Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

const GLASS = '#8fa5ab', BAR = '#d5dadb', WHITE = '#dcdcd8', STEEL = '#7b858b';

/** A band of windows close together, in a thin frame. */
const band = (m: House, f: Face, x0: number, x1: number, y0: number, y1: number, wide = 1.3, frame = '#dfe1df'): void => {
  if (x1 - x0 < 0.6) return; const n = Math.max(1, Math.round((x1 - x0) / wide)); m.panel('stone', f, x0, x1, m.h(y0 - 0.07), m.h(y1 + 0.07), 0.03, frame); m.lights(f, x0, x1, n, (x1 - x0) / n - 0.1, y0, y1, PANE.one, undefined, 0.06);
};
/** A wall all of glass, with bars. */
const curtain = (m: House, f: Face, x0: number, x1: number, y0: number, y1: number, bar = BAR, wide = 1.5, high = 1.95): void => {
  const n = Math.max(1, Math.round((x1 - x0) / wide)), k = Math.max(1, Math.round((y1 - y0) / high)); m.panel('stone', f, x0, x1, m.h(y0), m.h(y1), 0.03, bar);
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) m.panel('glass', f, x0 + (i / n) * (x1 - x0) + 0.05, x0 + ((i + 1) / n) * (x1 - x0) - 0.05, m.h(y0 + (j / k) * (y1 - y0) + 0.05), m.h(y0 + ((j + 1) / k) * (y1 - y0) - 0.05), 0.06, '#ffffff', 0.84 + 0.04 * ((i * 3 + j * 5) % 4), PANE.dark);
};
/** A sloping roof of glass with bars over a room between two houses: `a` and `b` are its heights at the two ends of `along`. */
const glassroof = (m: House, [u0, v0, u1, v1]: [number, number, number, number], a: number, b: number, along: 'u' | 'v', seams: number): void => {
  const c: Coat = { wall: GLASS, roof: GLASS, edge: BAR, metal: true, over: 0.05 }, w = m.lean([u0, v0, u1, v1], a, b, along, c), ends = along === 'v' ? [w[1], w[3]] : [w[0], w[2]], span = Math.max(u1 - u0, v1 - v0), y = (t: number): number => a + (b - a) * t;
  for (const f of ends) { curtain(m, f, 0.05, f.len - 0.05, -1, Math.min(a, b) - 0.1); for (let x = 1.5; x < f.len - 0.5; x += 1.5) { const t = f === ends[0] ? x / f.len : 1 - x / f.len; m.slab('stone', f, x - 0.04, x + 0.04, m.h(Math.min(a, b)), m.h(y(along === 'v' ? t : f === w[0] ? x / f.len : 1 - x / f.len) - 0.1), 0, 0.08, BAR); } }
  for (let i = 1; i < seams; i++) { const p = i / seams; if (along === 'v') m.tilt([[u0 + p * span - 0.05, v0, a + 0.22], [u0 + p * span + 0.05, v0, a + 0.22], [u0 + p * span + 0.05, v1, b + 0.22], [u0 + p * span - 0.05, v1, b + 0.22]], BAR); else m.tilt([[u0, v0 + p * span + 0.05, a + 0.22], [u0, v0 + p * span - 0.05, a + 0.22], [u1, v0 + p * span - 0.05, b + 0.22], [u1, v0 + p * span + 0.05, b + 0.22]], BAR); }
};

/** The two laboratories, clad in dark grey sheets, whose top storeys are rounded off towards the road, and the glass court between them. */
export function labs(site: Site): House {
  const m = new House(site), C: Coat = { wall: '#53585d', roof: '#74777a', edge: '#8f9598' }, T: Coat = { wall: '#aeb4b8', roof: '#8a8f92', edge: '#c3c8ca' }, ROWS = [[17, 18.2], [13.5, 14.7], [10, 11.2], [6.5, 7.7]] as const; m.deep = 6;
  const a = m.flatted(box(-21.4, -47.3, 21, -5), 20.8, C), P: Plan = [[-21.4, 5], [21.3, 5], [21.3, 32.7], [21.2, 46.8], [-9.1, 47], [-9, 36.8], [-10.8, 35.1], [-21.2, 35.1]], b = m.flatted(P, 20.3, C);
  for (const f of [a[0], a[1], a[3], b[2], b[3], b[4], b[5], b[6], b[7]]) { for (const [y0, y1] of ROWS) band(m, f, 0.9, f.len - 0.9, y0, y1); m.boards(f, 3, 20, '#454a4f', { step: 0.62, lying: true, wide: 0.05 }); }
  for (const f of [a[0], a[1], a[3]]) band(m, f, 0.9, f.len - 0.9, 3, 4.2);
  // The side of many colours, towards the road.
  { const f = b[1], css = ['#41597f', '#8d4d49', '#717c3e', '#46654f', '#5a6785', '#7a5148', '#566b3a']; for (const [y0, y1] of ROWS) band(m, f, 0.5, f.len - 0.3, y0, y1, 1.15);
    for (const [j, y] of [14.8, 11.3, 7.8].entries()) { let x = 0.4; for (let i = 0; x < f.len - 0.4; i++) { const w = [1.7, 3.4, 1.7, 2.4, 1.2][(i * 3 + j * 2) % 5], e = Math.min(f.len - 0.3, x + w); m.panel('stone', f, x, e - 0.03, m.h(y), m.h(y + 2.1), 0.04, css[(i * 5 + j * 3) % 7]); x = e; } }
    for (const v of [13.2, 22.6]) m.post(21.55, v, m.h(8), m.h(20.6), 0.13, '#e4e6e5', 8); }
  // What stands on the roofs: the rounded storeys, pipes and fans.
  const round = (v0: number, v1: number, y: number, top: number, u: number): void => {
    const q = Array.from({ length: 6 }, (_, i): [number, number] => { const g = (i / 5) * (Math.PI / 2); return [u - 2.4 + 2.4 * Math.cos(g), y + (top - y) * Math.sin(g)]; }); for (let i = 0; i < 5; i++) m.tilt([[q[i][0], v0, q[i][1]], [q[i][0], v1, q[i][1]], [q[i + 1][0], v1, q[i + 1][1]], [q[i + 1][0], v0, q[i + 1][1]]], '#b4babd');
    const s = q.map(([d, h]): [number, number] => [d - (u - 2.4), m.h(h)]); m.shape('stone', House.face([u - 2.4, v0], [u, v0]), [[0, m.h(y)], ...s], 0, T.wall); m.shape('stone', House.face([u, v1], [u - 2.4, v1]), [[2.4, m.h(y)], ...[...s].reverse().map(([d, h]): [number, number] => [2.4 - d, h])], 0, T.wall);
  };
  m.flatted(box(-20.8, -24.5, 18.6, -6.2), 23.8, T, 20.6); m.flatted(box(-8.6, -35, 18.6, -24.5), 23.6, T, 20.6); round(-35, -6.2, 20.8, 23.7, 21);
  m.flatted(box(-10.4, 5.3, 18.9, 17), 23.5, T, 20.1); m.flatted(box(5.8, 17, 18.9, 38), 23.7, T, 20.1); round(5.3, 38, 20.3, 23.6, 21.3); m.box('stone', [-4, 12, 6, 13.8], m.h(23.4), m.h(25), '#a9aeb0'); m.box('stone', [10.8, 8, 13.4, 36], m.h(23.5), m.h(24.9), '#9da3a6');
  for (const [i, u] of [15.4, 16.2, 16.9, 17.6].entries()) { m.post(u, 7 + (i % 2) * 0.9, m.h(23.4), m.h(27.4 + (i % 3) * 0.25), 0.27, '#c6cbcc', 10); m.post(u, 7 + (i % 2) * 0.9, m.h(27.1), m.h(27.6 + (i % 3) * 0.25), 0.38, '#b4babb', 10); } m.tube([{ p: [17.4, m.h(24), 12], r: 0.35 }, { p: [17.4, m.h(24), 33], r: 0.35 }], '#b9bfc0', 8);
  for (const v of [-20, -11]) m.box('stone', [-3, v, 3, v + 2.6], m.h(23.5), m.h(24.7), '#9da3a6');
  glassroof(m, [-21.3, -5, 21.2, 5], 18.9, 24.3, 'v', 26); return m;
}

/** The house by the road: a curved wing behind a screen of pale green glass under a white roof that reaches out, halls of glass, and the white tower with the name down it. */
export function white(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), C: Coat = { wall: '#a6abad', roof: '#83888a', edge: WHITE }; m.deep = 6;
  const arc: Plan = [[-20.9, -22.6], [-15.7, -21.3], [-10.3, -19.8], [-5.8, -18.3], [3.1, -14.7], [7.3, -12.6], [11.5, -10.4], [19.9, -5.3], [22.2, -3.8], [25.9, -2.4]], end: Plan = [[23.6, 3.7], [15, 3.8], [15, 0.6], [-19.5, 0.6], [-19.5, -7.6], [-22.9, -7.6], [-21.3, -11.9], [-22.5, -16.2]];
  const w = m.flatted([...arc, ...end], 14.8, { ...C, wall: '#5d666a', edge: '#8d9896' }), deep = (i: number): number => 3.4 - (i / 9) * 3;
  // The curved front: posts and glass below, then the screen with narrow windows two by two.
  for (let i = 0; i < 9; i++) {
    const f = w[i]; curtain(m, f, 0.1, f.len - 0.1, -1.6, 1.6, '#59646a', 1.6, 3.2); m.slab('stone', f, -0.05, f.len + 0.05, H(2), H(14.6), 0.05, 0.34, '#93a69b'); const n = Math.max(1, Math.round(f.len / 3.2));
    for (let k = 0; k < n; k++) { const x = ((k + 0.5) / n) * f.len; for (const y of [2.9, 6.8, 10.7]) for (const d of [-0.62, 0.62]) if (f.len > 2.6 || d < 0) m.panel('glass', f, x + d - 0.34, x + d + 0.34, H(y), H(y + 2.3), 0.37, '#ffffff', 0.9, PANE.dark); const p = m.at(f, (k / n) * f.len + 0.1, 0, 0.1); m.post(p[0], p[2], H(-5), H(2), 0.17, '#8e9290', 8); }
    for (const y of [5.9, 9.8]) m.panel('stone', f, 0, f.len, H(y), H(y + 0.05), 0.36, '#7d9087');
  }
  // The storey behind it, all windows, under the roof.
  const inset = arc.map(([u, v], i): [number, number] => [u - 0.45 * (deep(i) + 1.1), v + 0.88 * (deep(i) + 1.1)]), out = arc.map(([u, v], i): [number, number] => [u - 0.45 * deep(i), v + 0.88 * deep(i)]), top: Plan = [...inset, ...end.slice(0, 5), [-20.5, -11]], s = m.shell(top, 17.4, { ...C, wall: '#6a7276' }, 14.6);
  for (let i = 0; i < 10; i++) band(m, s[i], 0.1, s[i].len - 0.1, 15.2, 17.1, 1.5, '#6b7478'); const lid: Plan = [...out, [24, 3.9], [15, 4], ...end.slice(2, 5), [-21.2, -11]]; m.loft(lid, H(17.35), lid, H(18.1), WHITE); m.cap(lid, H(18.1), '#8b9092'); m.prism(top, H(14.6), H(18.1));
  // Its end towards the crossing: glass, and a broad white frame.
  { const f = w[9]; curtain(m, f, 0.1, f.len - 2.9, -1.8, 14.5, '#6f7a80', 1.7, 2.05); for (const y of [2, 5.9, 9.8, 13.7]) m.slab('stone', f, 0, f.len - 2.8, H(y), H(y + 0.55), 0, 0.14, STEEL); m.slab('stone', f, f.len - 2.8, f.len, H(-5), H(18.05), -0.4, 0.4, WHITE); }
  // The halls of glass between the wings, and the wing at the back.
  glassroof(m, [-19.4, 0.6, 14.9, 8.2], 18.3, 20.7, 'v', 22); glassroof(m, [-25.8, -7.5, -19.5, 22.5], 15, 19, 'u', 18);
  const N = m.flatted([[15, 8.2], [15, 7.3], [22, 7.3], [22, 11], [22.3, 14.3], [22.4, 16.9], [23.7, 16.9], [23.8, 22.2], [21.8, 22.6], [-19.5, 22.6], [-19.5, 8.2]], 18.1, C);
  curtain(m, N[2], 1, N[2].len, -1.8, 17, '#77838a', 1.4, 2.1); curtain(m, N[4], 0.1, N[4].len - 0.1, -1.8, 17, '#77838a', 1.3, 2.1); for (const f of [N[2], N[4]]) for (const y of [2, 5.9, 9.8, 13.7]) m.slab('stone', f, 0, f.len, H(y), H(y + 0.5), 0, 0.12, STEEL);
  m.slab('stone', N[2], 0, 1.1, H(-5), H(17.9), -0.3, 0.55, WHITE); m.slab('stone', N[6], 0, N[6].len, H(-5), H(18.15), 0, 0.2, WHITE); for (const y of [6.5, 10.4, 14.3]) band(m, N[8], 1, N[8].len - 1, y, y + 1.5); for (const y of [2.6, 6.5, 10.4, 14.3]) band(m, N[1], 0.6, N[1].len - 1, y, y + 1.6);
  { const g = House.face([15.05, 3.8], [15.05, 7.3]); curtain(m, g, 0, g.len, -1.8, 18.2, '#7d959a', 1.17, 1.9); }
  // The tower, with the name down its front, and the rooms for the fans behind it.
  m.flatted(box(-19.2, 8.4, 21.6, 16.7), 21.4, { wall: '#8f9599', roof: '#7b8083', edge: '#a4a9ab' }, 17.9); const t = m.flatted(box(21.6, 11, 25.5, 14.2), 22.6, { wall: WHITE, edge: '#efefec' });
  { const f = t[1], X = f.len / 2, o = { out: 0.07, bold: 0.6 }; m.panel('stone', f, X - 0.85, X + 0.85, H(12.9), H(21.8), 0.04, '#cfcdbf');
    // One line climbs and the other falls, foot to foot.
    m.sign(f, X - 0.2, 13.7, 0.5, 'Forskningsparken', '#8a8468', { ...o, turn: 1 }); m.sign(f, X + 0.2, 21.2, 0.5, 'Oslo Science Park', '#8a8468', { ...o, turn: -1 }); }
  return m;
}

/** The brown brick house: a front of five tall bays over the deck, sheets of blue-grey round the fans above, a stair tower, and at the back a wing round a yard that ends in a curve with pale bands. */
export function brick(site: Site): House {
  const m = new House(site, false), H = (y: number): number => m.h(y), C: Coat = { wall: '#a88c78', layer: 'brick', roof: '#6c6b68', edge: '#7f7064' }, S: Coat = { wall: '#93a5b4', roof: '#7b8184', edge: '#a9b5bf' }, ROWS = [[0.9, 2.4], [4.4, 5.9], [7.9, 9.4], [11.4, 12.8]] as const; m.deep = 6;
  const f = m.flatted(box(-17.2, 0.6, 23, 6), 14.4, C), mid = m.flatted(box(-24.7, 6, 25, 13.2), 14.6, C), back = m.flatted(box(-24.7, 13.2, 23.1, 16.4), 15, C);
  // The front, with its bays between grey posts.
  { const g = f[0], x0 = 5, x1 = 30.5, n = 5, d = (x1 - x0) / n; m.panel('stone', g, x0, x1, H(0), H(10), 0.03, '#4a4f54'); for (let i = 0; i < n; i++) { for (const [y0, y1] of ROWS) band(m, g, x0 + i * d + 0.45, x0 + (i + 1) * d - 0.45, y0, y1, 1.15, '#b9bdbd'); for (const y of [2.7, 6.2]) m.slab('stone', g, x0 + i * d + 0.4, x0 + (i + 1) * d - 0.4, H(y), H(y + 1.35), 0, 0.1, '#666c72'); }
    for (let i = 0; i <= n; i++) m.slab('stone', g, x0 + i * d - 0.22, x0 + i * d + 0.22, H(-0.5), H(10), 0, 0.35, '#a3a6a5'); for (const [y0, y1] of ROWS) { band(m, g, 1.4, 2.6, y0, y1, 1.2); band(m, g, 33, 38, y0, y1, 1.25); } m.sign(g, 35.6, 13.25, 0.55, 'Forskningsparken', '#e6e4dd', { middle: true, bold: 0.5 }); }
  // The corner, the tower with its strip of glass, and what stands on the roof.
  const c = m.flatted(box(22.8, 0.2, 26.2, 5.2), 14.8, C), t = m.flatted(box(24.9, 6.9, 28.9, 11), 17.8, C); curtain(m, t[0], 0.35, 1.75, 0.5, 13.5, '#3f464b', 1.4, 1.85); for (const [y0, y1] of ROWS) band(m, c[1], 1.2, 3.6, y0, y1, 1.2);
  m.flatted(box(19.4, 6, 25, 13.2), 17.7, C, 14.4); { const p = m.flatted(box(-22.5, 6.2, 19.4, 13.1), 17.2, S, 14.4); for (const g of [p[0], p[2], p[3]]) m.boards(g, 14.7, 16.9, '#7f92a2', { step: 0.7 }); } for (const u of [-9, -4, 7, 12]) { m.post(u, 9.5, H(17), H(18.8), 0.6, '#b9c3c9', 12); }
  for (const g of [mid[1], mid[3], back[1], back[3]]) for (const [y0, y1] of ROWS) band(m, g, 0.8, g.len - 0.6, y0, y1, 1.2); for (const [y0, y1] of ROWS) for (let x = 5; x < 36; x += 4.2) band(m, back[2], x, x + 2.6, y0, y1, 1.25);
  // The wing round the yard, in two pieces.
  const curve = m.flatted([[18.9, 16.4], [23.1, 16.4], [23, 18], [27.3, 17.5], [27.7, 21.2], [27.4, 24.2], [26.9, 26.9], [25.7, 29.7], [24.2, 32.4], [22.4, 34.7], [20.3, 36.9], [17.8, 38.7], [15.1, 40.1], [12.1, 41], [9.6, 40.6], [3.4, 28.2], [5.7, 28.2], [8.1, 27.7], [9.9, 26.8], [11.8, 25.4], [13.2, 23.7], [14.4, 21.7], [15.1, 19], [18.9, 18.6]], 14.3, C);
  const far = m.flatted([[3.4, 28.2], [9.6, 40.6], [10.6, 44.4], [10, 45.8], [-32.1, 28.3], [-30.5, 24.8], [-26.2, 21], [-24.7, 21.6], [-24.7, 16.4], [-15.4, 16.4], [-15.4, 20.6], [0.8, 27.3]], 14.25, C);
  for (let i = 3; i < 13; i++) { const g = curve[i]; m.panel('stone', g, 0, g.len, H(0.4), H(13.9), 0.04, '#c4c9c9'); for (const [y0, y1] of ROWS) { m.panel('stone', g, 0, g.len, H(y0 - 0.15), H(y1 + 0.35), 0.06, '#50575c'); m.lights(g, 0.05, g.len - 0.05, 2, g.len / 2 - 0.16, y0, y1 + 0.2, PANE.one, undefined, 0.08); } }
  for (const g of [far[1], far[3], far[4], far[11], far[10]]) for (const [y0, y1] of ROWS) for (let x = 1.2; x + 1.9 < g.len; x += 3.6) band(m, g, x, x + 1.9, y0, y1, 1); for (const i of [16, 17, 18, 19, 20, 21, 22]) for (const [y0, y1] of ROWS) band(m, curve[i], 0.3, curve[i].len - 0.3, y0, y1, 1);
  // The deck in front, with its opening down to the cars, and the glass end of the court between the laboratories.
  for (const r of [[-18.6, -32.1, 22.8, -21.8], [-18.6, -21.8, -5.6, -12.7], [11.6, -21.8, 22.8, -12.7], [-18.6, -12.7, 22.8, 0.6]] as const) { m.box('stone', [...r], H(-6), H(0.08), '#a5a39d'); m.block([...r], H(-6), H(0.08)); } m.box('stone', [-24.7, -22, -18.6, 6], H(-6), H(-3), '#8f8e89'); m.box('stone', [-5.6, -21.8, 11.6, -12.7], H(-6), H(-3), '#8f8e89');
  const rail = (a: [number, number], b: [number, number]): void => { const g = House.face(a, b); m.slab('stone', g, 0, g.len, H(1), H(1.07), -0.03, 0.03, STEEL); m.slab('stone', g, 0, g.len, H(0.5), H(0.54), -0.02, 0.02, STEEL); for (let i = 0, n = Math.max(1, Math.round(g.len / 2)); i <= n; i++) { const p = m.at(g, (i / n) * g.len, 0, 0); m.box('stone', [p[0] - 0.03, p[2] - 0.03, p[0] + 0.03, p[2] + 0.03], H(0), H(1.05), STEEL); } };
  rail([22.7, -32], [22.7, 0.2]); rail([-18.5, 0.5], [-18.5, -22]); rail([-5.7, -21.9], [11.7, -21.9]); rail([11.7, -21.9], [11.7, -12.6]); rail([11.7, -12.6], [-5.7, -12.6]); rail([-5.7, -12.6], [-5.7, -21.9]);
  glassroof(m, [-24.6, -31.9, -19, -22], 14.8, 9.5, 'u', 7); return m;
}
