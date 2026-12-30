/** The two clubs of Frognerkilen, Kongen (1907, altered 1910) and Dronningen (Andreas Bjercke and Georg Eliassen, 1931), and Dyna fyr (1875). */
import type { Face } from '../../../landmarks/builder';
import { PLAIN, face, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { ngon } from '../../stortorvet/kit';
import { House, box } from '../kit';

const WHITE = '#ffffff', WALL = '#f0efe9';

export function dronningen(site: Site): House {
  const m = new House(site), DARK = '#2c3335', ROOF = '#83878a', coat = { wall: WALL, edge: WALL, roof: ROOF, over: 0.12 }; m.deep = 5;
  /** An unbroken band of glass behind thin white posts. */
  const ribbon = (f: Face, y0: number, y1: number, x0 = 0.3, x1 = f.len - 0.3): void => { m.panel('stone', f, x0, x1, m.h(y0), m.h(y1), 0.02, DARK, 1, PLAIN); m.bays(f, x0, x1, m.h(y0 + 0.08), m.h(y1 - 0.08), 1.5, PANE.wide, 0.05); };
  // The deck on posts, and the glazed restaurant along the water.
  const D = box(-26, -18, 27, 17.5); m.cap(D, m.h(-0.15), '#7d6f60'); for (const [i, f] of [face([-26, -18], [27, -18]), face([27, -18], [27, 17.5]), face([27, 17.5], [-26, 17.5]), face([-26, 17.5], [-26, -18])].entries()) { m.slab('stone', f, 0, f.len, m.h(-0.6), m.h(-0.12), -0.3, 0, '#6a5e52'); for (let x = 0.6; x < f.len; x += 4) { const p = m.at(f, x, 0, -0.5); m.post(p[0], p[2], m.h(-6), m.h(-0.6), 0.18, '#4d443b', 6); } if (i !== 0) for (const y of [0.45, 0.95]) m.slab('stone', f, 0, f.len, m.h(y), m.h(y + 0.05), -0.16, -0.1, WHITE, 1, false); } m.prism(D, m.h(-6), m.h(-0.15));
  const low = m.flatted([[-13.3, -14], [-10.1, -15.7], [24.8, -15.7], [24.7, -5.9], [-13.3, -5.9]], 3.3, coat); for (const i of [0, 1, 2, 4]) ribbon(low[i], 0.75, 2.75);
  // Three floors with bands of windows, set back at the ends, and the bay on the balcony.
  const mid = m.flatted([[-13.3, -4], [-10, -6], [22.9, -6], [22.9, 15.5], [11.5, 15.6], [11.5, 13.7], [-9.7, 13.7], [-9.7, 9.5], [-13.3, 9.5]], 7.5, coat); for (const i of [0, 1, 2, 3, 5]) { ribbon(mid[i], 4.6, 6.5); if (i > 1) ribbon(mid[i], 0.9, 2.8); }
  const top = m.flatted([[-10, -5.4], [19.2, -5.4], [19.2, 12.8], [-9.7, 12.8]], 11.2, { ...coat, over: 0.5 }, 7.2); for (const f of top) ribbon(f, 8.2, 10.2, 1, f.len - 1); m.flatted(box(-8, -7.9, 15, -5.9), 7.2, { ...coat, wall: WALL }, 6.3);
  // The pavilion at the end is a square and a lozenge laid over each other.
  const S: Plan = [[-13.3, -4], [-13.3, 9.5], [-15.5, 12.3], [-18.1, 9.7], [-22, 9.7], [-22, 5.8], [-24.8, 3], [-22.1, 0.3], [-22.1, -3.5], [-18.2, -3.5], [-15.6, -6.4]]; S.reverse(); const s = m.flatted(S, 10.5, { ...coat, over: 0.35 }); for (const f of s) if (f.len < 10) { ribbon(f, 7.6, 9.7, 0.1, f.len - 0.1); ribbon(f, 4.4, 6.4, 0.1, f.len - 0.1); ribbon(f, 0.6, 2.8, 0.1, f.len - 0.1); }
  const t = m.flatted(box(-12, 0.8, -6, 5.2), 18.2, coat, 10); m.lights(t[0], 0.6, 5.4, 2, 1, 15, 16.2, PANE.sky); for (const [u, y] of [[-11.4, 23], [-19, 21]] as const) m.post(u, u > -12 ? 1.4 : 3, m.h(10), m.h(y), 0.07, WHITE, 6);
  for (const f of [top[0]]) for (let k = 0; k < 2; k++) m.crate('stone', f, 6 + k * 9, 8.4 + k * 9, m.h(11), m.h(12.2), -9, -7, '#a7abac');
  return m;
}

export function kongen(site: Site): House {
  const m = new House(site); m.deep = 6; const CU = '#75a48c', INK = '#3a2f2b', SLATE = '#4a4d4e', w = m.shell(box(-14, -10.5, 14, 10.5), 7.8, { wall: '#ecebe5', foot: '#cfcdc4' }), R = (a: number, b: number, dv = 0): Plan => box(-a, -b + dv, a, b + dv);
  for (const [i, f] of w.entries()) { const long = i % 2 === 0, n = long ? 9 : 6; m.lights(f, 0.8, f.len - 0.8, n, 1.35, 4.7, 7, PANE.nine, INK); for (let k = 0; k < n; k++) { const x = 0.8 + ((k + 0.5) / n) * (f.len - 1.6); if (long && k === 4) continue; m.blind('stone', f, x, 1.5, m.h(0.9), m.h(2.5), PANE.sky, INK, 0.1); } }
  // The outer stair, up from both sides to a door in the upper floor.
  { const f = w[3], c = f.len / 2; m.slab('stone', f, c - 1.2, c + 1.2, m.h(3.75), m.h(3.95), 0, 1.6, INK); m.panel('stone', f, c - 0.7, c + 0.7, m.h(3.95), m.h(6.6), 0.06, INK, 1, PLAIN); m.panel('stone', f, c - 0.55, c + 0.55, m.h(0), m.h(2.4), 0.06, INK, 1, PLAIN); for (const s of [-1, 1]) for (let k = 0; k < 12; k++) { const x = c + s * (1.35 + k * 0.42), y = 3.7 - k * 0.31; m.slab('stone', f, x - 0.21, x + 0.21, m.h(y - 0.12), m.h(y), 0.25, 1.5, INK); m.slab('stone', f, x - 0.02, x + 0.02, m.h(y), m.h(y + 0.9), 1.42, 1.48, INK, 1, false); } }
  // A low hipped roof, and on it a second one of copper with a lantern.
  for (const f of w) m.slab('stone', f, -0.9, f.len + 0.9, m.h(7.6), m.h(7.85), 0, 0.9, INK); m.loft(R(14.9, 11.4), m.h(7.8), R(9.6, 6, 0.6), m.h(11.6), SLATE); m.cap(R(9.6, 6, 0.6), m.h(11.6), CU);
  { const p = box(-9.4, -4.6, 9.4, 5.8), d = m.shell(p, 13, { wall: CU }, 11.4); for (const f of d) { m.lights(f, 0.5, f.len - 0.5, Math.round(f.len / 2.3), 1.3, 11.7, 12.7, PANE.nine); m.slab('stone', f, -0.25, f.len + 0.25, m.h(12.9), m.h(13.15), 0, 0.3, CU, 0.9); } m.cap(p, m.h(13.05), CU);
    const q = box(-5, -4.4, 5.3, 5.6), e = m.shell(q, 15.4, { wall: CU }, 13); for (const f of e) { m.lights(f, 0.6, f.len - 0.6, 3, 1.6, 13.4, 14.9, PANE.nine); m.slab('stone', f, -0.4, f.len + 0.4, m.h(15.3), m.h(15.6), 0, 0.45, CU, 0.9); m.shape('stone', f, [[f.len / 2 - 1.8, m.h(15.6)], [f.len / 2 + 1.8, m.h(15.6)], [f.len / 2, m.h(16.5)]], 0.3, CU); } m.loft(box(-5.4, -4.8, 5.7, 6), m.h(15.5), box(-1.6, -1.1, 1.9, 2.3), m.h(16.7), CU);
    m.lathe('stone', [0.15, 0.6], [[1.05, m.h(16.5)], [1.05, m.h(18.6)], [1.4, m.h(18.7)], [1.1, m.h(19.3)], [0.3, m.h(19.9)], [0, m.h(20.6)]], CU, 10); m.sign(face([-9.4, -4.6], [-5, -4.6]), 0.5, 13.3, 0.9, 'Klub', '#c9ddd2', { out: 0.05 }); }
  m.block([-14, -10.5, 14, 10.5], m.h(-4), m.h(8)); m.flatted([[8, 10.4], [14, 10.4], [14, 13.6], [8, 13.6]], 3.4, { wall: '#ecebe5', edge: INK });
  return m;
}

export function dyna(site: Site): House {
  const m = new House(site), RED = '#c33a35', SLATE = '#777c78', ROCK = '#9c7b69'; m.deep = 5;
  // A wall of granite round the skerry with a white parapet, and the terrace inside.
  const B: Plan = [[-13, -3.4], [-6.4, -5.2], [6, -4.8], [12.5, -2.6], [13, 2], [7, 5.2], [-6, 5.4], [-12.6, 4.6]], b = m.shell(B, 2.5, { wall: ROCK, layer: 'yellow' }); m.cap(B, m.h(2.5), '#b9b5aa'); for (const [i, f] of b.entries()) if (i !== 2) m.slab('stone', f, 0, f.len, m.h(2.5), m.h(3.4), -0.18, 0.05, WHITE); m.prism(B, m.h(-5), m.h(2.5));
  const w = m.shell(box(-5.6, -3.7, 2.7, 4.4), 7.4, { wall: WHITE, foot: '#8d7a6c' }, 2.4); for (const f of w) { for (let x = 0.3; x < f.len; x += 0.3) m.panel('stone', f, x, x + 0.03, m.h(3), m.h(7.4), 0.015, '#dcdcd6', 1, PLAIN); m.lights(f, 0.8, f.len - 0.8, 3, 0.95, 4.2, 6.1, PANE.nine, WHITE); }
  m.hipped([-5.6, -3.7, 2.7, 4.4], 7.4, 10.7, { wall: WHITE, roof: SLATE, edge: WHITE, over: 0.55 }, 7.3, 3); m.box('stone', [0.3, 0, 1.1, 0.8], m.h(9), m.h(11.8), WHITE);
  const a = m.pitched([2.6, -2.2, 6.6, 2.7], 5.6, 7.9, 'u', { wall: WHITE, roof: SLATE, edge: WHITE, over: 0.4 }, 2.4); m.lights(a[1], 0.7, 4.2, 2, 1.1, 3.6, 5.2, PANE.nine, WHITE); m.lights(a[0], 0.4, 3.6, 2, 1, 3.6, 5.2, PANE.nine, WHITE);
  // The lantern in the corner under its red cap, and the bell turret over it.
  const C: [number, number] = [-6.1, -1], oct = (r: number): Plan => ngon(C[0], C[1], r, 8, Math.PI / 8); m.loft(oct(1.9), m.h(3.6), oct(1.9), m.h(4.5), WHITE, false); m.cap([...oct(1.9)].reverse(), m.h(3.6), '#c8c8c2', 0.8, 'stone'); m.loft(oct(1.35), m.h(4.5), oct(1.35), m.h(6), '#aebfc6', false); for (const [u, v] of oct(1.4)) m.post(u, v, m.h(4.4), m.h(6.1), 0.06, WHITE, 5); m.spire(oct(1.95), m.h(5.9), m.h(7.9), RED); m.post(-7.6, -1, m.h(2), m.h(3.6), 0.1, RED, 6);
  m.shell(box(-5.4, -1.7, -3.9, -0.2), 11.2, { wall: WHITE }, 8); for (const f of [face([-5.4, -1.7], [-3.9, -1.7]), face([-3.9, -1.7], [-3.9, -0.2]), face([-3.9, -0.2], [-5.4, -0.2]), face([-5.4, -0.2], [-5.4, -1.7])]) m.blind('stone', f, 0.75, 0.7, m.h(9.9), m.h(11), PANE.dark, WHITE, 0.08); m.loft(box(-5.75, -2.05, -3.55, 0.15), m.h(11.1), box(-4.95, -1.25, -4.35, -0.65), m.h(12), SLATE); m.spire(box(-4.95, -1.25, -4.35, -0.65), m.h(11.9), m.h(13.4), SLATE); m.post(-4.65, -0.95, m.h(13.2), m.h(14.2), 0.03, '#33322f', 5);
  m.post(9.5, 0.5, m.h(2), m.h(15), 0.08, WHITE, 6); m.slab('stone', face([13, 0], [18.5, 1.5]), 0, 5.7, m.h(2.2), m.h(2.45), -0.6, 0.6, '#6a5e52');
  for (const [u, v] of [[-10.5, -1.4], [-10.5, 1.4], [-8.4, 2.8], [4, 4.3], [6.5, 4]]) { m.post(u, v, m.h(2.4), m.h(3.2), 0.06, WHITE, 5); m.lathe('stone', [u, v], [[0, m.h(3.18)], [0.5, m.h(3.2)], [0, m.h(3.26)]], WHITE, 8); }
  return m;
}
