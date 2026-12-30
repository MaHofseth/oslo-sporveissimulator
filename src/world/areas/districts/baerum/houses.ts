/** Stabekkslottet (1851), later the school that taught teachers of housekeeping, and Fornebu hovedgård as Arnstein Arneberg made it in 1919. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { ngon } from '../../stortorvet/kit';
import { House, type Coat, box } from '../kit';

/** Stabekkslottet: two houses of brick with stepped gables, a lower one between them with a porch of three arches to the garden, and a green turret on the roof. */
export function castle(site: Site): House {
  const m = new House(site), W = '#e9b9a4', C: Coat = { wall: W, layer: 'brick', roof: '#a3604a', edge: '#b98570', over: 0.15, foot: '#8d8881' }, FRAME = '#3a3f40', PALE = '#c49682'; m.deep = 3;
  const north = m.pitched([-7.1, 1.6, 7.1, 9.4], 9, 12.8, 'u', C), south = m.pitched([-7.1, -14.5, 7.1, -6.7], 9, 12.8, 'u', C), mid = m.pitched([-3.9, -6.8, 6.3, 1.7], 7.6, 12.2, 'v', C); m.flatted(box(-5.8, 9.3, 6.8, 14.5), 4.2, { ...C, edge: '#8a6a5c' });
  for (const w of [north, south]) for (const f of [w[1], w[3]]) {
    const x = f.len / 2; m.steps(f, 9, 13.6, 3, C, 0.6); for (const [y, z] of [[1, 3.2], [5, 7.1]]) m.lights(f, 0.9, f.len - 0.9, 2, 1.25, y, z, PANE.nine, FRAME); for (const d of [-0.7, 0.7]) m.lights(f, x + d - 0.4, x + d + 0.4, 1, 0.55, 9.5, 11, PANE.nine, FRAME); for (const d of [-2.4, 2.4]) m.panel('brick', f, x + d - 0.5, x + d + 0.5, m.h(8.6), m.h(10), 0.07, PALE, 0.72); m.slab('stone', f, 0, f.len, m.h(4.1), m.h(4.25), 0, 0.06, PALE);
    m.shape('stone', f, Array.from({ length: 12 }, (_, i): [number, number] => [x + 0.36 * Math.cos((i / 6) * Math.PI), m.h(13) + 0.36 * Math.sin((i / 6) * Math.PI)]), 0.09, '#e8e2d2');
  }
  for (const f of [north[2], south[0]]) for (const [y, z] of f === north[2] ? [[5, 7.1]] : [[1, 3.2], [5, 7.1]]) m.lights(f, 1, f.len - 1, 4, 1.15, y, z, PANE.nine, FRAME);
  // To the garden: the arches and the balcony over them. To the yard: the door.
  { const g = House.face([-6.2, 1.6], [-6.2, -6.7]), L = g.len, n = 3, s = L / n; m.box('stone', [-6.2, -6.7, -3.9, 1.6], m.h(3.7), m.h(4.1), PALE); for (let i = 0; i < n; i++) { const a = i * s, b = a + s, r = s / 2 - 0.3, x = (a + b) / 2, arc = Array.from({ length: 9 }, (_, j): [number, number] => [x - r * Math.cos((j / 8) * Math.PI), m.h(2.3) + (r * 0.95) * Math.sin((j / 8) * Math.PI)]); for (let j = 0; j < 8; j++) m.shape('brick', g, [arc[j], arc[j + 1], [arc[j + 1][0], m.h(3.8)], [arc[j][0], m.h(3.8)]], 0, W); m.archivolt('stone', g, x, m.h(2.3), r, 0.18, 0.05, PALE); }
    for (let i = 0; i <= n; i++) { const x = i * s; m.slab('brick', g, Math.max(0, x - 0.3), Math.min(L, x + 0.3), m.h(-2), m.h(3.8), -0.5, 0, W); } m.slab('stone', g, 0, L, m.h(4.1), m.h(4.25), -0.3, 0.1, PALE); for (let x = 0.15; x < L; x += 0.5) m.slab('brick', g, x, x + 0.22, m.h(4.2), m.h(4.9), -0.2, 0, W); m.slab('stone', g, 0, L, m.h(4.9), m.h(5.05), -0.25, 0.05, PALE);
    const f = mid[3]; m.lights(f, 0.4, f.len - 0.4, 3, 1.05, 0.8, 3.2, PANE.nine, FRAME); m.lights(f, 0.4, f.len - 0.4, 3, 1.05, 5, 6.7, PANE.nine, FRAME); for (let i = 0; i < 3; i++) m.slab('stone', g, L / 2 - 1.6, L / 2 + 1.6, m.h(-1.2), m.h(0.2 - i * 0.2), 0, 0.4 + i * 0.35, '#9a948b'); }
  { const f = mid[1], x = f.len / 2; m.lights(f, 0.4, f.len - 0.4, 3, 1.15, 5, 7, PANE.nine, FRAME); for (const d of [-2.7, 2.7]) m.lights(f, x + d - 0.7, x + d + 0.7, 1, 1.15, 1, 3.1, PANE.nine, FRAME); m.slab('brick', f, x - 1.25, x + 1.25, m.h(-1), m.h(3.9), 0, 0.3, W); m.slab('stone', f, x - 1.35, x + 1.35, m.h(3.9), m.h(4.1), 0, 0.4, PALE); m.shape('stone', f, [[x - 0.8, m.h(0)], [x + 0.8, m.h(0)], ...Array.from({ length: 9 }, (_, i): [number, number] => [x + 0.8 * Math.cos((i / 8) * Math.PI), m.h(2.4) + 0.8 * Math.sin((i / 8) * Math.PI)])], 0.34, '#2f3436'); }
  // The turret for the bell, and the chimneys.
  { const u = 2.2, v = 5.5, G = '#8fb09a'; m.box('stone', [u - 0.75, v - 0.75, u + 0.75, v + 0.75], m.h(11.6), m.h(13.4), '#c9b271'); const p = ngon(u, v, 0.72, 8); m.shell(p, 15.6, { wall: '#c7c88f' }, 13.4).forEach((f, i) => { if (i % 2 === 0) m.panel('stone', f, 0.12, f.len - 0.12, m.h(14), m.h(15.2), 0.03, '#3b3d36', 1, PLAIN); }); m.prism(p, m.h(13.4), m.h(15.6)); m.lathe('stone', [u, v], [[1, m.h(15.6)], [0.95, m.h(15.8)], [0.75, m.h(16.4)], [0.3, m.h(16.9)], [0.16, m.h(17.4)], [0, m.h(17.6)]], G, 8); m.post(u, v, m.h(17.4), m.h(19.8), 0.04, '#5c665f', 5); }
  for (const [u, v] of [[-1, -10.6], [1.2, -5], [1.2, 0], [4.8, 5.5]]) m.chimney(u, v, 11.4, 14.2, '#b56a52', 0.4); return m;
}

/** Fornebu hovedgård: white plaster under a tall roof of red tiles, seven windows wide, with two chimneys close together. */
export function fornebu(site: Site): House {
  const m = new House(site), W = '#e9e4d6', TILE = '#bb5a3a', FRAME = '#f5f3ec', GREY = '#a8a294'; m.deep = 3; const r = box(-10.4, -11.5, 10.4, 11.5), w = m.shell(r, 7.4, { wall: W, foot: GREY }); m.prism(r, m.h(-3), m.h(7.4));
  m.loft(box(-11, -12.1, 11, 12.1), m.h(7.1), box(-9.2, -10.2, 9.2, 10.4), m.h(8.2), TILE, true); m.loft(box(-9.2, -10.2, 9.2, 10.4), m.h(8.2), box(-3.1, -4.9, 3.1, 5.2), m.h(13.6), TILE, true); m.loft(box(-3.3, -5.1, 3.3, 5.4), m.h(13.65), box(-0.4, -2.9, 0.4, 3.1), m.h(16.2), TILE, true); m.cap(box(-0.4, -2.9, 0.4, 3.1), m.h(16.2), TILE);
  for (const f of w) { m.slab('stone', f, -0.6, f.len + 0.6, m.h(6.9), m.h(7.12), 0, 0.62, FRAME); m.slab('stone', f, 0, f.len, m.h(6.5), m.h(6.9), 0, 0.2, '#ddd6c6'); for (let y = 0.4; y < 6.4; y += 0.62) for (const [a, b] of [[0, y % 1.24 < 0.62 ? 0.95 : 0.7], [f.len - (y % 1.24 < 0.62 ? 0.95 : 0.7), f.len]]) m.slab('stone', f, a, b, m.h(y), m.h(y + 0.54), 0, 0.05, GREY, 1, false); }
  const rows = (f: Face, n: number, skip?: number): void => { for (const [y, z] of [[0.9, 2.7], [4.2, 6]]) for (let i = 0; i < n; i++) { if (i === skip && y < 1) continue; const x = 1.4 + ((i + 0.5) / n) * (f.len - 2.8); m.lights(f, x - 0.8, x + 0.8, 1, 1.15, y, z, PANE.nine, FRAME); } }; rows(w[3], 7, 3); rows(w[1], 7); rows(w[0], 5); rows(w[2], 5);
  { const f = w[3], x = f.len / 2; m.panel('stone', f, x - 1.1, x + 1.1, m.h(-0.2), m.h(3.1), 0.05, '#cfc8b8', 1, PLAIN); m.panel('glass', f, x - 0.75, x + 0.75, m.h(-0.1), m.h(2.9), 0.08, '#ffffff', 0.7, PANE.oak); for (const d of [-1.15, 1.15]) m.slab('stone', f, x + d - 0.2, x + d + 0.2, m.h(-0.2), m.h(3.1), 0, 0.2, '#ddd6c6'); m.slab('stone', f, x - 1.6, x + 1.6, m.h(3.1), m.h(3.45), 0, 0.5, '#ddd6c6'); for (let d = -0.75; d < 0.8; d += 0.15) m.slab('stone', f, x + d, x + d + 0.03, m.h(3.9), m.h(4.6), 0.35, 0.4, '#2c2d2f', 1, false); m.slab('stone', f, x - 0.8, x + 0.8, m.h(3.8), m.h(3.9), 0, 0.42, GREY);
    m.shape('stone', f, Array.from({ length: 10 }, (_, i): [number, number] => [x + 1.1 * Math.cos((i / 9) * Math.PI), m.h(9.9) + 0.75 * Math.sin((i / 9) * Math.PI)]), -2.6, FRAME); m.shape('stone', f, Array.from({ length: 10 }, (_, i): [number, number] => [x + 0.85 * Math.cos((i / 9) * Math.PI), m.h(10) + 0.5 * Math.sin((i / 9) * Math.PI)]), -2.55, '#46525c'); }
  for (const [f, xs] of [[w[1], [7.4, 15.6]], [w[2], [6.6, 14.2]], [w[0], [6.4, 10.4, 14.4]]] as const) for (const x of xs) m.dormer(f, x, 1.6, 8.6, 10.6, -1.3, 1.9, { wall: FRAME, roof: TILE, edge: FRAME }, PANE.nine, FRAME);
  for (const v of [-1.7, 1.9]) m.chimney(0, v, 15.4, 17.6, '#c9c4b8', 0.7, 0.55); return m;
}
