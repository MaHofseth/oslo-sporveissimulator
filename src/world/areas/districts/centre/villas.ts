/** Parkveien 27, 29 and 31: a small ochre town house with an iron railing round its flat roof, and beside it two timber villas of one kind, each with a wide gable across the middle. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function parkveien27(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), OCHRE = '#bb8145', PALE = '#cfa56a', LIGHT = '#f1eee6', DARK = '#26282a', ROOF = '#54575a'; m.deep = 3.5;
  const C: Coat = { wall: OCHRE, roof: ROOF, edge: '#a9713a', over: 0.3 }, strip = (f: Face, a: number, b: number, y0: number, y1: number, d: number, css = OCHRE): void => m.slab('stone', f, a, b, H(y0), H(y1), 0, d, css);
  // The town house itself: round heads below, square windows above, and flat pillars between them on the front.
  const w = m.flatted(box(1, -4.5, 11.1, 4.8), 8.4, C), front = w[1];
  for (const f of w) { strip(f, -0.12, f.len + 0.12, 7.75, 7.9, 0.12); strip(f, -0.28, f.len + 0.28, 8.1, 8.28, 0.28); strip(f, 0, f.len, -1, 0.35, 0.08, '#8d7f6f'); }
  strip(front, 0, front.len, 4.85, 5.02, 0.16); for (const x of [0.75, 3.35, 5.95, 8.55]) { strip(front, x - 0.42, x + 0.42, 5.02, 7.45, 0.1); strip(front, x - 0.52, x + 0.52, 7.45, 7.62, 0.16); }
  for (const x of [2.05, 4.65, 7.25]) {
    m.arched(front, x, 1.9, 2.55, 4.05, OCHRE, '#a9713a', 0.05); if (x === 4.65) { m.arched(front, x, 1.3, 0.2, 3.65, PANE.nine, LIGHT, 0.12); m.panel('stone', front, x - 0.55, x + 0.55, H(0.2), H(1.1), 0.16, LIGHT); } else m.arched(front, x, 1.3, 1, 3.65, PANE.nine, LIGHT, 0.12);
    m.lights(front, x - 0.6, x + 0.6, 1, 1.1, 5.35, 7.25, PANE.two, LIGHT, 0.05);
  }
  for (const [a, b] of [[0, 1.2], [2.9, 3.8], [5.5, 6.4], [8.1, 9.3]]) strip(front, a, b, 2.85, 3, 0.13);
  for (const x of [0.6, 8.7]) for (const [r, d] of [[0.34, 0.1], [0.16, 0.16]]) m.shape('stone', front, Array.from({ length: 10 }, (_, i): [number, number] => [x + r * Math.cos((i / 5) * Math.PI), H(4.35) + r * Math.sin((i / 5) * Math.PI)]), d, '#a9713a');
  // The side towards the street next door, and the one towards the yard, where the door is.
  for (const x of [2.3, 5.4]) { m.arched(w[0], x, 1.1, 1, 3.5, PANE.nine, LIGHT, 0.06); m.lights(w[0], x - 0.55, x + 0.55, 1, 1, 5.35, 7.2, PANE.nine, LIGHT); }
  { const f = w[3], a = f.len - 4.85, b = f.len - 6.9; for (const x of [a, b]) m.lights(f, x - 0.55, x + 0.55, 1, 1, 5.35, 7.2, PANE.nine, LIGHT); }
  { const f = House.face([1, 0.6], [1, -4.5]); m.arched(f, 2.3, 1.1, 0.25, 3.3, LIGHT, LIGHT, 0.06); m.arched(f, 0.8, 0.95, 1, 3.3, PANE.nine, LIGHT, 0.06); }
  // An iron railing round the roof, a wheel in every length of it.
  for (const f of w) {
    const n = Math.round(f.len / 1.05), s = f.len / n, y = 8.62; for (const q of [8.5, 9.35]) m.slab('stone', f, -0.1, f.len + 0.1, H(q), H(q + 0.05), 0.08, 0.13, DARK);
    for (let i = 0; i <= n; i++) m.slab('stone', f, i * s - 0.025, i * s + 0.025, H(8.3), H(9.38), 0.08, 0.13, DARK);
    for (let i = 0; i < n; i++) { const c = (i + 0.5) * s, k = 8, p = (j: number, r: number): [number, number] => [c + r * Math.cos((j / k) * 2 * Math.PI), H(y + 0.34) + r * Math.sin((j / k) * 2 * Math.PI)];
      for (let j = 0; j < k; j++) m.shape('stone', f, [p(j, 0.27), p(j + 1, 0.27), p(j + 1, 0.34), p(j, 0.34)], 0.11, DARK); m.slab('stone', f, c - 0.27, c + 0.27, H(y + 0.32), H(y + 0.36), 0.09, 0.12, DARK); m.slab('stone', f, c - 0.02, c + 0.02, H(y + 0.07), H(y + 0.61), 0.09, 0.12, DARK); }
  }
  // The link behind it, as high, and the wing across the yard under a roof that falls towards the south.
  { const f = m.flatted(box(-3.4, 0.6, 1, 4.8), 7.9, { ...C, wall: PALE }); m.lights(f[0], 0.4, 4, 2, 1, 5.2, 6.9, PANE.nine, LIGHT); m.lights(f[0], 0.4, 4, 2, 1, 1.1, 3, PANE.nine, LIGHT); m.lights(f[2], 0.4, 4, 2, 1, 5.2, 6.9, PANE.nine, LIGHT); }
  { const f = m.lean([-11.1, -4.8, -3.4, 4.8], 4.6, 7.9, 'v', { ...C, wall: PALE, over: 0.25 }); m.lights(f[0], 0.5, 7.2, 3, 1.1, 1.2, 3, PANE.nine, LIGHT); m.lights(f[1], 0.6, 5, 2, 1, 1.2, 3, PANE.nine, LIGHT); m.lights(f[3], 0.8, 8.8, 3, 1, 1.2, 3, PANE.nine, LIGHT); }
  m.chimney(6, 3.2, 8.2, 10.1, '#8a5a44', 0.35); m.chimney(-1, 4, 7.7, 9.6, '#8a5a44', 0.35); return m;
}

/** `lift`: how much higher the floors lie over the ground than at number 29. `through`: the gable goes right across the house. */
function villa(site: Site, wall: string, line: string, trim: string, lift: number, through: boolean): House {
  const m = new House(site), H = (y: number): number => m.h(y + lift), WHITE = '#f4f2ec', ROOF = '#3d3f43', DARK = '#35393a', back = through ? 5.9 : 6.4; m.deep = 3;
  const C: Coat = { wall, roof: ROOF, edge: trim, over: 0.95 }, side = (f: Face, a: number, b: number, y0: number, y1: number, d = 0.07, css = trim): void => m.slab('stone', f, a, b, H(y0), H(y1), 0, d, css);
  // The wings: their eaves end at the gable, so each length of the roof is laid by itself, `front` and `rear` its eaves.
  const E = 6.1 + lift, R = 8.8 + lift, o = 0.95, mid = (back - 5.9) / 2, s = (R - E) / ((back + 5.9) / 2), w = m.shell(box(-8.4, -5.9, 8.4, back), E, C), low = (d: number): number => E - s * d + 0.16;
  for (const [a, b, front, rear] of [[-8.4 - o, -4.6, o, o], [-4.6, 4.6, 0, through ? 0 : o], [4.6, 8.4 + o, o, o]] as const) {
    m.tilt([[a, -5.9 - front, low(front)], [b, -5.9 - front, low(front)], [b, mid, R + 0.16], [a, mid, R + 0.16]], ROOF); m.tilt([[b, back + rear, low(rear)], [a, back + rear, low(rear)], [a, mid, R + 0.16], [b, mid, R + 0.16]], ROOF);
    if (front) m.slab('stone', w[0], a + 8.4, b + 8.4, m.h(low(o) - 0.2), m.h(low(o) + 0.02), o - 0.12, o + 0.03, trim); if (rear) m.slab('stone', w[2], 8.4 - b, 8.4 - a, m.h(low(o) - 0.2), m.h(low(o) + 0.02), o - 0.12, o + 0.03, trim);
  }
  for (const f of [w[1], w[3]]) { const c = f.len / 2; m.shape('stone', f, [[0, m.h(E)], [f.len, m.h(E)], [c, m.h(R)]], 0, wall); m.rake('stone', f, [-o, m.h(E - s * o)], [c, m.h(R)], 0.24, o - 0.05, o + 0.04, trim); m.rake('stone', f, [c, m.h(R)], [f.len + o, m.h(E - s * o)], 0.24, o - 0.05, o + 0.04, trim); }
  m.block([-8.4, -5.9, 8.4, back], site.ground - m.deep, m.h(E)); const k = m.pitched([-4.6, -6.5, 4.6, through ? 6.5 : 0], 7.6 + lift, (through ? 9.4 : 8.95) + lift, 'v', C);
  /** A window in a wide white frame with a board of cut-out work under it. */
  const light = (f: Face, x: number, wide: number, y0: number, y1: number, board = false): void => { m.lights(f, x - wide / 2, x + wide / 2, 1, wide, y0 + lift, y1 + lift, PANE.nine, WHITE, 0.09); side(f, x - wide / 2 - 0.2, x + wide / 2 + 0.2, y1 + 0.1, y1 + 0.24, 0.18, WHITE);
    if (board) { side(f, x - wide / 2 - 0.1, x + wide / 2 + 0.1, 1.35, y0 - 0.12, 0.1); for (const d of [-0.36, -0.12, 0.12, 0.36]) side(f, x + d - 0.035, x + d + 0.035, 1.5, y0 - 0.25, 0.115, DARK); } };
  /** Brackets under the edge of a gable. */
  const held = (f: Face, eaves: number, ridge: number): void => { for (const t of [0.04, 0.2, 0.36, 0.5, 0.64, 0.8, 0.96]) { const y = eaves + (ridge - eaves) * (1 - Math.abs(2 * t - 1)) - 0.12; m.slab('stone', f, t * f.len - 0.06, t * f.len + 0.06, H(y - 0.16), H(y), 0, 0.8, trim); m.slab('stone', f, t * f.len - 0.06, t * f.len + 0.06, H(y - 0.5), H(y - 0.16), 0, 0.3, trim); } };
  const gables: Face[] = through ? [w[1], w[3], k[0], k[2]] : [w[1], w[3], k[0]], sides = [...w, ...gables.slice(2)];
  for (const f of sides) { const high = f === k[0] || (through && f === k[2]), top = high ? 7.3 : 6; m.boards(f, 1.3 + lift, top + lift, line, { step: 0.24, lying: true, k: 0.012 }); m.slab('stone', f, -0.07, f.len + 0.07, H(-4 - lift), H(1.15), 0, 0.07, '#eceae4');
    side(f, 0, f.len, 1.12, 1.32, 0.12); side(f, 0, 0.22, 1.3, top, 0.09); side(f, f.len - 0.22, f.len, 1.3, top, 0.09); side(f, 0.22, f.len - 0.22, 4.95, 5.12); m.lights(f, 1.4, f.len - 1.4, f.len > 10 ? 4 : 3, 0.8, 0.35, 0.85, PANE.dark, WHITE, 0.08); }
  for (const [f, a] of [[k[1], 0], [k[3], k[3].len - 0.6], ...(through ? [[k[1], k[1].len - 0.6], [k[3], 0]] : [])] as [Face, number][]) { side(f, a, a + 0.6, -3 - lift, 1.15, 0.07, '#eceae4'); side(f, a, a + 0.6, 1.12, 1.32, 0.12); }
  for (const f of [w[1], w[3]]) { held(f, 6.1, 8.8); const c = f.len / 2; for (const x of [c - 2.6, c + 2.6]) light(f, x, 1.15, 2.15, 4.3, true); for (const x of [c - 0.95, c + 0.95]) light(f, x, 0.95, 5.45, 7); for (const x of [c - 3.3, c + 3.3]) light(f, x, 0.55, 5.5, 6.2); }
  for (const f of through ? [w[0], w[2]] : [w[0]]) for (const x of [1.9, f.len - 1.9]) light(f, x, 1.25, 2.15, 4.4, true);
  // The gable to the garden: glass doors below, a balcony above them.
  { const f = k[0], c = 4.6; held(f, 7.6, 9.4); for (const x of [c - 2, c, c + 2]) { light(f, x, 1.1, 1.75, 4.4); light(f, x, 1, 5.35, 7.35); }
    const r = through ? 3.4 : 1.2, d = through ? 1.5 : 0.95; m.slab('stone', f, c - r, c + r, H(4.85), H(5.05), 0, d, trim); for (const x of [c - r + 0.3, c, c + r - 0.3]) m.slab('stone', f, x - 0.07, x + 0.07, H(4.45), H(4.85), 0, d * 0.7, trim);
    const rail = (a: number, b: number, y: number, o: number): void => { m.slab('stone', f, a, b, H(y + 0.82), H(y + 0.92), o - 0.08, o, WHITE); const n = Math.round((b - a) / 0.2); for (let i = 0; i <= n; i++) { const x = a + 0.03 + ((b - a - 0.06) * i) / n; m.slab('stone', f, x - 0.03, x + 0.03, H(y), H(y + 0.82), o - 0.06, o - 0.02, WHITE); } };
    rail(c - r, c + r, 5.05, d); for (const x of [c - r, c + r - 0.08]) { m.slab('stone', f, x, x + 0.08, H(5.87), H(5.97), 0, d, WHITE); for (let o = 0.15; o < d - 0.1; o += 0.2) m.slab('stone', f, x, x + 0.06, H(5.05), H(5.87), o, o + 0.05, WHITE); }
    m.slab('stone', f, c - 3, c + 3, H(-2 - lift), H(1.35), 0, 1.6, '#e2dfd8'); rail(c - 3, c + 3, 1.35, 1.6); }
  // The side to the yard, with the door. No photograph shows it.
  { const f = through ? k[2] : w[2], c = f.len / 2; if (through) held(f, 7.6, 9.4); m.panel('stone', f, c - 0.75, c + 0.75, H(1.3), H(4.1), 0.1, WHITE); m.panel('stone', f, c - 0.55, c + 0.55, H(1.35), H(3.3), 0.13, '#5b4a3c'); m.panel('stone', f, c - 0.55, c + 0.55, H(3.4), H(3.95), 0.13, '#4c5a62');
    m.slab('stone', f, c - 1.1, c + 1.1, H(-2 - lift), H(1.3), 0, 1.3, '#a9a59c'); for (let i = 1; i * 0.28 < 1.3 + lift; i++) m.slab('stone', f, c + 1.1 + (i - 1) * 0.3, c + 1.1 + i * 0.3, H(-2 - lift), H(1.3 - i * 0.26), 0, 1.3, '#a9a59c');
    for (const x of through ? [c - 2.8, c + 2.8] : [c - 6.2, c - 3.1, c + 3.4, c + 6.4]) { light(f, x, 1.1, 2.15, 4.3); if (through) light(f, x, 1, 5.35, 7); } if (through) light(f, c, 1, 5.35, 7); }
  m.chimney(-2.2, 0.6, 8.6 + lift, 10.6 + lift, '#8a5a44', 0.35); return m;
}
export const parkveien29 = (site: Site): House => villa(site, '#dd9c80', '#c38469', '#a59c86', 0, true);
export const parkveien31 = (site: Site): House => villa(site, '#dfc69c', '#c6ab80', '#d3c7a3', 0.7, false);
