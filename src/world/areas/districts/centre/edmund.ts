/** St Edmund's Church in Møllergata, from 1884: yellow brick with bands of red, and a slim tower that turns from square to eight sides beside the nave. The side to the yard is guessed. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function edmund(site: Site): House {
  const m = new House(site), W = '#b8a27a', RED = '#8f4f3c', CAP = '#b9b0a2', ROOF = '#6a746e', C: Coat = { wall: W, layer: 'brick', roof: ROOF, metal: true, edge: RED, over: 0.25 }, H = (y: number): number => m.h(y); m.deep = 3;
  const n = m.pitched([-9.6, -2.8, 7.8, 4.2], 6.3, 9.7, 'u', C), a = m.lean([-7.5, -5.2, 7.8, -2.8], 3.7, 6, 'v', C), west = n[2], south = n[3];
  // The choir, round in five sides.
  { const P: [number, number][] = [[7.7, -2.5], [8.7, -2.4], [10.2, -0.6], [10.2, 1.9], [8.6, 3.7], [7.7, 3.8]], w = m.shell(P, 5.9, C); m.prism(P, H(-3), H(5.9)); const e = P.map(([u, v]): [number, number, number] => [u + (u > 8 ? 0.25 : 0), v + (v > 2 ? 0.25 : v < -1 ? -0.25 : 0), 5.8]), t: [number, number, number] = [7.6, 0.7, 9.1]; for (let i = 0; i < 5; i++) m.tilt([e[i], e[i + 1], t], ROOF); for (const i of [1, 2, 3]) m.window(w[i], w[i].len / 2, 0.8, H(1.7), H(4.4), PANE.two, RED, CAP, 0.24, 0.1); for (const f of w) m.slab('brick', f, 0, f.len, H(5.3), H(5.8), 0, 0.14, RED); }
  // Bands of red brick, windows, and buttresses to the street.
  for (const f of [...n, ...a]) { m.slab('brick', f, 0, f.len, H(-3), H(0.7), 0, 0.12, RED); m.slab('brick', f, 0, f.len, H(1.25), H(1.42), 0, 0.03, RED); }
  for (const f of [west, n[0]]) m.slab('brick', f, 0, f.len, H(5.7), H(6.25), 0, 0.16, RED); m.slab('brick', a[0], 0, a[0].len, H(3.2), H(3.7), 0, 0.14, RED);
  const at = (u: number): number => 7.8 - u; for (const u of [-3.7, -1.2, 1.4]) m.window(west, at(u), 0.85, H(1.7), H(4.6), PANE.two, RED, CAP, 0.32, 0.1); for (const u of [-9.2, -5, -2.4, 0.1]) m.buttress('brick', west, at(u), 0.55, H(-3), H(2.6), H(4.9), 0.5, 0.3, RED, CAP);
  for (const x of [2.4, 5.4, 8.4, 11.4]) m.window(a[0], x, 0.7, H(1.4), H(3), PANE.two, RED, CAP, 0.2, 0.08);
  m.window(south, south.len / 2, 2, H(2.6), H(7.2), PANE.three, RED, CAP, 0.4, 0.14); for (const s of [-1, 1]) m.buttress('brick', south, south.len / 2 + s * 2.6, 0.6, H(-3), H(2.8), H(5.2), 0.5, 0.3, RED, CAP);
  // The porch.
  { const p = m.pitched([-8.3, 4.1, -5.4, 6.2], 2.6, 4.7, 'v', { ...C, over: 0.3, edge: ROOF }), f = p[2]; m.hood('brick', f, f.len / 2, 1.5, H(0.1), H(3), 0.35, 0.1, RED); m.lancet(f, f.len / 2, 1.5, H(0.1), H(3), PANE.oak, 0.05); for (const x of [0.2, f.len - 0.2]) m.slab('brick', f, x - 0.2, x + 0.2, H(-3), H(2.5), 0, 0.14, RED); for (let i = 0; i < 4; i++) m.slab('stone', f, 0.3, f.len - 0.3, H(-3), H(0.05 - i * 0.17), i * 0.34, (i + 1) * 0.34, '#96908a'); }
  m.flatted(box(-10.2, -6.3, -7.5, -2.8), 5.3, { ...C, edge: ROOF }); m.pitched([5.6, 3.6, 7.6, 6.2], 4.9, 7, 'v', { ...C, over: 0.2, edge: ROOF });
  // The tower: a square foot, slopes at its corners, a belfry with eight sides, and the spire.
  const c = [4.65, 5.1], S = 1.4, ring = (r: number): [number, number][] => Array.from({ length: 8 }, (_, i): [number, number] => { const q = ((i + 0.5) / 4) * Math.PI, k = r / Math.cos(Math.PI / 8); return [c[0] + k * Math.cos(q), c[1] + k * Math.sin(q)]; }), F = box(c[0] - S, c[1] - S, c[0] + S, c[1] + S), t = m.shell(F, 7.2, C); m.prism(F, H(-3), H(14)); m.loft(F, H(7.2), ring(1.02), H(10.3), RED);
  for (const f of [t[1], t[2], t[3]]) { const x = f.len / 2; m.slab('brick', f, 0, f.len, H(-3), H(0.7), 0, 0.12, RED); for (const z of [0.15, f.len - 0.15]) m.slab('brick', f, z - 0.28, z + 0.28, H(-3), H(5.6), 0, 0.22, RED); for (const y of [2.2, 3.4, 4.6, 6.2]) m.slab('brick', f, 0, f.len, H(y), H(y + 0.18), 0, 0.03, RED); m.window(f, x, 0.7, H(4), H(6.3), PANE.one, RED, CAP, 0.26, 0.1); m.shape('brick', f, [[x - 0.95, H(7.2)], [x + 0.95, H(7.2)], [x, H(9.2)]], 0.02, W); }
  { const o = m.shell(ring(1.02), 13.9, { ...C, wall: RED }, 10.3); for (const f of o) { m.lancet(f, f.len / 2, 0.42, H(11.2), H(13.2), PANE.dark, 0.03); m.slab('stone', f, -0.05, f.len + 0.05, H(10.3), H(10.6), 0, 0.2, CAP); m.slab('brick', f, -0.05, f.len + 0.05, H(13.5), H(13.9), 0, 0.14, W); } m.loft(ring(1.42), H(13.85), ring(0.85), H(15.4), ROOF); m.loft(ring(0.85), H(15.4), ring(0.07), H(21.3), ROOF); m.lathe('stone', [c[0], c[1]], [[0.07, H(21.2)], [0.06, H(22)], [0.24, H(22.15)], [0.24, H(22.35)], [0.04, H(22.5)], [0.02, H(23.6)]], '#4c524f', 8); m.box('stone', [c[0] - 0.3, c[1] - 0.03, c[0] + 0.3, c[1] + 0.03], H(23), H(23.07), '#4c524f'); }
  return m;
}
