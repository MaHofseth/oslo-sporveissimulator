/** The pink castle in Drammensveien with its two towers, now an embassy; and the church of the Latter-day Saints at Rosenhoff, with its two white slabs. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

/** Pink plaster on a foot of white stone, with battlements all the way round, a round tower at one corner and a square one with a pointed roof. */
export function castle(site: Site): House {
  const m = new House(site), PINK = '#dc9a7b', WHITE = '#dbd5c7', GREY = '#b9b3a6', SLATE = '#54605c', DARK = '#3f4743', C: Coat = { wall: PINK, roof: '#6d6f6d', edge: WHITE }; m.deep = 3.5;
  const teeth = (f: Face, y: number, a = 0, b = f.len): void => { m.slab('stone', f, a, b, m.h(y - 0.55), m.h(y + 0.25), -0.3, 0.16, WHITE); const n = Math.max(2, Math.round((b - a) / 1.1)), s = (b - a) / n; for (let i = 0; i < n; i++) m.slab('stone', f, a + i * s + s * 0.2, a + i * s + s * 0.8, m.h(y + 0.25), m.h(y + 0.75), -0.3, 0.16, WHITE); };
  const foot = (f: Face, y = 2.7, a = 0, b = f.len): void => { m.panel('stone', f, a, b, m.h(-3.5), m.h(y), 0.1, WHITE, 1, PLAIN); for (let q = -3; q < y - 0.2; q += 0.55) m.panel('stone', f, a, b, m.h(q), m.h(q + 0.05), 0.12, GREY, 1, PLAIN); m.slab('stone', f, a, b, m.h(y), m.h(y + 0.18), 0, 0.18, WHITE); };
  const three = (f: Face, x: number, y: number): void => { for (const d of [-0.95, 0, 0.95]) m.arched(f, x + d, 0.72, y, y + 1.9, PANE.nine, WHITE, 0.06); };
  const w = m.flatted(box(-8.5, -11.4, 8.6, 3.6), 9.3, C), bay = m.flatted(box(-5.1, -13.9, 3.7, -11), 9.9, C); for (const f of w) { foot(f); teeth(f, 9.4); } for (const f of [bay[0], bay[1], bay[3]]) { foot(f); teeth(f, 10); }
  { const f = bay[0], x = f.len / 2; m.arched(f, x, 2.6, 3.6, 6, PANE.nine, WHITE, 0.08); three(f, x, 6.6); m.lights(f, 1, 7.8, 3, 1, 0.3, 2, PANE.room, WHITE, 0.13); m.lights(f, 0.2, 2.4, 1, 1, 4, 5.8, PANE.room, WHITE); m.lights(f, 6.4, 8.6, 1, 1, 4, 5.8, PANE.room, WHITE); }
  { const f = w[1]; m.lights(f, 9, 15, 1, 1.5, 3.6, 5.6, PANE.room, WHITE); m.lights(f, 3.4, 14.6, 6, 0.8, 6.3, 7.8, PANE.slit, WHITE); m.lights(f, 11, 14.8, 2, 1, 0.4, 2, PANE.room, WHITE, 0.13); m.lights(f, 3.6, 6.4, 1, 1.4, 3.6, 5.6, PANE.room, WHITE); }
  { const f = w[2]; m.lights(f, 1, 16, 5, 1.1, 6.4, 8, PANE.room, WHITE); } { const f = w[3]; m.lights(f, 1, 6, 2, 1.1, 3.6, 5.6, PANE.room, WHITE); m.lights(f, 0.6, 7, 3, 0.9, 6.3, 7.8, PANE.room, WHITE); }
  { const f = w[0]; m.lights(f, 0.4, 3.2, 1, 1.1, 3.6, 5.6, PANE.room, WHITE); m.lights(f, 12.6, 15.4, 1, 1.1, 3.6, 5.6, PANE.room, WHITE); m.lights(f, 12.6, 15.4, 1, 1, 6.3, 7.8, PANE.room, WHITE); }
  // The round tower.
  { const at: [number, number] = [8.3, -10.7], r = 2.35; m.lathe('stone', at, [[r + 0.16, m.h(-3.5)], [r + 0.16, m.h(2.8)], [r, m.h(2.95)], [r, m.h(10)], [r + 0.24, m.h(10.3)], [r + 0.24, m.h(11.2)], [r - 0.1, m.h(11.2)], [r - 0.1, m.h(10.8)], [0, m.h(10.8)]], PINK, 20); m.lathe('stone', at, [[r + 0.18, m.h(-3.5)], [r + 0.18, m.h(2.8)], [r + 0.02, m.h(2.95)]], WHITE, 20); m.lathe('stone', at, [[r + 0.02, m.h(9.8)], [r + 0.28, m.h(10.3)], [r + 0.28, m.h(11.2)], [r - 0.14, m.h(11.2)]], WHITE, 20);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, q = (d: number, k: number): [number, number] => [at[0] + (r + 0.29) * Math.cos(a + d), at[1] + (r + 0.29) * Math.sin(a + d) + k * 0], f = House.face(q(-0.13, 0), q(0.13, 0)); m.slab('stone', f, 0, f.len, m.h(11.2), m.h(11.7), -0.35, 0, WHITE); }
    for (const [i, y] of [[-0.3, 5.2], [-1, 6.3], [-1.7, 4.2], [0.4, 6.8]] as const) { const c = Math.cos(i), s = Math.sin(i), e = r + 0.02, p: [number, number] = [at[0] + e * c, at[1] + e * s], f = House.face([p[0] + 0.24 * s, p[1] - 0.24 * c], [p[0] - 0.24 * s, p[1] + 0.24 * c]); m.slab('stone', f, -0.1, 0.58, m.h(y - 0.12), m.h(y + 2), 0, 0.03, WHITE); m.panel('stone', f, 0, 0.48, m.h(y), m.h(y + 1.85), 0.05, DARK, 1, PLAIN); } }
  // The square tower, and the way in beside it.
  { const t = m.flatted(box(-11, -10, -7.2, -5.8), 11, C); for (const f of t) { foot(f, 2.7); m.slab('stone', f, -0.2, f.len + 0.2, m.h(10.6), m.h(11.1), 0, 0.25, WHITE); for (const d of [-0.55, 0.55]) m.arched(f, f.len / 2 + d, 0.7, 7.6, 9.4, PANE.nine, WHITE, 0.06); } m.spire(box(-11.3, -10.3, -6.9, -5.5), m.h(11.1), m.h(15.2), SLATE); m.post(-9.1, -7.9, m.h(15), m.h(16.6), 0.05, DARK, 5); m.arched(t[3], 2.1, 1.7, 0, 5, PANE.oak, WHITE, 0.08); }
  { const p = m.flatted(box(-11.2, -6, -8, -1.4), 7.4, C); for (const f of [p[2], p[3]]) { foot(f); teeth(f, 7.5); } three(p[3], 2.3, 4.6); }
  // The porch of three arches on the other side.
  { const p = m.flatted(box(8.2, -4.7, 11.8, -0.4), 5, C); for (const f of [p[0], p[1], p[2]]) { m.panel('stone', f, 0, f.len, m.h(-3.5), m.h(1.6), 0.08, WHITE, 1, PLAIN); m.arched(f, f.len / 2, Math.min(2.5, f.len - 1), -0.2, 3.9, '#2b3130', WHITE, 0.1); teeth(f, 5.1); } }
  // What was built on later: low, of grey concrete, with bands of windows.
  { const G: Coat = { wall: '#a9a8a2', roof: '#6f7170', edge: '#8d8d88' }, l = m.flatted(box(-10.9, 3.5, 6.8, 10.1), 6.3, G), k = m.flatted(box(-2.1, 9.9, 2.2, 13.8), 6.4, G); for (const f of [l[1], l[2], l[3], k[1], k[2], k[3]]) for (const y of [0.4, 3.5]) { const n = Math.max(1, Math.round(f.len / 1.9)); m.lights(f, 0.3, f.len - 0.3, n, (f.len - 0.6) / n - 0.16, y, y + 1.7, PANE.sky, '#4b4e4d'); } }
  return m;
}

/** Low and white, of slabs of concrete: seven bays of windows and brown boards that stand out over a dark band, and two tall slabs beside the way in. */
export function saints(site: Site): House {
  const m = new House(site), W = '#e4e1d8', DARK = '#35383a', WOOD = '#8a4a37', C: Coat = { wall: W, roof: '#75797a', edge: '#d6d3c9', over: 0.05 }; m.deep = 2.5;
  const w = m.flatted([[-16.5, -8.7], [16.5, -8.7], [16.5, 8.7], [-12.9, 8.7], [-12.9, 1.6], [-16.5, 1.6]], 6.2, C), n = w[2], L = n.len;
  // Joints between the slabs.
  for (const f of w) for (let x = 3.6; x < f.len - 1; x += 3.6) m.panel('stone', f, x, x + 0.05, m.h(-1), m.h(5.9), 0.02, '#a9a69c', 1, PLAIN);
  m.panel('stone', n, 0.3, 22.2, m.h(2.1), m.h(2.75), 0.04, DARK, 1, PLAIN); m.slab('stone', n, 0, 22.4, m.h(2.75), m.h(3), 0, 1, W); m.slab('stone', n, 0, 22.4, m.h(5.75), m.h(6.24), 0, 1, W);
  for (let i = 0; i <= 8; i++) { const x = i * 2.77; m.slab('stone', n, x, x + 0.24, m.h(3), m.h(5.75), 0, 1, W); if (i < 8) { m.panel('stone', n, x + 0.24, x + 2.77, m.h(3), m.h(5.75), 0.05, WOOD, 1, PLAIN); m.lights(n, x + 0.4, x + 2.6, 2, 0.95, 3.9, 5.4, PANE.room, '#6d3a2c', 0.07); } }
  for (const x of [L - 4.4, L - 3.4]) m.panel('stone', n, x, x + 0.6, m.h(0.2), m.h(5.8), 0.04, DARK, 1, PLAIN); m.panel('stone', n, L - 4.4, L - 2.8, m.h(3.9), m.h(4.3), 0.06, W, 1, PLAIN);
  // The way in, in the corner, under a dark roof.
  { const f = w[3]; m.lights(f, 0.8, 5.6, 3, 1.4, 0.1, 2.8, PANE.curtain, DARK); m.slab('stone', f, 0.2, 6.6, m.h(2.95), m.h(3.45), 0, 3.2, '#4a4440'); } m.panel('stone', w[4], 1.6, 2, m.h(0), m.h(5.9), 0.04, DARK, 1, PLAIN); m.panel('stone', w[5], 3, 3.4, m.h(0), m.h(5.9), 0.04, DARK, 1, PLAIN);
  for (const d of [0, 0.62]) { m.box('stone', [-14.6 + d, 7.2, -14.24 + d, 9.1], m.h(-1.5), m.h(d ? 15.6 : 16.2), '#f0eee7'); for (const v of [7.6, 8.1, 8.6]) { const f = House.face([-14.6 + d, v + 0.1], [-14.6 + d, v - 0.1]); m.panel('stone', f, 0.05, 0.15, m.h(13.4), m.h(15), 0.02, '#8d8f8e', 1, PLAIN); } } m.box('stone', [-15.8, 6.6, -13, 9.6], m.h(-1.5), m.h(0.45), '#b8b4a9');
  for (const f of [w[0], w[1]]) { const k = Math.round(f.len / 5.5); m.lights(f, 1, f.len - 1, k, 1.5, 2.6, 4.6, PANE.room, '#6d3a2c'); } m.flatted(box(-3, -2.4, 0, 0.4), 7, { wall: '#8b8e8c', roof: '#75797a' }, 6); return m;
}
