/** Filadelfia in St. Olavs gate: olive plaster over a tall foot of stone, a wide way in under a canopy with the name in letters of light, and nine round-topped dormers in a steep roof of zinc. The back towards the hall is guessed. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box } from '../kit';

export function filadelfia(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), OLIVE = '#a09a78', STONE = '#aaa292', DARK = '#45423b', ZINC = '#7b8389', WHITE = '#e4e2da', E = 18; m.deep = 3;
  const back = m.flatted(box(-12.2, -10.9, 11.6, 6.6), 22.6, { wall: OLIVE, roof: '#6d7072', edge: ZINC, over: 0.02 }), w = m.shell(box(-12.3, 6.5, 12.3, 10.9), E, { wall: OLIVE }), f = w[2], d = f.len / 9; m.prism(box(-12.3, 6.5, 12.3, 10.9), H(-3), H(E));
  // The steep roof, with standing seams, between fire walls.
  m.tilt([[12.3, 11.2, E], [-12.3, 11.2, E], [-12.3, 6.6, 22.7], [12.3, 6.6, 22.7]], ZINC, 28); for (const g of [w[1], w[3]]) { const up = g === w[1]; m.shape('stone', g, up ? [[0, H(E - 0.1)], [g.len, H(E - 0.1)], [g.len, H(E + 0.3)], [0, H(22.9)]] : [[0, H(E - 0.1)], [g.len, H(E - 0.1)], [g.len, H(22.9)], [0, H(E + 0.3)]], 0, OLIVE); m.rake('stone', g, up ? [0, H(22.5)] : [0, H(E)], up ? [g.len, H(E)] : [g.len, H(22.5)], 0.6, -0.4, 0.05, '#5e6469'); }
  m.slab('stone', f, -0.05, f.len + 0.05, H(E - 0.35), H(E + 0.05), 0, 0.5, '#8a8468'); m.slab('stone', f, 0, f.len, H(E + 0.02), H(E + 0.14), 0.3, 0.55, ZINC);
  // Nine windows in each of three storeys, and a dormer over each.
  for (let i = 0; i < 9; i++) {
    const x = (i + 0.5) * d; for (const [y0, y1] of [[7, 9], [10.6, 12.6], [14.3, 16.2]] as const) { m.lights(f, x - 0.65, x + 0.65, 1, 1.25, y0, y1, PANE.one, WHITE, 0.04); m.slab('stone', f, x - 0.63, x + 0.63, H(y0 + 0.75), H(y0 + 0.82), 0, 0.08, WHITE); m.slab('stone', f, x - 0.8, x + 0.8, H(y0 - 0.22), H(y0 - 0.09), 0, 0.14, '#7f7a60'); }
    const a = m.at(f, x - 0.95, 0, -0.55), b = m.at(f, x + 0.95, 0, -2.6); m.box('stone', [Math.min(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), Math.max(a[2], b[2])], H(E + 0.3), H(E + 1.15), ZINC); m.arched(f, x, 1.9, E + 0.35, E + 2.1, '#5c6367', ZINC, -0.5); m.arched(f, x, 1.4, E + 0.6, E + 1.85, PANE.dark, WHITE, -0.46);
    for (let k = 0; k < 6; k++) { const p = (k / 6) * Math.PI, q = ((k + 1) / 6) * Math.PI, r = 0.98, s = (t: number, o: number): [number, number, number] => { const c = m.at(f, x + Math.cos(t) * r, 0, o); return [c[0], c[2], E + 1.15 + Math.sin(t) * r]; }; m.tilt([s(p, -0.5), s(q, -0.5), s(q, -2.9), s(p, -2.9)].reverse(), k % 2 ? '#868e94' : ZINC); }
  }
  // The foot of stone: shops, the wide way in, and its canopy.
  m.slab('stone', f, 0, f.len, H(-3), H(6.1), 0, 0.12, STONE); for (let y = 0.6; y < 6; y += 0.6) m.panel('stone', f, 0, f.len, H(y), H(y + 0.025), 0.13, '#8d8677'); m.slab('stone', f, 0, f.len, H(6.1), H(6.35), 0, 0.3, '#8d8677');
  m.slab('stone', f, 0.5, 1.9, H(-0.2), H(3.7), 0, 0.14, DARK); m.sign(f, 1.2, 2.9, 0.4, '24', '#c8b676', { middle: true, out: 0.17 }); m.slab('stone', f, 0.2, 4, H(4), H(4.3), 0, 1.1, '#5d6063');
  for (const [a, b] of [[2.4, 5.3], [7, 9.6], [18.4, 20.2], [21.6, 24]] as const) { m.slab('stone', f, a, b, H(0.55), H(4), 0, 0.14, DARK); m.panel('glass', f, a + 0.1, b - 0.1, H(0.65), H(2.95), 0.16, '#ffffff', 0.9, PANE.curtain); const n = Math.round((b - a) / 0.45); for (let i = 0; i < n; i++) m.panel('glass', f, a + 0.1 + (i * (b - a - 0.2)) / n, a + 0.06 + ((i + 1) * (b - a - 0.2)) / n, H(3.05), H(3.9), 0.16, '#ffffff', 0.85, PANE.one); } for (const x of [6.1, 20.9]) m.slab('stone', f, x - 0.45, x + 0.45, H(-0.2), H(2.8), 0, 0.15, '#4f3a2b');
  m.slab('stone', f, 10.2, 17.6, H(-0.2), H(4), 0, 0.15, '#1d1b18'); for (const x of [11.3, 12.7, 14.1, 15.5]) m.panel('glass', f, x, x + 1.2, H(0), H(2.6), 0.17, '#ffffff', 0.8, PANE.dark); for (const x of [12.8, 15]) m.shape('stone', f, Array.from({ length: 8 }, (_, i): [number, number] => [x + 0.16 * Math.cos((i / 4) * Math.PI), H(3.2) + 0.16 * Math.sin((i / 4) * Math.PI)]), 0.17, '#f2c26a');
  m.slab('stone', f, 9.8, 18, H(4), H(4.55), 0, 1.5, WHITE); m.slab('stone', f, 9.8, 18, H(4.45), H(4.6), 0, 1.56, '#6b6e70'); m.sign(f, 13.9, 4.75, 0.95, 'Filadelfia', '#f0ede4', { middle: true, out: 1.3, bold: 0.55 });
  for (const i of [0, 1]) { const g = back[i], n = Math.floor(g.len / 2.8); for (let y = 2; y < 20; y += 3.6) m.lights(g, 0.8, g.len - 0.8, n, 1.1, y, y + 1.8, PANE.two, WHITE, 0.04); } m.chimney(10.6, 4, 22.4, 24.6, '#b08a5a', 0.5, 0.7); return m;
}
