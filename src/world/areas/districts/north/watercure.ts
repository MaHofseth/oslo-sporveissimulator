/** Two old wooden houses: Grefsen Vandcuuranstalt, the bath of 1858 on the hillside, with a veranda in two storeys, and Dampen, the community house by the river in Nydalen. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

/** Grefsen Vandcuuranstalt: a ground floor of plastered stone with round-headed windows, and two storeys of white boards. The east end is judged from the air. */
export function waterCure(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), WHITE = '#ebe8df', STONE = '#d3d5d4', TRIM = '#d6d2c7', SHADE = '#c4c0b5', TILE = '#8a4b38', RED = '#a8483c'; m.deep = 3;
  const w = m.pitched([-12.9, -6.3, 12.5, 6.3], 10.9, 14.3, 'u', { wall: WHITE, roof: TILE, edge: WHITE, over: 0.85 });
  /** A window in a flat frame, with a small roof over it, and a carved board under the sill. */
  const pane = (f: Face, x: number, wide: number, y0: number, y1: number, hood: boolean): void => {
    const r = wide / 2; m.lights(f, x - r, x + r, 1, wide, y0, y1, y1 - y0 > 2.2 ? PANE.nine : PANE.two, TRIM); if (!hood) { m.slab('stone', f, x - r - 0.16, x + r + 0.16, H(y0 - 0.22), H(y0 - 0.08), 0, 0.09, TRIM); return; }
    m.slab('stone', f, x - r - 0.2, x + r + 0.2, H(y1 + 0.1), H(y1 + 0.32), 0, 0.12, TRIM); m.slab('stone', f, x - r - 0.32, x + r + 0.32, H(y1 + 0.32), H(y1 + 0.42), 0, 0.3, SHADE); m.slab('stone', f, x - r - 0.05, x + r + 0.05, H(y0 - 0.55), H(y0 - 0.1), 0, 0.07, TRIM); for (let k = 0; k < 5; k++) m.panel('stone', f, x - r + 0.08 + k * ((wide - 0.1) / 5), x - r + 0.2 + k * ((wide - 0.1) / 5), H(y0 - 0.48), H(y0 - 0.2), 0.08, SHADE);
  };
  for (const f of w) { m.slab('stone', f, 0, f.len, H(-3), H(3.75), 0, 0.09, STONE); m.slab('stone', f, 0, f.len, H(-3), H(0.45), 0, 0.14, '#b3b2ae'); m.slab('stone', f, 0, f.len, H(3.75), H(3.95), 0, 0.17, TRIM); m.boards(f, 3.95, 10.7, WHITE, { step: 0.3, wide: 0.05, k: 0.86 }); m.slab('stone', f, 0, f.len, H(7.95), H(8.15), 0, 0.12, TRIM); }
  // Nine windows in each row along the hillside, and five on the gables.
  for (const f of [w[0], w[2]]) for (let i = 0; i < 9; i++) { const x = 1.75 + (i * (f.len - 3.5)) / 8; m.arched(f, x, 0.95, 1.35, 2.95, PANE.two, '#c3c5c4', 0.12); m.panel('stone', f, x - 0.47, x + 0.47, H(0.6), H(1.2), 0.1, '#c0c2c1'); pane(f, x, 1.15, 4.5, 7.1, true); pane(f, x, 0.95, 8.75, 10.25, false); }
  for (const f of w) for (const x of [0.06, f.len - 0.06]) m.slab('stone', f, x - 0.14, x + 0.14, H(3.95), H(10.6), 0, 0.09, TRIM);
  for (const f of [w[1], w[3]]) { const c = f.len / 2; for (const d of [-3.6, 0, 3.6]) pane(f, c + d, 0.95, 8.75, 10.25, false); pane(f, c, 1.05, 11.3, 12.7, false); for (const d of [-2.3, 2.3]) m.shape('stone', f, Array.from({ length: 10 }, (_, i): [number, number] => [c + d + 0.22 * Math.cos((i / 5) * Math.PI), H(11.75) + 0.22 * Math.sin((i / 5) * Math.PI)]), 0.05, '#4a5056'); }
  for (const [u, v] of [[-2.6, 0.2], [8, 0.4]] as const) { m.box('brick', [u - 0.75, v - 0.35, u + 0.75, v + 0.35], H(13), H(15.1), RED); m.box('stone', [u - 0.83, v - 0.43, u + 0.83, v + 0.43], H(15.1), H(15.22), '#6d3a32'); }

  // The veranda on the west gable: posts in pairs, arches below, and balustrades with carved boards.
  const V = [-16.3, -6.2, -12.8, 6.2] as const, out = m.shell(box(...V), 0.3, { wall: '#c5c3bd' }), front = out[3]; m.cap(box(...V), H(0.3), '#b3b0a8'); m.block([...V], H(-3), H(0.3));
  m.box('stone', [-16.2, -6.1, -12.8, 6.1], H(3.95), H(4.25), WHITE); m.box('stone', [-16.2, -6.1, -12.8, 6.1], H(7.45), H(7.7), WHITE);
  m.tilt([[-17, -6.95, 7.74], [-12.8, -6.95, 8.44], [-12.8, 6.95, 8.44], [-17, 6.95, 7.74]], RED, 12); m.slab('stone', front, -0.6, front.len + 0.6, H(7.42), H(7.66), 0.5, 0.72, WHITE); for (const f of [out[0], out[2]]) { const [a, b] = f === out[0] ? [7.55, 8.25] : [8.25, 7.55]; m.rake('stone', f, [f === out[0] ? -0.7 : 0, H(a - 0.12)], [f === out[0] ? f.len : f.len + 0.7, H(b - 0.12)], 0.22, 0.5, 0.72, WHITE); }
  const rail = (f: Face, a: number, b: number, y: number): void => { m.slab('stone', f, a, b, H(y), H(y + 0.85), -0.16, -0.08, WHITE); m.slab('stone', f, a, b, H(y + 0.85), H(y + 0.97), -0.22, 0, TRIM); m.slab('stone', f, a, b, H(y + 0.06), H(y + 0.16), -0.2, -0.04, TRIM); for (let x = a + 0.18; x < b - 0.08; x += 0.3) m.panel('stone', f, x - 0.04, x + 0.04, H(y + 0.24), H(y + 0.76), -0.07, SHADE); };
  const post = (f: Face, x: number): void => { for (const [y0, y1] of [[0.3, 3.95], [4.25, 7.45]] as const) { m.slab('stone', f, x - 0.12, x + 0.12, H(y0), H(y1), -0.26, -0.02, WHITE); m.slab('stone', f, x - 0.19, x + 0.19, H(y1 - 0.75), H(y1 - 0.6), -0.32, 0.03, TRIM); m.slab('stone', f, x - 0.19, x + 0.19, H(y0 + 0.95), H(y0 + 1.05), -0.32, 0.03, TRIM); } };
  /** The spandrels on both sides of a flat arch between two posts. */
  const arch = (f: Face, a: number, b: number): void => { for (const s of [-1, 1]) { const x = s < 0 ? a : b, q = (d: number, y: number): [number, number] => [x - s * d, H(y)], l: [number, number][] = [q(0, 2.7), q(0.12, 3.2), q(0.4, 3.55), q(0.85, 3.75), q(0, 3.95)]; for (let i = 0; i + 2 < l.length; i++) { const t = [l[4], l[i], l[i + 1]]; m.shape('stone', f, s < 0 ? t : [t[0], t[2], t[1]], -0.08, WHITE); } m.slab('stone', f, a, b, H(3.75), H(3.95), -0.2, -0.04, WHITE); } };
  for (const [f, n] of [[front, 5], [out[0], 1], [out[2], 1]] as const) {
    const step = (f.len - 0.3) / n; for (let i = 0; i <= n; i++) post(f, 0.15 + i * step);
    for (let i = 0; i < n; i++) { const a = 0.27 + i * step, b = 0.03 + (i + 1) * step; arch(f, a, b); rail(f, a, b, 4.25); if (f === front && i === 2) for (const x of [a + 0.35, b - 0.35]) m.slab('stone', f, x - 0.09, x + 0.09, H(0.3), H(3.9), -0.24, -0.06, WHITE); else rail(f, a, b, 0.3); }
  }
  { const f = w[3], c = f.len / 2; m.slab('stone', f, c - 0.75, c + 0.75, H(0.3), H(2.95), 0, 0.12, WHITE); m.slab('stone', f, c - 0.55, c + 0.55, H(0.3), H(2.3), 0, 0.16, '#d9d4c4'); m.panel('glass', f, c - 0.5, c + 0.5, H(2.4), H(2.85), 0.14, '#ffffff', 0.9, PANE.dark); for (const d of [-3.6, 3.6]) m.arched(f, c + d, 1, 1.2, 2.9, PANE.two, '#c3c5c4', 0.12); for (const d of [-3.6, 0, 3.6]) pane(f, c + d, 1.1, 4.6, 7, false); const p = m.at(front, front.len / 2, 0, 0); for (const [k, y] of [[1.5, -0.25], [1.1, -0.05], [0.7, 0.13]]) m.box('stone', [p[0] - k, p[2] - 1.3, p[0], p[2] + 1.3], H(-1.5), H(y), '#a5a39c'); }

  // The lower part at the east end, with a terrace on its roof.
  const e = m.flatted(box(12.4, -5.7, 16.3, 5.7), 7.95, { wall: WHITE, roof: '#7c7f80', edge: TRIM, over: 0.25 }); for (const f of [e[0], e[1], e[2]]) { m.slab('stone', f, 0, f.len, H(-3), H(0.45), 0, 0.12, '#b3b2ae'); m.boards(f, 0.5, 7.5, WHITE, { step: 0.3, wide: 0.05, k: 0.86 }); const n = f === e[1] ? 3 : 1; for (let i = 0; i < n; i++) for (const y of [1.2, 4.8]) pane(f, ((i + 0.5) / n) * f.len, 1, y, y + 1.7, false); for (const y of [8.35, 8.8, 9.05]) m.slab('stone', f, 0, f.len, H(y), H(y + 0.05), -0.12, -0.07, '#6c7072'); for (let x = 0.1; x < f.len; x += 1.4) m.slab('stone', f, x - 0.03, x + 0.03, H(7.9), H(9.1), -0.12, -0.06, '#6c7072'); }
  return m;
}

/** Dampen, Nydalen samfunnshus: a low hall of white boards with its name on the gable, and an upper storey across the far end. The sides away from the path are guessed. */
export function steam(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), WALL = '#e9e4da', BROWN = '#85603f', TILE = '#7a5146', C: Coat = { wall: WALL, roof: TILE, edge: '#7d5a45', over: 0.55, foot: '#99958c' }; m.deep = 3;
  const tall = m.pitched([-7.5, -4.4, -0.9, 4.4], 6.6, 8.5, 'v', C), hall = m.pitched([-0.95, -4.4, 9.1, 4.4], 4, 6.5, 'u', C), back = m.lean([-9.2, -2.9, -7.45, 2.9], 3.8, 5.6, 'u', { ...C, over: 0.25 });
  for (const f of [...tall, ...hall, ...back]) m.boards(f, 0.5, f === tall[0] || f === tall[2] || f === tall[1] || f === tall[3] ? 6.5 : 3.8, WALL, { step: 0.28, wide: 0.05, k: 0.84 });
  /** A window in a broad brown frame, two lights wide with a row of small panes at the top. */
  const pane = (f: Face, x: number, wide: number, y0: number, y1: number): void => { const r = wide / 2; m.slab('stone', f, x - r - 0.2, x + r + 0.2, H(y0 - 0.2), H(y1 + 0.2), 0, 0.07, BROWN); m.slab('stone', f, x - r - 0.3, x + r + 0.3, H(y1 + 0.2), H(y1 + 0.32), 0, 0.16, '#6e4e34'); m.panel('glass', f, x - r, x + r, H(y0), H(y1), 0.09, '#ffffff', 0.88, PANE.two); m.slab('stone', f, x - r, x + r, H(y0 + (y1 - y0) * 0.62), H(y0 + (y1 - y0) * 0.62 + 0.07), 0, 0.12, BROWN); };
  // The gable to the path, with the name.
  { const f = hall[1], c = f.len / 2; for (const d of [-1.85, 1.85]) pane(f, c + d, 1.15, 0.95, 3.1); m.slab('stone', f, 0, f.len, H(3.75), H(3.87), 0, 0.09, WALL); m.sign(f, c, 4.95, 0.34, 'Dampen', '#2c2a28', { middle: true, out: 0.1, bold: 0.95 }); m.sign(f, c, 4.4, 0.25, 'Nydalen samfunnshus', '#2c2a28', { middle: true, out: 0.1, bold: 0.9 }); m.slab('stone', f, c - 0.9, c + 0.9, H(4.9), H(5.36), 0, 0.05, '#d6cfc2'); m.slab('stone', f, c - 2.35, c + 2.35, H(4.35), H(4.7), 0, 0.05, '#d6cfc2');
    for (const s of [-1, 1]) for (let k = 0; k < 11; k++) { const d = 0.25 + k * 0.4, y = 6.5 - (d / 4.4) * 2.5; m.shape('stone', f, s < 0 ? [[c - d - 0.17, H(y - 0.16)], [c - d, H(y - 0.42)], [c - d + 0.17, H(y + 0.02)]] : [[c + d - 0.17, H(y + 0.02)], [c + d, H(y - 0.42)], [c + d + 0.17, H(y - 0.16)]], 0.5, '#e4ddd0'); } }
  // The side with the door, up four steps.
  { const f = hall[0]; pane(f, 9, 1.05, 0.95, 3.1); pane(f, 3.6, 1.05, 0.95, 3.1); pane(f, 1.4, 1.05, 0.95, 3.1); m.slab('stone', f, 5.4, 6.8, H(0.5), H(3.05), 0, 0.08, BROWN); m.slab('stone', f, 5.55, 6.65, H(0.55), H(2.9), 0, 0.12, '#5b3a2b'); for (let k = 0; k < 4; k++) { const a = m.at(f, 5.1, 0, 1.6 - k * 0.32), b = m.at(f, 7.1, 0, 0); m.box('stone', [a[0], a[2], b[0], b[2]], H(-1), H(0.05 + k * 0.15), '#a19b90'); } }
  for (const y of [0.95, 4.2]) { for (const x of [1.9, 4.7]) { pane(tall[0], x, 1, y, y + 1.7); pane(tall[2], x, 1, y, y + 1.7); } for (const x of [0.7, 8.1]) pane(tall[3], x, 0.8, y, y + 1.6); }
  for (const x of [1.6, 4.4, 7.2]) pane(hall[2], x, 1.05, 0.95, 3.1); pane(back[3], 2.9, 1, 1, 2.8); m.slab('stone', back[0], 0.35, 1.35, H(0.1), H(2.3), 0, 0.08, '#5b3a2b');
  m.chimney(-1.4, 0.6, 7, 9.3, '#b9b4aa', 0.38); return m;
}
