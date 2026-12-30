/** Finansdepartementet, the old government building in Akersgata: a long block of pink granite with bowed ends, three light yards, and arms in stone over the main door. The yards and the far end are guessed. */
import { walls, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

type Wall = ReturnType<typeof walls>[number];
const WEST: Plan = [[-45.2, 14.7], [-45.2, 11.6], [-47.4, 8.4], [-49, 3.8], [-50.6, 3.8], [-50.6, -3.6], [-48.9, -3.6], [-47.4, -8.1], [-45.4, -11], [-45.3, -14.6]];
const EAST: Plan = [[45.9, -14.2], [45.9, -10.8], [47.9, -7.8], [49.2, -4], [50.6, -4], [50.6, 5.2], [49.1, 5.2], [48.2, 8.2], [45.8, 11.8], [45.7, 14.7]];

export function ministry(site: Site): House {
  const m = new House(site), W = '#b59f91', PALE = '#c4b1a3', DARK = '#a18a7d', SHADE = '#947e72', GREEN = '#1c5a46', C: Coat = { wall: W, roof: '#565553', edge: '#7a3a34' }, IN: Coat = { wall: '#cfc6b6', roof: '#565553', edge: '#6d6a66' }, H = (y: number): number => m.h(y); m.deep = 5;
  const outline: Plan = [...WEST, ...EAST], f = m.shell(outline, 23.9, C), S = f[9], N = f[19], W0 = f[4], E0 = f[14];
  // Rough blocks below, courses above, and the bands and cornice that run all the way round.
  for (const w of f) {
    m.panel('stone', w, -0.02, w.len + 0.02, H(-5), H(3.8), 0.14, DARK); for (let y = 0.7, i = 0; y < 3.7; y += 0.62, i++) { m.panel('stone', w, 0, w.len, H(y), H(y + 0.07), 0.155, SHADE); for (let x = 0.8 + (i % 2) * 0.8; x < w.len - 0.2; x += 1.6) m.panel('stone', w, x, x + 0.06, H(y), H(y + 0.62), 0.155, SHADE); }
    for (let y = 4.6; y < 21.6; y += 0.6) m.panel('stone', w, 0, w.len, H(y), H(y + 0.05), 0.02, '#a18c7f');
    m.slab('stone', w, -0.05, w.len + 0.05, H(3.8), H(4.15), -0.1, 0.24, PALE); m.slab('stone', w, -0.05, w.len + 0.05, H(8.75), H(9.05), -0.1, 0.18, PALE); m.slab('stone', w, -0.12, w.len + 0.12, H(22.1), H(22.6), -0.1, 0.42, PALE); m.slab('stone', w, -0.16, w.len + 0.16, H(22.6), H(22.72), -0.1, 0.52, '#6f6a62'); m.slab('stone', w, -0.02, w.len + 0.02, H(23.85), H(24.05), -0.45, 0.08, C.edge!);
  }
  /** One upright row of windows about x: a small one in the ground floor, a round head over it, two square ones and one with a round head at the top. */
  const row = (w: Wall, x: number, wide: number, green: number): void => {
    m.arched(w, x, wide * 0.92, 1.1, 2.95, PANE.dark, SHADE, 0.17); m.arched(w, x, wide * 1.15, 5.3, 7.95, PANE.two, PALE);
    for (const [a, b] of [[10, 12.6], [14.2, 16.9]]) { m.panel('stone', w, x - wide / 2 - 0.2, x + wide / 2 + 0.2, H(a - 0.05), H(b + 0.35), 0.04, PALE); m.lights(w, x - 0.1, x + 0.1, 1, wide, a, b, PANE.two, undefined, 0.06); m.slab('stone', w, x - wide / 2 - 0.25, x + wide / 2 + 0.25, H(a - 0.25), H(a), 0, 0.16, PALE); }
    m.arched(w, x, wide, 18.3, 20.9, PANE.two, PALE); m.slab('stone', w, x - wide / 2 - 0.25, x + wide / 2 + 0.25, H(18.05), H(18.3), 0, 0.16, PALE);
    for (const d of [-0.55, 0, 0.55]) m.panel('stone', w, x + d - 0.17, x + d + 0.17, H(21.45), H(21.9), 0.03, SHADE);
    [12.6, 16.9, 20.7].forEach((y, i) => { if (!(green >> i & 1)) return; const p = (dx: number, dy: number, out: number): [number, number, number] => { const q = m.at(w, x + dx, 0, out); return [q[0], q[2], y + dy]; }, r = wide / 2; m.tilt([p(-r, -0.75, 0.62), p(r, -0.75, 0.62), p(r, 0, 0.08), p(-r, 0, 0.08)], GREEN); m.slab('stone', w, x - r, x + r, H(y - 0.95), H(y - 0.74), 0.58, 0.63, GREEN); });
  };
  const L = N.len; for (const s of [0, 1]) for (let i = 0; i < 3; i++) row(N, s ? L - 3 - i * 3.7 : 3 + i * 3.7, 1.5, 0); for (let i = 0; i < 20; i++) row(N, 14 + ((i + 0.5) / 20) * (L - 28), 1.15, 0);
  // The side to Høyesteretts plass: a middle that stands a little forward, with two gables.
  const mid = S.len / 2; for (const s of [-1, 1]) for (let i = 0; i < 8; i++) row(S, mid + s * (15.4 + i * 3.95), 1.5, 7);
  for (const x of [-4.4, 0, 4.4]) row(S, mid + x, 1.4, 7);
  for (const s of [-1, 1]) {
    const c = mid + s * 10.2; for (const e of [-2.4, 2.4]) { m.slab('stone', S, c + e - 0.55, c + e + 0.55, H(4.1), H(22.2), 0, 0.3, W); m.slab('stone', S, c + e - 0.6, c + e + 0.6, H(22.7), H(25.2), -0.8, 0.3, PALE); }
    row(S, c, 1.5, 3); m.slab('stone', S, c - 1.9, c + 1.9, H(22.7), H(24.5), -0.7, 0.15, W); m.arched(S, c, 2, 22.9, 24.7, SHADE, PALE, 0.2); m.slab('stone', S, c - 0.07, c + 0.07, H(18.1), H(20.9), 0.05, 0.16, PALE);
  }
  // The bowed corners, two windows on each side of the middle.
  for (const i of [1, 2, 6, 7, 11, 12, 16, 17]) { const w = f[i]; row(w, w.len / 2, 1.5, i < 9 ? 7 : 2); }
  // The middle of each end, with a bay window and the arms of the country over it.
  for (const w of [W0, E0]) {
    const x = w.len / 2; m.lights(w, x - 1.15, x + 1.15, 2, 0.95, 18.1, 20.7, PANE.two, PALE); for (const d of [-0.9, -0.3, 0.3, 0.9]) m.panel('stone', w, x + d - 0.18, x + d + 0.18, H(21.4), H(21.9), 0.03, SHADE);
    m.slab('stone', w, x - 1.65, x + 1.65, H(13.2), H(17.5), 0, 0.55, PALE); m.panel('glass', w, x - 1.35, x + 1.35, H(13.9), H(16.9), 0.57, '#ffffff', 1, PANE.three); m.slab('stone', w, x - 1.8, x + 1.8, H(17.5), H(17.8), 0, 0.7, PALE);
    m.arched(w, x, 2.1, 9.4, 12, PANE.three, PALE); m.slab('stone', w, x - 1.9, x + 1.9, H(8.55), H(8.85), 0, 1.15, PALE); m.slab('stone', w, x - 1.9, x + 1.9, H(8.85), H(9.65), 0.98, 1.15, PALE); for (const e of [-1.85, 1.7]) m.slab('stone', w, x + e, x + e + 0.15, H(8.85), H(9.65), 0, 1.15, PALE); for (const e of [-1.5, 1.1]) m.slab('stone', w, x + e, x + e + 0.4, H(7.7), H(8.55), 0, 0.75, DARK);
    m.arched(w, x, 2.4, 2.1, 7.3, SHADE, PALE, 0.17); m.panel('glass', w, x - 0.9, x + 0.9, H(5.2), H(6.6), 0.19, '#ffffff', 0.9, PANE.three); if (w === W0) { m.panel('stone', w, x - 0.8, x + 0.8, H(1.9), H(4.7), 0.2, '#6b3d22'); m.panel('stone', w, x - 0.03, x + 0.03, H(1.9), H(4.7), 0.22, '#3d2214'); for (const e of [-0.4, 0.4]) m.panel('stone', w, x + e - 0.2, x + e + 0.2, H(3.5), H(4.4), 0.22, '#28342f'); } else m.panel('glass', w, x - 0.9, x + 0.9, H(2.4), H(4.8), 0.19, '#ffffff', 0.9, PANE.three);
    for (const e of [-1, 1]) { m.slab('stone', w, x + e * 2.5 - 0.95, x + e * 2.5 + 0.95, H(22.7), H(25.9), -2.6, 0.12, PALE); m.slab('stone', w, x + e * 2.5 - 1.05, x + e * 2.5 + 1.05, H(25.9), H(26.1), -2.7, 0.22, DARK); }
    m.slab('stone', w, x - 1.6, x + 1.6, H(22.7), H(25.3), -1, 0.02, W); m.arched(w, x, 2.6, 22.95, 25.5, '#a8968a', PALE, 0.06); m.shape('stone', w, [[x - 0.45, H(23.5)], [x, H(23.1)], [x + 0.45, H(23.5)], [x + 0.45, H(24.4)], [x - 0.45, H(24.4)]], 0.09, PALE); m.slab('stone', w, x - 0.35, x + 0.35, H(24.5), H(24.8), 0.02, 0.12, PALE);
  }
  // The stairs up to the main door, between low walls.
  { const b = -50.6; for (let i = 0; i < 11; i++) m.box('stone', [b - 1.4 - (11 - i) * 0.34, -1.5, b, 1.7], H(-1.5), H(0.17 * (i + 1)), i % 2 ? '#bda697' : '#b19a8b'); for (const v of [-2.6, 1.7]) { m.box('stone', [b - 4.2, v, b, v + 1.1], H(-3), H(2.3), DARK); m.box('stone', [b - 4.3, v - 0.1, b, v + 1.2], H(2.3), H(2.55), PALE); m.block([b - 4.2, v, b, v + 1.1], H(-3), H(2.55)); m.box('stone', [b - 4.2, v + 0.1, b - 3.2, v + 1], H(2.55), H(3.4), PALE); } m.block([b - 3, -1.5, b, 1.7], H(-1.5), H(1.4)); }
  // Roofs round the three light yards, and what stands lower between them.
  const roof = (p: Plan, y: number): Wall[] => m.flatted(p, y, y > 23 ? { ...IN, edge: C.roof } : IN);
  const near = (p: Plan): Plan => p.map(([u, v]) => [u - Math.sign(u) * 0.3, v - Math.sign(v) * 0.3]);
  roof(box(-45, 7.5, 45.5, 14.4), 23.75); roof(box(-45, -14.1, 45.5, -7.5), 23.75);
  for (const e of [WEST, EAST]) { const p = near(e); m.cap(p, H(23.5), C.roof!); m.prism(e, site.ground - 5, H(23.9)); }
  for (const [a, b, y] of [[-37.5, -31.5, 23.7], [-22.5, -16, 23.7], [-4.5, 4.5, 23.7], [16.5, 24.5, 23.7], [33.5, 38.5, 23.7], [-43.7, -37.5, 21.2], [-16, -4.5, 21], [38.5, 45, 21.6]] as const) {
    const w = roof(box(a, -7.5, b, 7.5), y); if (y > 23) for (const s of [w[1], w[3]]) for (const z of [5.5, 10, 14.2, 18.3]) m.lights(s, 1, 14, 5, 1.2, z, z + 2.4, PANE.two);
  }
  m.flatted(box(-31.5, -0.8, -27.5, 2), 17.8, IN); m.flatted(box(-25.5, -4.5, -22.5, 4.5), 8, IN);
  for (const [a, b] of [[-31.5, -22.5], [4.5, 16.5], [24.5, 33.5]]) for (const z of [5.5, 10, 14.2, 18.3]) for (const s of [House.face([a, 7.49], [b, 7.49]), House.face([b, -7.49], [a, -7.49])]) m.lights(s, 0.5, b - a - 0.5, 3, 1.2, z, z + 2.4, PANE.two);
  for (const [a, b] of [[-31.5, -22.5], [4.5, 16.5], [24.5, 33.5]]) m.cap(box(a, -7.5, b, 7.5), H(0.6), '#77736c');
  m.lathe('stone', [-39, 0], ([[0.9, 21.1], [0.9, 24.2], [1.1, 24.3], [0.35, 25.4], [0.08, 27.2]] as const).map(([r, y]): [number, number] => [r, H(y)]), '#5f9a86', 10); return m;
}
