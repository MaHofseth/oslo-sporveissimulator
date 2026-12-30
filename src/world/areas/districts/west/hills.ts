/** Up in the hills: the tower on Tryvannshøyden (118 m, 1962), the television mast beside it, and two chapels of the woods. */
import { PLAIN, face, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { ngon } from '../../stortorvet/kit';
import { House, box } from '../kit';

/** A square mast of steel about (u, v), `r` wide at the foot and `q` at the top on each side of its middle, in bands of colour. */
function lattice(m: House, u: number, v: number, y0: number, y1: number, r: number, q: number, step: number, css: (y: number) => string, core = 0.2): void {
  const n = Math.round((y1 - y0) / step), at = (i: number, k: number): [number, number, number] => { const w = r + ((q - r) * i) / n, [a, b] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][k % 4]; return [u + a * w, m.h(y0 + ((y1 - y0) * i) / n), v + b * w]; };
  for (let i = 0; i < n; i++) { const c = css(y0 + ((y1 - y0) * i) / n); m.post(u, v, at(i, 0)[1], at(i + 1, 0)[1], core, c, 5); for (let k = 0; k < 4; k++) { m.rod(at(i, k), at(i + 1, k), 0.09, c); m.rod(at(i, k + (i % 2)), at(i + 1, k + 1 - (i % 2)), 0.05, c); m.rod(at(i, k), at(i, k + 1), 0.05, c); } }
}

export function tryvann(site: Site): House {
  const m = new House(site), U = 12.5, V = 6.9, CON = '#cdc6a6', DARK = '#3b3f40', BASE = { wall: '#b5b1a2', edge: '#8e8b80', roof: '#a9a69b' }; m.deep = 5;
  // The low house at the foot, whose roof is a terrace level with the hill.
  m.flatted([[-22.4, -6.5], [-17.6, -6.5], [-17.5, -13.7], [-9.1, -13.7], [-9.1, 0.8], [22.4, 0.8], [22.2, 10.4], [16.1, 12.7], [13.1, 13.7], [9.3, 12.6], [3.6, 10.1], [-4.8, 10.2], [-4.8, 13.1], [-7.9, 13.1], [-7.8, 10.1], [-22.5, 10]], 0.4, BASE);
  // Shaft, the flare, and the drum with its floors.
  m.lathe('stone', [U, V], [[3.05, m.h(-5)], [2.9, m.h(38.6)]], CON, 24, undefined, undefined, true); m.lathe('stone', [U, V], [[2.9, m.h(38.6)], [3.5, m.h(40)], [5.9, m.h(42.2)], [6.3, m.h(43.4)]], CON, 24, undefined, undefined, true, 0.92);
  m.lathe('stone', [U, V], [[6.3, m.h(43.4)], [6.3, m.h(60.2)]], CON, 24); m.lathe('stone', [U, V], [[6.15, m.h(60.2)], [6.15, m.h(62)]], DARK, 24); m.lathe('stone', [U, V], [[6.5, m.h(62)], [6.5, m.h(63.9)], [0, m.h(64.2)]], '#bdb79d', 24);
  for (const y of [47.4, 51.6, 55.8]) m.lathe('stone', [U, V], [[6.34, m.h(y)], [6.34, m.h(y + 0.12)]], '#a8a286', 24); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; m.post(U + Math.cos(a) * 6.2, V + Math.sin(a) * 6.2, m.h(60.2), m.h(62), 0.09, CON, 4); }
  for (let i = 0; i < 3; i++) m.lathe('stone', [U, V], [[3.02, m.h(8 + i * 11)], [3.02, m.h(8.15 + i * 11)]], '#a8a286', 24);
  // Rings for the dishes, and the dishes.
  m.lathe('stone', [U, V], [[1.7, m.h(64.1)], [1.5, m.h(72.4)], [0, m.h(72.5)]], '#8f8c80', 12); for (const [y, r] of [[66.4, 2.7], [69, 2.4], [71.6, 2.1]]) { m.lathe('stone', [U, V], [[1.4, m.h(y - 0.2)], [r, m.h(y - 0.2)], [r, m.h(y)], [1.4, m.h(y)]], DARK, 16); m.lathe('stone', [U, V], [[r, m.h(y + 1)], [r, m.h(y + 1.08)]], DARK, 16); }
  for (let i = 0; i < 14; i++) { const a = i * 2.4 + 0.3, y = 65.6 + (i % 3) * 2.7, r = 2.1 + (i % 2) * 0.4, big = i % 4 ? 0.85 : 1.35, p = (d: number): [number, number, number] => [U + Math.cos(a) * d, m.h(y + 0.2), V + Math.sin(a) * d]; m.tube([{ p: p(r - 0.4), r: big * 0.4 }, { p: p(r), r: big }, { p: p(r + 0.35), r: big }], '#e6e6e0', 10); }
  lattice(m, U, V, 72, 105.6, 1.05, 0.5, 2.1, () => '#a5623f', 0.35); m.post(U, V, m.h(105.6), m.h(112), 0.34, '#e9e7e2', 8); m.post(U, V, m.h(112), m.h(116.2), 0.14, '#e9e7e2', 6);
  m.prism(ngon(U, V, 3, 12), m.h(-5), m.h(39)); m.prism(ngon(U, V, 6.3, 12), m.h(43), m.h(64));
  { const w = face([-9.1, -13.7], [-9.1, 0.8]); m.panel('glass', w, 2, 3.2, m.h(-2.2), m.h(-0.2), 0.04, '#ffffff', 1, PANE.oak); }
  return m;
}

/** The guyed mast, 208 m, and the station at its foot. */
export function mast(site: Site): House {
  const m = new House(site, false), C = { wall: '#b9b7ae', edge: '#6d6f6e', roof: '#7d7f7e' }, U = 15.63, V = 14.82, FRAME = '#e8e6e0';
  const a = m.flatted(box(-15.2, -3.4, 5.4, 5.8), 4.6, C), b = m.flatted(box(-16.3, -14.9, 5.2, -3.3), 3.4, C), c = m.flatted(box(5.2, -13.8, 13.1, 5.8), 5, C); m.flatted(box(-11.5, -5.2, 3, -2.2), 6, C); m.flatted(box(4.4, -12, 6, 5), 6, C); m.flatted([[2.5, 5.8], [5.4, 6.7], [16.3, 12.8], [15.1, 14.9], [2.5, 7.9]], 5, C);
  m.lights(a[2], 1, a[2].len - 4, 8, 1.3, 1.1, 2.5, PANE.nine, FRAME); m.lights(b[0], 1, b[0].len - 1, 9, 1.3, 1, 2.4, PANE.nine, FRAME); m.lights(b[3], 1, b[3].len - 1, 4, 1.3, 1, 2.4, PANE.nine, FRAME); m.lights(c[1], 1, c[1].len - 5, 6, 1.4, 1.2, 2.8, PANE.nine, FRAME); m.panel('stone', c[1], c[1].len - 4, c[1].len - 1, m.h(0), m.h(2.9), 0.05, '#4f5a60', 1, PLAIN);
  m.box('stone', [U - 1.6, V - 1.6, U + 1.6, V + 1.6], m.h(-4), m.h(0.8), '#a9a79f'); lattice(m, U, V, 0.8, 200, 0.85, 0.85, 3, (y) => (Math.floor(y / 21) % 2 ? '#e4e1da' : '#b2432c'), 0.42); m.post(U, V, m.h(200), m.h(208), 0.45, '#ece9e3', 8);
  for (const y of [64, 71, 76]) { m.lathe('stone', [U, V], [[0.8, m.h(y - 0.15)], [2.2, m.h(y - 0.15)], [2.2, m.h(y)], [0.8, m.h(y)]], '#5d5f5e', 12); for (const t of [0.4, 2.6, 4.6]) { const p = (d: number): [number, number, number] => [U + Math.cos(t + y) * d, m.h(y + 1), V + Math.sin(t + y) * d]; m.tube([{ p: p(1.5), r: 0.4 }, { p: p(1.9), r: 0.95 }, { p: p(2.2), r: 0.95 }], '#e6e6e0', 10); } }
  // Three sets of ropes, to anchors 70 and 105 m out.
  for (const [du, dv] of [[-0.05, -1], [0.86, 0.52], [-0.87, 0.49]]) for (const [y, r] of [[60, 70], [135, 70], [168, 105], [198, 105]]) m.rod([U + du * 0.8, m.h(y), V + dv * 0.8], [U + du * r, m.h(-3), V + dv * r], 0.045, '#8b8d8c');
  return m;
}

/** Sørkedalen kirke, of red brick under slate, with stepped gables and a copper spire (Jacob Wilhelm Nordan, 1865). */
export function sorkedalen(site: Site): House {
  const m = new House(site), B = '#dd9b7e', C = { wall: B, layer: 'brick', roof: '#3f4347', edge: '#c07a60', over: 0.15, foot: '#8b8a85' } as const, ST = '#b9b2a4', CU = '#7fb09c';
  const n = m.pitched([-9.7, -5.05, 6, 5.05], 7.2, 11.1, 'u', C), p = m.pitched([-12.7, -3, -9.5, 3], 4.7, 7.9, 'u', C), c = m.pitched([5.9, -3.6, 9.6, 3.6], 6.4, 9.9, 'u', C); m.lean([5.25, -6.9, 11.1, -3.5], 4.2, 5.6, 'v', C); m.lean([5.25, 3.4, 10.95, 6.9], 5.6, 4.2, 'v', C);
  { const P: Plan = [[9.5, -3.6], [11, -3.6], [12.7, -1.7], [12.7, 1.7], [10.9, 3.5], [9.5, 3.5]], w = m.shell(P, 6.2, C), top = [9.5, m.h(9.9), 0] as const, e: Plan = [[9.5, -3.8], [11.1, -3.8], [12.95, -1.8], [12.95, 1.8], [11, 3.7], [9.5, 3.7]]; e.slice(0, -1).forEach((a, i) => m.slope([a[0], m.h(6.2), a[1]], [e[i + 1][0], m.h(6.2), e[i + 1][1]], [...top], [...top], C.roof)); m.prism(P, m.h(-4), m.h(6.2)); for (const f of [w[1], w[3]]) m.window(f, f.len / 2, 0.8, m.h(2.2), m.h(5), PANE.one, B, ST); }
  // Steps on both gables of the nave.
  for (const f of [n[3], n[1]]) for (let i = 0; i < 5; i++) { const x = i * 1.01, y = 8 + i * 0.86; for (const s of [x, f.len - x - 1.01]) { m.slab('brick', f, s, s + 1.01, m.h(6.6), m.h(y), -0.55, 0.12, B); m.slab('stone', f, s - 0.06, s + 1.07, m.h(y), m.h(y + 0.12), -0.62, 0.2, '#6e4638'); } }
  for (const f of [n[0], n[2]]) { for (const k of [0, 1, 2]) m.window(f, f.len * [0.2, 0.47, 0.74][f === n[0] ? k : k], 1.35, m.h(2.4), m.h(5.9), PANE.two, B, ST); for (const x of [0.4, 0.335 * f.len, 0.605 * f.len, f.len - 1.1]) m.buttress('brick', f, x, 0.75, m.h(-3), m.h(3.4), m.h(5.6), 0.7, 0.4, B, C.roof); m.slab('brick', f, 0, f.len, m.h(6.7), m.h(7.1), 0, 0.14, B); }
  { const f = p[3], x = f.len / 2; m.lancet(f, x, 1.9, m.h(0.1), m.h(4), PANE.oak); m.hood('brick', f, x, 1.9, m.h(0.1), m.h(4), 0.3, 0.2, B); for (const q of [p[0], p[2]]) m.window(q, q.len / 2, 0.45, m.h(1.6), m.h(3.4), PANE.one, B, ST); m.slab('stone', f, x - 1.4, x + 1.4, m.h(-0.6), m.h(0.1), 0, 1, ST); }
  for (const [f, x] of [[face([5.25, -6.9], [11.1, -6.9]), 3], [face([10.95, 6.9], [5.25, 6.9]), 2.8]] as const) for (const d of [-0.8, 0.8]) m.window(f, x + d, 0.75, m.h(1.5), m.h(3.4), PANE.one, B, ST); m.lights(c[0], 0.5, 1.5, 1, 0.5, 5.4, 6, PANE.one);
  // The bell tower stands on the west gable.
  { const U = -8.75, r = 1.35, at = (q: number): Plan => box(U - q, -q, U + q, q), w = m.shell(at(r), 15.4, C, 6.6); for (const f of w) { m.window(f, r, 1, m.h(12.6), m.h(14.6), PANE.dark, B, ST, 0.16); m.slab('brick', f, 0, f.len, m.h(14.9), m.h(15.4), 0, 0.16, B); m.slab('stone', f, -0.1, f.len + 0.1, m.h(15.4), m.h(15.55), -0.3, 0.26, CU); } m.block([U - r, -r, U + r, r], m.h(6.6), m.h(15.4)); m.loft(at(1.6), m.h(15.55), at(0.95), m.h(16.6), CU, false); m.loft(at(0.95), m.h(16.6), at(0.05), m.h(20.9), CU, false, 0.95); m.post(U, 0, m.h(20.6), m.h(22.3), 0.05, '#4a4c48', 5); m.egg([U, m.h(21.2), 0], [0.18, 0.18, 0.18], '#c2a14a'); m.slab('stone', face([U, -0.35], [U, 0.35]), 0, 0.7, m.h(21.9), m.h(22.15), -0.02, 0.02, '#4a4c48'); }
  return m;
}

/** Nordmarkskapellet at Kikut's trails, of dark timber (Kathinka Lexow, 1933). */
export function nordmarka(site: Site): House {
  const m = new House(site), T = '#523a2a', C = { wall: T, roof: '#6d6b66', edge: '#3d2b20', over: 0.55, foot: '#dcdad3' } as const, WHITE = '#efece4';
  const n = m.pitched([-12.2, -4.6, 9.2, 4.6], 5, 9.1, 'u', C), e = m.pitched([9, -4.6, 12.2, 4.6], 4.4, 7.9, 'u', C);
  for (const f of [...n, e[0], e[1], e[2]]) for (let x = 0.2; x < f.len; x += 0.34) m.panel('stone', f, x, x + 0.07, m.h(0.55), m.h(f === e[1] ? 4.3 : 4.9), 0.03, T, 0.66, PLAIN);
  for (const f of [n[0], n[2]]) m.lights(f, 2.5, 19, 6, 1.1, 2, 3.6, PANE.nine, '#c9b48a', 0.05); m.lights(n[3], 1, 3, 1, 1, 2, 3.4, PANE.nine, '#c9b48a', 0.05);
  // A chimney of brick up the middle of the gable, with a white cross on it.
  { const f = n[3], x = f.len / 2; m.slab('brick', f, x - 0.75, x + 0.75, m.h(-2), m.h(10.4), 0, 0.45, '#b9806c'); m.slab('stone', f, x - 0.85, x + 0.85, m.h(10.4), m.h(10.55), -0.1, 0.55, '#6a6c6b'); m.slab('stone', f, x - 0.07, x + 0.07, m.h(3.2), m.h(6.4), 0.45, 0.55, WHITE); m.slab('stone', f, x - 0.6, x + 0.6, m.h(5.3), m.h(5.44), 0.45, 0.56, WHITE); }
  { const f = e[1], x = f.len / 2; m.panel('glass', f, x - 0.8, x + 0.8, m.h(0.2), m.h(2.5), 0.05, '#ffffff', 1, PANE.oak); m.slab('stone', f, x - 1.6, x + 1.6, m.h(2.8), m.h(3), 0, 1.2, C.roof); for (const d of [-1.4, 1.4]) { const p = m.at(f, x + d, 0, 1.05); m.post(p[0], p[2], m.h(-0.6), m.h(2.8), 0.1, T, 6); } }
  { const t = m.pitched([5.7, -1.3, 8.5, 1.3], 11, 11.9, 'v', { ...C, foot: undefined }, 7); for (const f of t) m.lights(f, f.len / 2 - 0.5, f.len / 2 + 0.5, 1, 0.8, 9.6, 10.5, PANE.dark, '#3d2b20'); m.rod([7.1, m.h(11.9), 0], [7.1, m.h(13.5), 0], 0.05, '#c2a14a'); m.rod([7.1, m.h(13), -0.35], [7.1, m.h(13), 0.35], 0.05, '#c2a14a'); }
  return m;
}
