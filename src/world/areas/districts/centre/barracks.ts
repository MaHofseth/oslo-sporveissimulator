/** Two houses at Akershus: Kavalerikasernen (1898), of red brick with yellow, and Skolebygningen, white with round-headed windows. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

/** Three rows of windows under yellow lintels on a foot of dark stone, gables with raised edges at both ends, and a middle part that steps forward. */
export function cavalry(site: Site): House {
  const m = new House(site), RED = '#a85a4b', YEL = '#d8b25f', SLATE = '#8b8f8c', DARK = '#4a4b4d', C: Coat = { wall: RED, layer: 'brick', roof: SLATE, edge: '#b98f4a', over: 0.3 }, ROWS = [[2.3, 4.5], [6.5, 8.8], [10.7, 12.9]] as const; m.deep = 2.5;
  const foot = (f: Face, a = 0, b = f.len): void => { m.panel('stone', f, a, b, m.h(-2.5), m.h(1.5), 0.09, DARK, 1, PLAIN); m.slab('stone', f, a, b, m.h(1.5), m.h(1.75), 0, 0.14, YEL); m.slab('stone', f, a, b, m.h(5.7), m.h(6), 0, 0.07, YEL); };
  const rows = (f: Face, a: number, b: number, n: number, w = 1.25, ys: readonly (readonly [number, number])[] = ROWS): void => { for (const [y0, y1] of ys) { m.lights(f, a, b, n, w, y0, y1, PANE.nine, '#33413c'); for (let i = 0; i < n; i++) { const x = a + ((i + 0.5) / n) * (b - a), e = w / 2; m.slab('stone', f, x - e - 0.34, x + e + 0.34, m.h(y1 + 0.1), m.h(y1 + 0.38), 0, 0.08, YEL, 1, false); m.slab('stone', f, x - 0.16, x + 0.16, m.h(y1 + 0.1), m.h(y1 + 0.56), 0, 0.1, YEL, 1, false); m.slab('stone', f, x - e - 0.3, x + e + 0.3, m.h(y0 - 0.32), m.h(y0 - 0.08), 0, 0.1, YEL, 1, false); } } for (let i = 0; i < n; i++) { const x = a + ((i + 0.5) / n) * (b - a); m.panel('stone', f, x - 0.5, x + 0.5, m.h(0.3), m.h(0.95), 0.12, '#1f2427', 1, PLAIN); } };
  const gable = (f: Face, eaves: number, ridge: number): void => { const x = f.len / 2; for (const [p, q] of [[[-0.3, eaves - 0.1], [x, ridge + 0.5]], [[x, ridge + 0.5], [f.len + 0.3, eaves - 0.1]]] as [[number, number], [number, number]][]) m.rake('brick', f, [p[0], m.h(p[1])], [q[0], m.h(q[1])], 0.55, -0.35, 0.36, YEL); m.crate('brick', f, x - 0.65, x + 0.65, m.h(ridge - 0.2), m.h(ridge + 1.3), -0.4, 0.38, RED); m.crate('stone', f, x - 0.85, x + 0.85, m.h(ridge + 1.3), m.h(ridge + 1.55), -0.55, 0.5, YEL); for (const e of [0, f.len - 0.9]) m.slab('brick', f, e, e + 0.9, m.h(eaves - 2), m.h(eaves + 0.7), 0, 0.3, YEL); };
  const w = m.pitched([-30.6, -8.6, 30.6, 3.5], 14.4, 19.4, 'u', C); for (const f of w) foot(f);
  rows(w[0], 0.8, 25.2, 9); rows(w[0], 36, 60.4, 9); rows(w[2], 0.8, 22, 8); rows(w[2], 39.4, 60.4, 8);
  for (const f of [w[1], w[3]]) { gable(f, 14.4, 19.4); rows(f, 1, 11.1, 3, 1.1, ROWS.slice(0, 2)); for (const x of [2.7, 6.05, 9.4]) for (const y of [10.7, 12.9]) m.slab('stone', f, x - 0.75, x + 0.75, m.h(y), m.h(y + 0.24), 0, 0.09, YEL, 1, false); for (const x of [5.1, 7]) m.arched(f, x, 1.05, 14.9, 16.9, PANE.nine, YEL); }
  // The middle: a gable to the street, and two steps out to the yard.
  { const f = m.pitched([-4.5, -9.1, 4.4, -2.5], 14.6, 19.2, 'v', C)[0]; foot(f); rows(f, 0.5, 8.4, 3); gable(f, 14.6, 19.2); for (const x of [3.6, 5.3]) m.arched(f, x, 0.95, 15, 16.8, PANE.nine, YEL); }
  { const s = m.hipped([-8.4, -1, 8.1, 7], 14.6, 18.2, C), c = m.hipped([-4.5, 2, 4.4, 8.9], 15.3, 18, C); foot(s[2]); foot(s[1], 4.5); foot(s[3], 0, 3.5); rows(s[2], 0.3, 3.5, 1); rows(s[2], 13, 16.3, 1); foot(c[2]); rows(c[2], 0.4, 8.5, 3); m.lights(c[2], 3.4, 5.5, 1, 1.7, 1.9, 4.6, PANE.oak, YEL, 0.12); m.porch(c[2], 2.9, 6, 5.2, 1.5, YEL, DARK); }
  for (const u of [-24, -14, 13, 23]) m.chimney(u, -1.6, 18.6, 21, '#8d5146', 0.4); for (const u of [-19, 18]) m.lathe('top', [u, 0.6], [[0.35, m.h(17.4)], [0.35, m.h(19)], [0.75, m.h(19.1)], [0.75, m.h(19.5)], [0, m.h(19.9)]], '#3a3d3f', 10);
  return m;
}

/** Three storeys of white plaster with joints cut in it; at both ends a part that stands a little forward, all its windows with round heads. */
export function schoolhouse(site: Site): House {
  const m = new House(site), W = '#e6e0d4', JOINT = '#cfc8ba', FOOT = '#c3a798', C: Coat = { wall: W, roof: '#5f6264', metal: true, edge: '#d8d1c3', over: 0.6 }, FRAME = '#2f3638'; m.deep = 2.5;
  const w = m.hipped([-25.4, -7.4, 25.4, 7.5], 16.5, 20.9, C), ends = [m.shell(box(-25.7, -8.1, -13, 8), 16.3, { wall: W }), m.shell(box(13, -8.1, 25.7, 8), 16.3, { wall: W })];
  const dress = (f: Face): void => { m.panel('stone', f, 0, f.len, m.h(-2.5), m.h(0.9), 0.1, FOOT, 1, PLAIN); for (const y of [5.7, 10.7]) m.slab('stone', f, 0, f.len, m.h(y), m.h(y + 0.28), 0, 0.12, JOINT); m.slab('stone', f, -0.1, f.len + 0.1, m.h(15.5), m.h(15.8), 0, 0.2, JOINT); for (let y = 1.4; y < 5.5; y += 0.7) m.panel('stone', f, 0, f.len, m.h(y), m.h(y + 0.05), 0.02, '#b9b1a3', 1, PLAIN); };
  const corner = (f: Face): void => { for (const x of [0, f.len - 0.9]) for (let y = 6.2; y < 15.2; y += 0.75) m.slab('stone', f, x, x + 0.9, m.h(y), m.h(y + 0.66), 0, 0.08, '#ddd6c8', 1, false); }, round = (f: Face, xs: readonly number[], ys: readonly number[]): void => { for (const y of ys) for (const x of xs) { m.arched(f, x, 1.35, y, y + 2.9, PANE.nine, JOINT, 0.06); m.panel('stone', f, x - 0.05, x + 0.05, m.h(y), m.h(y + 2.8), 0.07, FRAME, 1, PLAIN); } };
  for (const f of [w[0], w[2]]) { dress(f); const bays = Array.from({ length: 7 }, (_, i) => 12.4 + 1.85 + i * 3.72); round(f, bays.filter((_, i) => i !== (f === w[0] ? 0 : 6)), [2]); for (const y of [6.9, 12]) m.lights(f, 12.4, 38.4, 7, 1.2, y, y + 2.3, PANE.nine, JOINT, 0.05); const x = bays[f === w[0] ? 0 : 6]; m.arched(f, x, 1.9, -0.1, 4.3, '#5d2b2a', '#cbb3a6', 0.14); }
  for (const [a, b, c, d] of ends) for (const f of [a, b, c, d]) { if (f === ends[0][1] || f === ends[1][3]) continue; dress(f); corner(f); m.slab('stone', f, -0.4, f.len + 0.4, m.h(16.2), m.h(16.6), 0, 0.5, '#d8d1c3'); round(f, f.len > 14 ? [3, 6.4, 9.7, 13.1] : [3.7, 9], [2, 6.9, 11.8]); }
  for (const u of [-16, 0, 16]) m.chimney(u, 0.2, 20, 22, '#c9c2b4', 0.5); return m;
}
