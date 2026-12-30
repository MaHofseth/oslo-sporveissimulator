/** Torggata Bad (1925-1932), the fire station at Briskeby and the old synagogue in Calmeyers gate, now Jødisk museum. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

/** The bath: three floors of cream plaster round a yard, and eight yellow columns towards the square. */
export function bath(site: Site): House {
  const m = new House(site), W = '#ecdfbd', BASE = '#c07a4c', OR = '#d9823f', Y = '#e6b24a', DARK = '#3f4a44', C: Coat = { wall: W, roof: '#7a5140', edge: OR, over: 0.7, foot: '#9a8f82' }; m.deep = 4;
  const front = m.hipped([15.8, -21.4, 29.9, 25.8], 13.2, 18.2, C, undefined, 32), side = m.hipped([-29.4, 13.8, 22, 25.8], 13.2, 16.2, C, undefined, 42), west = m.pitched([-20.2, -24.6, -9.6, 8.1], 13.4, 16.6, 'v', { ...C, over: 0.3 });
  const back = m.flatted([[-19.9, -25.6], [16.5, -22.4], [16.5, -14.5], [-19.5, -14.5]], 13.2, C); m.tilt([[17, -22.8, 13.3], [-20, -26, 13.3], [-18, -19.8, 16], [17, -18.2, 16]], '#7a5140'); m.tilt([[-19, -14.2, 13.3], [17, -14.2, 13.3], [17, -18.2, 16], [-18, -19.8, 16]], '#7a5140');
  m.flatted([[-10, -15], [16, -15], [16, -8.6], [-10, -8.6]], 11, C); m.flatted([[-13, -8.6], [16.2, -8.6], [16.2, 14.2], [-13, 14.2]], 14.8, { ...C, over: 0, edge: '#8d8a84' }); m.pitched([-9.8, -1.6, 14.6, 4.6], 16.2, 17.8, 'u', { ...C, wall: '#a9b1ae', roof: '#75807f', metal: true, over: 0.1 }, 14.6);
  // The ground floor is brown and has round heads; two floors of windows over it, small ones under the eaves.
  const dress = (f: typeof front[0], n: number, skip?: [number, number]): void => {
    m.panel('stone', f, 0, f.len, site.ground - 3.8, m.h(4.3), 0.06, BASE, 1, PLAIN); m.slab('stone', f, 0, f.len, m.h(4.3), m.h(4.6), 0, 0.16, W); m.slab('stone', f, -0.3, f.len + 0.3, m.h(12.3), m.h(13), 0, 0.45, OR);
    for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n) * f.len; m.arched(f, x, 1.7, skip && x > skip[0] && x < skip[1] ? 0.1 : 1, 3.7, PANE.nine, W, 0.12); for (const [y, z] of [[5.6, 7.6], [9.2, 11]]) m.lights(f, x - 0.8, x + 0.8, 1, 1.3, y, z, PANE.nine, DARK); }
  };
  { const f = front[1], c = f.len / 2; dress(f, 13, [c - 13, c + 13]);
    for (let i = 0; i < 8; i++) { const x = c + (i - 3.5) * 3.63, p = m.at(f, x, 0, 0.75); m.slab('stone', f, x - 0.75, x + 0.75, m.h(-0.6), m.h(1.4), 0, 1.5, '#b59a78'); m.lathe('stone', [p[0], p[2]], [[0.68, m.h(1.4)], [0.62, m.h(2)], [0.6, m.h(7)], [0.5, m.h(11.5)], [0.7, m.h(11.9)], [0.72, m.h(12.3)]], Y, 10); }
    m.slab('stone', f, c - 14.2, c + 14.2, m.h(12.2), m.h(13.1), 0, 1.6, OR); for (let i = 0; i < 6; i++) { const x = c + (i - 2.5) * 3.63 + (i < 3 ? -3.63 : 3.63) * 0.5; if (i % 2 === 0) m.slab('stone', f, x - 1, x + 1, m.h(3), m.h(3.25), 0.1, 1.2, '#2f55a0'); } m.slab('stone', f, c - 15, c + 15, m.h(-1), m.h(-0.1), 0, 1.7, '#a8a197'); }
  dress(front[0], 4); dress(side[2], 12); dress(side[3], 3); dress(back[0], 9); dress(west[3], 7);
  for (let i = 0; i < 9; i++) for (const s of [0, 1]) { const v = -13 + i * 4.2, u = 26.6 - s * 1.7, y = 13.2 + (29.9 - u) * 0.71 + 0.32; m.tilt([[u + 0.5, v + 0.45, y - 0.3], [u + 0.5, v - 0.45, y - 0.3], [u - 0.5, v - 0.45, y + 0.42], [u - 0.5, v + 0.45, y + 0.42]], '#b9cdd6'); }
  for (const [u, v] of [[20, 12], [-14, -18], [-14, 2], [5, 20]]) m.chimney(u, v, 14.5, 18.9, '#a08068', 0.6); return m;
}

/** The fire station: a high block of brick without a window over a low floor of garages, and a wing at each end. */
export function briskeby(site: Site): House {
  const m = new House(site, false), W = '#e0a896', CON = '#b7b3aa', C: Coat = { wall: W, layer: 'brick', roof: '#6b6d6c', edge: '#8c5144', foot: CON }, DARK = '#4d4a47'; m.deep = 4;
  const hall = m.flatted([[-17.2, -5.4], [9.4, -5.4], [9.4, 6.6], [-17.2, 6.6]], 15.4, C), low = m.flatted([[-17.5, -7.6], [9.7, -7.6], [9.7, -5.2], [-17.5, -5.2]], 6.9, { ...C, edge: CON }), a = m.flatted([[-25, -5.3], [-17, -5.3], [-17, 7.2], [-25, 7.2]], 7.3, { ...C, edge: CON }), b = m.flatted([[9.2, -5.1], [25, -5.1], [25, 7.6], [9.2, 7.6]], 7.4, { ...C, edge: CON }); m.flatted([[9.7, -7.4], [15.6, -7.4], [15.6, -5], [9.7, -5]], 3.4, { ...C, edge: CON });
  { const f = low[0]; m.panel('stone', f, 0, f.len, m.h(-1.4), m.h(3.4), 0.05, CON, 1, PLAIN); for (let i = 0; i < 6; i++) { const x = 2.3 + i * 4.5; m.slab('stone', f, x - 2.25, x - 1.95, m.h(-1.2), m.h(6.7), 0, 0.14, CON); m.panel('stone', f, x - 1.7, x + 1.9, m.h(-1), m.h(3), 0.08, '#8f9694', 1, PLAIN); for (const y of [0.2, 1.4]) m.panel('glass', f, x - 1.5, x + 1.7, m.h(y), m.h(y + 0.8), 0.1, '#ffffff', 0.8, PANE.strip); m.lights(f, x - 1.2, x + 1.4, 1, 1.2, 4.6, 5.8, PANE.wide, CON); } m.slab('stone', f, 0, f.len, m.h(3.4), m.h(3.8), 0, 0.2, CON); }
  for (const w of [a, b]) for (const f of w) { const n = Math.max(2, Math.round(f.len / 3.6)); m.lights(f, 0.6, f.len - 0.6, n, 1.7, 4.6, 6, PANE.wide, CON); m.lights(f, 0.6, f.len - 0.6, n, 1.7, 1.2, 2.6, PANE.wide, CON); m.slab('stone', f, 0, f.len, m.h(3.4), m.h(3.7), 0, 0.12, CON); }
  { const f = b[1], x = f.len / 2; m.slab('stone', f, x - 2.4, x + 2.4, m.h(3.5), m.h(3.8), 0, 1.3, CON); m.slab('stone', f, x - 2.4, x + 2.4, m.h(4.6), m.h(4.7), 1.2, 1.3, DARK, 1, false); m.shape('stone', f, Array.from({ length: 14 }, (_, i): [number, number] => [x + 0.7 * Math.cos((i / 7) * Math.PI), m.h(1.9) + 0.7 * Math.sin((i / 7) * Math.PI)]), 0.08, DARK); }
  for (const f of [hall[0], hall[2]]) for (let i = 1; i < 8; i++) m.slab('brick', f, i * 3.32 - 0.12, i * 3.32 + 0.12, m.h(14.4), m.h(15.2), 0, 0.12, '#c58f7f', 1, false); { const f = hall[2]; m.lights(f, 1, f.len - 1, 7, 1.7, 4.6, 6, PANE.wide, CON); m.lights(f, 1, f.len - 1, 7, 1.7, 1.2, 2.8, PANE.wide, CON); }
  for (const u of [-14, -9, -3, 4]) m.tube([{ p: [u, m.h(15.2), 2], r: 0.05 }, { p: [u, m.h(17.4), 2], r: 0.03 }], DARK, 4); return m;
}

/** The old synagogue: red plaster and high white windows in two rows, under a roof that falls one way. */
export function synagogue(site: Site): House {
  const m = new House(site), W = '#c9674a', T = '#d98a6c', C: Coat = { wall: W, roof: '#5d5a58', metal: true, edge: '#8d4a38', over: 0.25, foot: '#b9b4aa' }, WHITE = '#f0ede4'; m.deep = 3;
  const a = m.lean([-11.2, -4.9, 10.9, 8.6], 8.9, 13, 'v', C), b = m.lean([7.4, -8.7, 11.3, -4.8], 8.7, 8.9, 'v', C);
  for (const [f, p, q, n] of [[a[0], 0.6, 18.2, 7], [a[1], 0.6, 12.8, 5], [a[3], 0.6, 12.8, 5], [b[3], 0.3, 3.7, 1], [b[1], 0.3, 3.7, 1]] as const) {
    m.panel('stone', f, 0, f.len, m.h(-2), m.h(1.4), 0.07, '#b9b4aa', 1, PLAIN); m.lights(f, p, q, n, 0.9, 0.2, 0.95, PANE.nine, WHITE, 0.09); m.lights(f, p, q, n, 1.35, 2.2, 4.5, PANE.nine, WHITE); m.lights(f, p, q, n, 1.35, 5.6, 7.7, PANE.nine, WHITE);
    m.slab('stone', f, 0, f.len, m.h(4.95), m.h(5.2), 0, 0.12, T); for (let i = 0; i <= n; i++) { const x = p + (i / n) * (q - p); m.slab('stone', f, x - 0.22, x + 0.22, m.h(1.4), m.h(8.2), 0, 0.12, T); } m.slab('stone', f, 0, f.len, m.h(8.2), m.h(8.6), 0, 0.2, T);
  }
  { const f = b[0]; m.panel('stone', f, 1.2, 2.7, m.h(1.1), m.h(4.2), 0.06, '#c8802f', 1, PLAIN); m.panel('glass', f, 1.35, 2.55, m.h(3.4), m.h(4), 0.08, '#ffffff', 0.9, PANE.nine); for (let i = 0; i < 6; i++) m.slab('stone', f, 1, 2.9, m.h(-0.6), m.h(1.1 - i * 0.18), i * 0.3, i * 0.3 + 0.3, '#a5a198'); m.lights(f, 1.2, 2.7, 1, 1.3, 5.6, 7.7, PANE.nine, WHITE); }
  return m;
}
