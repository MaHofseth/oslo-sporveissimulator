/** The Noor mosque in an old villa with a temple front, the chapel of the deaconesses at Lovisenberg, and the farm of Nordre Sinsen. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

export function noor(site: Site): House {
  const m = new House(site), W = '#ddd2cd', TRIM = '#ebe4df', ROOF = '#55585a', C: Coat = { wall: W, roof: ROOF, edge: TRIM, over: 0.45, foot: '#b5aaa2' }; m.deep = 3.5;
  const w = m.hipped([-9.7, -4.6, 8.9, 6.7], 7.3, 9.3, C), head = (f: typeof w[number], x: number, y: number, r = 1): void => { m.shape('stone', f, [[x - r, m.h(y)], [x + r, m.h(y)], [x, m.h(y + 0.55)]], 0.12, TRIM); m.slab('stone', f, x - r, x + r, m.h(y - 0.12), m.h(y), 0, 0.18, TRIM); };
  for (const f of w) { m.slab('stone', f, 0, f.len, m.h(6.2), m.h(6.4), 0, 0.12, TRIM); for (let x = 0.4; x < f.len - 0.3; x += 0.75) m.slab('stone', f, x, x + 0.22, m.h(6.95), m.h(7.2), 0, 0.36, TRIM, 1, false); }
  const row = (f: typeof w[number], a: number, b: number, n: number): void => { m.lights(f, a, b, n, 1.25, 1.8, 4.4, PANE.room, '#f1eeea'); for (let i = 0; i < n; i++) head(f, a + ((i + 0.5) / n) * (b - a), 4.75); m.lights(f, a, b, n, 0.8, -0.1, 0.5, PANE.room, W); };
  row(w[0], 0.8, 4.6, 1); row(w[0], 14, 18, 1); row(w[1], 0.8, 10.4, 3); row(w[3], 0.8, 10.4, 3); row(w[2], 5.6, 17.8, 4);
  // The temple front: four columns, open between them, with large panes at the sides.
  const R = [-4.5, -8.6, 3.7, 1] as const, p = m.pitched([...R], 6.9, 8.75, 'v', { wall: W, roof: ROOF, edge: TRIM, over: 0.4 }, 5.7); m.box('stone', [R[0] - 0.1, R[1] - 0.3, R[2] + 0.1, -4.6], m.h(-3.5), m.h(1), '#cbc1ba'); for (let i = 0; i < 4; i++) m.post(R[0] + 0.45 + i * ((R[2] - R[0] - 0.9) / 3), -8.15, m.h(1), m.h(5.7), 0.34, TRIM, 14);
  m.slab('stone', p[0], 0, p[0].len, m.h(5.7), m.h(5.95), 0, 0.14, TRIM); for (let x = 0.7; x < p[0].len - 0.4; x += 0.97) m.box('stone', [R[0] + x - 0.2, -8.68, R[0] + x + 0.2, -8.6], m.h(6.15), m.h(6.55), TRIM); for (const f of [p[1], p[3]]) { const a = f === p[1] ? 0.9 : f.len - 3.6; m.panel('glass', f, a, a + 2.7, m.h(1.2), m.h(5.5), 0, '#ffffff', 0.95, PANE.curtain); for (const x of [a, a + 1.3, a + 2.6]) m.slab('stone', f, x, x + 0.1, m.h(1), m.h(5.7), -0.05, 0.06, '#f1eeea'); for (const y of [1, 2.6, 4.1, 5.5]) m.slab('stone', f, a, a + 2.7, m.h(y), m.h(y + 0.12), -0.05, 0.06, '#f1eeea'); }
  m.lights(w[0], 6.4, 12.4, 3, 1.3, 1.1, 4, PANE.room, '#f1eeea'); const q = m.flatted([[3.5, 6.6], [7.1, 6.6], [7.1, 8.8], [3.5, 8.8]], 6.9, { wall: W, edge: TRIM, roof: ROOF, over: 0.1 }); m.panel('stone', q[2], 1.2, 2.4, m.h(-0.2), m.h(2.2), 0.04, '#5b4334', 1, PLAIN); m.lights(q[2], 0.8, 2.8, 1, 1.2, 3.4, 5.4, PANE.room, '#f1eeea'); return m;
}

export function deaconess(site: Site): House {
  const m = new House(site), W = '#e4dccd', ROOF = '#42464a', FRAME = '#6a5a4b', C: Coat = { wall: W, roof: ROOF, edge: '#4a443e', over: 0.7, foot: '#9b958b' }; m.deep = 2.5;
  const n = m.hipped([-8.9, -3.8, 4.4, 3.9], 5.4, 7, C), w = m.hipped([4.3, -4.9, 8.9, 4.9], 5.6, 7.2, C), f = w[1]; for (const g of [n[0], n[2]]) m.lights(g, 1.2, 12, 5, 0.8, 2.3, 4.6, PANE.curtain, FRAME); m.lights(w[0], 0.8, 3.8, 1, 1, 1.4, 4, PANE.curtain, FRAME); m.lights(w[2], 0.8, 3.8, 1, 1, 1.4, 4, PANE.curtain, FRAME);
  for (const x of [3, 6.1]) m.slab('stone', f, x, x + 0.7, m.h(-0.4), m.h(3.4), 0, 0.7, W); m.slab('stone', f, 2.8, 7, m.h(3.4), m.h(3.85), 0, 0.85, '#d6cdbd'); m.panel('stone', f, 3.7, 6.1, m.h(0.3), m.h(3.4), 0.02, '#cfc6b5', 1, PLAIN); m.panel('stone', f, 4.1, 5.7, m.h(0.35), m.h(2.9), 0.06, '#7b4022', 1, PLAIN); for (const x of [4.2, 5]) for (const y of [0.55, 1.35, 2.15]) m.panel('stone', f, x, x + 0.62, m.h(y), m.h(y + 0.6), 0.08, '#8f4f2c', 1, PLAIN);
  for (let i = 0; i < 2; i++) m.box('stone', [8.9, -2.4 + i * 0.2, 10.1 - i * 0.45, 2.4 - i * 0.2], m.h(-0.4), m.h(0.17 + i * 0.17), '#77736d'); m.sign(f, 8.3, 2.7, 0.34, 'KAPELL', '#2d2b29', { middle: true }); m.chimney(5.6, 0, 6.5, 8.2, '#4a4a4a', 0.3); return m;
}

/** A white house under red tiles. Across the middle stands a higher one with carved open porches on two floors. */
export function sinsenFarm(site: Site): House {
  const m = new House(site), W = '#eceee6', T = '#f6f6f0', ROOF = '#96573f', FRAME = '#f8f8f4', C: Coat = { wall: W, roof: ROOF, edge: T, over: 0.6, foot: '#9a8f82' }; m.deep = 2.5;
  const w = m.pitched([-9, -4.7, 11.2, 7.1], 4.7, 8.5, 'u', C); for (const f of w) m.boards(f, 0.5, 4.5, '#cfd3ca', { step: 0.3 });
  for (const [a, b] of [[0.8, 5.4], [14.9, 19.4]]) { m.lights(w[0], a, b, 2, 1.05, 1.5, 3.4, PANE.room, FRAME); m.lights(w[0], a, b, 2, 0.8, -0.4, 0.2, PANE.room, FRAME); } m.lights(w[1], 1, 10.8, 3, 1.05, 1.5, 3.4, PANE.room, FRAME); m.lights(w[3], 1, 10.8, 3, 1.05, 1.5, 3.4, PANE.room, FRAME); m.lights(w[2], 1, 19.2, 6, 1.05, 1.5, 3.4, PANE.room, FRAME); m.lights(w[1], 4.4, 7.4, 1, 1, 5.3, 6.6, PANE.room, FRAME); m.lights(w[3], 4.4, 7.4, 1, 1, 5.3, 6.6, PANE.room, FRAME);
  m.flatted([[-11.2, 3.6], [-9, 3.6], [-9, 6.8], [-11.2, 6.8]], 3.1, { wall: W, roof: ROOF, edge: T });
  const a = -2.9, b = 5.2, s = m.shell([[a, -4.85], [b, -4.85], [b, 4], [a, 4]], 7.2, C), top = m.pitched([a, -7.2, b, 4], 7.2, 9.9, 'v', { ...C, over: 0.95 }, 6.7), f = s[0]; m.boards(f, 0.5, 7, '#cfd3ca', { step: 0.3 });
  for (const y of [1.2, 4.6]) { m.lights(f, 0.6, 2.9, 1, 1, y + 0.4, y + 2.1, PANE.room, FRAME); m.lights(f, 5.2, 7.5, 1, 1, y + 0.4, y + 2.1, PANE.room, FRAME); m.panel('glass', f, 3.45, 4.65, m.h(y - 0.4), m.h(y + 2.1), 0.05, '#ffffff', 0.9, PANE.room); } m.lights(top[0], 2.9, 5.2, 1, 1.6, 7.6, 8.7, PANE.room, FRAME, 0.05);
  m.box('stone', [a, -7.2, b, -4.8], m.h(-2), m.h(0.7), '#a39a8c'); m.box('stone', [a, -7.2, b, -4.8], m.h(3.7), m.h(3.95), T);
  for (const u of [a + 0.12, 0, 2.3, b - 0.12]) { m.post(u, -7.05, m.h(0.7), m.h(6.8), 0.09, T, 6); for (const d of [-1, 1]) for (const y of [3.7, 6.7]) { const o = m.at(top[0], u - a, 0, -0.15), q: [number, number][] = [[u - a, m.h(y)], [u - a + d * 0.75, m.h(y)], [u - a, m.h(y - 0.75)]]; if (u + d * 0.75 > a && u + d * 0.75 < b && o) m.shape('stone', top[0], d > 0 ? q.reverse() : q, -0.1, T); } }
  const rail = (p: [number, number], q: [number, number], y: number): void => { const e = House.face(p, q); for (const [k, l] of [[0.06, 0.14], [0.82, 0.92]]) m.slab('stone', e, 0, e.len, m.h(y + k), m.h(y + l), -0.05, 0.05, T); for (let x = 0.06; x < e.len; x += 0.16) m.slab('stone', e, x, x + 0.09, m.h(y + 0.1), m.h(y + 0.85), -0.02, 0.02, T, 1, false); };
  rail([a, -7.1], [b, -7.1], 3.95); rail([a, -4.9], [a, -7.1], 3.95); rail([b, -7.1], [b, -4.9], 3.95); rail([a, -7.1], [-0.4, -7.1], 0.7); rail([2.7, -7.1], [b, -7.1], 0.7); rail([a, -4.9], [a, -7.1], 0.7); rail([b, -7.1], [b, -4.9], 0.7); for (let i = 0; i < 7; i++) m.box('stone', [-0.7, -7.5 - i * 0.32, 3, -7.2], m.h(-1.2), m.h(0.5 - i * 0.19), '#dfe0d8');
  m.chimney(-4, 1.2, 8, 9.9, '#8b5a48'); m.chimney(7.4, 1.2, 8, 9.9, '#8b5a48'); return m;
}
