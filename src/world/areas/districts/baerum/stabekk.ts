/** The old station at Stabekk, of 1902: two floors of light plaster between pillars and bands of red brick, under a hipped roof, with a stepped gable towards the tracks. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function stabekk(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), CREAM = '#e8dcbf', BRICK = '#cf6f53', RING = '#8f4f3c', DARK = '#2f2c2b', ROOF = '#5a4a44';
  const C: Coat = { wall: CREAM, roof: ROOF, edge: '#6a4336', over: 0.35 }, B: Coat = { wall: BRICK, layer: 'brick', roof: ROOF, edge: RING };
  const brick = (f: Face, x0: number, x1: number, y0: number, y1: number, d = 0.12): void => m.slab('brick', f, x0, x1, H(y0), H(y1), 0, d, BRICK);
  /** A window with a bent head in a ring of brick. */
  const light = (f: Face, x: number, w: number, y0: number, y1: number, out = 0.06): void => { brick(f, x - w / 2 - 0.28, x + w / 2 + 0.28, y0 - 0.28, y0 - 0.08, out + 0.08); m.arched(f, x, w, y0, y1, PANE.nine, RING, out); };
  const w = m.hipped([-5.5, -5, 9.6, 5.4], 8.4, 12.1, C);
  // Brick at the corners, under the eaves and round the foot, and a band between the floors.
  for (const f of w) { const L = f.len; brick(f, 0, 0.75, -1, 8.2); brick(f, L - 0.75, L, -1, 8.2); brick(f, 0.75, L - 0.75, 7.55, 8.2, 0.1); m.panel('stone', f, 0, L, H(-4), H(0.55), 0.2, '#6e645c'); m.panel('stone', f, 0.75, L - 0.75, H(4.35), H(4.55), 0.04, RING); }
  // Towards the street: a door in a wall of brick, a wide window over it and three small ones on top.
  { const f = w[2], a = 4.9, b = 10.5, c = 7.7; for (const x of [a, b - 0.6]) brick(f, x, x + 0.6, 3.6, 7.6); m.slab('brick', f, a, b, H(-1), H(3.5), 0, 0.4, BRICK); m.slab('stone', f, a - 0.08, b + 0.08, H(3.5), H(3.68), 0, 0.48, RING); m.arched(f, c, 1.7, -0.3, 2.9, '#231f1e', RING, 0.44); m.arched(f, c, 2.5, 4, 5.6, PANE.three, RING, 0.06); for (const s of [-1, 0, 1]) m.arched(f, c + s * 0.95, 0.62, s ? 6.1 : 5.95, s ? 7 : 7.4, PANE.one, RING, 0.06); for (const x of [2.7, 12.7]) { light(f, x, 1.5, 1.2, 3.9); light(f, x, 1.15, 5.2, 7.2); } for (const x of [a + 0.3, b - 0.3]) m.box('stone', [9.6 - x - 0.13, 5.8, 9.6 - x + 0.13, 6.1], H(3.9), H(4.4), DARK); }
  // The gable towards the tracks climbs in steps.
  const g = m.pitched([-0.9, -5.6, 4.7, 0], 8.3, 11.9, 'v', { ...C, over: 0.02 }), k = g[0]; for (const f of [g[0]]) { brick(f, 0, 0.8, -1, 8.3); brick(f, f.len - 0.8, f.len, -1, 8.3); m.shape('brick', f, [[0, H(8.2)], [f.len, H(8.2)], [f.len / 2, H(11.8)]], 0.09, BRICK); m.steps(f, 8.3, 11.9, 5, B, 0.45); m.panel('stone', f, 0, f.len, H(-4), H(0.55), 0.2, '#6e645c'); }
  m.arched(k, 2.8, 1.5, -0.3, 2.6, '#2a2523', RING, 0.08); light(k, 2.8, 1.5, 4.5, 6.6, 0.08); m.arched(k, 2.8, 2, 7.6, 9, PANE.three, RING, 0.14); for (const s of [-0.45, 0, 0.45]) m.slab('stone', k, 2.8 + s - 0.12, 2.8 + s + 0.12, H(9.7), H(s ? 10.6 : 10.9), 0, 0.12, CREAM);
  for (const x of [2.4, 12.8]) { light(w[0], x, 1.35, 1.1, 2.9); light(w[0], x, 1.2, 4.8, 6.9); }
  for (const x of [2.9, 7.5]) { light(w[1], x, 1.35, 1.1, 3.4); light(w[1], x, 1.15, 5.1, 7.1); }
  // The end towards the square: a bay with a porch before it, a clock on its corner, and low roofs in the corners.
  { const f = m.flatted(box(-7.7, -2.9, -5.4, 3.1), 8.2, { ...C, over: 0.1 }); for (const q of [f[0], f[2], f[3]]) brick(q, 0, q.len, 7.5, 8.2, 0.1); brick(f[3], 0, 0.7, -1, 7.5); brick(f[3], 5.3, 6, -1, 7.5); m.arched(f[3], 3, 2, 5.9, 7.2, PANE.three, RING, 0.06); }
  { const f = m.flatted(box(-9.6, -2.4, -7.7, 3.1), 5.3, { ...C, over: 0.1, edge: RING }), q = f[3]; for (const h of [f[0], f[2], q]) { brick(h, 0, h.len, 3.95, 5.25, 0.1); m.panel('stone', h, 0, h.len, H(-4), H(0.7), 0.12, BRICK); } brick(q, 0, 0.8, -1, 4); brick(q, q.len - 0.8, q.len, -1, 4); m.arched(q, 2.75, 2.7, 0.2, 3.5, PANE.three, RING, 0.09); for (let i = 0; i < 6; i++) m.slab('stone', q, 0.75 + i * 0.75, 1.1 + i * 0.75, H(4.5), H(4.9), 0, 0.13, '#5b382d');
    const n = 14, c: [number, number][] = Array.from({ length: n }, (_, i) => [0.55 + 0.42 * Math.cos((i / n) * 2 * Math.PI), H(4.3) + 0.42 * Math.sin((i / n) * 2 * Math.PI)]); m.shape('stone', q, c, 0.45, DARK); m.shape('stone', q, c.map(([x, y]): [number, number] => [0.55 + (x - 0.55) * 0.84, H(4.3) + (y - H(4.3)) * 0.84]), 0.47, '#f0efe9'); m.slab('stone', q, 0.5, 0.6, H(4.3), H(4.62), 0.47, 0.49, DARK); m.slab('stone', q, 0.55, 0.78, H(4.26), H(4.33), 0.47, 0.49, DARK); m.slab('stone', q, 0.45, 0.65, H(4.2), H(4.4), 0, 0.44, DARK); }
  for (const [v0, v1] of [[3.1, 5.4], [-5, -2.9]]) { const f = m.lean([-7.6, v0, -5.5, v1], 2.7, 4.2, 'u', { ...B, over: 0.15 }); m.lights(f[3], 0.3, f[3].len - 0.3, 2, 0.5, 1.4, 2.1, PANE.one, '#4a3a33'); }
  m.chimney(4.4, -0.6, 11, 13.4, BRICK, 0.4); m.chimney(-1.6, 0.4, 11, 12.9, BRICK, 0.35); return m;
}
