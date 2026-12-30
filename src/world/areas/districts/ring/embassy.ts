/** Two cream villas made into embassies, and the church of St. Dominicus. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

/** The Polish embassy: a tall dark roof with four sides, a gable over the porch, and a bay with a balcony at each end. */
export function polish(site: Site): House {
  const m = new House(site), W = '#e8d9ab', STONE = '#cfc09a', ROOF = '#434a55', FRAME = '#f0ede4', PORCH = '#8c7468', C: Coat = { wall: W, roof: ROOF, edge: '#d8cba4', over: 0.6, foot: '#a59a86' }; m.deep = 3;
  const w = m.hipped([-7.7, -9.5, 6.7, 9.3], 9.5, 16.2, C, undefined, 6), g = m.pitched([-7.78, -3.5, -0.5, 3.6], 12.1, 15, 'u', { wall: W, roof: ROOF, edge: STONE, over: 0.35 });
  for (const f of w) { m.slab('stone', f, 0, f.len, m.h(5), m.h(5.25), 0, 0.12, STONE); m.slab('stone', f, 0, f.len, m.h(9), m.h(9.4), 0, 0.2, STONE); }
  for (const y of [1.5, 5.9]) { m.lights(w[3], 0.8, 5.6, 1, 1.3, y, y + 2.3, PANE.room, FRAME); m.lights(w[3], 13, 18.2, 2, 1.1, y, y + 2.3, PANE.room, FRAME); m.lights(w[1], 0.8, 18, 6, 1.2, y, y + 2.3, PANE.room, FRAME); }
  const f = g[3]; for (const y of [1.6, 5.9]) m.lights(f, 0.7, 6.4, 3, 1.15, y, y + 2.4, PANE.curtain, FRAME, 0.05); m.lights(f, 0.7, 6.4, 3, 1.1, 9.6, 11.5, PANE.room, FRAME, 0.05); m.lights(f, 2.9, 4.2, 1, 0.9, 12.5, 13.7, PANE.room, FRAME, 0.05);
  // The porch: four columns under a balcony.
  m.box('stone', [-9.7, -3.5, -7.7, 3.6], m.h(-0.6), m.h(0.7), PORCH); m.box('stone', [-9.2, -3.5, -7.7, 3.6], m.h(4.6), m.h(5.2), STONE); for (const v of [-3.1, -1.1, 1.2, 3.2]) m.post(-8.9, v, m.h(0.7), m.h(4.6), 0.27, PORCH, 10);
  const rail = (a: [number, number], b: [number, number], y: number): void => { const e = House.face(a, b); m.slab('stone', e, 0, e.len, m.h(y + 0.85), m.h(y + 0.93), -0.04, 0.04, '#2f3133'); for (let x = 0.05; x < e.len; x += 0.28) m.slab('stone', e, x, x + 0.035, m.h(y), m.h(y + 0.86), -0.02, 0.02, '#2f3133', 1, false); };
  rail([-9.1, 3.5], [-9.1, -3.4], 5.2); rail([-9.1, -3.4], [-7.8, -3.4], 5.2); rail([-7.8, 3.5], [-9.1, 3.5], 5.2);
  for (const s of [-1, 1]) { // the bays at both ends
    const a = s < 0 ? -9.5 : 9.3, o = a + s * 1.8, p: [number, number][] = s < 0 ? [[-7.7, a + 0.2], [-7, o], [-2.9, o], [-2.2, a + 0.2]] : [[-2.2, a - 0.2], [-2.9, o], [-7, o], [-7.7, a - 0.2]], b = m.flatted(p, 5, { wall: W, roof: '#8b8778', edge: STONE });
    m.lights(b[1], 0.3, 3.8, 3, 0.95, 1.4, 3.8, PANE.curtain, FRAME); for (let i = 0; i < 3; i++) rail(p[i], p[i + 1], 5); m.lights(w[s < 0 ? 0 : 2], s < 0 ? 1 : 8.7, s < 0 ? 5.7 : 13.4, 3, 1.1, 5.9, 8.2, PANE.room, FRAME); m.lights(w[s < 0 ? 0 : 2], s < 0 ? 7 : 0.8, s < 0 ? 13.6 : 7.4, 3, 1.1, 5.9, 8.2, PANE.room, FRAME); m.lights(w[s < 0 ? 0 : 2], s < 0 ? 7 : 0.8, s < 0 ? 13.6 : 7.4, 3, 1.1, 1.5, 3.8, PANE.room, FRAME);
    m.dormer(w[s < 0 ? 0 : 2], 5, 1.5, 10.6, 12.6, -0.7, 2, { wall: '#4b525c', roof: ROOF, edge: '#3a4049' }, PANE.room, FRAME); m.dormer(w[s < 0 ? 0 : 2], 9.4, 1.5, 10.6, 12.6, -0.7, 2, { wall: '#4b525c', roof: ROOF, edge: '#3a4049' }, PANE.room, FRAME);
  }
  for (const x of [2.8, 16]) m.dormer(w[3], x, 1.5, 10.4, 12.4, -0.5, 1.8, { wall: '#4b525c', roof: ROOF, edge: '#3a4049' }, PANE.room, FRAME); { const q = m.flatted(box(6.7, -4.3, 8.4, 4.8), 4.6, { wall: W, roof: '#8b8778', edge: STONE }); m.lights(q[1], 0.5, 6.4, 3, 1.2, 1.5, 3.8, PANE.room, FRAME); m.panel('stone', q[1], 7.1, 8.3, m.h(-0.6), m.h(2.2), 0.04, '#5a4436', 1, PLAIN); }
  m.chimney(-2.5, 4.2, 13, 17.6, '#d8cba4', 0.5, 0.9); m.chimney(1.5, -3.5, 13, 17.4, '#d8cba4', 0.5, 0.8); return m;
}

/** St. Dominicus: pale brick, a round-headed door under a row of small windows, and a square tower at the corner. */
export function dominicus(site: Site): House {
  const m = new House(site), W = '#cdc8bf', EDGE = '#aaa59b', ROOF = '#3c4044', DARK = '#33393e'; m.deep = 2.5;
  const w = m.pitched([-11, -4, 11.5, 8.2], 10, 13.2, 'u', { wall: W, roof: ROOF, edge: EDGE, over: 0.15 }), f = w[3], mid = f.len / 2;
  m.shape('stone', f, [[0, m.h(10)], [f.len, m.h(10)], [f.len, m.h(10.6)], [mid, m.h(13.9)], [0, m.h(10.6)]], 0.06, W); for (const [a, b] of [[[0, 10.6], [mid, 13.9]], [[mid, 13.9], [f.len, 10.6]]] as [[number, number], [number, number]][]) m.rake('stone', f, [a[0], m.h(a[1])], [b[0], m.h(b[1])], 0.16, -0.3, 0.16, EDGE);
  for (const [r, d, css] of [[1.75, 0.05, EDGE], [1.45, 0.08, '#8f897e'], [1.15, 0.11, EDGE]] as const) m.arched(f, mid, r * 2, 0, 2.6 + r, css, css, d); m.arched(f, mid, 1.7, 0, 3.45, '#4a3a30', '#8f897e', 0.15); m.box('stone', [-12.2, 0.1, -11, 4.1], m.h(-0.3), m.h(0.14), '#8d8a84');
  for (const [a, b] of [[1.1, 4.3], [f.len - 4.3, f.len - 1.1]]) for (let i = 0; i < 3; i++) m.arched(f, a + ((i + 0.5) / 3) * (b - a), 0.45, 5.9, 7.7, DARK, EDGE); m.arched(f, 1.7, 0.5, 1.4, 2.9, DARK, EDGE);
  for (const [g, a, b, n] of [[w[0], 7, 21.4, 5], [w[1], 2.5, 9.7, 2]] as const) for (let i = 0; i < n; i++) m.arched(g, a + ((i + 0.5) / n) * (b - a), 1, 3.6, 7.4, DARK, EDGE);
  m.pitched([-9.9, -3.9, -7.2, 8.1], 12.5, 13.15, 'v', { wall: W, roof: ROOF, edge: EDGE, over: 0.05 }, 9.5);
  const T = m.flatted(box(-11.6, -8.3, -6.7, -3.9), 15.6, { wall: W, edge: EDGE, over: 0.15 }); m.loft(box(-11.85, -8.55, -6.45, -3.65), m.h(15.65), box(-9.3, -6.2, -9, -6), m.h(17.4), ROOF); for (const t of T) { for (const x of [t.len / 2 - 0.65, t.len / 2 + 0.65]) m.arched(t, x, 0.95, 12.3, 14.7, '#23282c', EDGE); m.panel('stone', t, t.len / 2 - 0.12, t.len / 2 + 0.12, m.h(6), m.h(7.6), 0.04, DARK, 1, PLAIN); }
  m.arched(T[0], 2.4, 1, 0, 2.4, '#7d2f2b', '#b4584e'); m.arched(T[3], 2.2, 0.5, 1.4, 2.9, DARK, EDGE); m.box('stone', [-9.19, -6.14, -9.11, -6.06], m.h(17.3), m.h(19), '#2e3234'); m.box('stone', [-9.19, -6.5, -9.11, -5.7], m.h(18.3), m.h(18.38), '#2e3234'); return m;
}

/** The yellow villa above the Mexican embassy's garden: a gable with curls over a bay, and open arches beside it. */
export function yellow(site: Site): House {
  const m = new House(site), W = '#dca64a', STONE = '#e6c684', ROOF = '#8d8878', RUST = '#8a4f38', FRAME = '#5a3528', FOOT = '#8e5240'; m.deep = 3;
  const w = m.pitched([-7.5, -8.7, 5.3, 9], 12.2, 16.6, 'v', { wall: W, roof: ROOF, edge: STONE, over: 0.25 }), e = m.pitched([-1, -8.5, 9.3, 0.4], 12.2, 16.5, 'u', { wall: W, roof: ROOF, edge: STONE, over: 0.25 }), g = m.pitched([-8.4, -1.7, -1, 4.5], 13, 17.4, 'u', { wall: W, roof: RUST, edge: STONE, over: 0.12 }), f = w[3];
  for (const s of [...w, e[0], e[1], e[2], g[3]]) { m.panel('stone', s, 0, s.len, m.h(-3), m.h(0.9), 0.05, FOOT, 1, PLAIN); for (const y of [4.2, 8]) m.slab('stone', s, 0, s.len, m.h(y), m.h(y + 0.2), 0, 0.1, STONE); m.slab('stone', s, 0, s.len, m.h(11.8), m.h(12.2), 0, 0.22, STONE); }
  const bay = m.flatted([[-8.3, 3.9], [-9.4, 2.7], [-9.4, 0.1], [-8.3, -1.1]], 8.2, { wall: W, roof: RUST, edge: STONE }); for (const y of [1.4, 5.1]) { m.lights(bay[1], 0.1, 2.5, 2, 0.95, y, y + 2.3, PANE.room, FRAME); for (const b of [bay[0], bay[2]]) m.lights(b, 0.15, b.len - 0.15, 1, 0.85, y, y + 2.3, PANE.room, FRAME); }
  m.lights(g[3], 1.6, 4.6, 2, 1.1, 9.1, 11.3, PANE.room, FRAME); m.arched(g[3], 3.1, 1, 13, 14.6, '#3b3431', STONE); m.lathe('stone', [-8.4, 1.4], [[0.35, m.h(17.4)], [0.2, m.h(17.9)], [0.28, m.h(18.2)], [0.03, m.h(18.8)]], STONE, 8);
  for (const y of [1.4, 5.1, 9]) m.lights(f, 1, 3.6, 1, 1.15, y, y + 2.1, PANE.room, FRAME); m.dormer(f, 2.3, 1.9, 12.3, 14.8, -0.1, 2.4, { wall: W, roof: RUST, edge: STONE }, PANE.room, FRAME);
  // Open arches, one storey over the other, with a balcony along them.
  for (let i = 0; i < 3; i++) { m.arched(f, 11.9 + i * 1.85, 1.35, 5, 7.6, '#3a2f29', STONE); m.lights(f, 11.1 + i * 1.85, 12.7 + i * 1.85, 1, 1.05, 1.4, 3.5, PANE.room, FRAME); } m.slab('stone', f, 10.9, 16.9, m.h(4.3), m.h(4.55), 0, 1, STONE); m.slab('stone', f, 10.9, 16.9, m.h(5.3), m.h(5.45), 0.86, 1.02, STONE); for (let x = 11; x < 16.8; x += 0.35) m.slab('stone', f, x, x + 0.14, m.h(4.55), m.h(5.3), 0.88, 1, STONE, 1, false); m.lights(f, 11.2, 16.6, 2, 1.2, 9, 11.1, PANE.room, FRAME);
  { const q = m.flatted(box(-7.6, -6.6, -4, -3.8), 15, { wall: W, roof: RUST, edge: STONE, over: 0.12 }, 12); m.arched(q[3], 1.4, 1.5, 12.5, 14.6, '#3a2f29', STONE); }
  for (const y of [1.4, 5.1, 9]) { m.lights(w[0], 1, 6, 2, 1.1, y, y + 2.1, PANE.room, FRAME); m.lights(w[2], 0.8, 12, 4, 1.1, y, y + 2.1, PANE.room, FRAME); m.lights(e[1], 0.8, 8.1, 3, 1.1, y, y + 2.1, PANE.room, FRAME); m.lights(e[0], 7, 10, 1, 1.1, y, y + 2.1, PANE.room, FRAME); m.lights(w[1], 10, 17, 3, 1.1, y, y + 2.1, PANE.room, FRAME); }
  for (const v of [-8.9, 9.2]) { m.box('stone', [-1.35, v - 0.25, -0.85, v + 0.25], m.h(16.2), m.h(17.4), STONE); m.lathe('stone', [-1.1, v], [[0.24, m.h(17.4)], [0.12, m.h(17.8)], [0.18, m.h(18.1)], [0.02, m.h(18.7)]], '#6f8a7a', 8); } m.chimney(-1.1, 6, 15.8, 18, '#9a5a40'); m.chimney(1.5, -3.6, 15.8, 18, '#9a5a40'); return m;
}
