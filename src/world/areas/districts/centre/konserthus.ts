/** Oslo konserthus in Vika, from 1977: a tall body of pale granite on legs over its garage, strips of dark ribs by the corners, and the foyer of glass that crosses the street to the square. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import type { Plan } from '../../../jernbanetorget/kit';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function konserthus(site: Site): House {
  const m = new House(site), STONE = '#b7b6ad', RIB = '#43322d', DARK = '#2a2727', C: Coat = { wall: STONE, roof: '#77787a', edge: '#a3a29a' }, H = (y: number): number => m.h(y), UNDER = 4.9; m.deep = 3;
  /** Slabs of granite in upright rows of uneven breadth. */
  const slabs = (f: Face, x0: number, x1: number, y0: number, y1: number): void => { for (let x = x0, i = 0; x < x1 - 0.05; i++) { const e = Math.min(x1, x + [1.1, 1.4, 0.95, 1.25][i % 4]), cut = [2.6, 3.4, 2.9, 3.8, 2.2][(i * 3) % 5]; for (let y = y0 - ((i * 1.7) % 2.4), j = 0; y < y1; y += cut, j++) { const a = Math.max(y0, y), b = Math.min(y1, y + cut); if (b > a) m.panel('stone', f, x + 0.02, e - 0.02, H(a + 0.02), H(b - 0.02), 0.04, STONE, 0.93 + ((i * 7 + j * 5) % 9) * 0.014); } x = e; } };
  /** A strip of upright ribs of dark metal before dark glass. */
  const ribs = (f: Face, x0: number, x1: number, y0: number, y1: number): void => { m.panel('stone', f, x0, x1, H(y0), H(y1), 0.05, DARK); const n = Math.round((x1 - x0) / 0.62); for (let i = 0; i <= n; i++) { const x = x0 + (i / n) * (x1 - x0); m.slab('stone', f, x - 0.09, x + 0.09, H(y0), H(y1 + 0.25), 0, 0.6, RIB); } };
  /** The garage under a body: dark walls drawn in, and legs that lean in towards their feet. */
  const legs = (f: Face, step: number, x0 = 0, x1 = f.len): void => { const n = Math.max(1, Math.round((x1 - x0) / step)); for (let i = 0; i <= n; i++) { const x = x0 + 0.7 + (i / n) * (x1 - x0 - 1.4); m.shape('stone', f, [[x - 0.45, H(-3)], [x + 0.45, H(-3)], [x + 0.85, H(UNDER)], [x - 0.85, H(UNDER)]], 0.02, STONE, 0.92); } };
  const inset = (p: Plan, by: number): Plan => { const c = p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]); return p.map(([u, v]): [number, number] => { const l = Math.hypot(u - c[0], v - c[1]); return [u - ((u - c[0]) / l) * by, v - ((v - c[1]) / l) * by]; }); };

  // The great hall, and the lower rooms behind it.
  const P: Plan = [[-8.8, -36], [13.6, -13.8], [16.1, -15.1], [25.6, -6.1], [24.1, -3.3], [44.2, 16.6], [-30.6, 16.4]], w = m.flatted(P, 28.4, C, UNDER), B = box(-30.5, 16.4, 44.2, 36.5), b = m.flatted(B, 18.3, C, UNDER);
  m.flatted(box(17.2, 16.4, 26, 21.2), 28, C, 18);
  for (const p of [P, B]) { m.shell(inset(p, 1.6), UNDER, { wall: DARK }); m.prism(p, H(-3), H(UNDER)); m.tilt([...p].reverse().map(([u, v]): [number, number, number] => [u, v, UNDER]), '#4b4a48'); for (const f of p === P ? w : b) m.panel('glass', f, 0.6, f.len - 0.6, H(1.2), H(3.9), -2.2, '#ffffff', 0.5, PANE.dark); }
  const q = w[6], s = w[0], r = w[4]; for (const [f, x0, x1] of [[q, 0, 1.3], [q, 8.7, 47.6], [q, 55.3, 56.6], [s, 0, 1.3], [s, 9.3, s.len], [w[1], 0, w[1].len], [w[2], 0, w[2].len], [w[3], 0, w[3].len], [r, 0, r.len]] as const) slabs(f, x0, x1, UNDER, 27.9);
  ribs(q, 1.3, 8.7, UNDER, 28); ribs(q, 47.6, 55.3, UNDER, 28); ribs(s, 1.3, 9.3, UNDER, 28); slabs(b[1], 0, b[1].len, UNDER, 17.8); slabs(b[2], 0, b[2].len, UNDER, 17.8); slabs(b[3], 0, b[3].len, UNDER, 17.8);
  legs(q, 9, 0, 24); legs(s, 9); legs(r, 9); for (const f of [b[1], b[2], b[3]]) legs(f, 9); m.sign(q, 10.4, H(23.2) - site.ground, 1, 'OSLO KONSERTHUS', '#2b2a2a', { out: 0.12 });
  // Girders on the roof, side by side with the front.
  for (const [u, end] of [[-4, -21.5], [14, -9.2], [32, 3.6]]) { const g = (v: number, d: number): [number, number] => [u - 0.418 * v + d, v]; m.flatted([g(end, -0.45), g(end, 0.45), g(16, 0.45), g(16, -0.45)], 31.4, { wall: '#8b8c8b', roof: '#77787a', edge: '#77787a' }, 28.2); }

  // The foyer: between the hall and the square on the other side of the street, with the street under it.
  const F: Plan = [[-35.7, -36.5], [-12.6, -26.8], [-21.1, -6.5], [-44.2, -15.9]], f = m.shell(F, 15.9, { wall: DARK }, 6.2); m.cap(F, H(15.9), '#77787a'); m.tilt([...F].reverse().map(([u, v]): [number, number, number] => [u, v, 6.2]), '#3a312e'); m.prism(F, H(6.2), H(15.9));
  for (const g of [f[0], f[2]]) { m.panel('glass', g, 0, g.len, H(7.2), H(14.2), 0.06, '#ffffff', 0.85, PANE.curtain); const n = 34; for (let i = 0; i <= n; i++) { const x = (i / n) * g.len; m.slab('stone', g, x - 0.08, x + 0.08, H(6), H(15.2), 0, 0.5, RIB); } m.slab('stone', g, 0, g.len, H(15), H(16.1), 0, 0.55, RIB); }
  { const g = f[3], l = g.len; m.slab('stone', g, 0, l, H(13.6), H(16.1), 0, 0.9, RIB); for (const x of [0, l - 0.7]) m.slab('stone', g, x, x + 0.7, H(6), H(13.7), 0, 0.9, RIB); m.slab('stone', g, 0.7, l - 0.7, H(9.3), H(10), 0, 0.5, RIB);
    for (let i = 0; i < 5; i++) { const a = 0.7 + (i / 5) * (l - 1.4), e = a + (l - 1.4) / 5; m.panel('glass', g, a, e, H(10), H(13.6), 0.08, '#ffffff', 0.95, PANE.curtain); m.slab('stone', g, a - 0.08, a + 0.08, H(6.9), H(13.6), 0, 0.3, RIB); for (let k = 0; k < 4; k++) { const x = a + ((k + 0.5) / 4) * (e - a); m.panel('glass', g, x - 0.48, x + 0.48, H(6.9), H(9.3), 0.08, '#ffffff', 0.8, PANE.dark); } }
    m.sign(g, l / 2, 14.5, 0.75, 'OSLO KONSERTHUS', '#d9d4c8', { middle: true, out: 0.95 }); }
  for (const [u, v] of [[-17, -24.8], [-20.6, -16.2], [-24.2, -7.6], [-34.9, -33], [-38.4, -24.6], [-42, -16.2]]) m.post(u, v, H(-3), H(6.2), 0.38, RIB, 8); return m;
}
