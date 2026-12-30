/** Two houses of the hospital at Ullevål: the laboratory block, nine floors of grey panels between ends of yellow brick, and the timber wards of 1887 with a plastered house in their middle, now a museum. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function laboratory(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), BRICK = '#b9a07c', RED = '#8d5546', GREY = '#bfc4c8', PALE = '#d5d8da', DARK = '#4a5057', ROOF = '#75777a'; m.deep = 3.5;
  const G: Coat = { wall: GREY, roof: ROOF, edge: PALE, over: 0.05 }, B: Coat = { wall: BRICK, layer: 'yellow', roof: ROOF, edge: PALE, over: 0.02 }, F = 3.85;
  // The long body: a band of windows on every floor between bands of metal.
  const w = m.flatted(box(-58.4, -24.9, 58.4, -7), 35.4, G);
  for (const f of [w[0], w[2]]) {
    for (let i = 0; i < 9; i++) { const y = 1.1 + i * F; m.panel('stone', f, 0.2, f.len - 0.2, H(y - 0.1), H(y + 1.75), 0.03, i ? PALE : DARK); m.lights(f, 0.3, f.len - 0.3, 39, i ? 1.9 : 2.7, y, y + 1.6, i ? PANE.two : PANE.three, undefined, 0.06); m.slab('stone', f, 0, f.len, H(y + 2.55), H(y + 2.63), 0, 0.05, '#9da3a8'); }
    m.slab('stone', f, 0, f.len, H(3.5), H(3.7), 0, 1.4, PALE);
  }
  // The ends stand higher: brick with two lines of red on every floor, a narrow strip of glass, and the glass of the stairs down the middle.
  for (const s of [-1, 1]) {
    const e = m.flatted(s < 0 ? box(-63, -25, -58.4, -7) : box(58.4, -25, 63, -7), 39.5, B), end = s < 0 ? e[3] : e[1], sides = [e[0], e[2]], c = end.len / 2;
    for (const f of [end, ...sides]) for (let i = 1; i < 10; i++) for (const d of [0, 0.35]) m.panel('stone', f, 0, f.len, H(i * F + 0.1 + d), H(i * F + 0.2 + d), 0.02, RED);
    m.slab('stone', end, c - 1.9, c + 1.9, H(3.6), H(39.7), 0, 0.55, GREY); for (let i = 1; i < 10; i++) for (const x of [-0.9, 0.9]) m.panel('glass', end, c + x - 0.82, c + x + 0.82, H(i * F + 0.45), H(Math.min(39.2, i * F + 3.1)), 0.58, '#ffffff', 0.9, PANE.dark);
    for (const f of sides) { const x = (f === sides[0]) === (s < 0) ? 1.2 : f.len - 1.2; m.panel('stone', f, x - 0.35, x + 0.35, H(3), H(38.6), 0.04, GREY); for (let i = 0; i < 9; i++) m.panel('glass', f, x - 0.27, x + 0.27, H(3.2 + i * F), H(3.2 + i * F + 3), 0.06, '#ffffff', 0.9, PANE.dark); }
    m.panel('stone', end, c - 1.6, c + 1.6, H(0), H(2.7), 0.05, DARK); m.panel('stone', end, c - 5, c - 3.9, H(0), H(2.4), 0.05, '#d3d6d8');
    for (const [a, b] of [[-24.2, -18], [-13, -8.2]]) m.flatted(box(s * 60 - 1.7, a, s * 60 + 1.7, b), 43.4, { ...G, wall: '#a9afb4' }, 39);
  }
  // The towers of the stairs on the side towards the street, brick up to the top.
  for (const s of [-1, 1]) { const t = m.flatted(s < 0 ? box(-36.2, -7, -27, 2.4) : box(27, -7, 36.2, 2.4), 38.3, B), f = t[2]; for (const q of [t[1], t[2], t[3]]) for (let i = 1; i < 10; i++) for (const d of [0, 0.35]) m.panel('stone', q, 0, q.len, H(i * F + 0.1 + d), H(i * F + 0.2 + d), 0.02, RED);
    m.panel('stone', f, 6.4, 8.6, H(5.4), H(37.6), 0.04, GREY); for (let i = 1; i < 9; i++) m.panel('glass', f, 6.6, 8.4, H(i * F + 1.7), H(i * F + 4.9), 0.06, '#ffffff', 0.9, PANE.dark); }
  // The low building before it, with two rows of rooms for the machines on its roof.
  { const f = m.flatted(box(-51.6, 3, 51.6, 25.1), 5, { ...B, edge: '#8f9498' }); m.lights(f[2], 1.5, f[2].len - 1.5, 26, 2.4, 1.2, 3.3, PANE.three, PALE); for (const q of [f[1], f[3]]) m.lights(q, 1, q.len - 1, 5, 2.4, 1.2, 3.3, PANE.three, PALE); for (const s of [-1, 1]) m.flatted(box(s < 0 ? -37 : 13, 6.8, s < 0 ? -13 : 37, 14), 8.3, { ...G, wall: '#a9afb4' }, 4.8); }
  return m;
}

export function wards(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), OCHRE = '#d3b96f', TRIM = '#e6cf86', DOOR = '#c98f2e', WHITE = '#e9e4d6', BRICK = '#a2553f', SLATE = '#7c8180', FRAME = '#8a6a33'; m.deep = 2;
  const T: Coat = { wall: OCHRE, roof: SLATE, edge: TRIM, over: 0.9 }, side = (f: Face, a: number, b: number, y0: number, y1: number, d: number, css: string): void => m.slab('stone', f, a, b, H(y0), H(y1), 0, d, css);
  /** Boards that stand up, a foot of brick, and brackets under the gable. */
  const clad = (f: Face, y: number): void => { m.boards(f, 0.7, y, '#b89d55', { step: 0.3 }); m.panel('brick', f, 0, f.len, H(-1.8), H(0.62), 0.05, BRICK); side(f, -0.05, f.len + 0.05, 0.62, 0.78, 0.1, TRIM); };
  const held = (f: Face, eaves: number, ridge: number): void => { for (const t of [0.02, 0.26, 0.5, 0.74, 0.98]) { const y = eaves + (ridge - eaves) * (1 - Math.abs(2 * t - 1)) - 0.08; side(f, t * f.len - 0.08, t * f.len + 0.08, y - 0.18, y, 0.85, TRIM); m.slab('stone', f, t * f.len - 0.08, t * f.len + 0.08, H(y - 0.75), H(y), 0.8, 0.95, TRIM); } };
  // The two wards, long and low, with tall narrow windows, and a small house at the end of each.
  for (const s of [-1, 1]) {
    const w = m.pitched(s < 0 ? [-29.35, -5.5, -4.3, 5.5] : [4.5, -5.5, 29.4, 5.5], 5.2, 8.3, 'u', T), end = s < 0 ? w[3] : w[1];
    for (const f of [w[0], w[2]]) { clad(f, 5.1); for (let i = 0; i < 12; i++) { const x = 1.5 + i * 2; m.lights(f, x - 0.6, x + 0.6, 1, 0.75, 1.5, 4.5, PANE.nine, FRAME, 0.05); } }
    clad(end, 5.1); held(end, 5.2, 8.3); for (const x of [3.7, 7.3]) m.panel('stone', end, x - 0.4, x + 0.4, H(6.25), H(6.75), 0.05, '#5c5238');
    const a = m.pitched(s < 0 ? [-32.5, -4, -29.3, 4] : [29.4, -4, 32.5, 4], 4.2, 6.3, 'u', { ...T, over: 0.75 }), g = s < 0 ? a[3] : a[1]; for (const f of [g, a[0], a[2]]) clad(f, 4.1); held(g, 4.2, 6.3); for (const f of [a[0], a[2]]) m.lights(f, 1, 2.2, 1, 0.8, 1.5, 3.5, PANE.nine, FRAME, 0.05);
    const d = s < 0 ? 5 : 3; m.panel('stone', g, d - 0.75, d + 0.75, H(0.7), H(3.1), 0.06, FRAME); m.panel('stone', g, d - 0.65, d + 0.65, H(0.7), H(3), 0.09, DOOR); m.lights(g, d - 0.6, d + 0.6, 2, 0.42, 1.7, 2.8, PANE.nine, DOOR, 0.1);
    m.slab('stone', g, d - 1.1, d + 1.1, H(-1.5), H(0.68), 0, 1.3, '#8c7a6b'); for (let i = 1; i < 5; i++) m.slab('stone', g, d - 1.1, d + 1.1, H(-1.5), H(0.68 - i * 0.15), 1.3 + (i - 1) * 0.32, 1.3 + i * 0.32, '#8c7a6b');
    for (const x of [d - 1.1, d + 1.06]) { for (const [o, y] of [[0.1, 0.68], [1.25, 0.68], [2.5, 0.1]]) m.slab('stone', g, x, x + 0.04, H(y), H(y + 0.95), o, o + 0.04, '#26282a'); m.slab('stone', g, x, x + 0.04, H(1.58), H(1.63), 0.1, 1.28, '#26282a'); }
    m.chimney(s * 24.5, 0.8, 7.5, 9.8, BRICK, 0.4);
  }
  // The house in the middle, plastered, its windows in frames of brick and its gables to the sides.
  { const w = m.pitched([-4.3, -6.9, 4.5, 6.9], 8.9, 11.9, 'v', { wall: WHITE, roof: SLATE, edge: '#b98a50', over: 0.8, foot: BRICK });
    for (const f of [w[0], w[2]]) { for (const [y0, y1] of [[1.3, 3.7], [5.3, 7.9]]) for (const x of [2.9, 5.9]) { for (const d of [-0.5, 0.5]) m.arched(f, x + d, 0.72, y0, y1, PANE.nine, BRICK, 0.07); side(f, x - 1.05, x + 1.05, y0 - 0.25, y0 - 0.08, 0.12, BRICK); } for (const t of [0.03, 0.27, 0.5, 0.73, 0.97]) side(f, t * f.len - 0.08, t * f.len + 0.08, 8.55 + 3 * (1 - Math.abs(2 * t - 1)), 8.8 + 3 * (1 - Math.abs(2 * t - 1)), 0.75, '#b98a50'); }
    m.chimney(0.1, 2.5, 11.4, 13.2, '#8b8f8f', 0.3); }
  // The way in to the museum, in the corner by the middle house.
  { const f = House.face([-6.6, -5.5], [-4.3, -5.5]); m.panel('stone', f, 0.5, 1.8, H(0.7), H(3.1), 0.08, DOOR); m.slab('stone', f, 0.2, 2.1, H(-1.5), H(0.65), 0, 1.4, '#8c7a6b'); }
  return m;
}
