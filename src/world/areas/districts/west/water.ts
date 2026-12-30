/** Houses by the water in the west: Bestun station of 1911 with its tower beside the railway, the boathouse of Norske Studenters Roklub at Bygdøy, Lysaker mølle by its fall, and Bestumkilen Roklubb. Backs and yards are guessed. */
import type { Face } from '../../../landmarks/builder';
import type { Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

type Pt = [number, number];
/** An outline round (u, v) made larger or smaller, for roofs that curve in towards a point. */
const round = (p: Plan, u: number, v: number, k: number): Plan => p.map(([a, b]): Pt => [u + (a - u) * k, v + (b - v) * k]);
/** The outline of an opening with a pointed head. */
const pointed = (m: House, x: number, w: number, y0: number, y1: number): Pt[] => { const r = w / 2, s = y1 - w * 0.85; return [[x - r, m.h(y0)], [x + r, m.h(y0)], [x + r, m.h(s)], [x + r * 0.82, m.h(s + w * 0.36)], [x + r * 0.45, m.h(s + w * 0.65)], [x, m.h(y1)], [x - r * 0.45, m.h(s + w * 0.65)], [x - r * 0.82, m.h(s + w * 0.36)], [x - r, m.h(s)]]; };

/** Bestun station. */
export function bestun(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), CREAM = '#ece2c8', STONE = '#7d766b', DARK = '#3a3d3e', C: Coat = { wall: CREAM, roof: '#6d3b31', edge: '#4a3b36', over: 0.22, foot: STONE };
  const w = m.pitched([-7.9, -5.5, 7.9, 3.9], 6.7, 12.4, 'u', C), g = w[1], light = (f: Face, x: number, r: number, y0: number, y1: number): void => { m.lights(f, x - 0.1, x + 0.1, 1, r, y0, y1, PANE.nine, DARK, 0.04); m.slab('stone', f, x - r / 2 - 0.15, x + r / 2 + 0.15, H(y0 - 0.2), H(y0 - 0.09), 0, 0.12, '#d6ccb2'); };
  // The gable towards the street under the railway.
  for (const x of [1.6, 3.9, 5.7]) light(g, x, 0.95, 1.1, 2.9); for (const x of [3.7, 5.7]) light(g, x, 0.95, 4.6, 6.4); light(g, 4.7, 0.5, 9.3, 10.5); m.sign(g, 4.7, 3.5, 0.42, 'Bestun', '#2f3334', { middle: true, out: 0.05, bold: 1 });
  m.shape('stone', g, [[6.4, H(-1)], [9.4, H(-1)], [9.4, H(2.7)], [8.4, H(2.7)], [7.9, H(3.2)], [7.3, H(3.5)], [6.7, H(3.2)], [6.4, H(2.5)]], 0.06, STONE); m.shape('stone', g, pointed(m, 7.3, 1.25, -0.6, 2.9), 0.09, '#2a2523');
  // The tower on the corner, with a helmet of metal.
  const T: Plan = [[8.02, 2.9], [8.02, 4.7], [7.2, 5.5], [5, 5.5], [4.4, 4.9], [4.4, 2.9]], t = m.shell(T, 9.4, C), cu = 6.2, cv = 4.1; m.prism(T, H(-4), H(9.4)); light(t[2], 1, 0.85, 7.4, 8.7);
  m.panel('stone', t[0], 0, t[0].len, H(-4), H(2.7), 0.05, STONE); m.panel('stone', t[1], 0, t[1].len, H(-4), H(3.9), 0.05, STONE); m.panel('stone', t[2], 0, t[2].len, H(-4), H(5.1), 0.05, STONE); m.arched(t[2], 1.1, 0.85, 3, 4.2, PANE.dark, '#5f584e', 0.09);
  const E: Plan = [[8.3, 2.3], [8.3, 4.9], [7.4, 5.8], [4.9, 5.8], [4.1, 5], [4.1, 2.3]], prof: Pt[] = [[1, 9.35], [0.87, 10.05], [0.74, 10.8], [0.6, 11.55], [0.42, 12], [0.02, 12.35]]; m.loft(round(E, cu, cv, 0.95), H(9.15), E, H(9.35), DARK); for (let i = 0; i < 5; i++) m.loft(round(E, cu, cv, prof[i][0]), H(prof[i][1]), round(E, cu, cv, prof[i + 1][0]), H(prof[i + 1][1]), i % 2 ? '#4b5257' : '#454c51');
  // The low part beside it, with the porch in an arch of stone.
  const x = m.flatted(box(-5.8, 3.9, 5, 7.8), 3.7, { ...C, roof: '#5d6163', edge: DARK, over: 0.15 }); for (const p of [3.6, 5.9, 8.2, 10]) light(x[2], p, 0.95, 1.4, 3); light(x[3], 2, 0.95, 1.4, 3);
  const p = m.flatted(box(2.3, 5.5, 5.05, 8), 4.9, { ...C, roof: '#5d6163', edge: DARK, over: 0.06 }); for (const f of [p[1], p[2]]) m.panel('stone', f, 0, f.len, H(-4), H(4.1), 0.05, STONE); m.arched(p[1], 1.25, 1.6, 0.4, 3.5, '#26211f', '#5f584e', 0.09); for (let k = 0; k < 3; k++) m.box('stone', [5, 5.6, 6.2 - k * 0.35, 7.9], H(-2), H(k * 0.2 - 0.1), '#8b8478');
  // The sides under the eaves, the end away from the street, and the low roof of metal along the railway.
  for (const [a, r] of [[4.5, 0.45], [6.2, 0.9], [8.3, 0.8], [11.4, 0.9], [13.8, 0.9]] as const) light(w[2], a, r, 4.9, 6.1); for (const k of [0.227, 0.416, 0.586, 0.775]) light(w[0], k * 15.8, 1.05, 4.75, 6.2);
  for (const a of [4, 4.7, 5.4]) light(w[3], a, 0.5, 8.3, 9.3); for (const [y0, y1] of [[1.2, 2.9], [4.6, 6.2]]) for (const a of [3.4, 6]) light(w[3], a, 0.95, y0, y1); const l = m.lean([-7.6, -8, 7.9, -5.5], 3.8, 4.3, 'v', { ...C, roof: '#8f9798', metal: true, over: 0.15, edge: '#5b6263' }); m.slab('stone', l[1], 0.8, 1.7, H(-0.5), H(2), 0, 0.05, '#4b3a30');
  m.chimney(-4.3, -0.8, 11.8, 13.5, '#8a5546', 0.35); m.chimney(3.7, -0.4, 11.8, 13.3, '#97938a', 0.35, 0.5); return m;
}

/** The boathouse of Norske Studenters Roklub: a temple with four pillars towards the water, and doors for the boats between them. */
export function rowers(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), GREY = '#c6cac8', LIGHT = '#d3d6d3', RED = '#6e2a26', C: Coat = { wall: GREY, roof: '#4a4e50', edge: '#3d4143', over: 0.4 }; m.deep = 5.5;
  const h = m.pitched([-13.6, -12.7, 4, 3.5], 5.7, 8.4, 'u', C), q = m.pitched([4, -13.4, 15, 4.1], 5, 7.2, 'u', C, 3.4)[1], n = m.shell(box(4, -13.3, 14, 4), 3.4, C), f = n[1]; m.prism(box(4, -13.3, 14, 4), H(-5.5), H(3.4)); m.box('stone', [13.9, -13.4, 15, 4.1], H(3.25), H(3.42), LIGHT);
  for (const v of [-13.4, -8.2, -3, 2.2]) { m.box('stone', [14, v, 15, v + 1.9], H(-5.5), H(3.05), GREY); m.box('stone', [14, v - 0.08, 15.1, v + 1.98], H(3.05), H(3.3), LIGHT); m.box('stone', [14, v - 0.05, 15.06, v + 1.95], H(-5.5), H(-2.2), '#b4b8b6'); m.block([14, v, 15, v + 1.9], H(-5.5), H(3.4)); }
  for (const x of [3.45, 8.65, 13.85]) {
    m.slab('stone', f, x - 1.6, x + 1.6, H(-2.7), H(0.1), 0, 0.08, RED); m.panel('stone', f, x - 0.02, x + 0.02, H(-2.7), H(0.1), 0.09, '#3f1614'); for (const s of [-0.5, 0.5]) m.shape('stone', f, [[x + s, H(-1.2)], [x + s + 0.22, H(-0.95)], [x + s, H(-0.7)], [x + s - 0.22, H(-0.95)]], 0.1, '#cfc9a8');
    m.slab('stone', f, x - 1.6, x + 1.6, H(0.25), H(0.42), 0, 0.75, '#9da2a0'); m.panel('glass', f, x - 1.55, x + 1.55, H(0.45), H(2.95), 0.06, '#ffffff', 1, PANE.three); m.slab('stone', f, x - 1.6, x + 1.6, H(1.4), H(1.46), 0.66, 0.72, '#24282a'); for (let k = -10; k <= 10; k++) m.slab('stone', f, x + k * 0.15 - 0.012, x + k * 0.15 + 0.012, H(0.42), H(1.4), 0.68, 0.7, '#24282a', 1, false);
  }
  // The name on the beam, and the star of the club over it.
  m.slab('stone', q, -0.1, q.len + 0.1, H(4.85), H(5.05), 0, 0.42, LIGHT); m.slab('stone', q, 0, q.len, H(3.4), H(3.62), 0, 0.1, LIGHT); (['Norske', 'Studenters', 'Roklub'] as const).forEach((s, i) => m.sign(q, 3.55 + i * 5.2, 4, 0.42, s, '#b3985a', { middle: true, out: 0.05, bold: 0.8 }));
  { const x = q.len / 2, y = 6, p = (r: number, i: number): Pt => [x + r * Math.sin((i * Math.PI) / 5), H(y) + r * Math.cos((i * Math.PI) / 5)]; for (let i = 0; i < 10; i += 2) m.shape('stone', q, [[x, H(y)], p(0.24, i + 11), p(0.6, i + 10), p(0.24, i + 9)], 0.05, '#b3322c'); }
  // The wings, and the store for boats under the terrace.
  const W: Coat = { wall: GREY, roof: '#565b5d', edge: '#4a4e50', over: 0.35 }, a = m.flatted(box(-13.1, -17.7, 14.3, -13.3), 3.1, W), b = m.flatted(box(-15, 4, 14.3, 8.1), 3.2, W), s = m.flatted(box(-1.7, 8.1, 13.9, 17.7), 0.5, { wall: '#a9aba6', roof: '#9a958a', edge: '#8c8d88' });
  for (const g of [a[1], b[1]]) m.lights(g, g.len / 2 - 0.6, g.len / 2 + 0.6, 1, 1.1, 0.8, 1.9, PANE.nine, '#eceeec'); m.slab('stone', a[1], 0.7, 3.7, H(-2.7), H(-0.3), 0, 0.06, RED); m.slab('stone', b[1], 0.6, 3.4, H(-2.7), H(-0.3), 0, 0.06, RED); for (const x of [2.4, 6.9]) m.slab('stone', s[1], x - 1.5, x + 1.5, H(-2.4), H(-0.3), 0, 0.06, RED);
  for (const g of [a[0], b[2]]) m.lights(g, 1, g.len - 1, 6, 1.1, 0.9, 2, PANE.two, '#eceeec'); m.lights(h[3], 1, 15.2, 4, 1.3, 1, 2.6, PANE.two, '#eceeec'); m.slab('stone', h[3], 7.4, 8.7, H(-0.5), H(2), 0, 0.09, RED); for (const v of [-12.4, 3.1]) m.chimney(9, v, 4, 7.6, GREY, 0.4); return m;
}

/** Lysaker mølle: a mill of brown brick under a broad roof of red tiles, with a row of windows standing up along its ridge. */
export function mill(site: Site): House {
  const m = new House(site, false), H = (y: number): number => m.h(y), BRICK = '#9d7b69', WHITE = '#eceae3', TILE = '#c4643c', C: Coat = { wall: BRICK, layer: 'brick', roof: TILE, edge: WHITE, over: 0.45 }; m.deep = 6;
  const w = m.pitched([-11.9, -7.9, 11.9, 9.9], 7.2, 12.1, 'u', C), pane = (f: Face, x: number, r: number, y0: number, y1: number): void => { m.lights(f, x - 0.1, x + 0.1, 1, r, y0, y1, PANE.nine, WHITE, 0.05); m.shape('brick', f, [[x - r / 2 - 0.2, H(y1 + 0.1)], [x + r / 2 + 0.2, H(y1 + 0.1)], [x + r / 2 + 0.3, H(y1 + 0.3)], [x, H(y1 + 0.52)], [x - r / 2 - 0.3, H(y1 + 0.3)]], 0.03, '#8d6b59'); };
  const M = m.pitched([-8.2, -1.2, 9, 3.2], 12.7, 13.6, 'u', { wall: WHITE, roof: TILE, edge: WHITE, over: 0.35 }, 10); for (const f of [M[0], M[2]]) m.lights(f, 0.3, f.len - 0.3, 14, 0.95, 11.75, 12.45, PANE.two); for (const f of [M[1], M[3]]) m.boards(f, 11, 12.7, '#d3d1c9', { lying: true, step: 0.2, wide: 0.03 });
  // The two ends: a great window of white bars up into the point of the gable, five rows of windows under it, and a pale band over the cellar.
  for (const f of [w[1], w[3]]) { const c = f.len / 2; m.shape('stone', f, [[c - 1.65, H(6)], [c + 1.65, H(6)], [c + 1.65, H(10.8)], [c, H(11.55)], [c - 1.65, H(10.8)]], 0.08, WHITE); for (let i = -2; i < 3; i++) for (let k = 0; k < 7; k++) m.panel('glass', f, c + i * 0.62 - 0.27, c + i * 0.62 + 0.27, H(6.12 + k * 0.65), H(6.67 + k * 0.65), 0.1, '#ffffff', 0.95, PANE.dark);
    for (const s of [-5.7, -2.85, 0, 2.85, 5.7]) { pane(f, c + s, 1.1, 2.8, 4.7); if (s) pane(f, c + s, 1.1, 6.2, Math.abs(s) > 3 ? 7.6 : 8.3); if (f === w[1]) pane(f, c + s, 1, 0, 0.9); } m.slab('stone', f, 0, f.len, H(1.9), H(2.2), 0, 0.09, '#cdc6ba'); }
  // The side towards the river is plastered grey; the other has the bay where the sacks went up.
  m.panel('stone', w[2], 0, w[2].len, H(-6), H(7.15), 0.04, '#b1ada4'); for (let i = 0; i < 8; i++) for (const [y0, y1] of [[2.8, 4.7], [5.5, 6.7]]) m.lights(w[2], 1 + i * 2.9, 2.4 + i * 2.9, 1, 1.05, y0, y1, PANE.nine, WHITE, 0.07);
  const b = m.pitched([-1.3, -9.9, 1.4, -3.4], 9.6, 10.9, 'v', { ...C, over: 0.25 }); pane(b[0], 1.35, 1.1, 5.2, 7.2); pane(b[0], 1.35, 1, 8, 9.2); m.slab('stone', b[0], 0.7, 2, H(-1), H(2.3), 0, 0.07, '#7b3a30'); for (const x of [1.8, 4.7, 7.6, 16.2, 19.1, 22]) { m.shape('brick', w[0], [[x - 0.95, H(0.8)], [x + 0.95, H(0.8)], [x + 0.95, H(5.5)], [x + 0.65, H(6)], [x, H(6.2)], [x - 0.65, H(6)], [x - 0.95, H(5.5)]], 0.03, '#7f6152'); m.lights(w[0], x - 0.1, x + 0.1, 1, 0.95, 2.8, 5.2, PANE.nine, WHITE, 0.06); }
  // Windows in the roof, and pipes.
  for (const u of [-6.5, -4.6, 5, 6.9]) for (const [v0, v1] of [[-5, -3.6], [7, 5.6]]) { const y = (v: number): number => 12.1 - (Math.abs(v - 1) * 4.9) / 8.9 + 0.24, e: [number, number, number][] = v0 < 0 ? [[u - 0.5, v0, y(v0)], [u + 0.5, v0, y(v0)], [u + 0.5, v1, y(v1)], [u - 0.5, v1, y(v1)]] : [[u + 0.5, v0, y(v0)], [u - 0.5, v0, y(v0)], [u - 0.5, v1, y(v1)], [u + 0.5, v1, y(v1)]]; m.tilt(e, '#4d5a63'); }
  m.chimney(-1, -8.6, 9, 13.4, '#7f6152', 0.28); m.chimney(-0.9, -7.2, 9.5, 12.9, '#7f6152', 0.28); return m;
}

/** Bestumkilen Roklubb: black boathouse with white edges, the lower half towards the road. */
export function kilen(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), BLACK = '#3f4346', LINE = '#2c2f31', WHITE = '#e6e6e1', C: Coat = { wall: BLACK, roof: '#8f8f8b', edge: WHITE, over: 0.45 };
  const a = m.pitched([-13.7, -8.3, -2.6, 8.3], 3.7, 5.8, 'u', C), b = m.pitched([-2.6, -8.3, 13.7, 8.3], 6.6, 8.6, 'u', C), f = a[3], g = b[3]; for (const [e, y0, y1] of [[a[0], -1, 3.6], [a[2], -1, 3.6], [f, -1, 3.6], [b[0], -1, 6.5], [b[2], -1, 6.5], [b[1], -1, 6.5], [g, 3.8, 6.5]] as const) m.boards(e, y0, y1, LINE, { lying: true, step: 0.28, wide: 0.05 });
  m.slab('stone', f, 1.7, 5.2, H(-0.5), H(2.9), 0, 0.08, '#d9dad6'); for (const x of [3.45]) m.panel('stone', f, x - 0.02, x + 0.02, H(-0.5), H(2.9), 0.09, '#a3a5a1'); m.sign(f, 7.6, 3.75, 0.3, 'Bestumkilen Roklubb', '#f0f0ec', { middle: true, out: 0.05, bold: 0.9 });
  m.shape('stone', f, Array.from({ length: 14 }, (_, i): Pt => [7.8 + 0.36 * Math.cos((i / 7) * Math.PI), H(4.7) + 0.36 * Math.sin((i / 7) * Math.PI)]), 0.05, '#dfe6ea'); m.shape('stone', f, Array.from({ length: 14 }, (_, i): Pt => [7.8 + 0.28 * Math.cos((i / 7) * Math.PI), H(4.7) + 0.28 * Math.sin((i / 7) * Math.PI)]), 0.07, '#4f7ea6');
  for (const x of [11.6, 12.8, 14]) m.lights(g, x - 0.1, x + 0.1, 1, 0.75, 5.4, 6.05, PANE.one, WHITE, 0.05); m.lights(a[0], 0.6, a[0].len - 0.6, 7, 0.9, 2.6, 3.3, PANE.one, WHITE, 0.05); m.lights(a[2], 0.6, a[2].len - 0.6, 7, 0.9, 2.6, 3.3, PANE.one, WHITE, 0.05);
  for (const e of [b[0], b[2]]) { m.lights(e, 1, e.len - 1, 6, 1.2, 4.6, 5.8, PANE.two, WHITE, 0.05); m.lights(e, 1, e.len - 1, 6, 0.9, 2.2, 2.9, PANE.one, WHITE, 0.05); } { const e = b[1], x = e.len / 2; for (const s of [-5, 0, 5]) { m.slab('stone', e, x + s - 1.6, x + s + 1.6, H(-0.5), H(2.9), 0, 0.08, '#cfd1cd'); m.panel('stone', e, x + s - 0.02, x + s + 0.02, H(-0.5), H(2.9), 0.09, '#a3a5a1'); } m.lights(e, 2, e.len - 2, 5, 1.8, 4.2, 6, PANE.three, WHITE, 0.05); m.slab('stone', e, 1, e.len - 1, H(3.4), H(3.55), 0, 1.4, '#8a857a'); m.slab('stone', e, 1, e.len - 1, H(4.45), H(4.53), 1.3, 1.38, WHITE); for (let k = 1; k <= e.len - 1; k += 1.2) m.slab('stone', e, k - 0.03, k + 0.03, H(3.55), H(4.45), 1.31, 1.37, WHITE); }
  return m;
}
