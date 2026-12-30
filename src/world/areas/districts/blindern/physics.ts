/** Fysikkbygningen at Blindern: two blocks of red brick round light yards, joined by a long wing with a tower in the middle, where the great window over the main door is framed by ivy. The sides towards the yards and the hill are guessed. */
import type { Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

type Wall = ReturnType<House['flatted']>[number];

export function physics(site: Site): House {
  const m = new House(site, false), C: Coat = { wall: '#c9836a', layer: 'brick', roof: '#6d6a66', edge: '#8a8780' }, T: Coat = { ...C, edge: '#a86a55' }, IVY = '#456b2f', H = (y: number): number => m.h(y); m.deep = 6;
  /** Single windows with white frames in rows, one for every 2.6 m; `tops`: how high the rows end. */
  const rows = (f: Wall, tops: readonly number[], a = 1.2, b = f.len - 1.2): void => {
    const n = Math.max(1, Math.round((b - a) / 2.6)), s = (b - a) / n;
    for (const t of tops) for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * s, h = t < 3 ? 1.1 : 1.75; m.panel('stone', f, x - 0.88, x + 0.88, H(t - h - 0.1), H(t + 0.1), 0.02, '#e8e5de'); m.panel('glass', f, x - 0.78, x + 0.78, H(t - h), H(t), 0.04, '#ffffff', 0.86 + 0.04 * ((i * 5 + Math.round(t)) % 4), (i * 7 + Math.round(t)) % 5 ? PANE.two : PANE.curtain); }
  };
  const FOUR = [17.7, 14, 10.3, 6.6, 2.5];
  // The two blocks, each round its yard.
  for (const s of [-1, 1]) {
    const lo = s > 0 ? 27.5 : -68.6, hi = lo + 41.1, y0 = s > 0 ? 38.4 : -58.4, y1 = s > 0 ? 57.6 : -38.4, u0 = s > 0 ? -11.8 : -9.8, u1 = 8.2, floor = s > 0 ? 8.7 : -0.7, inner = s > 0 ? [17.7, 14] : [17.7, 14, 10.3, 6.6];
    const w = m.flatted(box(-23.3, lo, u0, hi), 20, C), e = m.flatted(box(u1, lo, 19.3, hi), 20, C), a = m.flatted(box(u0, lo, u1, y0), 19.95, C), b = m.flatted(box(u0, y1, u1, hi), 19.95, C);
    rows(w[3], FOUR); rows(e[1], FOUR); for (const [p, q, r] of [[w[0], e[0], a[0]], [e[2], w[2], b[2]]]) { rows(p, FOUR, 1.2, p.len); rows(q, FOUR, 0, q.len - 1.2); rows(r, FOUR, 0, r.len); }
    m.cap(box(u0, y0, u1, y1), H(floor), '#77756f'); rows(w[1], inner, y0 - lo + 0.5, y1 - lo - 0.5); rows(e[3], inner, hi - y1 + 0.5, hi - y0 - 0.5); rows(a[2], inner); rows(b[0], inner);
    // What stands on the roofs, and in the yards.
    if (s > 0) { m.flatted(box(-20.5, 43, -11.9, 53), 23.2, C, 19); m.flatted(box(9, 44.5, 16.5, 53), 23.2, C, 19); for (let i = 0; i < 4; i++) m.box('stone', [-6.5 + i * 3.4, 42, -4.7 + i * 3.4, 54], H(8.7), H(9.2), '#b9c4c6'); }
    else { m.flatted(box(3.6, y0, u1, y1), 12.2, C, -1); m.box('stone', [-19, -49, -11, -36], H(19.8), H(22), '#8c8f90'); }
  }
  // The wing between them, and lower rooms along it on the side of the court.
  for (const [v0, v1] of [[-27.5, -9.7], [9.7, 27.5]] as const) { const w = m.flatted(box(8, v0, 18.6, v1), 20.2, C), l = m.flatted(box(3.6, v0, 8, v1), 17.2, C); rows(w[1], FOUR, 1, w[1].len - 1); rows(l[3], [14.6, 10.9, 7.2, 3.2], 0.6, l[3].len - 0.6); }
  // The tower: its great window with a roof over the door, the stairs, and the row of windows at the top.
  const t = m.flatted(box(0.3, -9.7, 19.8, 9.7), 28.2, T), f = t[3], x = f.len / 2;
  for (const g of [f, t[1]]) for (const [a, b, n] of [[-8.4, -4.7, 3], [-4, 4, 7], [4.7, 8.4, 3]]) { m.panel('stone', g, x + a - 0.08, x + b + 0.08, H(23.7), H(25.7), 0.02, '#e8e5de'); for (let i = 0; i < n; i++) m.panel('glass', g, x + a + (i / n) * (b - a) + 0.05, x + a + ((i + 1) / n) * (b - a) - 0.05, H(23.8), H(25.6), 0.04, '#ffffff', 0.95, PANE.one); }
  for (const g of [t[0], t[2]]) rows(g, [25.6], 3, g.len - 3);
  m.panel('stone', f, x - 3.95, x + 3.95, H(1.9), H(15.7), 0.02, '#23282b'); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) m.panel('glass', f, x - 3.8 + i * 1.27 + 0.05, x - 3.8 + (i + 1) * 1.27 - 0.05, H(7.7 + j * 1.95), H(7.7 + (j + 1) * 1.95 - 0.12), 0.04, '#ffffff', 0.7 + 0.1 * ((i + j) % 3), PANE.dark);
  m.lights(f, x - 3.6, x + 3.6, 5, 1.3, 2.2, 6.4, PANE.room); m.slab('stone', f, x - 5.2, x + 5.2, H(6.9), H(7.2), 0, 2.3, '#6f9684'); for (const d of [-4.8, 4.8]) { const p = m.at(f, x + d, 0, 2); m.post(p[0], p[2], H(1.5), H(6.9), 0.09, '#3c4346', 8); }
  for (let i = 0; i < 12; i++) m.box('stone', [-2.6 - (12 - i) * 0.36, -6, 0.3, 6], H(-1.5), H(0.17 * (i + 1)), i % 2 ? '#aaa69d' : '#b6b2a8'); m.block([-3.5, -6, 0.3, 6], H(-1.5), H(1.9));
  const ivy = (g: Wall, p: readonly (readonly [number, number])[], from = 0): void => m.shape('stone', g, p.map(([a, y]): [number, number] => [from + a, H(y)]), 0.06, IVY);
  ivy(f, [[0, -1], [5.55, -1], [5.75, 15.8], [6.6, 16.4], [6.2, 19.4], [4, 20.6], [2.1, 19.7], [0.9, 20.9], [0, 20.4]]); ivy(f, [[13.7, -1], [19.4, -1], [19.4, 20.7], [18.2, 21.1], [16.6, 19.6], [14.9, 20.5], [13, 19.2], [12.9, 16.6], [13.65, 15.8]]); ivy(f, [[6.4, 16], [13.1, 16], [13.1, 18.9], [11.6, 18.2], [9.9, 19], [8.1, 18.1], [6.4, 19]]);
  { const [l, r] = [House.face([3.55, 27.5], [3.55, 9.7]), House.face([3.55, -9.7], [3.55, -27.5])]; ivy(l, [[17.8, -1], [17.8, 13.5], [16.2, 13], [15.4, 11.3], [14.2, 11.6], [14.6, 9], [16.2, 7.6], [15.6, 4], [16.4, -1]]); ivy(r, [[0, -1], [1.6, -1], [2, 5], [1.5, 7.6], [3.3, 9.4], [3.6, 12.2], [1.8, 12.4], [1.2, 14], [0, 13.8]]); }
  // Two round stairs up along the back of the tower.
  for (const v of [-7, 7]) { const p: Plan = Array.from({ length: 9 }, (_, i): [number, number] => { const a = -Math.PI / 2 + (i / 8) * Math.PI; return [19.8 + 2.9 * Math.cos(a), v + 2.6 * Math.sin(a)]; }), w = m.shell(p, 22.8, C); m.cap(p, H(22.8), '#6d6a66'); m.prism(p, H(-6), H(22.8)); for (let y = 3; y < 21; y += 3.6) for (const i of [2, 5]) m.panel('glass', w[i], 0.15, w[i].len - 0.15, H(y), H(y + 1.6), 0.03, '#ffffff', 0.9, PANE.dark); }
  { const g = t[1]; m.panel('stone', g, x - 3.2, x + 3.2, H(4.5), H(21), 0.02, '#2b3134'); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) m.panel('glass', g, x - 3.1 + i * 1.55 + 0.05, x - 3.1 + (i + 1) * 1.55 - 0.05, H(4.7 + j * 3.25), H(4.7 + (j + 1) * 3.25 - 0.3), 0.04, '#ffffff', 0.9, PANE.two); }
  // A low round room at the north corner.
  { const p: Plan = Array.from({ length: 9 }, (_, i): [number, number] => { const a = -Math.PI / 2 + (i / 8) * Math.PI; return [19.2 + 4 * Math.cos(a), 65.3 + 3.3 * Math.sin(a)]; }); m.shell(p, 2.2, C); m.cap(p, H(2.2), '#8d8b85'); m.prism(p, H(-6), H(2.2)); }
  return m;
}
