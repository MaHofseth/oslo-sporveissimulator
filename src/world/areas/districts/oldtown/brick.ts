/** Two churches of red brick: the Ethiopian one by the old hospital, from 1903, with a green dome, and the Baptists' at Vålerenga with its round wall. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function ethiopian(site: Site): House {
  const m = new House(site), W = '#b4583f', RIM = '#8d9556', TILE = '#c0623d', GREEN = '#9db795', EDGE = '#8a4131', C: Coat = { wall: W, layer: 'brick', roof: TILE, edge: EDGE, over: 0.12 }; m.deep = 2.5;
  const P: [number, number][] = [[-6.8, -11.3], [0, -12.2], [2.8, -12.2], [5.4, -9.6], [5.4, 1.6], [-5.4, 1.6]], w = m.shell(P, 8, C); m.prism(P, m.h(-2.5), m.h(8)); const f = w[3];
  // The roof, with its ridge from the pointed end to the gable at the back.
  const E: [number, number, number][] = [[-7.1, -11.6, 7.9], [0, -12.6, 7.9], [2.95, -12.6, 7.9], [5.75, -9.75, 7.9], [5.75, 1.7, 7.9], [-5.7, 1.7, 7.9]], A: [number, number, number] = [0, -7, 12.7], B: [number, number, number] = [0, 1.7, 12.7];
  m.tilt([E[0], E[1], A], '#a5513a'); m.tilt([E[1], E[2], A], '#a5513a'); m.tilt([E[2], E[3], A], '#a5513a'); m.tilt([E[3], E[4], B, A], TILE); m.tilt([E[5], E[0], A, B], TILE); m.shape('brick', w[4], [[0, m.h(8)], [10.8, m.h(8)], [5.4, m.h(12.6)]], 0, W); for (const g of w.slice(0, 4)) m.slab('stone', g, -0.1, g.len + 0.1, m.h(7.6), m.h(7.95), 0, 0.32, '#5d6b50');
  for (const x of [3, 7.6]) { m.arched(f, x, 2.7, 2.3, 6.65, RIM, RIM, 0.03); m.arched(f, x, 2, 2.3, 6.3, PANE.nine, '#6f7747', 0.06); m.slab('stone', f, x - 1.3, x + 1.3, m.h(1.95), m.h(2.2), 0, 0.2, RIM); }
  { const g = w[0]; m.shape('brick', g, [[0, m.h(8)], [g.len, m.h(8)], [g.len, m.h(9)], [g.len / 2 + 1, m.h(10.6)], [g.len / 2 - 1, m.h(10.6)], [0, m.h(9)]], 0.12, W); for (const [a, b] of [[[0, 9], [g.len / 2 - 1, 10.6]], [[g.len / 2 - 1, 10.6], [g.len / 2 + 1, 10.6]], [[g.len / 2 + 1, 10.6], [g.len, 9]]] as [[number, number], [number, number]][]) m.rake('stone', g, [a[0], m.h(a[1])], [b[0], m.h(b[1])], 0.2, -0.3, 0.25, '#b98a7c'); m.arched(g, g.len / 2, 3.2, 1.6, 7, RIM, RIM, 0.14); m.arched(g, g.len / 2, 2.5, 1.6, 6.6, PANE.nine, '#6f7747', 0.17); }
  for (const [v, y] of [[-7, 12.6], [1.5, 12.6]]) m.lathe('stone', [0, v], [[0.3, m.h(y)], [0.22, m.h(y + 0.4)], [0.3, m.h(y + 0.6)], [0.04, m.h(y + 1)], [0.03, m.h(y + (v < 0 ? 3.2 : 1.3))]], GREEN, 8);
  m.box('stone', [-0.7, -3.4, 0.7, -2], m.h(11.8), m.h(13), GREEN); for (const [u, v] of [[-0.55, -3.25], [0.55, -3.25], [0.55, -2.15], [-0.55, -2.15]]) m.box('stone', [u - 0.1, v - 0.1, u + 0.1, v + 0.1], m.h(13), m.h(14), '#5d6b50'); m.loft(box(-0.95, -3.65, 0.95, -1.75), m.h(14), box(-0.1, -2.8, 0.1, -2.6), m.h(14.9), GREEN); m.box('stone', [-0.03, -2.73, 0.03, -2.67], m.h(14.8), m.h(17), GREEN);
  // The tower of the stair: square below, eight sides above, and a dome with a spire.
  const c = [5.1, 2.7], oct = (r: number): [number, number][] => Array.from({ length: 8 }, (_, i): [number, number] => [c[0] + r * Math.cos(((i + 0.5) / 4) * Math.PI), c[1] + r * Math.sin(((i + 0.5) / 4) * Math.PI)]), q = m.shell(box(3.3, 0.9, 6.9, 4.5), 7.6, C); m.prism(box(3.3, 0.9, 6.9, 4.5), m.h(-2.5), m.h(7.6)); m.loft(box(3.3, 0.9, 6.9, 4.5), m.h(7.6), box(4, 1.6, 6.2, 3.8), m.h(9.2), GREEN);
  const o = m.shell(oct(1.85), 10.8, C, 7.6); for (const g of o) { m.panel('stone', g, 0.35, g.len - 0.35, m.h(9.3), m.h(10.2), 0.04, '#7b3627', 1, PLAIN); m.slab('stone', g, -0.1, g.len + 0.1, m.h(10.5), m.h(11), 0, 0.28, EDGE); } m.cap(oct(2.1), m.h(11), EDGE); m.lathe('stone', [c[0], c[1]], [[1.8, m.h(11)], [1.75, m.h(11.7)], [1.4, m.h(12.4)], [0.8, m.h(12.85)], [0.3, m.h(13.05)], [0.25, m.h(13.5)], [0.42, m.h(13.7)], [0.16, m.h(14.1)], [0.1, m.h(17)], [0.22, m.h(17.2)], [0.03, m.h(18.6)]], GREEN, 16);
  for (const x of [1.4, 2.2]) m.panel('stone', q[1], x - 0.12, x + 0.12, m.h(4.4), m.h(6.2), 0.03, '#3a2a26', 1, PLAIN); m.arched(q[1], 1.8, 1.1, 1, 2.8, PANE.nine, RIM);
  // The hall behind under one long slope, and the low front with the way in.
  const h = m.lean([-5.3, 1.6, 2.7, 12.2], 11, 7, 'u', C); m.lights(h[2], 1, 7, 3, 1.1, 2, 4, PANE.nine, RIM); const l = m.flatted([[2.7, 4.4], [6.6, 4.4], [6.5, 12.2], [2.7, 12.2]], 3.9, C); m.arched(l[1], 1.9, 2, -0.1, 2.6, RIM, RIM, 0.03); m.arched(l[1], 1.9, 1.5, -0.1, 2.3, '#4b3a33', RIM, 0.06); for (const x of [4.6, 6.3]) m.lights(l[1], x - 0.6, x + 0.6, 1, 0.9, 1, 2.4, PANE.nine, RIM);
  m.tilt([[7.9, 4.5, 2.95], [7.9, 8.2, 2.95], [6.5, 8.2, 3.5], [6.5, 4.5, 3.5]], TILE); for (const v of [4.8, 7.9]) m.post(7.7, v, m.h(-0.6), m.h(2.95), 0.09, '#5d6b50', 6); for (let i = 0; i < 4; i++) m.slab('brick', l[1], 7.8 - (i + 1) * 0.55, 7.8 - i * 0.55, m.h(3.7), m.h(5.4 - i * 0.4), -0.35, 0.05, W); return m;
}

export function baptists(site: Site): House {
  const m = new House(site), W = '#8f4d3d', DARK = '#3a2b27', C: Coat = { wall: W, layer: 'brick', roof: '#5c5d5d', edge: '#5b3d34', over: 0.03 }; m.deep = 2.5;
  const w = m.pitched([-10.6, -4.9, 4.1, 4.9], 8.7, 10, 'u', C); for (const [f, a, b] of [[w[0], 0.9, 13.6], [w[2], 1, 13.8]] as const) for (let i = 0; i < 6; i++) m.arched(f, a + ((i + 0.5) / 6) * (b - a), 0.95, 0.4, 6.9, '#6f3a2e', '#7d4335', 0.05);
  const P: [number, number][] = Array.from({ length: 26 }, (_, i): [number, number] => { const a = (i / 25 - 0.5) * Math.PI * 1.5; return [7.3 + 3.72 * Math.cos(a), -0.2 + 3.72 * Math.sin(a)]; }), D = m.flatted(P, 7.6, { ...C, edge: '#4a302a' });
  m.panel('stone', w[1], 0.1, 1.9, m.h(-1), m.h(7.4), 0.06, '#2f3439', 1, PLAIN); m.panel('stone', w[1], 7.9, 9.7, m.h(3.3), m.h(7.4), 0.06, '#2f3439', 1, PLAIN); { const f = D[16], x = f.len / 2; m.slab('stone', f, x - 0.1, x + 0.1, m.h(2.6), m.h(6.4), 0.12, 0.24, '#c9a04a'); m.slab('stone', f, x - 0.85, x + 0.85, m.h(5), m.h(5.2), 0.12, 0.24, '#c9a04a'); }
  // The low house on the other side, where the way in is.
  const l = m.flatted([[-10.4, 4.9], [7.6, 4.9], [7.2, 12.9], [-4, 12.7]], 3.3, { ...C, edge: DARK, over: 0.1 }), e = l[1]; m.slab('stone', e, 0, e.len, m.h(2.6), m.h(3.35), 0, 1.3, DARK); m.panel('glass', e, 0.3, 5.2, m.h(0), m.h(2.6), 0.04, '#ffffff', 0.8, PANE.curtain); for (const x of [0.3, 1.5, 2.7, 3.9, 5.1]) m.slab('stone', e, x, x + 0.09, m.h(0), m.h(2.6), 0, 0.1, DARK); m.sign(e, 2.7, 2.82, 0.34, 'BAPTISTKIRKEN', '#c9a04a', { middle: true, out: 1.33 }); m.lights(l[2], 1, 10.4, 4, 1.2, 0.8, 2.2, PANE.room, DARK); return m;
}
