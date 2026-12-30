/** Det Norske Nobelinstitutt in Henrik Ibsens gate: a yellow town house with a terrace of granite, a gateway with the name, and a low wing with round windows. The back is guessed. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function nobel(site: Site): House {
  const m = new House(site), W = '#e0cb92', TRIM = '#eadbb0', STONE = '#a5988f', FRAME = '#33302e', C: Coat = { wall: W, roof: '#45464a', edge: '#e6d6a6', over: 0.6 }, H = (y: number): number => m.h(y); m.deep = 3;
  const w = m.hipped([-11.9, -12.5, 1.2, 8.9], 13, 15.9, C, undefined, 9), r = m.hipped([-11.9, -12.5, 13.8, 1.2], 13, 15.8, C, undefined, 13); m.flatted(box(1.2, 1.2, 13.8, 8.6), 8.1, C);
  /** Windows in two rows over a cellar, with bands between them. */
  const front = (f: (typeof w)[number], at: readonly number[]): void => {
    m.panel('stone', f, -0.02, f.len + 0.02, H(-3), H(2.4), 0.12, STONE); m.slab('stone', f, 0, f.len, H(2.4), H(2.65), 0, 0.2, '#b8aca2'); m.slab('stone', f, 0, f.len, H(7.6), H(7.95), 0, 0.14, TRIM); m.slab('stone', f, 0, f.len, H(12.2), H(12.95), 0, 0.3, TRIM);
    for (let y = 3.1; y < 7.4; y += 0.52) m.panel('stone', f, 0, f.len, H(y), H(y + 0.04), 0.02, '#c2ad78');
    for (const x of at) { m.lights(f, x - 0.8, x + 0.8, 1, 1.35, 3.9, 6.9, PANE.nine, FRAME); m.lights(f, x - 0.8, x + 0.8, 1, 1.35, 8.5, 11.7, PANE.nine, FRAME); m.slab('stone', f, x - 0.95, x + 0.95, H(11.85), H(12), 0, 0.16, TRIM); m.panel('glass', f, x - 0.55, x + 0.55, H(0.7), H(1.6), 0.15, '#ffffff', 0.6, PANE.dark); }
  };
  const s = w[3], L = s.len; front(s, [0.09, 0.19, 0.32, 0.44, 0.56, 0.72, 0.85].map((t) => t * L)); front(r[0], [2.6, 6.2, 9.8, 13.4, 17, 20.6, 24]); m.lights(w[2], 1, 12, 4, 1.35, 8.5, 11.7, PANE.nine, FRAME); m.lights(r[1], 1, 12.7, 4, 1.35, 3.9, 6.9, PANE.nine, FRAME); m.lights(r[1], 1, 12.7, 4, 1.35, 8.5, 11.7, PANE.nine, FRAME);
  // The terrace before the middle, with pillars and a railing of iron.
  m.box('stone', [-14, -5.6, -11.9, 3.4], H(-3), H(3.1), STONE); m.block([-14, -5.6, -11.9, 3.4], H(-3), H(3.1)); for (const v of [-5.3, -1.2, 3]) { m.box('stone', [-14, v - 0.35, -13.3, v + 0.35], H(3.1), H(4), '#b4a89e'); m.box('stone', [-14.08, v - 0.43, -13.22, v + 0.43], H(4), H(4.12), '#8f847b'); } for (const [a, b] of [[-4.95, -1.55], [-0.85, 2.65]]) for (const y of [3.3, 3.95]) m.box('stone', [-13.7, a, -13.64, b], H(y), H(y + 0.06), '#2a2a2c'); for (let v = -4.8; v < 2.6; v += 0.3) if (Math.abs(v + 1.2) > 0.4) m.box('stone', [-13.69, v - 0.015, -13.65, v + 0.015], H(3.1), H(3.98), '#2a2a2c');
  // The gateway, with the name over the arch.
  { const g = m.flatted(box(-11.2, 8.9, -1.9, 12.4), 5.7, { ...C, edge: TRIM, over: 0.3 })[3], x = g.len / 2; m.slab('stone', g, 0, g.len, H(4.55), H(5.75), 0, 0.22, TRIM); m.sign(g, x, 5.02, 0.19, 'DET NORSKE NOBELINSTITUTT', '#6a5836', { middle: true, out: 0.26 }); m.arched(g, x, 2.7, -0.2, 4.3, TRIM, '#cdb880', 0.06); m.arched(g, x, 2.1, -0.2, 3.9, '#4a2f22', TRIM, 0.1); m.slab('stone', g, x - 1.05, x + 1.05, H(2.75), H(2.88), 0.1, 0.18, '#3a251b'); m.slab('stone', g, x - 0.04, x + 0.04, H(-0.2), H(2.75), 0.1, 0.16, '#2f1d15'); m.shape('stone', g, [[x - 0.7, H(5.75)], [x + 0.7, H(5.75)], [x + 0.35, H(6.4)], [x, H(6.65)], [x - 0.35, H(6.4)]], -0.05, TRIM); }
  // The low wing to the west, with round windows and a balustrade.
  { const a = m.flatted(box(-11.5, 12.4, 1.6, 19.1), 8, { ...C, edge: TRIM, over: 0.3 }), b = m.lean([1.6, 12.4, 19.8, 19.1], 5.7, 7.6, 'v', C), f = a[3]; m.slab('stone', f, 0, f.len, H(4.1), H(4.35), 0, 0.12, TRIM); m.balustrade(f, 0.2, f.len - 0.2, H(8), H(8), 0.85, TRIM); for (const g of [f, a[2]]) for (let i = 0, n = g === f ? 3 : 5; i < n; i++) for (const y of [0.9, 5]) m.arched(g, ((i + 0.5) / n) * g.len, 1, y, y + 2.3, PANE.nine, TRIM); m.lights(b[2], 1, 17, 5, 1, 1, 2.8, PANE.room, FRAME); m.lights(b[2], 1, 17, 5, 1, 4.4, 6.2, PANE.room, FRAME); }
  // Alfred Nobel on his pillar in the garden.
  m.box('stone', [-15.2, 7.6, -14.6, 8.2], H(-1), H(2.1), '#5f6a62'); m.egg([-14.9, H(2.62), 7.9], [0.2, 0.28, 0.2], '#6f8f80'); m.box('stone', [-15.1, 7.62, -14.7, 8.18], H(2.1), H(2.4), '#6f8f80'); return m;
}
