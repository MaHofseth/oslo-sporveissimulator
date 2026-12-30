/** Christiania torv and what lies near it: Rådmannsgården (1626), the oldest house of the new town; the yellow Anatomigården beside it; Gamle rådhus (1641); and Militærhospitalet (1807) by Grev Wedels plass. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat, box } from '../kit';

const TILE = '#474b50', WHITE = '#efece2';

/** Rådmannsgården: small yellow bricks, high gables with rows of blind arches, and black ornaments on top of them. */
export function councillor(site: Site): House {
  const m = new House(site), W = '#d8a486', C: Coat = { wall: W, layer: 'brick', roof: TILE, edge: '#8d8c86', over: 0.12 }; m.deep = 3;
  const s = m.pitched([-15.9, -10.5, 17.1, -0.5], 8.3, 13.3, 'u', C), w = m.pitched([-15.9, -9.8, -5, 10.4], 8.6, 14.3, 'v', C), x = m.pitched([-16.2, -5, -10, 5], 8.8, 14.2, 'u', C), n = m.pitched([-12, 3.8, -0.3, 10.4], 8.6, 13.1, 'u', C), e = m.hipped([10.9, -6, 17.4, 9.8], 7.9, 11, C); m.flatted(box(-17.6, -3, -15.8, 0.8), 8.4, C);
  // Storeys: windows of many small panes, white, with a flat arch of brick over each.
  const win = (f: Face, a: number, b: number, k: number): void => { for (const y of [1.3, 5.2]) { m.lights(f, a, b, k, 1.25, y, y + 1.9, PANE.nine, WHITE); for (let i = 0; i < k; i++) { const c = a + ((i + 0.5) / k) * (b - a); m.slab('brick', f, c - 0.85, c + 0.85, m.h(y + 2), m.h(y + 2.28), 0, 0.05, '#c98d70'); } } m.slab('brick', f, a, b, m.h(4.35), m.h(4.6), 0, 0.09, '#c98d70'); };
  win(w[2], 0.4, 10.5, 4); win(n[2], 0.2, 4.6, 2); win(w[3], 0.5, 5, 2); win(w[3], 15.6, 19.8, 2); win(x[3], 0.3, 3, 1); win(x[3], 7.2, 9.7, 1); win(s[0], 11.4, 32.6, 9); win(e[1], 0.8, 15, 6); win(e[2], 0.6, 5.9, 2);
  for (const f of [w[2], x[3], w[0], n[1], s[1]]) {
    const mid = f.len / 2, base = f === w[2] || f === x[3] ? 8.7 : 8.6, top = f === w[2] || f === x[3] || f === w[0] ? 14.2 : 13.2, half = (y: number): number => (mid * (top - y)) / (top - base);
    for (const y of [base, base + 2.1, base + 4.1]) { const h = half(y); if (h > 0.5) m.slab('brick', f, mid - h, mid + h, m.h(y - 0.12), m.h(y + 0.1), 0, 0.14, '#c98d70'); }
    for (const [y, tall] of [[base + 0.25, 1.6], [base + 2.3, 1.55], [base + 4.2, 1]]) { const h = half(y + tall) , k = Math.max(1, Math.floor((2 * h) / 1.75)), r = 0.66; if (h > 0.6) for (let i = 0; i < k; i++) { const c = mid + (i - (k - 1) / 2) * 1.72; m.shape('brick', f, [[c - r, m.h(y)], [c + r, m.h(y)], ...Array.from({ length: 9 }, (_, j): [number, number] => [c + r * Math.cos((j / 8) * Math.PI), m.h(y + tall - r) + r * Math.sin((j / 8) * Math.PI)])], 0.02, '#a87459'); m.archivolt('brick', f, c, m.h(y + tall - r), r, 0.16, 0.07, '#cf977b'); } }
    if (f === w[2] || f === x[3]) { const p = m.at(f, mid, 0, -0.1); m.box('stone', [p[0] - 0.75, p[2] - 0.75, p[0] + 0.75, p[2] + 0.75], m.h(13.8), m.h(14.5), '#4a4744'); m.lathe('stone', [p[0], p[2]], [[0.62, m.h(14.5)], [0.7, m.h(14.9)], [0.35, m.h(15.3)], [0.32, m.h(15.7)], [0.05, m.h(15.95)], [0.03, m.h(16.7)]], '#2c2a29', 8); }
  }
  m.chimney(-4, -5.5, 12, 14.6, '#b5866b'); m.chimney(8, -5.5, 12, 14.6, '#b5866b'); return m;
}
/** Anatomigården: yellow walls below and timbers with yellow between them in the gables. */
export function anatomy(site: Site): House {
  const m = new House(site), BEAM = '#4a3226', Y = '#e0ad4b', a = m.pitched([-10.5, -5.6, 10.5, 5.6], 4.3, 9, 'u', { wall: Y, roof: TILE, edge: BEAM, over: 0.35 }); m.deep = 3;
  for (const f of [a[0], a[2]]) { m.lights(f, 0.8, f.len - 0.8, 7, 1.15, 1.4, 2.9, PANE.nine, '#6d2c22'); m.panel('stone', f, f.len * 0.36, f.len * 0.36 + 1.2, m.h(-0.2), m.h(2.7), 0.06, '#5d2a20', 1, PLAIN); m.panel('stone', f, 0, f.len, m.h(-0.6), m.h(0.6), 0.03, '#8d8a83', 1, PLAIN); }
  for (const f of [a[1], a[3]]) { const c = f.len / 2, y = (x: number): number => 4.3 + (4.7 * (c - Math.abs(x - c))) / c; m.lights(f, 1.5, f.len - 1.5, 3, 1.1, 1.4, 2.8, PANE.nine, '#6d2c22'); for (const h of [4.2, 6.4]) { const s = (c * (9 - h)) / 4.7; m.slab('stone', f, c - Math.min(c, s), c + Math.min(c, s), m.h(h), m.h(h + 0.2), 0, 0.06, BEAM); } for (let x = 1; x < f.len - 0.5; x += 1.53) m.slab('stone', f, x, x + 0.2, m.h(4.2), m.h(y(x + 0.1) - 0.1), 0, 0.055, BEAM); m.lights(f, c - 1.5, c + 1.5, 3, 0.8, 4.8, 6.2, PANE.nine, '#6d2c22', 0.07); }
  m.chimney(-3, 0, 8, 10.1, '#8d5a45'); return m;
}
/** Gamle rådhus: red walls with stepped gables, about a small yard. */
export function townhall(site: Site): House {
  const m = new House(site), W = '#c4663d', C: Coat = { wall: W, roof: TILE, edge: '#8d8c86', over: 0.1 }, STONE = '#8a857c'; m.deep = 3;
  const a = m.pitched([-10.4, 3.4, 10.4, 14.3], 8, 13.5, 'u', C), b = m.pitched([-0.4, -12.5, 10.4, 5], 7.6, 12.3, 'v', C), c = m.pitched([-7.1, -5, 6, 4], 8.6, 13.4, 'u', C); m.flatted(box(-7.1, -14.1, -0.4, -4.9), 3, C); m.flatted(box(0, -14.2, 9.9, -12.4), 2.2, { ...C, wall: '#b9b3a6' });
  for (const [f, e, r] of [[a[1], 8, 13.4], [a[3], 8, 13.4], [b[0], 7.6, 12.2]] as const) { m.steps(f, e, r, 6, { wall: W, edge: '#8d8c86' }); m.lights(f, f.len / 2 - 1.6, f.len / 2 + 1.6, 2, 0.9, 8.6, 10, PANE.nine, '#5b2b1d'); }
  for (const [f, x0, x1, k] of [[a[2], 0.6, 20.2, 8], [a[1], 0.5, 10.4, 4], [a[3], 0.5, 10.4, 4], [b[1], 0.6, 15.6, 6], [b[0], 0.6, 10.2, 4], [c[3], 0.6, 8.4, 3]] as const) { for (const y of [1.2, 4.9]) m.lights(f, x0, x1, k, 1.2, y, y + 1.9, PANE.nine, '#5b2b1d'); m.panel('stone', f, 0, f.len, m.h(-1), m.h(0.7), 0.04, STONE, 1, PLAIN); m.slab('stone', f, 0, f.len, m.h(4), m.h(4.2), 0, 0.08, '#b3572f'); }
  { const f = a[2]; m.panel('stone', f, 9.4, 11.4, m.h(-0.2), m.h(3.4), 0.12, '#cfc6b4', 1, PLAIN); m.panel('glass', f, 9.7, 11.1, m.h(-0.1), m.h(3), 0.15, '#ffffff', 0.85, PANE.oak); } m.chimney(-9.4, 4.4, 7, 16.6, '#8d5a45'); m.chimney(5, -4, 11, 14.2, '#8d5a45'); return m;
}
/** Militærhospitalet: two long timber wings in a corner, with corner stones of wood and a red tiled roof. It stood by the old barracks until 1962 and was built up again here in 1983. */
export function hospital(site: Site): House {
  const m = new House(site, false), W = '#c39079', C: Coat = { wall: W, roof: '#b4603f', edge: '#d8d4c8', over: 0.55 }, TRIM = '#d8d4c8'; m.deep = 4;
  const n = m.hipped([-29.8, 3.3, 29.8, 15.2], 10.3, 15.5, C, undefined, 53), w = m.hipped([-29.8, -15.2, -17.8, 15.2], 10.3, 15.6, C, undefined, 23);
  for (const f of [n[0], n[1], n[2], w[0], w[1], w[3]]) {
    const cut = f === n[0] || f === w[1], [a, b] = f === n[0] ? [12.2, f.len] : f === w[1] ? [0, 18.5] : [0, f.len], k = Math.round((b - a) / 3.35); m.panel('stone', f, a, b, m.h(-1), m.h(1.9), 0.06, '#77777a', 1, PLAIN); m.slab('stone', f, a, b, m.h(1.85), m.h(2.05), 0, 0.12, TRIM); for (let y = 2.3; y < 10; y += 0.26) m.panel('stone', f, a, b, m.h(y), m.h(y + 0.05), 0.014, W, 0.8, PLAIN);
    for (const y of [3.1, 7.1]) { m.lights(f, a + 0.6, b - 0.6, k, 1.25, y, y + 2.1, PANE.nine, '#ebe8de', 0.05); for (let i = 0; i < k; i++) { const c = a + 0.6 + ((i + 0.5) / k) * (b - a - 1.2); m.slab('stone', f, c - 0.85, c + 0.85, m.h(y + 2.2), m.h(y + 2.42), 0, 0.14, TRIM); } } if (!cut) for (const x of [0, f.len - 0.6]) for (let y = 2.1; y < 9.9; y += 0.62) m.slab('stone', f, x, x + 0.6, m.h(y), m.h(y + 0.5), 0, 0.07, TRIM, 1, false);
  }
  { const f = w[3], x = f.len / 2; m.panel('stone', f, x - 1.6, x + 1.6, m.h(-0.6), m.h(5.5), 0.1, TRIM, 1, PLAIN); m.slab('stone', f, x - 1.9, x + 1.9, m.h(5.4), m.h(5.75), 0, 0.45, TRIM); m.panel('stone', f, x - 0.85, x + 0.85, m.h(-0.3), m.h(3.2), 0.13, '#3a4246', 1, PLAIN); m.shape('glass', f, Array.from({ length: 11 }, (_, i): [number, number] => [x + 1.15 * Math.cos((i / 10) * Math.PI), m.h(3.5) + 1.15 * Math.sin((i / 10) * Math.PI)]), 0.14, '#4d5a63'); }
  const D: Coat = { wall: '#b98871', roof: '#a5573a', edge: '#d8d4c8' }; for (const x of [6.6, 15.2, 23.8]) m.dormer(w[3], x, 1.7, 11.2, 13.2, -1.1, 3, D, PANE.nine, '#ebe8de'); for (const x of [6, 13, 20, 27, 34, 41]) m.dormer(n[2], f2(n[2].len, x), 1.7, 11.2, 13.2, -1.1, 3, D, PANE.nine, '#ebe8de');
  for (const [u, v] of [[-23.8, -9], [-23.8, 5], [-6, 9.2], [8, 9.2], [22, 9.2]]) m.chimney(u, v, 14.6, 17.3, '#a3553d', 0.6); return m;
}
const f2 = (len: number, x: number): number => Math.min(len - 2, x);
