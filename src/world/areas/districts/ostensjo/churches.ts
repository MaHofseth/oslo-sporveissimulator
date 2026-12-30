/** Bekkelaget kirke, white with roofs of red tiles and a tower under copper (Harald Bødtker, 1923). */
import { PLAIN, face, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { ngon } from '../../stortorvet/kit';
import { House, box } from '../kit';

export function bekkelaget(site: Site): House {
  const m = new House(site), C = { wall: '#f0efea', roof: '#8a3f2c', edge: '#b5503a', over: 0.2, foot: '#8d8a84' } as const, SILL = '#d9d6cc', FRAME = '#3f3a35', CU = '#7ba896';
  const n = m.pitched([-13.9, -2.6, 8, 10], 8.3, 17.2, 'u', C), c = m.pitched([7.8, -2.4, 13.85, 10], 5.6, 14.2, 'u', C), t = m.pitched([0.3, -10, 8.6, -2], 6.8, 13.3, 'v', C); m.lean([-8.7, -10, 0.5, -2.4], 5.6, 8.4, 'v', C); const p = m.lean([-13.85, -5.2, -8.5, -2.4], 7.6, 8.3, 'v', { ...C, edge: '#8a3f2c' }); m.flatted(box(8.4, -4.3, 10.2, -2.2), 5.2, C);
  // Three tall windows in the west gable, and the door in the corner by the tower.
  { const f = n[3], x = f.len / 2; for (const [d, h] of [[-1.3, 9], [0, 10], [1.3, 9]]) m.blind('stone', f, x + d, 0.9, m.h(4.6), m.h(h), PANE.one, SILL, 0.1); m.lights(f, x - 2, x + 2, 2, 0.7, 1.2, 2.2, PANE.nine, FRAME); const d = p[3]; m.blind('stone', d, d.len / 2, 1.5, m.h(0), m.h(2.9), PANE.oak, SILL, 0.24); m.lights(d, 0.6, 2.2, 3, 0.35, 5, 6.2, PANE.one, FRAME); }
  for (let k = 0; k < 6; k++) m.blind('stone', n[2], 4 + k * 3, 1.1, m.h(3), m.h(6.8), PANE.one, SILL, 0.1); for (const x of [2, 4.6]) m.blind('stone', c[2], x, 1, m.h(1.8), m.h(4.6), PANE.one, SILL, 0.1); for (const x of [4.6, 6.2, 7.8]) m.blind('stone', c[1], x, 0.9, m.h(3), m.h(x === 6.2 ? 8 : 7), PANE.one, SILL, 0.1);
  { const f = t[0], x = f.len / 2; m.lights(f, x - 2.4, x + 2.4, 3, 1, 3.6, 5.2, PANE.nine, FRAME); m.lights(f, x - 2.4, x + 2.4, 3, 1, 0.9, 2.5, PANE.nine, FRAME); m.lights(f, x - 0.6, x + 0.6, 1, 0.8, 8.4, 9.8, PANE.nine, FRAME); m.box('stone', [3.9, -9.7, 5, -8.9], m.h(12), m.h(14.1), C.wall); }
  // A covered walk of three arches between the tower and the wing.
  { const f = face([-8.6, -10], [0.3, -10]); for (let k = 0; k < 3; k++) { const x = 1.6 + k * 2.85, pts: [number, number][] = [[x - 1.05, m.h(0)], [x + 1.05, m.h(0)]]; for (let i = 0; i <= 10; i++) pts.push([x + 1.05 * Math.cos((i / 10) * Math.PI), m.h(1.9) + 1.05 * Math.sin((i / 10) * Math.PI)]); m.shape('stone', f, pts, 0.04, '#5d5a55'); } m.slab('stone', f, 0, f.len, m.h(3.7), m.h(3.9), 0, 0.12, SILL); }
  // The tower: a little narrower at the top, with a small balcony at each bell window.
  { const U = -11.25, V = -7.5, at = (r: number): Plan => box(U - r, V - r, U + r, V + r), R = 2.6; m.loft(at(R), m.h(-4), at(R - 0.25), m.h(19.4), C.wall, false); m.block([U - R, V - R, U + R, V + R], m.h(-4), m.h(19.4)); const q = 2.44; for (const f of [face([U - q, V - q], [U + q, V - q]), face([U + q, V - q], [U + q, V + q]), face([U + q, V + q], [U - q, V + q]), face([U - q, V + q], [U - q, V - q])]) { m.blind('stone', f, q, 1, m.h(15.6), m.h(18.2), PANE.dark, SILL, 0.1); m.slab('stone', f, q - 0.8, q + 0.8, m.h(15.4), m.h(15.55), 0, 0.6, '#6b6a65'); for (let i = 0; i <= 8; i++) m.slab('stone', f, q - 0.78 + i * 0.19, q - 0.75 + i * 0.19, m.h(15.55), m.h(16.35), 0.55, 0.58, '#2f3230', 1, false); m.slab('stone', f, q - 0.8, q + 0.8, m.h(16.35), m.h(16.42), 0.52, 0.6, '#2f3230'); for (const y of [3, 9]) m.panel('stone', f, q - 0.25, q + 0.25, m.h(y), m.h(y + 1.6), 0.16, FRAME, 1, PLAIN); m.slab('stone', f, -0.4, f.len + 0.4, m.h(19.2), m.h(19.45), -0.2, 0.5, SILL); } m.loft(at(3), m.h(19.45), at(1.7), m.h(21.6), CU, false); m.loft(at(1.7), m.h(21.6), at(0.8), m.h(23.1), CU, false); m.spire(at(0.8), m.h(23.1), m.h(26.4), CU); m.post(U, V, m.h(26), m.h(28), 0.06, '#8c7438', 5); m.slab('stone', face([U, V - 0.4], [U, V + 0.4]), 0, 0.8, m.h(27.2), m.h(27.32), -0.05, 0.05, '#8c7438'); }
  // The bay beside the choir.
  { const P = ngon(9.4, -6.2, 2.05, 8, Math.PI / 8); m.shell(P, 7.6, C); m.spire(ngon(9.4, -6.2, 2.4, 8, Math.PI / 8), m.h(7.6), m.h(10.2), C.roof); m.prism(P, m.h(-4), m.h(7.6)); }
  return m;
}
