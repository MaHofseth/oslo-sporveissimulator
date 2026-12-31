/** Sagene folkebad (1915), Trikkestallen at Torshov (1899) and Bjølsenhallen, once the garage of the buses of Oslo Sporveier. */
import { onTrack } from '../../../oldways';
import { PLAIN } from '../../../jernbanetorget/kit';
import { onMap, type Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

/** The public bath: green plaster on grey stone under an orange cornice, with a porch behind two columns. */
export function folkebad(site: Site): House {
  const m = new House(site), W = '#5c9079', OR = '#dc7f42', GREY = '#a3a29a', C: Coat = { wall: W, roof: '#6d7271', edge: OR, over: 0.35 }, DARK = '#34443d'; m.deep = 5;
  const body = m.flatted([[-17.7, -8.2], [17.7, -8.2], [17.7, 5.9], [-17.7, 5.9]], 6.4, C), l = m.flatted([[-17.7, 5.8], [-11, 5.8], [-11, 7.9], [-17.7, 7.9]], 6.4, C), r = m.flatted([[11, 5.8], [17.7, 5.8], [17.7, 7.9], [11, 7.9]], 6.4, C);
  const p = m.flatted([[-11, 5.8], [-2.8, 5.8], [-2.8, 8.2], [-11, 8.2]], 6.6, { ...C, over: 0 }), q = m.flatted([[2.8, 5.8], [11, 5.8], [11, 8.2], [2.8, 8.2]], 6.6, { ...C, over: 0 }); m.flatted([[-3, 5.8], [3, 5.8], [3, 8.2], [-3, 8.2]], 6.6, { ...C, over: 0 }, 4.7);
  const top = m.flatted([[-11, 1.6], [11, 1.6], [11, 8.2], [-11, 8.2]], 9.2, C, 6.2);
  for (const f of [body[0], body[1], body[3], l[3], l[2], r[1], r[2], p[2], q[2]]) { m.panel('stone', f, 0, f.len, m.h(-4.8), m.h(0.5), 0.1, GREY, 1, PLAIN); m.slab('stone', f, 0, f.len, m.h(0.4), m.h(0.6), 0, 0.16, GREY); m.slab('stone', f, 0, f.len, m.h(5.5), m.h(6.5), 0, 0.3, OR); }
  for (const f of [l[2], r[2]]) { m.lights(f, 0.4, f.len - 0.4, 4, 0.75, 1.7, 3.7, PANE.room, '#e8e6da'); m.lights(f, 0.4, f.len - 0.4, 2, 1.1, -0.9, 0, PANE.wide, DARK, 0.12); } for (const f of [p[2], q[2]]) { m.lights(f, 1, f.len - 1, 3, 1.2, 1.5, 4, PANE.room, '#e8e6da'); m.lights(f, 1, f.len - 1, 3, 1.1, -0.9, 0, PANE.wide, DARK, 0.12); }
  for (const f of [body[0], body[1], body[3]]) m.lights(f, 1, f.len - 1, Math.round(f.len / 2.8), 1, 1.7, 3.9, PANE.room, '#e8e6da');
  { const f = top[2], c = f.len / 2; m.lights(f, 3, f.len - 3, 11, 0.95, 7.3, 8.4, PANE.room, '#e8e6da'); for (const x of [1.5, f.len - 1.5]) { m.lights(f, x - 0.7, x + 0.7, 1, 1.3, 7.2, 8.3, PANE.slit, DARK); m.shape('stone', f, [[x - 1.9, m.h(9.1)], [x + 1.9, m.h(9.1)], [x, m.h(10)]], 0.36, OR); } for (const g of [top[1], top[3], top[0]]) m.lights(g, 0.8, g.len - 0.8, Math.round(g.len / 2), 0.95, 7.3, 8.4, PANE.room, '#e8e6da');
    m.sign(f, c, 5.8, 0.42, 'SAGENE FOLKEBAD', '#9c5228', { middle: true, out: 0.34 }); }
  // The porch: three doors at the back of it, two columns of granite, and steps down to the street.
  { const f = House.face([3, 5.9], [-3, 5.9]); m.lights(f, 0.4, 5.6, 3, 1.2, 0.1, 3.6, PANE.oak, '#d9d6c8', 0.05); m.box('stone', [-2.9, 5.8, 2.9, 8.2], m.h(-3), m.h(0), GREY); for (const u of [-1.7, 1.7]) { m.box('stone', [u - 0.5, 7.4, u + 0.5, 8.4], m.h(-2.5), m.h(0.7), '#b98f7e'); m.lathe('stone', [u, 7.8], [[0.42, m.h(0.7)], [0.4, m.h(2)], [0.33, m.h(4.3)], [0.46, m.h(4.45)], [0.46, m.h(4.75)]], '#b98f7e', 10); }
    for (let i = 0; i < 8; i++) m.box('stone', [-1.2, 8.2 + i * 0.28, 1.2, 8.5 + i * 0.28], m.h(-3), m.h(-0.18 - i * 0.18), '#b0a79b'); }
  m.box('stone', [1, -0.4, 4, 2.2], m.h(6.2), m.h(11.6), '#d3d0c4'); m.box('stone', [0.8, -0.6, 4.2, 2.4], m.h(11.6), m.h(11.9), '#b9b5a8'); m.box('stone', [1.7, 0.2, 3.3, 1.6], m.h(11.9), m.h(12.8), '#d3d0c4'); for (const u of [-8.5, 8.5]) { m.box('stone', [u - 0.8, 2.6, u + 0.8, 4], m.h(9), m.h(10), '#8f9391'); m.box('stone', [u - 1, 2.4, u + 1, 4.2], m.h(10), m.h(10.15), '#55595a'); } return m;
}

/** The tram stable: a hall of brick, and in its gable four round-headed gates to the yard with the old rails. */
export function stable(site: Site): House {
  const near = onTrack(...onMap(site, 29.2, -11.1)) ? -8.6 : -11.1; // the old track past the shed cuts this corner
  const m = new House(site, false), W = '#cf9a94', S = '#e2dac6', C: Coat = { wall: W, layer: 'brick', roof: '#6b6a69', metal: true, edge: '#5b5350', over: 0.3, foot: '#b5aea2' }, G = '#5e6a5c'; m.deep = 3;
  const hall = m.pitched([-29.6, near, 29.2, 4.9], 5.7, 9.1, 'u', C), side = m.lean([1.6, 4.8, 29.4, 11.1], 5.5, 3.6, 'v', C), tail = m.lean([-4.4, 4.8, 1.7, 9.4], 5.5, 4, 'v', C);
  { const f = hall[1], c = f.len / 2, y = (x: number): number => 5.9 + (1 - Math.abs(x - c) / c) * 3.6; m.shape('brick', f, [[0, m.h(-1)], [f.len, m.h(-1)], [f.len, m.h(6.2)], [c, m.h(9.9)], [0, m.h(6.2)]], 0.35, W); m.rake('stone', f, [-0.2, m.h(6.4)], [c, m.h(10)], 0.4, 0, 0.5, S); m.rake('stone', f, [c, m.h(10)], [f.len + 0.2, m.h(6.4)], 0.4, 0, 0.5, S);
    m.slab('brick', f, c - 1, c + 1, m.h(8.8), m.h(11.4), 0, 0.5, W); m.slab('stone', f, c - 1.3, c + 1.3, m.h(11.4), m.h(11.7), -0.4, 0.7, S); m.slab('stone', f, c - 1.05, c + 1.05, m.h(11.7), m.h(12.1), -0.3, 0.55, '#7a4a55'); m.sign(f, c, 10.2, 0.8, '33', S, { middle: true, out: 0.54, bold: 0.6 }); m.sign(f, c, 8.55, 0.42, 'TRIKKESTALLEN', S, { middle: true, out: 0.42, bold: 0.6 });
    for (const x of [0, f.len - 0.6]) for (let i = 0; i < 8; i++) m.slab('stone', f, x + (i % 2 && x ? 0.25 : 0), x + (i % 2 && !x ? 0.35 : 0.6), m.h(-0.8 + i * 0.85), m.h(-0.2 + i * 0.85), 0.3, 0.44, S); m.panel('stone', f, 0, f.len, m.h(-1), m.h(0.45), 0.37, '#b5aea2', 1, PLAIN);
    for (const x of [-5.1, -1.75, 1.75, 5.1]) { m.arched(f, c + x, 2.5, -0.3, 3.9, G, S, 0.42); m.panel('glass', f, c + x - 1.05, c + x + 1.05, m.h(1), m.h(2.6), 0.44, '#ffffff', 0.9, PANE.nine); m.slab('stone', f, c + x - 0.05, c + x + 0.05, m.h(-0.3), m.h(3.8), 0.4, 0.46, '#454f44', 1, false); m.slab('stone', f, c + x - 0.25, c + x + 0.25, m.h(3.85), m.h(4.35), 0.3, 0.5, S); }
    for (const x of [-0.75, 0.75]) m.arched(f, c + x, 0.95, 5.5, 7.4, PANE.nine, S, 0.4); m.slab('stone', f, c - 1.6, c + 1.6, m.h(5.15), m.h(5.4), 0.3, 0.5, S); void y; }
  { const f = side[1]; m.arched(f, f.len / 2, 1.5, -0.1, 2.9, G, S); for (const x of [0, f.len - 0.5]) m.slab('stone', f, x, x + 0.5, m.h(-0.8), m.h(3.4), 0, 0.14, S); }
  for (const [f, n] of [[hall[0], 14], [side[2], 7]] as const) for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n) * f.len; m.arched(f, x, 1.5, 1.1, 3.1, PANE.nine, S); m.slab('brick', f, x + f.len / n / 2 - 0.25, x + f.len / n / 2 + 0.25, m.h(-0.6), m.h(f === hall[0] ? 5.2 : 3.4), 0, 0.14, W); }
  { const f = hall[2]; for (let i = 0; i < 6; i++) m.arched(f, 36 + i * 3.8, 1.5, 1.3, 4, PANE.nine, S); const e = hall[3]; for (let i = 0; i < 4; i++) m.arched(e, 2 + i * 4, 1.5, 1.3, 4, PANE.nine, S); } void tail;
  m.pitched([-22, (near + 2.9) / 2, 22, (near + 6.9) / 2], 9.5, 10.1, 'u', { wall: '#8d9693', roof: '#8fa3a8', metal: true, edge: '#5b5350', over: 0.1 }, 8.4); return m;
}

/** The bus garage: one great arch, 49 metres wide, stiffened by four bands that stand up over the rest. */
export function garage(site: Site): House {
  const m = new House(site), GREEN = '#6f7d74', PALE = '#8d978f', DARK = '#39433e', MID = -1.5, HALF = 24.4, N = 18; m.deep = 5;
  const y = (d: number, up = 0): number => 17.4 + up - 13.6 * (d / HALF) ** 2, us = Array.from({ length: N + 1 }, (_, i) => -HALF + (i / N) * 2 * HALF);
  const vault = (v0: number, v1: number, up: number, css: string): void => {
    for (let i = 0; i < N; i++) { const [a, b] = [us[i], us[i + 1]]; m.tilt([[MID + a, v1, y(a, up)], [MID + b, v1, y(b, up)], [MID + b, v0, y(b, up)], [MID + a, v0, y(a, up)]], css); }
    for (const f of [House.face([MID - HALF, v0], [MID + HALF, v0]), House.face([MID + HALF, v1], [MID - HALF, v1])]) m.shape('stone', f, [[0, site.ground - m.deep], [f.len, site.ground - m.deep], ...us.map((_, i): [number, number] => [f.len - (i / N) * f.len, m.h(y(us[N - i], up))])], 0, up ? PALE : GREEN);
  };
  vault(-36, 36, 0, GREEN); for (const [a, b] of [[-26, -20], [-11.4, -5], [5, 10.6], [20, 25.8]]) vault(a, b, 1.6, PALE);
  for (let i = 0; i < 8; i++) { const a = -24.4 + i * 6.1, b = a + 6.1, t = Math.min(y(a), y(b)); m.prism([[MID + a, -36], [MID + b, -36], [MID + b, 36], [MID + a, 36]], site.ground - m.deep, m.h(t)); }
  // Glass fills both ends, between ribs that stand up to the arch.
  for (const f of [House.face([MID - HALF, -36], [MID + HALF, -36]), House.face([MID + HALF, 36], [MID - HALF, 36])]) { const n = 20, c = f.len / 2; for (let i = 0; i < n; i++) { const x = 3 + (i / n) * (f.len - 6), w = (f.len - 6) / n, d = Math.max(Math.abs(x - c), Math.abs(x + w - c)), t = y(d) - 0.9; if (t < 4) continue; m.panel('glass', f, x, x + w, m.h(3.4), m.h(t), 0.06, '#ffffff', 0.8, PANE.strip); m.slab('stone', f, x - 0.14, x + 0.14, m.h(-1), m.h(y(Math.abs(x - c)) - 0.2), 0, 0.7, PALE); }
    for (let i = 0; i < 5; i++) m.panel('stone', f, c - 12 + i * 5, c - 8 + i * 5, m.h(-1), m.h(3.2), 0.1, i === 2 ? '#a8b3ad' : DARK, 1, PLAIN); for (let i = 0; i < N; i++) { const p = (i / N) * f.len, q = ((i + 1) / N) * f.len; m.rake('stone', f, [p, m.h(y(p - c) + 0.1)], [q, m.h(y(q - c) + 0.1)], 0.6, 0, 1.3, PALE); } }
  const C: Coat = { wall: '#a9aca4', roof: '#6b706d', edge: DARK, over: 0.1 }; for (const [a, b] of [[-31.8, -26], [-20, -11.4], [-5, 4.9], [10.6, 19.8], [25.8, 35]]) { const w = m.lean([18.5, a, b > 30 ? 28.4 : 26.2, b], 4.6, 3.6, 'u', C); m.lights(w[1], 0.5, b - a - 0.5, Math.round((b - a) / 2.4), 1.8, 1.4, 2.8, PANE.strip, DARK); }
  for (const [a, b] of [[-26, -4.8], [3.8, 26.6]]) { const w = m.lean([-28.4, a, -21, b], 2.4, 3.4, 'u', C); m.lights(w[3], 0.5, b - a - 0.5, 8, 1.8, 0.4, 1.8, PANE.strip, DARK); } return m;
}
