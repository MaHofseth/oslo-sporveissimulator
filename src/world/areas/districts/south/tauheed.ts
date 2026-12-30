/** The Tauheed mosque in Prinsdal: a pale yellow house with columns of blue under round heads, a blue dome on a drum with eight windows, and a minaret at the corner. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function tauheed(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), WALL = '#ecd9a2', BLUE = '#1f3f8f', DOME = '#2f6fb8', WHITE = '#f0f0ec', ROOF = '#83857f';
  const C: Coat = { wall: WALL, roof: ROOF, edge: BLUE, over: 0.04, foot: '#9a968a' };
  const small = (u: number, v: number, y: number, r: number): void => m.lathe('stone', [u, v], [[r, H(y)], [r * 0.95, H(y + r * 0.45)], [r * 0.7, H(y + r * 0.85)], [r * 0.35, H(y + r * 1.08)], [0, H(y + r * 1.18)]], DOME, 12);
  const w = m.flatted(box(-12.65, -8, 14.9, 5.65), 7.2, C), e = m.flatted(box(-14.9, -3.8, -12.6, 1.6), 7, C);
  // Blue from the ground to a round head, with a window on each floor.
  const column = (f: typeof w[0], x: number): void => { m.shape('stone', f, [[x - 0.75, H(0.25)], [x + 0.75, H(0.25)], ...Array.from({ length: 11 }, (_, i): [number, number] => [x + 0.75 * Math.cos((i / 10) * Math.PI), H(5.75) + 0.75 * Math.sin((i / 10) * Math.PI)])], 0.03, BLUE); for (const y of [1.15, 4.6]) m.lights(f, x - 0.7, x + 0.7, 1, 1.2, y, y + 0.95, PANE.two, WHITE, 0.05); };
  for (const x of [2.4, 5.8, 11.3, 16.2, 19.6, 23, 26.2]) column(w[2], x); for (const x of [2.4, 6, 9.6, 13.2, 16.8, 20.4, 24]) column(w[0], x); for (const x of [2.4, 6.8, 11.2]) column(w[1], x); for (const x of [1.4, 12]) column(w[3], x); column(e[3], 2.7);
  // The porch, with a turret at either corner and a small dome of its own.
  { const p = m.flatted(box(0.9, 5.65, 6.3, 8), 3.9, C), f = p[2]; m.panel('stone', f, 1.7, 3.7, H(0), H(2.4), 0.05, WHITE); m.lights(f, 1.75, 3.65, 2, 0.85, 0.05, 2.3, PANE.dark, '#2c3033', 0.07); for (const q of [p[1], p[3]]) m.lights(q, 0.4, 2, 1, 0.8, 1, 2.2, PANE.one, WHITE);
    for (const u of [1.05, 6.15]) { m.box('stone', [u - 0.24, 7.6, u + 0.24, 8.08], H(-1), H(4.7), WALL); m.box('stone', [u - 0.29, 7.55, u + 0.29, 8.13], H(4.7), H(4.8), BLUE); small(u, 7.84, 4.8, 0.27); } small(3.6, 6.9, 3.95, 0.7); }
  // The dome: a drum with round-headed windows, a ledge, and the blue half ball.
  { const u = 8, v = -1.4, n = 24, r = 3.05; m.lathe('stone', [u, v], [[r, H(7)], [r, H(9.1)]], WALL, n); m.lathe('stone', [u, v], [[r, H(9.1)], [r + 0.12, H(9.12)], [r + 0.12, H(9.24)], [r - 0.15, H(9.26)]], BLUE, n);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * Math.PI, s = 0.7, q = (d: number): [number, number] => [u + r * Math.cos(a) + d * Math.sin(-a), v + r * Math.sin(a) + d * Math.cos(a)]; m.arched(House.face(q(-s), q(s)), s, 0.62, 7.65, 8.75, '#2c333a', WHITE, 0.03); }
    m.lathe('stone', [u, v], Array.from({ length: 9 }, (_, i): [number, number] => [(r - 0.15) * Math.cos((i / 8) * Math.PI / 2), H(9.24) + 2.75 * Math.sin((i / 8) * Math.PI / 2)]), DOME, n); m.lathe('stone', [u, v], [[0.05, H(11.95)], [0.05, H(12.5)], [0.16, H(12.62)], [0, H(12.8)]], '#c9b46a', 8); }
  // Rooms on the roof, with a grille.
  { const f = m.flatted(box(-11, -4.3, 1.6, 1.4), 9.9, C, 7); m.panel('stone', f[2], 0.4, 2.4, H(7.4), H(9.4), 0.05, '#7d848a'); for (let y = 7.5; y < 9.4; y += 0.2) m.panel('stone', f[2], 0.4, 2.4, H(y), H(y + 0.07), 0.07, '#59616a'); }
  // The minaret, and the little turrets at the other corners.
  { const u = 14.35, v = 6.1, a = 0.68; m.box('stone', [u - a, v - a, u + a, v + a], H(-1.5), H(11), WALL); m.box('stone', [u - a - 0.12, v - a - 0.12, u + a + 0.12, v + a + 0.12], H(4.4), H(4.55), BLUE); m.box('stone', [u - a - 0.08, v - a - 0.08, u + a + 0.08, v + a + 0.08], H(11), H(11.15), BLUE);
    m.lathe('stone', [u, v], [[0.42, H(11.15)], [0.42, H(12.3)]], '#5b5a4a', 8); for (let i = 0; i < 8; i++) { const t = (i / 8) * 2 * Math.PI, x = u + 0.52 * Math.cos(t), y = v + 0.52 * Math.sin(t); m.box('stone', [x - 0.09, y - 0.09, x + 0.09, y + 0.09], H(11.15), H(12.3), WALL); } m.lathe('stone', [u, v], [[0.72, H(12.3)], [0.72, H(12.45)], [0, H(12.46)]], BLUE, 12); small(u, v, 12.45, 0.62); m.block([u - a, v - a, u + a, v + a], H(-1.5), H(12.4)); }
  for (const [u, v] of [[-12.2, 5.2], [-12.2, -7.5], [14.4, -7.5]]) { m.lathe('stone', [u, v], [[0.32, H(7)], [0.32, H(8.1)]], WALL, 8); small(u, v, 8.1, 0.38); }
  return m;
}
