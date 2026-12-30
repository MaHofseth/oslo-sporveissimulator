/** Churches of the south: Mortensrud kirke (Jensen & Skodvin, 2002), Holmlia kirke (Harald Hille, 1993), Ljan kirke (Olav Olson, 1932), Klemetsrud kirke (1933), Hauketo-Prinsdal kirke, which is of the same design as Romsås', and the small box of metal and glass at Bjørndal. */
import type { Face, Point } from '../../../landmarks/builder';
import { PLAIN, face, walls, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { ngon } from '../../stortorvet/kit';
import { arched } from '../grorud/churches';
import { House, box } from '../kit';

const WHITE = '#ffffff';

/** A roof with two sides over a church that stands on dry walls of slate, glass above them, and an open tower of black timber among the pines. */
export function mortensrud(site: Site): House {
  const m = new House(site), SLATE = '#a3a59f', STEEL = '#5d6364', BLACK = '#2b2b2a', RUST = '#6b3a28', TOP = 13.4, EDGE = 7.4, HALF = 9.4, y = (v: number): number => TOP - ((TOP - EDGE) * Math.abs(v)) / HALF; m.deep = 5;
  const glass = (f: Face, y0: number, y1: number, k = 1): void => { m.panel('stone', f, 0, f.len, m.h(y0), m.h(y1), 0, STEEL, 0.9, PLAIN); m.bays(f, 0.05, f.len - 0.05, m.h(y0 + 0.12), m.h(y1 - 0.12), 1.25, PANE.sky, 0.04, k); };
  // The nave. In the middle its southern side is cut back round a yard with pines.
  const P: Plan = [[-23.6, -9.4], [-15.1, -9.4], [-15.1, -4.9], [3.7, -4.8], [3.8, -9.4], [11.6, -9.4], [11.6, 9.4], [-23.6, 9.4]], w = walls(P);
  w.forEach((f, i) => { const at = (x: number): number => y(m.at(f, x, 0)[2]), low = i === 5 || i === 7 ? 3 : 2.4; m.panel('yellow', f, 0, f.len, m.h(-5), m.h(low), 0, SLATE); if (at(0) === at(f.len) || f.len < 6) glass(f, low, Math.min(at(0), at(f.len)), 1); });
  // Both gables are of slate as high as the ridge.
  for (const i of [5, 7]) { const f = w[i]; m.shape('yellow', f, [[0, m.h(3)], [f.len, m.h(3)], [f.len, m.h(EDGE)], [f.len / 2, m.h(TOP)], [0, m.h(EDGE)]], 0, SLATE); m.panel('glass', f, f.len / 2 - 5, f.len / 2 + 5, m.h(0.4), m.h(2.9), 0.05, WHITE, 0.85, PANE.front); }
  const slab = (u0: number, u1: number, v0: number, v1: number, n: number): void => { const a = (u: number, v: number, d = 0.12): Point => [u, m.h(y(v) + d), v], up = v0 < 0; m.quad('top', ...(up ? [a(u0, v0), a(u1, v0), a(u1, v1), a(u0, v1)] : [a(u1, v1), a(u0, v1), a(u0, v0), a(u1, v0)]) as [Point, Point, Point, Point], '#8b9294', PLAIN); for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n, e = 0.05; m.quad('top', ...(up ? [a(u - e, v0, 0.17), a(u + e, v0, 0.17), a(u + e, v1, 0.17), a(u - e, v1, 0.17)] : [a(u + e, v1, 0.17), a(u - e, v1, 0.17), a(u - e, v0, 0.17), a(u + e, v0, 0.17)]) as [Point, Point, Point, Point], STEEL, PLAIN); } };
  slab(-23.8, 11.8, 0, 9.7, 24); slab(-23.8, -15, -9.7, 0, 6); slab(3.6, 11.8, -9.7, 0, 6); slab(-15, 3.6, -5.2, 0, 12); m.block([-23.6, -4.8, 11.6, 9.4], m.h(-5), m.h(EDGE)); m.block([-23.6, -9.4, -15.1, -4.8], m.h(-5), m.h(EDGE)); m.block([3.8, -9.4, 11.6, -4.8], m.h(-5), m.h(EDGE));
  // The low house for the congregation, of glass between two blocks of slate, with a yard of its own.
  const L = { wall: SLATE, layer: 'yellow', edge: STEEL, roof: '#8d9291' } as const; for (const p of [box(11.6, -9.4, 26.8, 1.3), box(18.4, 1.2, 26.7, 9.4), box(11.6, 6.4, 18.5, 9.4)]) for (const f of m.flatted(p, 5.2, { ...L, layer: 'stone', wall: STEEL, over: 0.4 })) glass(f, 0.4, 4.6, 0.95); m.flatted([[26.6, 4.7], [29.8, 4.7], [29.9, 9.4], [26.6, 9.4]], 6, L); m.flatted(box(21.5, -9.8, 27.2, -5.4), 6.4, L);
  { const f = face([26.8, -4.4], [26.8, 4]); m.panel('stone', f, 1.6, 4, m.h(-0.6), m.h(2.7), 0.12, '#b5562c', 1, PLAIN); m.porch(f, 0.4, 5.4, 3.3, 2.6, STEEL, STEEL, 0.2); }
  // A terrace of concrete at the other end.
  m.flatted([[-29.7, -9.5], [-23.5, -9.4], [-23.5, 9.2], [-29.9, 9.1]], 0.7, { wall: '#a5a59f', edge: '#a5a59f', roof: '#a5a59f' }, -5);
  // The bell tower: four posts, ladders of laths between them, and a box of laths at the top.
  { const U = 37, V = -6, R = 1.75; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.box('stone', [U + a * R - 0.16, V + b * R - 0.16, U + a * R + 0.16, V + b * R + 0.16], m.h(-3), m.h(17), BLACK); for (const f of walls(box(U - R, V - R, U + R, V + R))) { m.panel('stone', f, 0, f.len, m.h(-3), m.h(3.4), 0.12, RUST, 1, PLAIN); for (let k = 0; k < 14; k++) m.slab('stone', f, 0, f.len, m.h(3.8 + k * 0.62), m.h(3.9 + k * 0.62), -0.1, 0.06, BLACK); m.panel('stone', f, -0.25, f.len + 0.25, m.h(12.4), m.h(17.4), 0.25, BLACK, 1, PLAIN); for (let k = 0; k < 20; k++) m.panel('stone', f, -0.25, f.len + 0.25, m.h(12.45 + k * 0.25), m.h(12.55 + k * 0.25), 0.29, '#55534f', 1, PLAIN); } m.cap(box(U - R - 0.25, V - R - 0.25, U + R + 0.25, V + R + 0.25), m.h(17.4), BLACK); m.block([U - R, V - R, U + R, V + R], m.h(-3), m.h(17)); }
  return m;
}

const BRICK = { wall: '#e3a184', layer: 'brick', edge: '#6e5a4e', roof: '#6d6d69' } as const;

/** Bricks round a hall that stands askew under a dome of glass. */
export function holmlia(site: Site): House {
  const m = new House(site, false); m.deep = 5;
  const P: Plan = [[-10, -20], [0.5, -17.2], [0.2, -15.8], [12.8, -12.4], [17.5, -11], [16.8, -8.2], [19.3, -7.6], [16.3, 3.6], [13.8, 2.9], [13, 5.7], [8.3, 4.5], [7.6, 7.5], [8.3, 7.5], [8.2, 20], [-16.6, 20], [-16.6, 4.7], [-14.8, -2.1], [-18.3, -3.1], [-17.4, -6.4], [-19.3, -6.9], [-17.1, -15], [-15.2, -14.5], [-14.3, -17.8], [-10.9, -16.9]], w = m.flatted(P, 6.3, BRICK);
  // An arcade towards the square, and bands of windows down the slope.
  { const f = w[14]; m.panel('stone', f, 0.8, f.len - 0.8, m.h(-1), m.h(3), 0.03, '#33241d', 1, PLAIN); for (let x = 0.8; x < f.len; x += 3.35) m.slab('brick', f, x - 0.45, x + 0.45, m.h(-1.5), m.h(3.1), 0, 0.3, BRICK.wall); m.lights(f, 1.6, f.len - 1.6, 4, 1.9, 0.9, 2.6, PANE.wide, undefined, 0.06); }
  for (const i of [7, 5, 12, 13]) { const f = w[i], n = Math.max(1, Math.round(f.len / 2.6)); for (const h of [0.3, 3.4]) m.lights(f, 0.5, f.len - 0.5, n, 1.7, h, h + 1.9, PANE.wide, '#5b4033'); } for (const i of [3, 0, 19]) m.lights(w[i], 0.5, w[i].len - 0.5, Math.max(1, Math.round(w[i].len / 3)), 0.5, 1.4, 3.8, PANE.slit, '#5b4033');
  m.flatted([[0.2, -15.7], [12.7, -12.3], [8.2, 4.4], [-3.4, 0.7]], 8.4, BRICK, 5);
  const H: Plan = [[-14.3, -18.2], [0.7, -14.2], [-3.3, 0.7], [-18.2, -3.2]], h = m.flatted(H, 11.5, BRICK, 3); for (const f of h) { m.slab('stone', f, 0.8, f.len - 0.8, m.h(10), m.h(10.45), 0, 0.03, '#2c2623', 1, false); for (let x = 1; x < f.len - 1; x += 0.5) m.slab('brick', f, x, x + 0.14, m.h(10), m.h(10.45), 0, 0.06, BRICK.wall, 1, false); }
  { const [u, v] = [-8.8, -8.7], R = 5.4, up = Array.from({ length: 7 }, (_, i): [number, number] => { const a = (i / 6) * 0.98; return [R * Math.cos(a * 1.6), m.h(11.4 + 3 * Math.sin(a * 1.6))]; }); m.lathe('top', [u, v], up, '#b7ccd3', 20, undefined, undefined, true); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; m.tube(up.map(([r, y]) => ({ p: [u + Math.cos(a) * (r + 0.04), y + 0.03, v + Math.sin(a) * (r + 0.04)] as Point, r: 0.06 })), '#6f7d80', 4); } }
  return m;
}

export function holmliabells(site: Site): House {
  const m = new House(site, false), P: Plan = [[-2.3, -2], [2.2, -2], [2.2, -1.7], [2.6, -1.7], [2.6, 1.6], [2.2, 1.6], [2.2, 2], [-2.3, 2], [-2.3, 1.7], [-2.6, 1.7], [-2.6, -1.5], [-2.3, -1.5]], w = m.flatted(P, 17.3, BRICK);
  for (const f of [w[0], w[6]]) { m.panel('stone', f, f.len / 2 - 0.55, f.len / 2 + 0.55, m.h(-0.2), m.h(16.8), 0.04, '#3a2b25', 1, PLAIN); m.panel('stone', f, f.len / 2 - 0.12, f.len / 2 + 0.12, m.h(-0.2), m.h(16.8), 0.07, '#8a9a99', 1, PLAIN); for (let k = 0; k < 10; k++) m.slab('stone', f, f.len / 2 - 0.5, f.len / 2 + 0.5, m.h(13.2 + k * 0.32), m.h(13.35 + k * 0.32), 0.03, 0.12, '#9aa5a2', 1, false); }
  m.post(0, 0, m.h(17), m.h(19), 0.06, '#4d4d4a', 5); m.slab('stone', face([-0.5, 0], [0.5, 0]), 0, 1, m.h(18.3), m.h(18.42), -0.05, 0.05, '#4d4d4a'); return m;
}

export function ljan(site: Site): House {
  const m = new House(site, false), CU = '#86ab9a', coat = { wall: '#b1a79a', layer: 'yellow', roof: CU, metal: true, edge: '#5d4a3b', over: 0.35 } as const;
  const n = m.pitched([-11.3, -5.2, 6.4, 5.1], 4.4, 12.2, 'u', coat); m.pitched([6.2, -4.2, 13.4, 3.9], 4.8, 10.8, 'u', coat);
  // The apse, with a roof that is half a cone, and small rooms on both sides of the choir.
  m.lathe('yellow', [13.3, 0], [[3.25, m.h(-4)], [3.25, m.h(5)]], coat.wall, 14, -Math.PI / 2, Math.PI / 2); m.lathe('top', [13.3, 0], [[3.65, m.h(4.8)], [0, m.h(9.6)]], CU, 14, -Math.PI / 2, Math.PI / 2); m.block([13, -2.6, 16.2, 2.6], m.h(-3), m.h(5));
  const a = m.pitched([6.2, -8.8, 11.4, -4], 3.4, 5.6, 'v', coat), b = m.pitched([6.3, 3.7, 11.3, 8.8], 3.4, 5.6, 'v', coat); for (const f of [a[0], b[2]]) m.lights(f, 1, 4, 1, 1, 1, 2.6, PANE.nine, '#e6e0d2'); m.panel('stone', a[1], 1.4, 2.5, m.h(0), m.h(2.2), 0.06, '#8b3b2e', 1, PLAIN); m.panel('stone', b[1], 1.4, 2.5, m.h(0), m.h(2.2), 0.06, '#5b4433', 1, PLAIN);
  for (const f of [n[0], n[2]]) for (let k = 0; k < 5; k++) m.blind('stone', f, 2 + k * 3.3, 0.8, m.h(1.5), m.h(3.7), PANE.one, '#c6beb0', 0.14); for (const s of [-0.7, 0, 0.7]) { const p: Point = [13.3 + Math.cos(s) * 3.25, 0, Math.sin(s) * 3.25], f = face([p[0] + Math.sin(s) * 0.5, p[2] - Math.cos(s) * 0.5], [p[0] - Math.sin(s) * 0.5, p[2] + Math.cos(s) * 0.5]); m.blind('stone', f, 0.5, 0.7, m.h(1.9), m.h(4.1), PANE.one, '#c6beb0', 0.12); }
  // The tower, a square a little narrower at the top, under a point of copper that flares out over the eaves.
  const T = box(-16.7, -3.35, -11.1, 3.35), t = m.shell(T, 14.6, coat); for (const [i, f] of t.entries()) { for (const x of [-0.65, 0.65]) m.blind('stone', f, f.len / 2 + x, 0.75, m.h(11.6), m.h(13.4), PANE.dark, '#c6beb0', 0.12); if (i !== 1) m.panel('stone', f, f.len / 2 - 0.3, f.len / 2 + 0.3, m.h(7.6), m.h(8.7), 0.05, '#2f2f30', 1, PLAIN); } m.block([-16.7, -3.35, -11.1, 3.35], m.h(-4), m.h(14.6));
  m.loft(box(-17.2, -3.85, -10.6, 3.85), m.h(14.5), box(-15.5, -1.7, -12.3, 1.7), m.h(17.4), CU, false); m.spire(box(-15.5, -1.7, -12.3, 1.7), m.h(17.4), m.h(24.4), CU); m.post(-13.9, 0, m.h(24), m.h(26.6), 0.05, '#3a3c3a', 5); m.slab('stone', face([-13.9, 0.5], [-13.9, -0.5]), 0, 1, m.h(25.6), m.h(25.7), -0.04, 0.04, '#3a3c3a');
  { const f = t[3]; m.blind('stone', f, f.len / 2, 1.7, m.h(0), m.h(3), PANE.oak, '#c6beb0', 0.22); } return m;
}

export function klemetsrud(site: Site): House {
  const m = new House(site), WALL = '#efeee8', ROOF = '#4d5256', CU = '#4f6257', coat = { wall: WALL, roof: ROOF, edge: '#d8d6cd', over: 0.4, foot: '#8f8d86' };
  const n = m.pitched([-10.5, -0.2, 9.4, 9.7], 5.4, 12, 'u', coat), c = m.pitched([9.2, 0, 12.8, 9.5], 3.6, 9.2, 'u', coat), a = m.pitched([2.2, -11.8, 11.1, 0.4], 2.7, 5.7, 'v', coat), b = m.pitched([2.2, 9.4, 9.3, 11.8], 2.6, 5.7, 'v', coat);
  for (const f of [n[0], n[2]]) for (let k = 0; k < 4; k++) { const x = f === n[0] ? 2 + k * 2.7 : 9.4 + k * 2.7; m.blind('stone', f, x, 1.1, m.h(1.4), m.h(4), PANE.one, '#cfcdc4', 0.1); } m.lights(a[0], 1, 8, 3, 1, 0.9, 2, PANE.nine, '#d5d2c8'); m.lights(a[3], 1, 11, 4, 1, 0.9, 2, PANE.nine, '#d5d2c8'); m.lights(a[1], 1, 11, 4, 1, 0.9, 2, PANE.nine, '#d5d2c8'); m.lights(b[2], 1, 6, 2, 1, 0.9, 2, PANE.nine, '#d5d2c8'); m.lights(c[1], 3, 6.5, 2, 0.8, 1.6, 3.4, PANE.one, '#cfcdc4');
  // The tower, of white boards, under a helmet, a lantern and a point.
  const U = -10.6, V = 4.7, T = box(U - 2.1, V - 2.1, U + 2.1, V + 2.1), t = m.shell(T, 14, coat); for (const f of t) { m.blind('stone', f, 2.1, 0.9, m.h(10.9), m.h(12.7), PANE.dark, '#d8d6cd', 0.12); m.slab('stone', f, -0.3, f.len + 0.3, m.h(13.7), m.h(14.1), 0, 0.32, '#d8d6cd'); } m.block([U - 2.1, V - 2.1, U + 2.1, V + 2.1], m.h(-3), m.h(14));
  const oct = (r: number): Plan => ngon(U, V, r, 8, Math.PI / 8); m.loft(oct(2.5), m.h(14), oct(2.45), m.h(14.9), CU); m.loft(oct(2.45), m.h(14.9), oct(1.7), m.h(16.6), CU); m.loft(oct(1.7), m.h(16.6), oct(1.05), m.h(17.2), CU); m.loft(oct(1.05), m.h(17.2), oct(1.0), m.h(18.7), CU); m.loft(oct(1.3), m.h(18.7), oct(0.45), m.h(19.8), CU); m.spire(oct(0.45), m.h(19.8), m.h(24), CU); m.post(U, V, m.h(23.8), m.h(25.2), 0.04, '#33352f', 5);
  { const f = t[3]; m.panel('stone', f, 1.2, 3, m.h(0), m.h(2.5), 0.06, '#6f7f7a', 1, PLAIN); m.slab('stone', f, 0.8, 3.4, m.h(2.6), m.h(2.85), 0, 0.5, '#d8d6cd'); m.shape('stone', f, [[0.8, m.h(2.85)], [3.4, m.h(2.85)], [2.1, m.h(3.6)]], 0.4, '#d8d6cd'); }
  return m;
}

export const hauketo = (site: Site): House => arched(site, { wall: '#dba07c', roof: '#7a4a3c', paint: '#3f9aa3', boards: '#c9d0d2' });

/** Plates of zinc on posts over the rock, with a corner of glass blocks under half a pyramid. */
export function bjorndal(site: Site): House {
  const m = new House(site, false), ZINC = '#8b9093', DARK = '#4a4e51', C = { wall: ZINC, edge: DARK, roof: '#6d7173' }, w = m.flatted(box(-7.4, -4.6, 7.4, 4.6), 3.5, C);
  for (const f of w) { m.panel('stone', f, 0, f.len, m.h(-3), m.h(0.1), 0.04, '#4b4640', 1, PLAIN); m.slab('stone', f, -0.6, f.len + 0.6, m.h(-0.15), m.h(0), 0, 1.2, '#8a8d8c'); for (let x = 1.2; x < f.len; x += 1.2) m.slab('stone', f, x - 0.02, x + 0.02, m.h(0.05), m.h(3.3), 0, 0.04, '#6f7477', 1, false); for (let x = 0; x < f.len; x += 1.5) m.slab('stone', f, x, x + 0.04, m.h(0), m.h(1), 1.12, 1.16, '#7b7f80', 1, false); m.slab('stone', f, -1.1, f.len + 1.1, m.h(0.98), m.h(1.04), 1.11, 1.17, '#7b7f80'); }
  for (const [f, x] of [[w[0], w[0].len - 3], [w[1], 0.1], [w[2], 0.2]] as const) { m.panel('stone', f, x, x + 2.9, m.h(0.1), m.h(3.2), 0.05, DARK, 1, PLAIN); for (let i = 0; i < 9; i++) for (let k = 0; k < 10; k++) m.panel('glass', f, x + 0.12 + i * 0.3, x + 0.36 + i * 0.3, m.h(0.2 + k * 0.295), m.h(0.44 + k * 0.295), 0.08, '#dfeae6', 1, PANE.sky); }
  { const f = w[0], x = f.len - 4; m.slab('stone', f, x - 0.05, x + 0.05, m.h(1.9), m.h(2.9), 0.02, 0.08, '#d9dcda'); m.slab('stone', f, x - 0.3, x + 0.3, m.h(2.45), m.h(2.55), 0.02, 0.08, '#d9dcda'); }
  // The point of glass: its tip stands right over the corner.
  { const A: Point = [7.3, m.h(7.6), -4.5], b: Point[] = [[4.2, m.h(3.55), -4.5], [7.3, m.h(3.55), -4.5], [7.3, m.h(3.55), -1.4], [4.2, m.h(3.55), -1.4]]; for (let i = 0; i < 4; i++) { const p = b[i], q = b[(i + 1) % 4]; m.quad('glass', p, q, A, A, '#e4eef0', PANE.sky, 0.95); m.tube([{ p, r: 0.09 }, { p: A, r: 0.07 }], ZINC, 4); m.tube([{ p, r: 0.09 }, { p: q, r: 0.09 }], ZINC, 4); } }
  for (const [u, v] of [[-3, 1], [-0.5, 1.4], [2, 2.4]]) { m.box('stone', [u - 0.6, v - 0.5, u + 0.6, v + 0.5], m.h(3.5), m.h(4.1), '#a6aaab'); } m.tube([{ p: [-3, m.h(4.1), 1], r: 0.25 }, { p: [-1.5, m.h(4.4), 1.3], r: 0.25 }, { p: [2, m.h(4.1), 2.4], r: 0.25 }], '#b2b6b6', 8); return m;
}
