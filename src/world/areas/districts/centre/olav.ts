/** St. Olavs domkirke at Hammersborg, from 1856: red brick, a tower with a tall pointed roof of copper at the south end, a round turret for its stair, and the choir to the north. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

type Spot = [number, number, number];

export function olav(site: Site): House {
  const m = new House(site), W = '#87503f', DARK = '#7a4234', CAP = '#a9a196', SLATE = '#3d424b', COPPER = '#5a5148', GREEN = '#6c7f73', C: Coat = { wall: W, layer: 'brick', roof: SLATE, edge: DARK, over: 0.25 }, H = (y: number): number => m.h(y); m.deep = 3;
  // The nave: five windows on each side between buttresses, and a gable with a coping towards the choir.
  const n = m.pitched([-11.7, -8.7, 9.2, 8.7], 11.7, 19.1, 'u', C);
  for (const f of [n[0], n[2]]) {
    const at = (u: number): number => (f === n[0] ? u + 11.7 : 9.2 - u);
    for (let i = 0; i < 5; i++) { const u = -9.6 + i * 4.25; m.window(f, at(u), i ? 1.7 : 1.2, H(i ? 3.1 : 5.6), H(i ? 9.6 : 9), PANE.two, DARK, CAP); if (i < 4) m.buttress('brick', f, at(u + 2.12), 0.75, H(-3), H(5.4), H(9.6), 0.75, 0.5, W, CAP); }
    m.slab('brick', f, 0, f.len, H(10.9), H(11.5), 0, 0.18, DARK); m.slab('stone', f, 0, f.len, H(1.1), H(1.35), 0, 0.12, CAP);
  }
  { const g = n[1]; for (const s of [-1, 1]) { const [a, b]: [number, number][] = [[g.len / 2 + s * 8.95, H(11.9)], [g.len / 2, H(19.6)]]; if (s < 0) m.rake('brick', g, a, b, 0.75, -0.55, 0.12, W); else m.rake('brick', g, b, a, 0.75, -0.55, 0.12, W); } const p = m.at(g, g.len / 2, 0, -0.2); m.lathe('stone', [p[0], p[2]], [[0.28, H(19.4)], [0.2, H(20.1)], [0.34, H(20.3)], [0.05, H(20.6)]], CAP, 8); m.slab('stone', g, g.len / 2 - 0.07, g.len / 2 + 0.07, H(20.4), H(21.5), -0.27, -0.13, CAP); m.slab('stone', g, g.len / 2 - 0.35, g.len / 2 + 0.35, H(21), H(21.14), -0.27, -0.13, CAP); }
  // The choir, with three sides at its end, and the low sacristy beside it.
  { const P: [number, number][] = [[9, -4.6], [16.4, -4.6], [19.25, -2], [19.25, 1.6], [16.4, 4.45], [9, 4.45]], w = m.shell(P, 11.2, C), o = 0.3, y = 11.05, a: Spot = [9, -0.1, 16.5], b: Spot = [15.6, -0.1, 16.4]; m.prism(P, H(-3), H(11.2));
    const e: Spot[] = [[9, -4.6 - o, y], [16.5, -4.6 - o, y], [19.25 + o, -2.1, y], [19.25 + o, 1.7, y], [16.5, 4.45 + o, y], [9, 4.45 + o, y]]; m.tilt([e[0], e[1], b, a], SLATE); for (let i = 1; i < 4; i++) m.tilt([e[i], e[i + 1], b], SLATE); m.tilt([e[4], e[5], a, b], SLATE);
    for (const f of w.slice(0, 5)) m.slab('brick', f, -0.1, f.len + 0.1, H(10.5), H(11.1), 0, 0.2, DARK); m.window(w[0], 4, 1.5, H(4), H(9), PANE.two, DARK, CAP); for (const i of [1, 2, 3]) m.window(w[i], w[i].len / 2, 1.3, H(4.4), H(9), PANE.two, DARK, CAP);
    for (const [f, x] of [[w[1], 0.35], [w[1], w[1].len - 0.35], [w[3], 0.35], [w[3], w[3].len - 0.35]] as const) m.buttress('brick', f, x, 0.6, H(-3), H(5), H(8.8), 0.55, 0.35, W, CAP);
    const s = m.lean([9, 4.4, 16.7, 8.7], 7.2, 4.4, 'v', { ...C, over: 0.2 }); for (const x of [2.2, 5.2]) m.window(s[2], x, 0.9, H(1.3), H(3.3), PANE.two, DARK, CAP, 0.16, 0.08); }
  // The tower: the lower part with buttresses at its corners, and the slimmer one above.
  const T: [number, number, number, number] = [-19.1, -3.05, -11.7, 3.25], q = m.shell(box(...T), 26.2, C), s = q[3], mid = s.len / 2; m.block(T, H(-3), H(26.2));
  for (const f of [q[0], q[2]]) for (const x of f === q[0] ? [0.65, 6.4] : [6.75]) m.buttress('brick', f, x, 1.3, H(-3), H(11.5), H(18.6), 0.78, 0.5, W, CAP);
  for (const x of [0.55, s.len - 0.55]) m.buttress('brick', s, x, 1.1, H(-3), H(11.5), H(18.6), 0.6, 0.35, W, CAP);
  m.hood('brick', s, mid, 2.5, H(0.2), H(5.2), 0.5, 0.35, DARK); m.hood('stone', s, mid, 2.1, H(0.2), H(4.8), 0.22, 0.2, CAP); m.lancet(s, mid, 2.1, H(0.2), H(4.8), PANE.oak, 0.05); m.window(s, mid, 1.7, H(8), H(12.6), PANE.two, DARK, CAP, 0.3, 0.16);
  m.slab('stone', s, mid - 1.05, mid + 1.05, H(16.4), H(18.6), 0, 0.12, '#d9d3c4'); m.panel('stone', s, mid - 0.8, mid + 0.8, H(16.65), H(18.35), 0.14, '#b3a58a'); m.slab('stone', s, mid - 0.24, mid + 0.24, H(16.8), H(18.1), 0.1, 0.19, '#4f6a8c');
  for (const f of q) { const c = f === s ? mid : f === q[1] ? f.len / 2 : f.len / 2; if (f !== q[1]) m.window(f, c, 1.1, H(21), H(24), PANE.two, DARK, CAP, 0.24, 0.12); m.slab('brick', f, -0.12, f.len + 0.12, H(25.4), H(26.2), 0, 0.22, DARK); }
  for (const f of [q[0], q[2]]) m.window(f, f === q[0] ? 3.6 : 3.9, 1.4, H(8), H(12.4), PANE.two, DARK, CAP);
  // Its roof: a green skirt that spreads over the walls, and eight steep sides over it.
  const c: [number, number] = [-15.2, 0], ring = (r: number): [number, number][] => Array.from({ length: 8 }, (_, i): [number, number] => { const a = ((i + 0.5) / 4) * Math.PI, k = r / Math.cos(Math.PI / 8); return [c[0] + k * Math.cos(a), c[1] + k * Math.sin(a)]; });
  { const o = ring(2.9), e: Spot[] = [[-19.55, -3.5, 26.1], [-11.25, -3.5, 26.1], [-11.25, 3.7, 26.1], [-19.55, 3.7, 26.1]], p = (i: number): Spot => [...o[i], 29.7];
    m.tilt([e[0], e[1], p(6), p(5)], GREEN); m.tilt([e[1], e[2], p(0), p(7)], GREEN); m.tilt([e[2], e[3], p(2), p(1)], GREEN); m.tilt([e[3], e[0], p(4), p(3)], GREEN); m.tilt([e[1], p(7), p(6)], GREEN); m.tilt([e[2], p(1), p(0)], GREEN); m.tilt([e[3], p(3), p(2)], GREEN); m.tilt([e[0], p(5), p(4)], GREEN);
    m.loft(ring(2.9), H(29.7), ring(0.16), H(45.2), COPPER); for (let i = 0; i < 4; i++) { const a = (i / 2) * Math.PI, u = c[0] + Math.cos(a) * 1.55, v = c[1] + Math.sin(a) * 1.55; m.loft(box(u - 0.42, v - 0.42, u + 0.42, v + 0.42), H(35.2), box(u - 0.05, v - 0.05, u + 0.05, v + 0.05), H(37.4), COPPER); }
    m.lathe('stone', c, [[0.16, H(45.1)], [0.12, H(45.7)], [0.36, H(45.95)], [0.36, H(46.2)], [0.05, H(46.5)], [0.05, H(48)], [0.01, H(48.1)]], '#8a6f3c', 8); m.box('stone', [c[0] - 0.05, c[1] - 0.5, c[0] + 0.05, c[1] + 0.5], H(47.3), H(47.42), '#8a6f3c'); }
  // The turret of the stair, in the corner between the tower and the nave.
  { const t: [number, number] = [-12.6, 4.35], o = (r: number): [number, number][] => Array.from({ length: 8 }, (_, i): [number, number] => [t[0] + r * Math.cos(((i + 0.5) / 4) * Math.PI), t[1] + r * Math.sin(((i + 0.5) / 4) * Math.PI)]), w = m.shell(o(1.5), 27.6, C); m.prism(o(1.5), H(-3), H(27.6)); for (const f of w) { m.slab('brick', f, -0.06, f.len + 0.06, H(26.9), H(27.6), 0, 0.2, DARK); m.slab('brick', f, -0.05, f.len + 0.05, H(20), H(20.3), 0, 0.12, DARK); } for (const [i, y] of [[1, 6], [2, 11], [1, 16], [2, 22.5]]) m.panel('stone', w[i], w[i].len / 2 - 0.16, w[i].len / 2 + 0.16, H(y), H(y + 1.5), 0.03, '#2c2a2c'); m.loft(o(1.78), H(27.6), o(0.05), H(31.6), COPPER); m.box('stone', [t[0] - 0.03, t[1] - 0.03, t[0] + 0.03, t[1] + 0.03], H(31.4), H(32.6), '#8a6f3c'); }
  // Lamps by the door, and its steps.
  for (let i = 0; i < 6; i++) m.slab('stone', s, mid - 2.4 - i * 0.12, mid + 2.4 + i * 0.12, H(-3), H(0.15 - i * 0.16), i * 0.36, (i + 1) * 0.36, '#8f8b84'); for (const x of [-2.2, 2.2]) { m.panel('glass', s, mid + x - 0.14, mid + x + 0.14, H(3), H(3.5), 0.4, '#ffffff', 1, PANE.dark); m.slab('stone', s, mid + x - 0.05, mid + x + 0.05, H(3.5), H(3.62), 0, 0.5, '#2c2c2e'); }
  return m;
}
