/** The embassy of Spain in Halvdan Svartes gate: a villa of terracotta plaster under black tiles, a canopy of glass round its terrace, and a new wing of brick behind. The far sides of the wing are guessed. */
import type { Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House } from '../kit';

export function spain(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), CLAY = '#cb8d68', WHITE = '#f0ede4', TILE = '#33373b', ZINC = '#8d9a9b', IRON = '#3b4240', WALL = '#b7b3aa';
  const w = m.hipped([-16.5, 0.9, -0.6, 11.7], 6.35, 10.7, { wall: CLAY, roof: TILE, edge: ZINC, over: 0.75 }), [garden, back, side, front] = w;
  for (const f of w) for (let x = 0.4; x < f.len; x += 0.8) m.slab('stone', f, x - 0.08, x + 0.08, H(6.05), H(6.25), 0, 0.55, '#a9775a', 1, false); // the ends of the beams under the eaves
  // Towards the street: two windows, a door with a fanlight and a glazed one.
  m.lights(front, 1.55, 9.75, 2, 1.75, 3.85, 5.6, PANE.three, WHITE, 0.05); m.arched(front, 3.4, 1.35, 0.05, 2.95, PANE.two, WHITE, 0.08); m.lights(front, 7.2, 8.6, 1, 1.35, 0.08, 2.4, PANE.two, WHITE, 0.05); m.lathe('stone', [m.at(front, 5.3, 0, 0.03)[0], m.at(front, 5.3, 0, 0.03)[2]], [[0.3, H(1.5)], [0.3, H(2.1)]], IRON, 10);
  // Towards the terrace: a door of three lights with the shield over it, and windows on both sides.
  for (const [x, wide] of [[2.3, 1.7], [13.6, 1.7]] as const) for (const [y0, y1] of [[0.75, 2.5], [3.85, 5.6]] as const) m.lights(garden, x - 1, x + 1, 1, wide, y0, y1, PANE.two, WHITE, 0.05); m.lights(garden, 7, 8.9, 1, 1.6, 3.85, 5.6, PANE.two, WHITE, 0.05); m.lights(garden, 6.3, 9.6, 3, 0.95, 0.08, 2.5, PANE.two, WHITE, 0.05); m.slab('stone', garden, 7.45, 8.45, H(2.85), H(3.35), 0, 0.1, '#6d3f35');
  for (const f of [side, back]) { m.lights(f, 1, f.len - 1, f === side ? 5 : 3, 0.95, 3.95, 5.5, PANE.two, WHITE, 0.05); m.lights(f, 1, f.len - 5.4, f === side ? 3 : 2, 0.95, 0.8, 2.4, PANE.two, WHITE, 0.05); }
  { const b = m.flatted([[-14.4, 11.65], [-11, 11.65], [-11.5, 12.7], [-13.9, 12.7]], 2.9, { wall: WHITE, roof: ZINC, edge: ZINC, over: 0.15 }); for (const i of [1, 2, 3]) m.lights(b[i], 0.1, b[i].len - 0.1, i === 2 ? 2 : 1, 0.8, 0.8, 2.4, PANE.one, WHITE); } // the bay
  m.dormer(garden, 7.95, 2, 7, 8.7, -0.9, 2.6, { wall: ZINC, roof: ZINC, edge: ZINC }, PANE.three, WHITE); m.box('stone', [-12.2, 7.3, -11.2, 8.2], H(9), H(11.6), '#3f4244'); m.box('stone', [-12.3, 7.2, -11.1, 8.3], H(11.6), H(11.72), '#55595b');
  for (const x of [4.6, 11.3]) { const a = m.at(garden, x, 0, -1.2), b = m.at(garden, x + 0.8, 0, -2.4); m.tilt([[a[0], a[2], 8.18], [b[0], a[2], 8.18], [b[0], b[2], 9.05], [a[0], b[2], 9.05]], '#9fb0b8'); } // windows in the roof

  // The terrace, its rail, and the canopy round it on thin posts.
  m.box('stone', [-18.7, -9, -16.5, 11.2], H(-3), H(0.04), WALL); m.box('stone', [-16.6, -9, -2.75, 0.95], H(-3), H(0.03), WALL);
  const roof = (u0: number, v0: number, u1: number, v1: number, along: 'u' | 'v'): void => {
    m.box('stone', [u0, v0, u1, v1], H(3.32), H(3.38), '#a7b7b8'); const l = along === 'u' ? u1 - u0 : v1 - v0, n = Math.round(l / 1.1), k = Math.round(l / 3.2);
    for (const [a, b] of along === 'u' ? [[v0, v0 + 0.12], [v1 - 0.12, v1]] : [[u0, u0 + 0.12], [u1 - 0.12, u1]]) m.box('stone', along === 'u' ? [u0, a, u1, b] : [a, v0, b, v1], H(3.14), H(3.42), IRON);
    for (let i = 0; i <= n; i++) { const t = (along === 'u' ? u0 : v0) + (i / n) * (l - 0.07); m.box('stone', along === 'u' ? [t, v0, t + 0.07, v1] : [u0, t, u1, t + 0.07], H(3.2), H(3.41), IRON); }
    for (let i = 0; i <= k; i++) { const t = (along === 'u' ? u0 : v0) + 0.15 + (i / k) * (l - 0.3); m.post(along === 'u' ? t : u0 + 0.12, along === 'u' ? v0 + 0.12 : t, H(0), H(3.2), 0.06, IRON, 6); }
  };
  roof(-18.6, -8.9, -16.55, 11, 'v'); roof(-16.55, -8.9, -2.8, -7.1, 'u');
  { const rail = (u0: number, v0: number, u1: number, v1: number): void => { m.box('stone', [u0, v0, u1, v1], H(1), H(1.06), IRON); const n = Math.round(Math.max(u1 - u0, v1 - v0) / 0.28), du = u1 - u0 > v1 - v0; for (let i = 0; i <= n; i++) { const t = i / n, u = du ? u0 + t * (u1 - u0 - 0.03) : u0 + 0.015, v = du ? v0 + 0.015 : v0 + t * (v1 - v0 - 0.03); m.box('stone', [u, v, u + 0.025, v + 0.025], H(0.04), H(1), IRON, 1, false); } }; rail(-18.68, -8.95, -18.62, 7.6); rail(-18.6, -8.98, -2.85, -8.92); }

  // The wing of brick, and the low rooms of glass between it and the villa.
  const B = { wall: '#c39a84', roof: '#4d5154', edge: '#b98a74', over: 0 } as const, P: Plan = [[-2.7, -11.7], [16.6, -11.7], [16.6, -5.4], [12.6, -1], [-0.7, -1], [-0.8, -7.2], [-2.8, -7.2]], e = m.flatted(P, 7.2, B);
  const low = m.flatted([[-0.65, -1.05], [6.7, -1.05], [6.6, 4.9], [2.2, 9.8], [0.5, 9.7], [-0.62, 9.1]], 4.4, B);
  for (const f of [...e, ...low]) m.boards(f, -3, e.includes(f) ? 6.8 : 4, '#c39a84', { lying: true, step: 0.3, wide: 0.03, k: 0.86 }); // the courses
  for (const [y0, y1] of [[0.6, 2.7], [4.2, 6.2]] as const) { for (const x of [1.2, 1.9, 5, 5.7, 6.4, 10, 10.7, 14, 14.7, 15.4]) m.lights(e[0], x, x + 0.6, 1, 0.42, y0, y1, PANE.slit, '#5a5f60', 0.03); m.lights(e[1], 1, 5.4, 3, 0.8, y0, y1, PANE.slit, '#5a5f60', 0.03); m.lights(e[2], 0.8, 5.1, 2, 0.8, y0, y1, PANE.slit, '#5a5f60', 0.03); }
  m.lights(e[6], 2.7, 3.7, 1, 0.8, 4.3, 5.9, PANE.one, '#5a5f60', 0.03); m.panel('glass', e[5], 0.1, e[5].len - 0.1, H(0.1), H(3), 0.04, '#ffffff', 0.9, PANE.curtain); m.panel('glass', e[4], 0.2, e[4].len - 0.2, H(0.1), H(3.1), 0.04, '#ffffff', 0.9, PANE.curtain); for (let x = 0.2; x < e[4].len; x += 1.2) m.slab('stone', e[4], x - 0.04, x + 0.04, H(0), H(3.1), 0, 0.1, IRON);
  for (const i of [1, 2]) m.lights(low[i], 0.6, low[i].len - 0.6, 2, 1.4, 0.9, 2.7, PANE.two, '#5a5f60', 0.03);
  // Two flagpoles by the street, without flags.
  for (const v of [-10.6, -12.2]) { m.post(-17.6, v, H(-2.5), H(9.6), 0.06, '#d8dbdb', 6); m.egg([-17.6, H(9.65), v], [0.1, 0.1, 0.1], '#c9b160', 0, 6); }
  return m;
}
