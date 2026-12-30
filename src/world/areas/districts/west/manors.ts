/** Vækerø hovedgård by the fjord, of red brick with stepped gables (rebuilt 1881), and Lysebu, the houses of the Danish-Norwegian fund round their yard on Voksenkollen. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { ahead } from '../../stortorvet/kit';
import { House, box, type Coat } from '../kit';

const BRICK = '#dc9678', PALE = '#dcd6ba', SLATE = '#54575c';
/** A gable that climbs in steps with a stone on each, and a stub like a chimney on its top. */
function steps(m: House, f: Face, eaves: number, ridge: number, n = 5): void {
  const half = f.len / 2, w = (half - 0.55) / n, H = (ridge - eaves) / n; const piece = (a: number, b: number, y: number): void => { m.slab('brick', f, a, b, m.h(eaves - 0.9), m.h(y), -0.45, 0.12, BRICK); m.slab('stone', f, a - 0.06, b + 0.06, m.h(y), m.h(y + 0.12), -0.5, 0.18, '#a39d90'); };
  for (let i = 0; i < n; i++) for (const s of [0, 1]) { const a = s ? f.len - (i + 1) * w : i * w; piece(a, a + w, eaves + (i + 1) * H + 0.25); } piece(half - 0.55, half + 0.55, ridge + 1.5);
}
/** A low parapet of small posts under a rail, `o` metres out from a wall. */
function rail(m: House, f: Face, x0: number, x1: number, y0: number, y1: number, o: number, css: string): void { m.slab('stone', f, x0, x1, y1 - 0.16, y1, o - 0.12, o + 0.12, css); m.slab('stone', f, x0, x1, y0, y0 + 0.14, o - 0.1, o + 0.1, css); for (let x = x0 + 0.15; x < x1; x += 0.36) m.slab('stone', f, x, x + 0.16, y0 + 0.14, y1 - 0.16, o - 0.07, o + 0.07, css, 0.9, false); }
/** A tall window with two lights in a surround of pale stone. */
function tall(m: House, f: Face, x: number, y0: number, y1: number, wide = 1.7, trim = PALE): void { m.panel('stone', f, x - wide / 2 - 0.2, x + wide / 2 + 0.2, m.h(y0 - 0.2), m.h(y1 + 0.25), 0.05, trim); m.lights(f, x - wide / 2, x + wide / 2, 2, wide / 2 - 0.08, y0, y1, PANE.two, '#efece0', 0.09); }

export function vaekerogard(site: Site): House {
  const m = new House(site), C: Coat = { wall: BRICK, layer: 'brick', roof: SLATE, edge: PALE, over: 0.12, foot: '#9c8a80' }; m.deep = 4;
  const e = m.pitched([-3.8, 2.1, 18.8, 9.6], 11.4, 15.3, 'u', C), w = m.pitched([-9.8, -13.6, 18.8, -6.4], 11.4, 15.1, 'u', C), c = m.pitched([-3.7, -6.5, 17.7, 2.3], 11.2, 15.3, 'v', C), x = m.pitched([4.3, -16.6, 12.1, -9], 11.4, 15, 'v', C), p = m.pitched([3.1, 5, 9, 11.3], 11.2, 14.8, 'v', C), n = m.pitched([-18.9, -13, -9.6, -4], 8.4, 12.2, 'u', C);
  steps(m, e[1], 11.4, 15.3); steps(m, e[3], 11.4, 15.3); steps(m, w[1], 11.4, 15.1); steps(m, w[3], 11.4, 15.1); steps(m, x[0], 11.4, 15); steps(m, p[2], 11.2, 14.8, 4); steps(m, n[3], 8.4, 12.2); m.post(6.05, 11.2, m.h(16.2), m.h(18), 0.05, '#3f4a46', 5);
  // The side to the fjord: big windows with balconies in both gables, and an arcade of three with a gallery on it between them.
  for (const f of [e[1], w[1]]) { const k = f.len / 2; tall(m, f, k - 1.25, 1.2, 4.3); tall(m, f, k + 1.25, 1.2, 4.3); m.panel('stone', f, k - 1.6, k + 1.6, m.h(5.9), m.h(9.8), 0.05, PALE); m.blind('stone', ahead(f, 0.06), k, 2.1, m.h(6), m.h(9.3), PANE.nine, '#efece0', 0.09); m.slab('stone', f, k - 2, k + 2, m.h(5.3), m.h(5.6), 0, 1.1, '#a39d90'); rail(m, f, k - 2, k + 2, m.h(5.6), m.h(6.5), 0.95, '#a39d90'); m.panel('stone', f, k - 0.4, k + 0.4, m.h(11.2), m.h(12), 0.05, '#b9a58e'); }
  { const f = c[1], L = f.len; m.crate('stone', f, 0, L, m.h(-2), m.h(5.3), -0.4, 0.9, PALE); for (let i = 0; i < 3; i++) m.blind('stone', ahead(f, 0.91), L * (i + 0.5) / 3, 2.1, m.h(0.9), m.h(4.4), PANE.dark, PALE, 0.2); rail(m, f, 0, L, m.h(5.3), m.h(6.2), 0.8, PALE); for (let i = 0; i < 3; i++) tall(m, f, L * (i + 0.5) / 3, 6.2, 9.2, 1.4); }
  // The way in, to the east: a porch with pointed arches under a balcony, and a gable of its own.
  { const q = m.shell(box(3.3, 11.2, 8.4, 16.5), 5.4, C); m.cap(box(3.3, 11.2, 8.4, 16.5), m.h(5.4), '#9c978b'); m.block([3.3, 11.2, 8.4, 16.5], m.h(-3), m.h(5.4)); for (const f of q) if (f !== q[0]) { m.slab('stone', f, -0.15, f.len + 0.15, m.h(5.1), m.h(5.5), 0, 0.18, '#a39d90'); rail(m, f, 0, f.len, m.h(5.5), m.h(6.4), -0.15, '#a39d90'); } m.blind('stone', q[2], 2.55, 2.5, m.h(0.1), m.h(4.2), PANE.dark, BRICK, 0.05); m.archivolt('brick', q[2], 2.55, m.h(2.95), 1.5, 0.35, 0.14, '#c98268'); for (const f of [q[1], q[3]]) m.blind('stone', f, 2.6, 2.2, m.h(1), m.h(4), PANE.dark, BRICK, 0.05); tall(m, p[2], 2.95, 6, 8.6, 1.5); m.blind('stone', p[2], 2.95, 1.2, m.h(9.8), m.h(11.6), PANE.nine, PALE, 0.08); }
  m.flatted([[8.9, 9.5], [13.9, 9.5], [13.9, 10.3], [12.4, 11.8], [10.4, 11.8], [8.9, 10.3]], 6.2, { ...C, edge: PALE });
  // Plain windows round the rest of the house.
  const row = (f: Face, xs: readonly number[]): void => { for (const s of xs) { m.lights(f, s - 0.6, s + 0.6, 1, 1.15, 1.4, 3.8, PANE.two, '#e8e3d2', 0.05); m.lights(f, s - 0.6, s + 0.6, 1, 1.15, 6.4, 8.8, PANE.two, '#e8e3d2', 0.05); } }; row(e[2], [2, 17, 20.6]); row(w[0], [2, 4.6, 7.4, 11, 26.6]); row(x[0], [2.4, 5.4]); row(c[3], [2.4, 5.6]); row(e[3], [2.4, 5.2]); row(w[3], [1.6]);
  m.flatted(box(-10.8, -4.1, -5.6, -1.9), 4.6, { ...C, edge: PALE }); for (const [f, xs] of [[n[0], [1.6, 4.2, 6.8]], [n[2], [6.6, 8]], [n[3], [2.4, 4.6, 6.8]]] as const) for (const s of xs) { m.lights(f, s - 0.55, s + 0.55, 1, 1, 1.4, 3.5, PANE.two, '#e8e3d2', 0.05); m.lights(f, s - 0.45, s + 0.45, 1, 0.8, 5.6, 7, PANE.two, '#e8e3d2', 0.05); } m.blind('stone', n[2], 3.4, 1.7, m.h(0.2), m.h(2.9), PANE.oak, '#7e4a32', 0.06);
  for (const [u, v] of [[-7, -10], [1, -2], [14, 0], [12, 6], [-13, -8.5]]) m.box('brick', [u - 0.55, v - 0.45, u + 0.55, v + 0.45], m.h(9), m.h(u < -12 ? 13.4 : 16.4), BRICK); return m;
}

// Lysebu: long houses of dark boards under slabs of stone, with white windows in small panes.
const TAR = '#4a4036', STONE = '#868a82', WHITE = '#efede5', L: Coat = { wall: TAR, roof: STONE, edge: '#3b332c', over: 0.6, foot: '#97928a' };
type Part = readonly [rect: readonly [number, number, number, number], eaves: number, ridge: number, along: 'u' | 'v'];
function long(m: House, parts: readonly Part[]): Face[][] { return parts.map(([r, e, t, a]) => { const w = m.pitched([...r], e, t, a, L); for (const f of w) { m.boards(f, 0.55, e - 0.1, TAR, { step: 0.42, k: 0.72 }); const n = Math.floor(f.len / 2.6); for (let i = 0; i < n; i++) { const x = ((i + 0.5) * f.len) / n; m.lights(f, x - 0.6, x + 0.6, 1, 1.15, 1, 2.3, PANE.nine, WHITE); if (e > 5) m.lights(f, x - 0.6, x + 0.6, 1, 1.15, 3.7, 4.9, PANE.nine, WHITE); } } return w; }); }

/** The main house: its long side to the yard, a red door under a round head, and a small bell turret on the ridge. */
export function lysebu(site: Site): House {
  const m = new House(site); m.deep = 9; const F: Coat = { ...L, edge: '#5d564c', roof: '#7f8a63' };
  m.flatted(box(-29.8, -2, -20, 20.4), 4.2, F); m.flatted(box(-19, 4.8, -9.3, 16.9), 4.1, F); m.flatted(box(-9.4, 4.8, -5.1, 14.9), 4, F); m.flatted(box(-32, -1.8, -29.6, 9.4), 4, F);
  const w = long(m, [[[-23.4, -1, -17, 17.8], 4.2, 6.1, 'v'], [[-29.8, -10.6, -20.4, -2.2], 5.4, 8.2, 'u'], [[-21.1, -20.9, -9.7, 1], 5.4, 8.5, 'v'], [[-11, -2.6, 6, 4.8], 5.4, 7.5, 'u'], [[5.4, -8.2, 32, 4], 5.5, 8.7, 'u']]);
  { const f = w[3][2], x = 9.3; m.panel('stone', f, x - 1.6, x + 1.6, m.h(0.2), m.h(3.3), 0.07, TAR); m.blind('stone', f, x, 1.8, m.h(0.2), m.h(2.9), PANE.oak, '#a5402f', 0.1); m.archivolt('stone', f, x, m.h(2), 1.2, 0.28, 0.2, '#6d6153'); }
  { const [U, V] = [16, -2.1], at = (q: number) => box(U - q, V - q, U + q, V + q); m.box('stone', [U - 0.9, V - 0.9, U + 0.9, V + 0.9], m.h(7.6), m.h(10.2), TAR); for (const f of m.shell(at(0.92), 10.2, { wall: TAR }, 8.6)) m.blind('stone', f, 0.92, 0.8, m.h(9), m.h(9.9), PANE.dark, WHITE, 0.03); m.spire(at(1.25), m.h(10.1), m.h(12), '#6d7a70'); m.post(U, V, m.h(11.9), m.h(12.9), 0.04, '#4b4d4a', 5); }
  for (const [u, v, y] of [[-15.4, -9, 9.9], [0, 1.1, 8.9], [25, -2.1, 10.1]] as const) m.chimney(u, v, y - 2.4, y, '#b9b5aa', 0.55); return m;
}
/** The guest wing on the slope above, with two floors at its end. */
export function lysebunorth(site: Site): House {
  const m = new House(site); m.deep = 8; long(m, [[[-32.6, -9.8, -11, 2.1], 5, 7.5, 'u'], [[-12, -10.8, -5.6, 1.1], 5.4, 9, 'v'], [[-6, -10.7, 14, 1], 5.2, 7.5, 'u'], [[13.6, -11.4, 26, 1.6], 8.2, 10.8, 'u']]); m.flatted(box(25.8, -9.8, 31, -2.4), 6, { ...L, roof: '#7f8a63' }); m.flatted(box(30.8, -3.9, 32.5, -2.4), 3, { ...L, roof: '#7f8a63' }); m.flatted(box(13.4, 1.4, 25.6, 5), 3.2, { ...L, roof: '#7f8a63' }); m.flatted(box(12.6, 4.9, 25.7, 11.4), 0.3, { wall: '#a9a498', edge: '#a9a498', roof: '#a9a498' }); for (const [u, v, y] of [[-20, -3.8, 9.1], [5, -4.8, 9], [20, -4.9, 12.3]] as const) m.chimney(u, v, y - 2.4, y, '#b9b5aa', 0.55); return m;
}
/** The low house on the other side of the yard. */
export function lysebueast(site: Site): House {
  const m = new House(site); m.deep = 6; long(m, [[[-17.6, -1.6, 11, 8.9], 3.6, 5.4, 'u'], [[-20.4, 2.9, -17.2, 8.2], 2.9, 4, 'u'], [[-4.7, -6.2, 0.4, 0], 4, 5.8, 'v'], [[12.2, -10.1, 18.2, 4.9], 3.9, 5.6, 'v']]); m.flatted(box(0.2, -6.3, 5.3, 0), 4, { ...L, roof: '#7f8a63' }); m.flatted(box(18, -9.8, 20.4, 0.9), 3.1, { ...L, roof: '#7f8a63' }); for (const [a, b] of [[-13, -8.5], [6.1, 11]]) m.flatted(box(a, 8.7, b, 10.05), 3, { ...L, roof: '#7f8a63' }); for (const [u, v] of [[-9, 3.7], [4, 3.7]]) m.chimney(u, v, 4.6, 6.8, '#b9b5aa', 0.5); return m;
}
