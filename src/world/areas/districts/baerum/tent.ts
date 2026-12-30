/** Mariakirken at Stabekk, the Catholic church by Lund and Slaatto: a roof like a sail that rises from nothing over low walls of yellow brick and rough concrete, and a round bell tower, open on one side. The sides to the east and south are guessed. */
import type { Plan } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function tent(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), BRICK = '#d8bd86', RAW = '#a09d93', ZINC = '#66706e', WHITE = '#dedfd9', WOOD = '#7a4129', C: Coat = { wall: BRICK, roof: '#77797a', edge: RAW, over: 0.03 }; m.deep = 8;
  /** Courses of brick up to a band of concrete, and concrete again where the ground falls away. */
  const wall = (f: Face, foot = -0.2): void => { m.boards(f, Math.max(foot, -0.2), 3.35, BRICK, { lying: true, step: 0.26, wide: 0.03, k: 0.84 }); m.slab('stone', f, 0, f.len, H(3.4), H(4.1), 0, 0.03, RAW); if (foot > -0.2) { m.slab('stone', f, 0, f.len, H(-8), H(foot), 0, 0.03, RAW); for (let y = foot - 0.5; y > -6; y -= 0.5) m.panel('stone', f, 0, f.len, H(y), H(y + 0.03), 0.04, '#8d8a81'); } };
  const body = m.flatted([[-7.4, -7.9], [14.3, -7.9], [14.3, 4.6], [-7.4, 4.6]], 4.05, C); wall(body[0], 0.9); wall(body[1]); wall(body[2]); wall(body[3]);
  // The round chapel by the way in, with a ladder of small panes at each end of its curve.
  const apse: Plan = [[-9.1, 4.4], [-2.4, 4.4], [-2.4, 4.8], [-2.5, 5.3], [-2.7, 5.9], [-3.4, 7.1], [-4, 7.5], [-4.6, 7.8], [-5.3, 8], [-6, 8], [-6.7, 7.8], [-7.3, 7.6], [-7.9, 7.2], [-8.4, 6.7], [-8.7, 6.2], [-9, 5.4], [-9.1, 4.8]], a = m.flatted(apse, 4.25, C); for (const f of a.slice(2)) wall(f);
  for (const i of [4, 14]) { const f = a[i], x = f.len / 2; m.panel('stone', f, x - 0.14, x + 0.14, H(0.1), H(3.3), 0.03, RAW); for (let y = 0.2; y < 3.2; y += 0.36) m.panel('glass', f, x - 0.1, x + 0.1, H(y), H(y + 0.27), 0.045, '#ffffff', 0.9, PANE.dark); }
  // The yard in the west, behind walls, with the door in the north and the stairs down in the corner.
  m.box('stone', [-12.6, -7.9, -7.4, 4.5], H(-8), H(0.02), RAW); m.prism(box(-12.6, -7.9, -12.25, -0.9), H(-8), H(4.05));
  for (const p of [box(-12.6, -7.9, -12.2, -0.8), box(-12.3, -7.9, -7.4, -7.5)]) { const w = m.flatted(p, 4.05, C); for (const f of w) if (f.len > 2) wall(f, 0.9); }
  { const w = m.flatted(box(-14.4, -0.9, -11.1, 4.45), 4.05, C); wall(w[0]); wall(w[1]); wall(w[2]); wall(w[3], 0.9); const g = m.flatted(box(-11.15, 4.05, -9, 4.45), 4.05, C, 2.9)[2]; m.slab('stone', g, 0.1, g.len - 0.1, H(0), H(2.9), -0.25, -0.12, WOOD); for (let x = 0.3; x < g.len - 0.1; x += 0.2) m.panel('stone', g, x, x + 0.03, H(0), H(2.9), -0.11, '#5c2f1d'); }
  { const f = body[1]; for (const x of [2.4, 6.2, 10]) m.lights(f, x - 0.9, x + 0.9, 1, 1.6, 0.9, 2.8, PANE.two, '#6d5a48', 0.05); }

  // The roof: its ridge climbs from the yard to the east, and its eaves run apart, all at one height over a strip of glass.
  const E = 4.85, A: readonly [number, number] = [-10.4, -1.6], N: readonly [number, number] = [14.7, 4.9], S: readonly [number, number] = [14.7, -8.1], T = 11.4;
  const glass: Plan = [[-7.3, -1.6], [13.7, -6.9], [13.7, 3.7]], g = m.shell(glass, E, { wall: '#3c4546' }, 4); for (const f of g) { m.panel('glass', f, 0, f.len, H(4.05), H(E), 0.02, '#ffffff', 0.9, PANE.ribbon); for (let x = 0; x < f.len; x += 1.1) m.slab('stone', f, x, x + 0.06, H(4.05), H(E), 0, 0.06, '#8f938f'); }
  m.tilt([[A[0], A[1], E + 0.05], [N[0], A[1], T], [N[0], N[1], E + 0.05]].reverse() as [number, number, number][], ZINC); m.tilt([[A[0], A[1], E + 0.05], [S[0], S[1], E + 0.05], [N[0], A[1], T]], ZINC);
  // Seams from the eaves up to the ridge, as the sheets lie.
  for (let i = 1; i < 18; i++) { const t = i / 18, u = A[0] + (14.7 - A[0]) * t, r = E + (T - E) * t; for (const v of [N[1], S[1]]) { const q = A[1] + (v - A[1]) * t, s = v > A[1] ? 1 : -1, p: [number, number, number][] = [[u - 0.03, q, E + 0.09], [u + 0.03, q, E + 0.09], [u + 0.03, A[1], r + 0.04], [u - 0.03, A[1], r + 0.04]]; m.tilt(s < 0 ? p : p.reverse(), '#57605e'); } }
  // Its underside, the pale edge along the eaves, and the end wall to the east.
  for (const [p, q] of [[S, A], [A, N]].map(([a, b]) => [b, a] as const)) { const f = House.face([q[0], q[1]], [p[0], p[1]]); m.slab('stone', f, 0, f.len, H(E - 0.18), H(E + 0.08), -0.2, 0.04, WHITE); }
  m.tilt([[A[0], A[1], E - 0.12], [N[0], N[1], E - 0.12], [S[0], S[1], E - 0.12]], '#b9b8b0');
  { const f = House.face([14.3, S[1] + 0.5], [14.3, N[1] - 0.5]), c = f.len / 2; m.shape('stone', f, [[0, H(E - 0.1)], [f.len, H(E - 0.1)], [c, H(T - 0.35)]], 0, '#c9c7bd'); for (const [d, y] of [[-3, 6.8], [-1.5, 8.6], [0, 10], [1.5, 8.6], [3, 6.8]]) m.panel('glass', f, c + d - 0.55, c + d + 0.55, H(E + 0.3), H(y), 0.04, '#ffffff', 0.9, PANE.strip); const e = House.face([14.7, S[1]], [14.7, N[1]]), x = e.len / 2; m.rake('stone', e, [0, H(E - 0.15)], [x, H(T - 0.15)], 0.24, -0.15, 0.04, WHITE); m.rake('stone', e, [x, H(T - 0.15)], [e.len, H(E - 0.15)], 0.24, -0.15, 0.04, WHITE); }

  // The bell tower: a shell of concrete with a round top, open to the south, where thin fins stand before the bells.
  { const u = -12.7, v = 2.7, r = 1.4, dome = Array.from({ length: 7 }, (_, i): [number, number] => [r * Math.cos((i / 6) * Math.PI / 2), H(11) + r * Math.sin((i / 6) * Math.PI / 2)]); m.lathe('stone', [u, v], [[r, H(3.9)], [r, H(11)]], WHITE, 20); m.lathe('stone', [u, v], dome, '#bdbcb2', 20, undefined, undefined, true);
    const f = House.face([u - 1.25, v - 1.42], [u + 1.25, v - 1.42]); m.slab('stone', f, 0, 2.5, H(4), H(11.1), -0.9, 0, WHITE); m.arched(f, 1.25, 2, 7.4, 11.4, '#2d3230', WHITE, 0.03); for (let i = 0; i < 9; i++) m.slab('stone', f, 0.35 + i * 0.21, 0.4 + i * 0.21, H(7.5), H(10.9), 0, 0.16, '#454b48');
    m.post(u, v, H(12.3), H(13.9), 0.05, '#2f3231', 4); m.box('stone', [u - 0.45, v - 0.05, u + 0.45, v + 0.05], H(13.3), H(13.4), '#2f3231'); }
  return m;
}
