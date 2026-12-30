/** The shopping centre at Østerås by the end of the metro: a floor of glass behind pillars, and over it a box with a round corner in black sheet and gold, with a block of flats behind. */
import type { Site } from '../../churches/plan';
import { PLAIN } from '../../../jernbanetorget/kit';
import { PANE } from '../../lmeast/textures';
import { House, box } from '../kit';

type Pt = [number, number];
const BLACK = '#2c2e30', GOLD = '#c9a02f', MESH = '#8e7434', GREY = '#b3afa9', PLASTER = '#aaa59f';

/** u runs north along the road, and v west, away from it. */
export function osterasSenter(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y); m.deep = 5;
  // The low part behind and to the sides.
  const back = m.flatted([[19.3, -7.2], [19.3, -3.1], [17.3, -3.1], [17.3, 16.3], [-13.4, 16.3], [-13.4, 17.2], [-16.7, 17.2], [-16.7, 7.1], [-18.6, 7.1], [-18.6, -9.1], [-16.6, -9.1], [-16.6, -14.4], [13.3, -14.4], [13.3, -7.2]], 6.7, { wall: GREY, roof: '#6d6f70', edge: BLACK });
  for (const f of [back[0], back[3]]) m.lights(f, 0.8, f.len - 0.8, Math.max(1, Math.round(f.len / 4)), 2.4, 4, 5.7, PANE.one, BLACK); m.lights(back[2], 2, 17, 3, 3, 0.4, 3, PANE.dark, BLACK);
  // The front to the road: shop windows set back behind pillars.
  const f = House.face([-16.6, -14.4], [13.3, -14.4]), n = 13, x = f.len / n; for (let i = 0; i < n; i++) m.panel('glass', f, i * x + 0.08, (i + 1) * x - 0.08, H(-0.6), H(2.7), 0.05, '#ffffff', 0.9, i % 4 === 1 ? PANE.one : PANE.dark);
  for (let i = 0; i < 8; i++) m.box('stone', [-16.3 + i * 3.6, -17, -15.7 + i * 3.6, -16.4], H(-4), H(2.8), '#a8a7a4'); m.box('stone', [11.2, -14.6, 11.8, -14], H(-4), H(2.8), '#a8a7a4');
  // South of the box the upper floor is a band of dark glass between black sheets.
  const s = m.flatted([[-16.6, -17.2], [-1.6, -17.2], [-1.6, -13], [-16.6, -13]], 6.5, { wall: GREY, roof: '#6d6f70', edge: BLACK }, 2.8); m.tilt([[-16.6, -13, 2.8], [-1.6, -13, 2.8], [-1.6, -17.2, 2.8], [-16.6, -17.2, 2.8]], '#8d8c89'); m.panel('stone', s[0], 0, s[0].len, H(2.8), H(3.3), 0.05, BLACK); m.lights(s[0], 0.1, s[0].len - 0.1, 9, 1.5, 3.5, 5.5, PANE.one, BLACK, 0.05); m.panel('stone', s[3], 0, s[3].len, H(2.8), H(3.3), 0.05, BLACK); m.lights(s[3], 0.2, s[3].len - 0.2, 2, 1.6, 3.5, 5.5, PANE.one, BLACK);
  // The box: black at the foot and at the top, plates of gold between, some of them pierced.
  const arc = Array.from({ length: 9 }, (_, i): Pt => { const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2); return [7.6 + 6.1 * Math.cos(a), -11.5 + 6.1 * Math.sin(a)]; }), p: Pt[] = [[-1.6, -17.6], ...arc, [13.7, -2], [-1.6, -2]], w = m.flatted(p, 7.7, { wall: BLACK, roof: '#5d5f60', edge: BLACK }, 2.8); m.tilt([...p].reverse().map(([u, v]): [number, number, number] => [u, v, 2.8]), '#8d8c89');
  let k = 0; for (const g of w.slice(0, 10)) { const c = Math.max(1, Math.round(g.len / 1.15)), z = g.len / c; for (let i = 0; i < c; i++, k++) { m.panel('stone', g, i * z + 0.02, (i + 1) * z - 0.02, H(3.35), H(5.65), 0.05, k % 7 === 2 || k % 7 === 5 ? MESH : GOLD, 0.94 + 0.03 * (k % 3), PLAIN); for (const [a, b] of [[2.85, 3.3], [5.7, 7.35]]) m.slab('stone', g, i * z - 0.02, i * z + 0.02, H(a), H(b), 0, 0.05, '#404345', 1, false); } }
  m.sign(w[0], 0.5, 6.05, 0.85, 'ØSTERÅS SENTER', '#f3f3f0', { bold: 0.5 });

  // The flats over the southern end: three floors, windows round the corners in black sheet, and balconies cut into the walls.
  const T = 16.3, t = m.flatted(box(-18.4, -9, -3.4, 7), T, { wall: PLASTER, roof: '#66686a', edge: BLACK }, 6.4);
  for (const q of t) {
    const L = q.len; for (let i = 0; i < 3; i++) { const y = 6.9 + i * 3.05; for (const [a, b] of [[0, 1.9], [L - 1.9, L]]) { m.panel('stone', q, a, b, H(y - 0.3), H(y + 2.75), 0.03, BLACK); m.panel('glass', q, a + 0.12, b - 0.12, H(y + 0.75), H(y + 2.35), 0.05, '#ffffff', 0.92, PANE.one); } m.panel('stone', q, L / 2 - 1.8, L / 2 + 1.8, H(y), H(y + 2.6), 0.03, '#3a3b3c'); m.panel('glass', q, L / 2 - 0.2, L / 2 + 1.5, H(y + 0.1), H(y + 2.2), 0.05, '#ffffff', 0.85, PANE.dark); m.slab('stone', q, L / 2 - 1.9, L / 2 + 1.9, H(y - 0.15), H(y + 0.95), 0.5, 0.65, PLASTER, 1, false); m.slab('stone', q, L / 2 - 1.9, L / 2 + 1.9, H(y - 0.15), H(y + 0.02), 0, 0.65, PLASTER, 1, false); }
    m.slab('stone', q, 0, L, H(T - 1), H(T + 0.05), 0, 0.12, BLACK);
  }
  m.box('stone', [-12.5, -3, -9, 1], H(T), H(T + 1), '#85888a'); for (const [u, v] of [[-5, -7.5], [-9.5, -8], [-16.5, -6], [-5.5, 4]]) { m.post(u, v, H(T), H(T + 2.6), 0.04, '#7c8083', 5); m.box('stone', [u - 0.12, v - 0.16, u + 0.12, v + 0.02], H(T + 1.1), H(T + 2.6), '#c4c7c8'); }
  return m;
}
