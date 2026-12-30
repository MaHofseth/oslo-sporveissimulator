/** Three houses of red and yellow in the streets north of the centre: Adventkirken Betel on its corner with the roof cut off like a pyramid's (1885), Kurbadet beside it, and the hall of Den Frie Evangeliske Forsamling in Møllergata. Yards and backs are guessed. */
import type { Face } from '../../../landmarks/builder';
import type { Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

const RED = '#d4694b', TRIM = '#cfae9b', DEEP = '#b48d79', CREAM = '#e9e0cf', FOOT = '#93857c', ROOF = '#666b6f', WOOD = '#6b3f2c';
const BRICK: Coat = { wall: RED, layer: 'brick', roof: ROOF, edge: '#3d4042' };

/** A window with a flat frame of cream round it, and if wanted a small roof over it. */
const pane = (m: House, f: Face, x: number, w: number, y0: number, y1: number, hood = false): void => {
  m.slab('stone', f, x - w / 2 - 0.24, x + w / 2 + 0.24, m.h(y0 - 0.05), m.h(y1 + 0.24), 0, 0.07, CREAM); m.panel('glass', f, x - w / 2, x + w / 2, m.h(y0), m.h(y1), 0.09, '#ffffff', 0.9, y1 - y0 > 2.6 ? PANE.nine : PANE.two);
  if (hood) { m.slab('stone', f, x - w / 2 - 0.36, x + w / 2 + 0.36, m.h(y1 + 0.32), m.h(y1 + 0.56), 0, 0.26, TRIM); m.slab('stone', f, x - w / 2 - 0.42, x + w / 2 + 0.42, m.h(y1 + 0.56), m.h(y1 + 0.64), 0, 0.34, DEEP); }
};
/** A band along a wall with knobs on it. */
const studs = (m: House, f: Face, x0: number, x1: number, y: number): void => { m.slab('stone', f, x0, x1, m.h(y), m.h(y + 0.3), 0, 0.1, TRIM); for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.42) m.panel('stone', f, x - 0.07, x + 0.07, m.h(y + 0.08), m.h(y + 0.22), 0.12, DEEP); };
/** A cornice whose upper edge is at `y`, on small blocks. */
const cornice = (m: House, f: Face, y: number, out = 0.45): void => { m.slab('stone', f, -0.1, f.len + 0.1, m.h(y - 1), m.h(y - 0.55), 0, 0.16, TRIM); m.slab('stone', f, -out, f.len + out, m.h(y - 0.28), m.h(y), 0, out, TRIM); for (let x = 0.3; x < f.len; x += 0.62) m.slab('stone', f, x - 0.1, x + 0.1, m.h(y - 0.55), m.h(y - 0.28), 0, out - 0.1, DEEP); };

/** Adventkirken Betel. */
export function advent(site: Site): House {
  const m = new House(site, false), H = (y: number): number => m.h(y), P: Plan = [[-8.3, -12.5], [11, -12.5], [11.8, 3], [7, 2.6], [-1.8, 2.6], [-1.9, 1.4], [-12.2, 1.3], [-11.2, -9.9]], w = m.shell(P, 12.6, BRICK); m.prism(P, H(-4), H(12.6));
  /** One of the fronts with `n` bays between pilasters. `door`: the bay with the way in. */
  const front = (f: Face, n: number, wide: number, door = -1): void => {
    const d = f.len / n; m.slab('stone', f, 0, f.len, H(-4), H(1.5), 0, 0.12, FOOT); m.slab('stone', f, 0, f.len, H(1.5), H(1.68), 0, 0.2, TRIM);
    for (let i = 0; i <= n; i++) { const a = Math.max(0, i * d - 0.45), b = Math.min(f.len, i * d + 0.45); m.slab('brick', f, a, b, H(1.68), H(11), 0, 0.18, RED); for (const [y0, y1, out] of [[5.3, 5.95, 0.26], [6.6, 6.85, 0.26], [10.9, 11.55, 0.3]] as const) m.slab('stone', f, Math.max(0, a - 0.06), Math.min(f.len, b + 0.06), H(y0), H(y1), 0, out, y0 > 10 ? DEEP : TRIM); }
    m.slab('stone', f, 0, f.len, H(5.95), H(6.6), 0, 0.2, TRIM); m.slab('stone', f, 0, f.len, H(6.3), H(6.42), 0, 0.3, DEEP); cornice(m, f, 12.75, 0.5);
    for (let i = 0; i < n; i++) { const x = (i + 0.5) * d; studs(m, f, i * d + 0.5, (i + 1) * d - 0.5, 7.05); pane(m, f, x, wide, 7.5, 10.9); if (i !== door) { pane(m, f, x, wide, 2.3, 5); continue; }
      m.slab('stone', f, x - 1.15, x + 1.15, H(-0.5), H(5.1), 0, 0.09, CREAM); m.slab('stone', f, x - 0.92, x + 0.92, H(0.7), H(3.7), 0, 0.12, WOOD); for (const s of [-0.68, -0.23, 0.23, 0.68]) for (let k = 0; k < 6; k++) m.panel('stone', f, x + s - 0.16, x + s + 0.16, H(0.95 + k * 0.45), H(1.27 + k * 0.45), 0.135, '#834d36'); m.panel('glass', f, x - 0.92, x + 0.92, H(3.85), H(4.85), 0.11, '#ffffff', 0.85, PANE.dark);
      for (let k = 0; k < 4; k++) { const p = m.at(f, x, 0, 1.3 - k * 0.32), q = m.at(f, x, 0, 0); m.box('stone', [Math.min(p[0], q[0]), p[2] - 1.35, Math.max(p[0], q[0]), p[2] + 1.35], H(-1), H(0.12 + k * 0.17), '#9b958c'); }
      m.slab('stone', f, x - 0.35, x + 0.35, H(5.5), H(7.1), 0.2, 0.62, '#38413d'); m.slab('stone', f, x - 0.05, x + 0.05, H(5.7), H(6.9), 0.62, 0.66, '#cfd4cf'); m.slab('stone', f, x - 0.22, x + 0.22, H(6.45), H(6.55), 0.62, 0.66, '#cfd4cf'); }
  };
  front(w[0], 5, 1.7); front(w[6], 3, 1.65, 1); front(w[7], 1, 1.75);
  for (let i = 0; i < 5; i++) { const f = w[0], x = (i + 0.5) * (f.len / 5); m.shape('stone', f, [[x - 0.95, H(-1)], [x + 0.95, H(-1)], [x + 0.95, H(0.35)], [x + 0.5, H(0.68)], [x, H(0.78)], [x - 0.5, H(0.68)], [x - 0.95, H(0.35)]], 0.14, '#33383b'); for (const s of [-0.32, 0.32]) m.slab('stone', f, x + s - 0.04, x + s + 0.04, H(-1), H(0.7), 0.12, 0.17, '#6d5a4d'); }
  // The roof: slopes over the two streets, flat behind, with walls towards the neighbours.
  const I: Plan = [[-6.6, -9.2], [11, -9.2], [11.8, 2.9], [7, 2.55], [-1.8, 2.55], [-1.9, 1.3], [-8.9, 1.3], [-8, -8]], T = 16; m.cap(I, H(T), '#74777a');
  m.tilt([[-8.6, -13, 12.75], [11, -13, 12.75], [11, -9.2, T], [-6.6, -9.2, T]], ROOF, 16); m.tilt([[-12.7, 1.3, 12.75], [-11.6, -10.1, 12.75], [-8, -8, T], [-8.9, 1.3, T]], ROOF, 9); m.tilt([[-11.6, -10.1, 12.75], [-8.6, -13, 12.75], [-6.6, -9.2, T], [-8, -8, T]], ROOF);
  m.shape('brick', w[1], [[0, H(12.5)], [w[1].len, H(12.5)], [w[1].len, H(T + 0.1)], [3.3, H(T + 0.1)]], 0, RED); for (const i of [2, 3, 4]) m.panel('brick', w[i], 0, w[i].len, H(12.5), H(T + 0.1), 0, RED); m.shape('brick', w[5], [[0, H(12.5)], [w[5].len, H(12.5)], [w[5].len - 3.3, H(T + 0.1)], [0, H(T + 0.1)]], 0, RED);
  for (const x of [4.6, 8.4, 12.2, 16]) m.dormer(w[0], x, 1.5, 13.2, 15.3, -0.7, 2.6, { wall: RED, roof: '#4a4e50' }, PANE.two, CREAM); m.dormer(w[6], 7.2, 1.5, 13.2, 15.3, -0.7, 2.6, { wall: RED, roof: '#4a4e50' }, PANE.two, CREAM); m.chimney(-3.5, -4.2, 15.8, 18, '#574a44', 0.4, 0.6);
  // The corner roof, a steep pyramid without its point, in scales of zinc, with a gable in front.
  { const f = w[7], x = f.len / 2, q = (r: number, front: number, back: number): Plan => [[x - r, front], [x + r, front], [x + r, back], [x - r, back]].map(([a, o]): [number, number] => { const p = m.at(f, a, 0, o); return [p[0], p[2]]; }), ZINC = ['#8f999f', '#98a2a8'];
    m.loft(q(2.15, 0.3, -4), H(12.75), q(2.15, 0.3, -4), H(13.5), TRIM); m.cap(q(2.15, 0.3, -4), H(13.5), DEEP); const n = 9, at = (t: number): Plan => q(2 - 1.05 * t, 0.12 - 1.1 * t, -3.8 + 1.1 * t); for (let i = 0; i < n; i++) m.loft(at(i / n), H(13.5 + (6 * i) / n), at((i + 1) / n), H(13.5 + (6 * (i + 1)) / n), ZINC[i % 2]);
    m.loft(q(1.08, -0.88, -2.82), H(19.5), q(1.08, -0.88, -2.82), H(19.75), '#4d5559'); m.cap(q(1.08, -0.88, -2.82), H(19.75), '#4d5559'); m.shape('stone', f, [[x - 1.35, H(13.5)], [x + 1.35, H(13.5)], [x, H(17)]], 0.2, TRIM); m.shape('stone', f, [[x - 0.85, H(13.75)], [x + 0.85, H(13.75)], [x, H(16)]], 0.22, RED);
    m.shape('stone', f, Array.from({ length: 12 }, (_, i): [number, number] => [x + 0.42 * Math.cos((i / 6) * Math.PI), H(14.4) + 0.42 * Math.sin((i / 6) * Math.PI)]), 0.24, DEEP); for (const s of [-1, 1]) m.rake('stone', f, s < 0 ? [x - 1.5, H(13.4)] : [x, H(17.2)], s < 0 ? [x, H(17.2)] : [x + 1.5, H(13.4)], 0.2, -0.9, 0.3, '#a9b2b6'); }
  // The name, down both sides of the corner.
  for (const [f, x] of [[w[0], 0.45], [w[6], w[6].len - 0.45]] as const) { m.slab('stone', f, x - 0.27, x + 0.27, H(7.2), H(11), 0.3, 0.36, '#262c33'); m.sign(f, x - 0.13, 10.8, 0.27, 'Adventkirken', '#e6e6e0', { out: 0.38, bold: 0.6, turn: -1 }); }
  // The narrow rooms towards the yard.
  m.flatted(box(7.2, 2.7, 11.9, 5.4), 15.2, BRICK); m.lean([7.4, 5.4, 12, 12.4], 8.4, 10.6, 'u', { ...BRICK, over: 0.1 }); return m;
}

/** Kurbadet, the old bath: five storeys with the great door under its canopy, and a wing of three beside it. */
export function kurbadet(site: Site): House {
  const m = new House(site, false), H = (y: number): number => m.h(y), P: Plan = [[-4.7, -15.2], [5.6, -15.1], [5.7, -13.9], [6.3, -1.2], [2.9, 0.9], [-6.4, 0.9]], w = m.shell(P, 16.5, BRICK), f = w[5], d = f.len / 4; m.prism(P, H(-4), H(16.5));
  m.slab('stone', f, 0, f.len, H(-4), H(0.8), 0, 0.1, FOOT); m.slab('stone', f, 0, f.len, H(4.2), H(4.65), 0, 0.22, TRIM); cornice(m, f, 14.4, 0.6); m.slab('stone', f, 0, f.len, H(16.1), H(16.5), 0, 0.3, TRIM);
  for (let i = 0; i <= 4; i++) { const a = Math.max(0, i * d - 0.42), b = Math.min(f.len, i * d + 0.42); m.slab('brick', f, a, b, H(4.65), H(13.4), 0, 0.16, RED); m.slab('stone', f, a, b, H(4.65), H(5), 0, 0.2, TRIM); m.slab('stone', f, a, b, H(14.4), H(16.1), 0, 0.16, TRIM); m.slab('stone', f, a - 0, b, H(13.4), H(13.9), 0, 0.4, TRIM); }
  for (let i = 0; i < 4; i++) { const x = (i + 0.5) * d; pane(m, f, x, 1.15, 5.1, 7.1, true); pane(m, f, x, 1.1, 8.35, 10.1, true); pane(m, f, x, 1.1, 11.4, 13); pane(m, f, x, 1.05, 14.75, 15.75); studs(m, f, x - 1.45, x + 1.45, 7.95); studs(m, f, x - 1.45, x + 1.45, 11); if (i < 2) pane(m, f, x, 2.5, 1.5, 3.5); }
  // The door between piers of pale stone, the canopy, and the gate to the yard.
  { const x = 2.5 * d, g = 3.5 * d; m.slab('stone', f, x - 1.75, x + 1.75, H(-1), H(3.75), 0, 0.3, '#ddd6c6'); for (const y of [0.9, 1.6, 2.3, 3]) m.panel('stone', f, x - 1.75, x + 1.75, H(y), H(y + 0.05), 0.31, '#b9b1a1'); m.slab('stone', f, x - 0.85, x + 0.85, H(-0.3), H(2.6), 0.28, 0.33, '#a5703a'); m.panel('stone', f, x - 0.02, x + 0.02, H(-0.3), H(2.6), 0.34, '#5f3b1c'); for (const s of [-0.42, 0.42]) m.panel('glass', f, x + s - 0.28, x + s + 0.28, H(1.6), H(2.35), 0.35, '#ffffff', 0.8, PANE.dark);
    m.panel('stone', f, x - 0.85, x + 0.85, H(2.72), H(3.4), 0.34, '#4a2f1c'); m.sign(f, x, 2.9, 0.34, 'Kurbadet', '#e2bd55', { middle: true, out: 0.36, bold: 0.7 }); m.slab('stone', f, x - 2.4, x + 2.4, H(3.85), H(4.1), 0, 1.7, '#4b4340');
    m.slab('stone', f, g - 1.5, g + 1.5, H(-1), H(3.3), 0, 0.1, CREAM); m.slab('stone', f, g - 1.25, g + 1.25, H(-1), H(3.05), 0, 0.13, '#46332a'); for (let k = -3; k < 4; k++) m.panel('stone', f, g + k * 0.33 - 0.015, g + k * 0.33 + 0.015, H(-1), H(3.05), 0.14, '#2d201a'); }
  // The roof, its end over the church a gable in pale plaster with a red field.
  m.tilt([[-7, 1, 16.45], [-5.3, -15.6, 16.45], [0.5, -15.6, 19.9], [-1.2, 1, 19.9]], ROOF, 14); m.tilt([[0.5, -15.6, 19.9], [6.1, -15.6, 16.7], [6.7, -1.1, 16.7], [3.1, 1, 17.9], [-1.2, 1, 19.9]], ROOF);
  { const g = w[0]; m.panel('stone', g, 0, g.len, H(11.8), H(16.5), 0.02, TRIM); m.shape('stone', g, [[0, H(16.4)], [g.len, H(16.4)], [5.2, H(19.75)]], 0.02, TRIM); m.shape('brick', g, [[2, H(16.6)], [8.3, H(16.6)], [7.3, H(17.6)], [5.9, H(18.5)], [4.5, H(18.5)], [3.1, H(17.6)]], 0.05, RED); for (const x of [2.2, 5.2, 8.2]) m.slab('brick', g, x - 1.1, x + 1.1, H(13.6), H(15.9), 0, 0.06, RED);
    const n = w[4]; m.shape('brick', n, [[0, H(16.4)], [n.len, H(16.4)], [4.1, H(19.75)], [0, H(17.7)]], 0, RED); for (const [q, x0, x1, y0, y1] of [[g, -0.5, 5.2, 16.3, 19.9], [g, 5.2, g.len + 0.4, 19.9, 16.6]] as const) m.rake('stone', q, [x0, H(y0)], [x1, H(y1)], 0.3, 0.1, 0.45, TRIM); }
  for (const i of [1, 2, 3]) for (const y of [1.5, 5.1, 8.4, 11.4]) for (let x = 1.6; x < w[i].len - 1; x += 2.8) pane(m, w[i], x, 1.1, y, y + 1.7); for (const v of [-12, -4]) m.chimney(1.5, v, 19, 21, '#8d5a48', 0.5);
  // The wing of three storeys, and the long house behind it.
  const Q: Plan = [[-6.4, 0.9], [2.9, 0.9], [4.7, 15.2], [-7.8, 15.2]], q = m.shell(Q, 10.1, BRICK), e = q[3], k = e.len / 5; m.prism(Q, H(-4), H(10.1)); m.slab('stone', e, 0, e.len, H(-4), H(1), 0, 0.1, FOOT); m.slab('stone', e, 0, e.len, H(3.7), H(4), 0, 0.16, TRIM); cornice(m, e, 10.15, 0.4);
  for (let i = 0; i < 5; i++) { const x = (i + 0.5) * k; pane(m, e, x, 1.15, 1.5, 3.2); pane(m, e, x, 1.1, 4.6, 6.3, true); pane(m, e, x, 1.1, 7.5, 8.9); studs(m, e, x - 1.1, x + 1.1, 7.05); }
  m.tilt([[-8.4, 15.3, 10.1], [-7, 0.9, 10.1], [-2, 0.9, 14], [-2.6, 15.3, 14]], '#4b4d50', 10); m.tilt([[-2, 0.9, 14], [3.2, 0.9, 10.2], [5, 15.3, 10.2], [-2.6, 15.3, 14]], '#4b4d50', 10); m.shape('brick', q[2], [[0, H(10)], [q[2].len, H(10)], [7.3, H(13.95)]], 0, RED);
  const b = m.pitched([3, -1, 20.3, 14.9], 10.6, 14.1, 'u', { ...BRICK, over: 0.3 }); for (const g of b) for (const y of [1.4, 4.7, 7.9]) for (let x = 1.6; x < g.len - 1; x += 2.7) pane(m, g, x, 1.1, y, y + 1.6); return m;
}

/** Den Frie Evangeliske Forsamling, Møllergata 40: shop fronts of dark red with the name over them, and three storeys of yellow with cream round the windows. */
export function assembly(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), Y = '#cf9b57', C: Coat = { wall: Y, roof: '#494b4e', edge: CREAM, over: 0.25 }, B: Coat = { wall: '#cfc6b2', roof: '#5b5d5e', edge: '#8f8a80' }, OX = '#76302b', DARK = '#4c2422';
  const h = m.pitched([-12.75, -9.3, -2.2, 9.3], 15.9, 18.3, 'v', C), f = h[3], K = f.len / 18.6, n = m.flatted([[-2.2, 4.6], [12.7, 4.6], [12.8, 5.6], [10, 7.4], [6.8, 9.25], [-2.2, 9.1]], 17, B), s = m.flatted(box(-2.2, -9.3, 6, -5.2), 17.4, B), e = m.lean([6, -9.3, 12.6, 4.6], 15.5, 17.9, 'u', { ...B, over: 0.1 }); m.cap(box(-2.2, -5.2, 6, 4.6), H(4.8), '#77756f'); m.block([-2.2, -5.2, 6, 4.6], H(-4), H(4.8));
  // The shop fronts.
  m.slab('stone', f, 0, f.len, H(-4), H(4.1), 0, 0.12, OX); m.slab('stone', f, -0.05, f.len + 0.05, H(3.75), H(4.95), 0, 0.3, DARK); m.slab('stone', f, -0.1, f.len + 0.1, H(4.95), H(5.1), 0, 0.42, '#2f2523'); m.sign(f, f.len / 2 - 0.2, 4.15, 0.42, 'Den Frie Evangeliske Forsamling', '#f0ede4', { middle: true, out: 0.32, bold: 0.75 });
  for (const x of [3.05, 15.95]) { m.slab('stone', f, x * K - 0.1, x * K + 0.1, H(3.85), H(4.85), 0.3, 0.4, '#f2efe8'); m.slab('stone', f, x * K - 0.33, x * K + 0.33, H(4.42), H(4.6), 0.3, 0.4, '#f2efe8'); }
  for (const x of [0.15, 2.95, 4.25, 7.25, 9.25, 11.3, 14.05, 15.95, 18.35]) m.slab('stone', f, Math.max(0, x * K - 0.18), Math.min(f.len, x * K + 0.18), H(-1), H(3.75), 0, 0.24, OX); for (const [a, b] of [[1.1, 2.65], [4.85, 6.8], [11.6, 13.6], [16.3, 17.7]]) { m.slab('stone', f, a * K, b * K, H(0.45), H(0.6), 0, 0.26, OX); m.panel('glass', f, a * K, b * K, H(0.6), H(2.95), 0.14, '#ffffff', 0.95, PANE.curtain); }
  for (const [a, b] of [[3.2, 4.1], [7.55, 9], [9.45, 10.9], [14.25, 15.2]]) { m.slab('stone', f, a * K, b * K, H(-0.3), H(2.5), 0, 0.15, '#8f5a33'); m.panel('glass', f, a * K, b * K, H(2.6), H(3), 0.15, '#ffffff', 0.8, PANE.dark); const c = b - a > 1.2 ? (a < 9 ? b - 0.5 : a + 0.5) : (a + b) / 2; for (const d of [-0.22, 0, 0.22]) for (let i = 0; i < 7; i++) m.panel('stone', f, c * K + d - 0.08, c * K + d + 0.08, H(0.15 + i * 0.32), H(0.33 + i * 0.32), 0.165, '#6b3f20'); }
  // The storeys over them: six windows, the outer two wider.
  const X = [2.35, 5.5, 8, 10.5, 13, 16.3], W = [1.7, 1.05, 1.05, 1.05, 1.05, 1.7]; for (let y = 5.6; y < 15; y += 0.95) m.panel('stone', f, 0, f.len, H(y), H(y + 0.05), 0.02, '#ab7b3f');
  m.slab('stone', f, 0, f.len, H(8.2), H(8.95), 0, 0.1, CREAM); m.slab('stone', f, 0, f.len, H(8.35), H(8.5), 0, 0.3, CREAM); m.slab('stone', f, 0, f.len, H(12.75), H(13), 0, 0.08, CREAM); m.slab('stone', f, 0, f.len, H(14.85), H(15.5), 0, 0.1, CREAM); m.slab('stone', f, -0.1, f.len + 0.1, H(15.6), H(15.95), 0, 0.5, CREAM); for (let x = 0.2; x < f.len; x += 0.45) m.slab('stone', f, x - 0.09, x + 0.09, H(15.42), H(15.6), 0, 0.36, CREAM);
  X.forEach((p, i) => { const x = p * K, r = W[i] / 2, cell = W[i] > 1.5 ? PANE.three : PANE.two, g = (y0: number, y1: number): void => { m.slab('stone', f, x - r - 0.06, x + r + 0.06, H(y0 - 0.06), H(y1 + 0.06), 0, 0.05, '#4a3a33'); m.panel('glass', f, x - r, x + r, H(y0), H(y1), 0.07, '#ffffff', 0.9, cell); };
    g(5.55, 7.55); m.slab('stone', f, x - 0.13, x + 0.13, H(7.6), H(8.2), 0, 0.14, CREAM); m.slab('stone', f, x - r - 0.1, x + r + 0.1, H(11), H(12.2), 0, 0.06, CREAM); m.shape('stone', f, [[x - r * 0.8, H(11.65)], [x - r * 0.35, H(11.35)], [x + r * 0.35, H(11.35)], [x + r * 0.8, H(11.65)], [x + 0.2, H(11.95)], [x - 0.2, H(11.95)]], 0.1, '#cbbf9f'); g(9, 10.9); m.slab('stone', f, x - r - 0.32, x + r + 0.32, H(13), H(14.65), 0, 0.09, CREAM); m.slab('stone', f, x - r - 0.4, x + r + 0.4, H(14.4), H(14.65), 0, 0.2, CREAM); m.slab('stone', f, x - r - 0.06, x + r + 0.06, H(12.25), H(14.3), 0, 0.1, '#4a3a33'); m.panel('glass', f, x - r, x + r, H(12.3), H(14.25), 0.12, '#ffffff', 0.9, cell); });
  for (const p of [0.6, 4, 6.75, 9.25, 11.75, 14.6, 18]) { m.slab('stone', f, p * K - 0.05, p * K + 0.05, H(11), H(12), 0, 0.12, '#4b4540'); m.slab('stone', f, p * K - 0.2, p * K + 0.2, H(11.55), H(11.7), 0, 0.12, '#4b4540'); }
  for (const g of [h[1], n[0], s[2], e[3], e[1], n[1], n[2], n[3], n[4]]) for (const y of [5.6, 9, 12.4]) for (let x = 1.4; x < g.len - 0.8; x += 2.7) m.lights(g, x - 0.5, x + 0.5, 1, 1, y, y + 1.7, PANE.two, '#e4dfd2', 0.04);
  m.chimney(-6.6, -4.3, 16.8, 20, '#8d5a48', 0.6); return m;
}
