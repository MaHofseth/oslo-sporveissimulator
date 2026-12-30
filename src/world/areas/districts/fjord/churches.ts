/** Bygdøy kirke with its bell tower (Finn Bryn, 1961), the stave church from Gol (about 1200, moved to Bygdøy in 1884) and Ormøy kirke (Bernhard Steckmest, 1893). */
import type { Point } from '../../../landmarks/builder';
import { PLAIN, face, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { ngon } from '../../stortorvet/kit';
import { House, box } from '../kit';

const WHITE = '#ffffff';

export function bygdoy(site: Site): House {
  const m = new House(site), WALL = '#ece9e0', TILE = '#c0603a', E = 4.6, P: Plan = [[-15.7, -7.9], [11.4, -3.5], [11.6, 5], [10.5, 7.9], [-18, 7.9], [-19.5, 3.4], [-17.7, -4.8]], w = m.shell(P, E, { wall: WALL });
  // The ridge runs level over a house that narrows towards the choir, so the slope on that side winds a little.
  const A: Point = [-12.6, m.h(15.6), 0.6], B: Point = [8.6, m.h(14.6), 2.4], out = P.map(([u, v], i): Point => { const a = w.at(i - 1)!, b = w[i], k = 0.75 / (1 + a.du * b.du + a.dv * b.dv); return [u + (a.dv + b.dv) * k, m.h(E - 0.75), v - (a.du + b.du) * k]; });
  m.slope(out[0], out[1], B, A, TILE); m.slope(out[1], out[2], B, B, TILE); m.slope(out[2], out[3], B, B, TILE, 0.96); m.slope(out[3], out[4], A, B, TILE); m.slope(out[4], out[5], A, A, TILE); m.slope(out[5], out[6], A, A, TILE, 0.95); m.slope(out[6], out[0], A, A, TILE);
  for (let i = 0; i < 7; i++) { const a = out[i], b = out[(i + 1) % 7], f = face([a[0], a[2]], [b[0], b[2]]); m.slab('stone', f, 0, f.len, m.h(E - 0.95), m.h(E - 0.7), -0.7, 0.02, WALL, 0.95); }
  m.prism(P, m.h(-4), m.h(E)); { const f = w[5]; m.panel('stone', f, f.len / 2 - 1.1, f.len / 2 + 1.1, m.h(-0.1), m.h(2.6), 0.05, '#4a3527', 1, PLAIN); m.panel('stone', f, 1.3, 1.9, m.h(1.4), m.h(2.1), 0.05, '#8c8b84', 1, PLAIN); } m.lights(w[4], 1.4, 3.6, 1, 1.1, 0.6, 3.2, PANE.one); m.lights(w[0], 3, 26, 7, 1.1, 0.9, 3.2, PANE.one); m.lights(w[3], 3, 26, 7, 1.1, 0.9, 3.2, PANE.one);
  // Two small dormers of glass, and the vestry.
  for (const u of [-4, 4]) { const y = 10, v = 0.6 - (15.6 - y) * 0.72; m.pitched([u - 0.7, v - 0.7, u + 0.7, v + 1.6], y + 0.7, y + 1.7, 'v', { wall: '#4f5b60', roof: TILE, over: 0.12 }, y - 1.2); }
  const s = m.pitched([11.3, 0.1, 19.3, 5.5], 3.9, 6.4, 'u', { wall: WALL, roof: TILE, edge: WALL }); m.lights(s[1], 0.6, 4.8, 2, 0.9, 1, 2.5, PANE.nine, '#d5d1c5'); m.lights(s[0], 1, 7, 3, 0.9, 1, 2.5, PANE.nine, '#d5d1c5');
  return m;
}

/** The tower stands by itself: six white legs that lean together under a tall point of copper. */
export function bells(site: Site): House {
  const m = new House(site), N = 6, CU = '#7e9c93', leg = (i: number, r: number): [number, number] => [Math.cos((i / N) * Math.PI * 2 + 0.05) * r, Math.sin((i / N) * Math.PI * 2 + 0.05) * r];
  for (let i = 0; i < N; i++) { const p = (r: number, y: number): Point => { const [u, v] = leg(i, r); return [u, m.h(y), v]; }; m.tube([{ p: p(3.15, -3), r: 0.42, r2: 0.3 }, { p: p(2.95, 6.6), r: 0.5, r2: 0.36 }, { p: p(1.55, 18.2), r: 0.3, r2: 0.24 }], WHITE, 4, (i / N) * Math.PI * 2 + 0.05 + Math.PI / 4); }
  m.loft(ngon(0, 0, 3.5, N, 0.05), m.h(6.2), ngon(0, 0, 3.4, N, 0.05), m.h(7.1), WHITE, false); m.loft(ngon(0, 0, 2.5, N, 0.05).reverse(), m.h(6.2), ngon(0, 0, 2.5, N, 0.05).reverse(), m.h(7.1), WHITE, false, 0.85); m.cap([...ngon(0, 0, 3.45, N, 0.05)].reverse(), m.h(6.2), '#b9b9b2', 0.8, 'stone'); m.cap(ngon(0, 0, 3.42, N, 0.05), m.h(7.1), WHITE);
  m.loft(ngon(0, 0, 1.95, N, 0.05), m.h(18), ngon(0, 0, 1.85, N, 0.05), m.h(18.8), WHITE, false); m.spire(ngon(0, 0, 2.05, N, 0.05), m.h(18.7), m.h(30), CU); m.cap([...ngon(0, 0, 1.95, N, 0.05)].reverse(), m.h(18), '#9a9a94', 0.7, 'stone'); m.lathe('stone', [0, 0], [[0, m.h(29.7)], [0.25, m.h(30)], [0, m.h(30.3)]], '#c9a24a', 8); m.post(0, 0, m.h(29.8), m.h(31), 0.04, '#5a5a55', 5);
  for (const s of [-0.6, 0.6]) m.lathe('stone', [s, 0], [[0.55, m.h(15.8)], [0.42, m.h(16.3)], [0.3, m.h(16.8)], [0, m.h(17)]], '#4b4538', 8); m.block([-3.2, -3.2, 3.2, 3.2], m.h(-2), m.h(7)); m.loft(ngon(0, 0, 3.6, N, 0.05), m.h(-3), ngon(0, 0, 3.6, N, 0.05), m.h(0.25), '#b8b4a8', false); m.cap(ngon(0, 0, 3.6, N, 0.05), m.h(0.25), '#b8b4a8');
  return m;
}

export function gol(site: Site): House {
  const m = new House(site), TAR = '#4a3324', ROOF = '#41342b', L = '#5a4030', coat = { wall: TAR, roof: ROOF, edge: '#3a2a20', over: 0.35 };
  /** A skirt of a roof between two outlines, over a wall of boards. */
  const skirt = (p: Plan, y0: number, q: Plan, y1: number): void => { const o = p.map(([u, v]): [number, number] => [u + Math.sign(u - (p[0][0] + p[2 % p.length][0]) / 2) * 0.3, v + Math.sign(v) * 0.3]); m.loft(o, m.h(y0), q, m.h(y1), ROOF); };
  /** Beams that end in the head of a dragon at both ends of a ridge. */
  const dragon = (u: number, v: number, y: number, du: number, dv: number, s = 1): void => { m.tube([{ p: [u - du * 0.3, m.h(y), v - dv * 0.3], r: 0.14 * s }, { p: [u + du * 0.7 * s, m.h(y + 0.5 * s), v + dv * 0.7 * s], r: 0.12 * s }, { p: [u + du * 1.1 * s, m.h(y + 1.15 * s), v + dv * 1.1 * s], r: 0.1 * s }, { p: [u + du * 1.75 * s, m.h(y + 1.2 * s), v + dv * 1.75 * s], r: 0.03 }], L, 5); };
  // The gallery round the church, open under its eaves.
  const G = box(-7.4, -4.75, 3.6, 4.75), IN = box(-6, -3.2, 2.6, 3.2); for (const f of m.shell(G, 2.1, coat)) { for (let x = 0.5; x < f.len - 0.3; x += 0.95) { m.panel('stone', f, x, x + 0.6, m.h(1.25), m.h(1.95), 0.03, '#17110d', 1, PLAIN); m.slab('stone', f, x - 0.22, x - 0.12, m.h(0), m.h(2.1), 0, 0.08, L, 1, false); } } m.block([-7.4, -4.75, 3.6, 4.75], m.h(-4), m.h(2.1));
  skirt(G, 2.1, IN, 4.6); m.shell(IN, 5.8, coat, 4.4); m.loft(box(-6.4, -3.6, 3, 3.6), m.h(5.6), box(-5.2, -2.1, 1.9, 2.1), m.h(8.2), ROOF);
  // The tall middle of the nave with its row of round holes, and the turret with its point on the ridge.
  const n = m.pitched([-5.2, -2.1, 1.9, 2.1], 9.8, 13.6, 'u', coat, 7.8); for (const f of [n[0], n[2]]) for (let k = 0; k < 6; k++) m.shape('stone', f, Array.from({ length: 8 }, (_, i): [number, number] => [0.8 + k * 1.1 + Math.cos(i * 0.785) * 0.16, m.h(9.1) + Math.sin(i * 0.785) * 0.16]), 0.03, '#120d0a');
  m.shell(box(-2.7, -1, -0.7, 1), 14.8, coat, 12.4); m.loft(box(-3, -1.3, -0.4, 1.3), m.h(14.6), box(-2.35, -0.65, -1.05, 0.65), m.h(15.7), ROOF); m.shell(box(-2.3, -0.6, -1.1, 0.6), 16.4, coat, 15.6); m.spire(box(-2.55, -0.85, -0.85, 0.85), m.h(16.3), m.h(20.2), ROOF); m.post(-1.7, 0, m.h(20), m.h(21.2), 0.04, '#26201b', 5); m.panel('stone', face([-1.95, 0], [-1.45, 0]), 0, 0.5, m.h(20.7), m.h(20.8), 0.04, '#26201b', 1, PLAIN);
  // The choir, with a gallery of its own that goes round the apse, and the round turret over that.
  const c = m.pitched([1.8, -1.5, 5.6, 1.5], 7.4, 10.4, 'u', coat, 4); m.panel('stone', c[1], 0, c[1].len, m.h(4), m.h(7.3), 0.01, TAR, 1, PLAIN); const R: Plan = [[3.5, -2.7], [5.8, -2.6], [7.5, -2.1], [8.4, -0.8], [8.4, 0.7], [7.5, 2], [5.8, 2.5], [3.5, 2.8]], r: Plan = [[3.5, -1.5], [5.6, -1.5], [6.4, -1.2], [6.9, -0.5], [6.9, 0.5], [6.4, 1.2], [5.6, 1.5], [3.5, 1.5]];
  m.shell(R, 1.9, coat); m.loft(R.map(([u, v]): [number, number] => [u + (u > 5 ? 0.25 : 0), v * 1.1]), m.h(1.9), r, m.h(4.6), ROOF); m.shell(r, 5.6, coat, 4.4); m.lathe('top', [5.7, 0], [[1.75, m.h(5.5)], [0.95, m.h(7.6)], [0.95, m.h(8.2)], [1.15, m.h(8.2)], [0, m.h(10.2)]], ROOF, 10); m.prism(R, m.h(-4), m.h(4));
  // Porches to the west, north and south.
  for (const [q, along] of [[[-8.4, -1.5, -6.4, 1.6], 'u'], [[-3.4, -5.9, -0.3, -3.2], 'v'], [[-3.4, 3.2, -0.3, 5.9], 'v']] as const) { const w = m.pitched(q, 3.6, 6.6, along, coat), f = along === 'u' ? w[3] : q[1] < 0 ? w[0] : w[2]; m.panel('stone', f, f.len / 2 - 0.55, f.len / 2 + 0.55, m.h(-0.6), m.h(2.4), 0.04, '#17110d', 1, PLAIN); for (const s of [-0.75, 0.75]) m.slab('stone', f, f.len / 2 + s - 0.14, f.len / 2 + s + 0.14, m.h(-0.6), m.h(2.7), 0, 0.12, L, 1, false); }
  dragon(-5.5, 0, 13.7, -1, 0); dragon(2.2, 0, 13.7, 1, 0); dragon(5.9, 0, 10.5, 1, 0, 0.7); dragon(-8.8, 0, 6.7, -1, 0, 0.7);
  return m;
}

export function ormoy(site: Site): House {
  const m = new House(site), RED = '#a2554a', TRIM = '#7c3a33', ROOF = '#4c5150', CU = '#6f8f7c', coat = { wall: RED, roof: ROOF, edge: TRIM, over: 0.6, foot: '#8c8a84' };
  /** Round logs, as lines along a wall, up into the gable if it has one. */
  const logs = (f: ReturnType<typeof face>, y: number, top = 0): void => { for (let h = 0.6; h < y + top; h += 0.3) { const s = h > y ? (f.len / 2) * ((h - y) / top) : 0; if (f.len - s * 2 > 0.4) m.panel('stone', f, s, f.len - s, m.h(h), m.h(h + 0.07), 0.02, '#8a4239', 1, PLAIN); } };
  const n = m.pitched([-8.9, -4.2, 7.3, 5.3], 4.1, 9.4, 'u', coat), t = m.pitched([3.2, -5.9, 7.4, -3.5], 4, 6.4, 'v', { ...coat, over: 0.4 }), c = m.pitched([7.2, -2.9, 10.2, 3.6], 4.4, 7.4, 'u', { ...coat, over: 0.4 }); logs(n[0], 4.1); logs(n[2], 4.1); logs(n[3], 4.1, 5.2); logs(c[1], 4.4, 2.8); logs(t[0], 4, 2.3);
  for (const f of [n[0], n[2]]) m.lights(f, 1, 11, 4, 0.9, 1.3, 3.5, PANE.two, '#d9cfb8'); m.lights(t[0], 1, 3.2, 1, 0.9, 1.3, 3.4, PANE.two, '#d9cfb8'); m.shape('stone', n[3], Array.from({ length: 12 }, (_, i): [number, number] => [4.75 + Math.cos(i * 0.5236) * 0.8, m.h(6.3) + Math.sin(i * 0.5236) * 0.8]), 0.06, '#3a4a52');
  // The porch with crossed wood in its gable, and the green doors.
  const p = m.pitched([-10.2, -1.6, -8.7, 2.9], 3.2, 6, 'u', { ...coat, over: 0.45 })[3]; m.panel('stone', p, 1.25, 3.25, m.h(0), m.h(2.7), 0.05, '#7f9488', 1, PLAIN); m.panel('stone', p, 2.22, 2.28, m.h(0), m.h(2.7), 0.07, '#5c6e64', 1, PLAIN); for (const x of [0.15, 1.1, 3.3, 4.2]) m.slab('stone', p, x, x + 0.14, m.h(0), m.h(3.3), 0, 0.14, TRIM, 1, false); m.slab('stone', p, 0, p.len, m.h(3.1), m.h(3.3), 0, 0.16, TRIM); m.rod([-10.9, m.h(9.6), 0.55], [-9.4, m.h(9.6), 0.55], 0.06, TRIM); m.post(-9.5, 0.55, m.h(9.2), m.h(11), 0.05, TRIM, 5);
  // The tower, square, with louvres under gables of copper and a slim point.
  const T = box(3.6, 2.9, 6.9, 5.95), w = m.shell(T, 11.2, coat, -0.5); for (const f of w) { logs(f, 7.8); m.slab('stone', f, -0.1, f.len + 0.1, m.h(7.9), m.h(8.15), 0, 0.14, TRIM); m.slab('stone', f, -0.25, f.len + 0.25, m.h(11.1), m.h(11.35), 0, 0.3, TRIM); m.blind('stone', f, f.len / 2, 1.3, m.h(8.6), m.h(10.7), PANE.dark, '#8fa595'); for (let y = 8.7; y < 10.2; y += 0.22) m.slab('stone', f, f.len / 2 - 0.6, f.len / 2 + 0.6, m.h(y), m.h(y + 0.12), 0, 0.08, '#8fa595', 1, false); m.shape('stone', f, [[0.7, m.h(11.4)], [f.len - 0.7, m.h(11.4)], [f.len / 2, m.h(13.9)]], 0.15, RED); m.rake('stone', f, [0.6, m.h(11.4)], [f.len / 2, m.h(14.1)], 0.2, 0, 0.3, CU); m.rake('stone', f, [f.len / 2, m.h(14.1)], [f.len - 0.6, m.h(11.4)], 0.2, 0, 0.3, CU); }
  m.loft(box(3.3, 2.6, 7.2, 6.25), m.h(11.3), ngon(5.25, 4.3, 1.35, 4, Math.PI * 1.25), m.h(13.2), CU); m.spire(ngon(5.25, 4.3, 1.35, 8, Math.PI / 8), m.h(13), m.h(22.7), CU); m.post(5.25, 4.3, m.h(22.4), m.h(24), 0.05, '#2f3230', 5); { const f = face([4.75, 4.42], [5.75, 4.42]); m.slab('stone', f, 0, 1, m.h(23.1), m.h(23.2), -0.04, 0.04, '#2f3230'); m.archivolt('stone', f, 0.5, m.h(23.15), 0.3, 0.06, 0.04, '#2f3230'); } m.block([3.6, 2.9, 6.9, 5.95], m.h(-3), m.h(11.2));
  return m;
}
