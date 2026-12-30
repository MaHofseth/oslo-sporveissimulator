/** Halls round the inner town: Vallhall (2001), the new Jordal amfi (Hille Melbye, 2020), Norsk Teknisk Museum (1985) and Kunstnernes hus (Blakstad and Munthe-Kaas, 1930). */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { ngon } from '../../stortorvet/kit';
import { House, box } from '../kit';

/** One great arch of white metal, 122 m long: a pale wall under it at each end, on a row of gates with a band of blue and white over them. */
export function vallhall(site: Site): House {
  const m = new House(site), WHITE = '#dcdfdf', PALE = '#cfccba', BLUE = '#33609c', DARK = '#3b3f41', LOW = { wall: '#d5d8d9', edge: '#e4e6e6', roof: '#8d9192', over: 0.05 } as const, C = 7.9, H = 43.3, Y = 8, R = 62.9, L = 61.2, N = 26;
  const p = (i: number): [number, number] => { const s = Math.asin(H / R), a = -s + (2 * s * i) / N; return [C + R * Math.sin(a), Y - R * Math.cos(s) + R * Math.cos(a)]; };
  for (let i = 0; i < N; i++) { const [a, y] = p(i), [b, z] = p(i + 1); m.tilt([[a, -L - 0.6, y], [b, -L - 0.6, z], [b, L + 0.6, z], [a, L + 0.6, y]], i % 13 === 0 ? '#cdd1d1' : WHITE); }
  m.block([C - H, -L, C + H, L], m.h(-4), m.h(Y)); for (let i = 1; i < N - 1; i += 4) m.block([p(i)[0], -L, p(i + 4)[0] > C + H ? C + H : p(i + 4)[0], L], m.h(Y), m.h(Math.min(p(i)[1], p(Math.min(N, i + 4))[1])));
  const w = m.shell(box(C - H, -L, C + H, L), Y, { wall: '#c9cccc' });
  for (const f of [w[0], w[2]]) {
    const up: [number, number][] = Array.from({ length: N + 1 }, (_, i) => [H + p(N - i)[0] - C, m.h(p(N - i)[1] - 0.05)]); m.shape('stone', f, up, 0, PALE); const mid = up.filter(([, y]) => y > m.h(16.5)); m.shape('stone', f, [[mid[mid.length - 1][0] - 2, m.h(16.5)], [mid[0][0] + 2, m.h(16.5)], ...mid], 0.03, '#d9dad4');
    for (let i = 0; i < N; i++) { const a = p(i), b = p(i + 1); m.rake('stone', f, [H + a[0] - C, m.h(a[1] + 0.12)], [H + b[0] - C, m.h(b[1] + 0.12)], 0.7, -0.1, 0.65, '#50575a'); }
    for (let x = 2.4; x < f.len - 2; x += 2.4) { const u = x - H, top = Y - R * Math.cos(Math.asin(H / R)) + Math.sqrt(R * R - u * u) - 0.8; if (top > 8.3) m.panel('stone', f, x, x + 0.07, m.h(8), m.h(top), 0.045, '#b9b8a8', 1, PLAIN); }
    m.sign(f, H, 10.6, 3.2, 'VALLHALL ARENA', '#f4f5f3', { middle: true, bold: 0.72, out: 0.16 });
    m.panel('stone', f, 0, f.len, m.h(-1), m.h(4.6), 0.03, DARK, 1, PLAIN); const n = 14, s = f.len / n; for (let i = 0; i < n; i++) { for (let r = 0; r < 3; r++) for (const q of [0, 1]) m.panel('stone', f, (i + q / 2) * s + 0.04, (i + (q + 1) / 2) * s - 0.04, m.h(4.6 + r), m.h(5.55 + r), 0.12, (Math.floor(i / 2) + r + q) % 2 ? '#e7eaec' : BLUE, 1, PLAIN); m.slab('stone', f, i * s - 0.3, i * s + 0.3, m.h(-1), m.h(4.6), 0, 0.7, '#a5a49c'); m.panel('stone', f, i * s + 1, i * s + 4.6, m.h(0), m.h(3.4), 0.08, i % 3 === 1 ? '#8c989c' : '#2f4f78', 1, PLAIN); }
  }
  // Low buildings along both sides: offices with a round end to the west, stores to the east.
  const blue = (f: Face, y0: number, y1: number): void => m.panel('stone', f, 0, f.len, m.h(y0), m.h(y1), 0.04, BLUE, 1, PLAIN), glass = (f: Face, y0: number, y1: number): void => m.lights(f, 0.1, f.len - 0.1, Math.max(1, Math.round(f.len / 3)), Math.min(2.8, f.len - 0.3), y0, y1, PANE.ribbon);
  const west: Plan = [[-35.4, 53.3], [-47.3, 53.3], [-47.4, -31.7], [-51.8, -32.3], [-55.4, -34.8], [-57.8, -38.4], [-58.7, -42.9], [-57.9, -47], [-55.5, -50.5], [-51.7, -53], [-47.4, -53.7], [-35.4, -53.7]];
  m.flatted(west, 8.1, LOW).forEach((f, i) => { if (i === 11) return; blue(f, 3.4, 4.3); blue(f, 7, 7.7); glass(f, 1, 2.8); glass(f, 4.9, 6.5); });
  { const f = m.flatted(box(-45.6, -12.5, -34, 6.6), 12.4, { ...LOW, wall: '#c3c7c8' }); m.panel('stone', f[3], 1, f[3].len - 1, m.h(8.5), m.h(11.6), 0.04, '#39444a', 1, PLAIN); m.slab('stone', f[3], 6, 13, m.h(3.2), m.h(3.5), 0, 2.6, WHITE); m.lights(f[3], 6.4, 12.6, 4, 1.3, 0.1, 3, PANE.curtain, DARK); }
  for (const [a, b, u] of [[-60.5, 60.5, 53.4], [-36.5, 36.4, 57.9], [-24.2, 24.2, 58.7]]) m.flatted(box(51.1, a, u, b), 8, LOW).forEach((f, i) => { if (i === 1) { blue(f, 5.4, 7.2); if (u > 58) for (let x = 5; x < f.len - 4; x += 8) m.panel('stone', f, x, x + 3.6, m.h(0), m.h(3.6), 0.05, '#7c8689', 1, PLAIN); } });
  return m;
}

/** Heights of the roof of Jordal amfi over its ground, by laser: along the outline, and again nearer and nearer the middle. */
const OVAL: Plan = [[52.9, 3.9], [52.2, 10.7], [50.7, 17.2], [47.7, 23.2], [43.5, 29], [38.8, 33.5], [32.5, 36.8], [25.2, 38.1], [17.8, 38.4], [0, 38.6], [-17.8, 38.4], [-26.4, 37.8], [-32.9, 35.9], [-39.9, 31.7], [-45.1, 26.6], [-48.9, 20.3], [-51.7, 13.3], [-52.8, 6], [-52.9, -0.1], [-52.5, -7.4], [-50.1, -15.7], [-45.6, -22.8], [-39.5, -28.4], [-31.9, -32], [-25.1, -34.4], [-18.5, -35.9], [-6.5, -37.3], [19.8, -38.4], [28.7, -37.3], [34.8, -35.2], [41.2, -31], [46.6, -24.7], [50.2, -17.6], [52, -10], [52.5, -3.3]];
const RINGS: readonly (readonly [number, readonly number[]])[] = [
  [1, [10.8, 11, 11.2, 11.2, 11, 10, 9.4, 9.3, 9, 8.6, 8, 8.1, 7.6, 6.7, 5.8, 5.6, 5.8, 5.4, 4.8, 4.3, 3.7, 3.2, 3, 3.2, 3.7, 4.1, 4.2, 4.4, 4.9, 6, 7, 7.2, 8, 9.3, 10.3]],
  [0.93, [11.8, 12, 12.3, 12.2, 12.2, 11.2, 10.7, 10.4, 10.1, 9.8, 9.2, 9.3, 8.9, 8, 7.2, 6.9, 7, 6.4, 5.8, 5.2, 4.7, 4.4, 4.2, 4.4, 4.9, 5.2, 5.3, 5.2, 5.9, 7.2, 8.3, 8.4, 9.1, 10.4, 11.3]],
  [0.8, [11.3, 11.4, 11.6, 11.6, 11.7, 11.6, 11.5, 11.5, 11.1, 10.8, 10.2, 10.1, 9.8, 9.2, 8.8, 8.6, 8.3, 8.2, 8, 7.9, 7.8, 7.8, 7.9, 7.8, 7.4, 7.1, 7.1, 7.3, 7.9, 8.8, 9.9, 10.7, 10.8, 11, 11.1]],
  [0.6, [10.9, 11, 11.1, 11.1, 11.2, 11.1, 11, 10.9, 10.7, 10.3, 9.8, 9.6, 9.4, 9.2, 9, 8.8, 8.6, 8.5, 8.3, 8.3, 8.1, 8.1, 8.3, 8.4, 8.5, 8.6, 8.9, 9.5, 9.7, 9.9, 10.1, 10.3, 10.5, 10.6, 10.7]],
  [0, Array.from({ length: 35 }, () => 9.6)],
];
/** The new Jordal amfi: an oval of black glass on a foot of pale wood, under a roof of grey metal that rises and falls round the edge, with sedum on top. */
export function jordal(site: Site): House {
  const m = new House(site), n = OVAL.length, at = (k: number, s: number): Plan => OVAL.map(([u, v]) => [u * k * s, v * k * s]); m.deep = 11;
  RINGS.slice(0, -1).forEach(([k, a], r) => { const [l, b] = RINGS[r + 1], p = at(k, 1), q = at(l, 1); for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.tilt(l ? [[...p[i], a[i]], [...p[j], a[j]], [...q[j], b[j]], [...q[i], b[i]]] : [[...p[i], a[i]], [...p[j], a[j]], [0, 0, b[0]]], r < 2 ? (i % 2 ? '#8b9398' : '#868e93') : '#7d8361', r < 2 ? 3 : 0); } });
  // Solar cells on the south side of the middle.
  for (let i = 0; i < 6; i++) for (const v of [4, 12]) { const u = -24 + i * 8, y = 9.6 + u * 0.026 + v * 0.03 + 0.35; m.tilt([[u, v, y], [u + 6.6, v, y + 0.17], [u + 6.6, v + 5.6, y + 0.4], [u, v + 5.6, y + 0.23]], '#2b3440'); }
  const E = RINGS[0][1], wall = at(0.965, 1), w = m.sided(wall, E.map((y) => y - 0.25), { wall: '#23292d' }), rim = at(1, 1);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, f = w[i], g = House.face(rim[i], rim[j]); m.shape('stone', g, [[0, m.h(E[i] - 0.75)], [g.len, m.h(E[j] - 0.75)], [g.len, m.h(E[j])], [0, m.h(E[i])]], 0, '#9aa2a6');
    m.tilt([[...rim[j], E[j] - 0.75], [...rim[i], E[i] - 0.75], [...wall[i], E[i] - 0.6], [...wall[j], E[j] - 0.6]], '#b98f62');
    const low = Math.min(E[i], E[j]) - 0.9, foot = i > 11 && i < 28 ? (i > 16 && i < 26 ? -2.4 : -0.6) : i > 5 && i < 12 ? 4 : 0, k = Math.max(1, Math.round(f.len / 1.7)); m.panel('stone', f, 0, f.len, m.site.ground - m.deep, m.h(foot), 0.06, '#c9a988', 1, PLAIN); m.slab('stone', f, 0, f.len, m.h(foot), m.h(foot + 0.2), 0, 0.3, '#b4afa7');
    for (let s = 0; s < k; s++) { const x = (f.len * s) / k; m.panel('stone', f, x, x + 0.09, m.h(foot), m.h(low), 0.05, '#4c555b', 1, PLAIN); if (low - foot > 3.4) m.panel('glass', f, x + 0.14, x + f.len / k - 0.06, m.h(foot + 0.4), m.h(Math.min(low, foot + 3.4)), 0.03, '#ffffff', 0.55 + 0.1 * ((i + s) % 3), PANE.sky); }
  }
  return m;
}

/** Norsk Teknisk Museum: walls of red brick, grey steel over them, and a great hall whose roof hangs under beams that stand out above it. */
export function teknisk(site: Site): House {
  const m = new House(site), RED = '#c4705a', C = { wall: RED, layer: 'brick', edge: '#5f676b', roof: '#6d7172', over: 0.05 } as const, GREY = { wall: '#8d959a', edge: '#6c757a', roof: '#74797b', over: 0.7 } as const, FRAME = '#454c50', CON = '#aaa69e'; m.deep = 6;
  const a = m.flatted([[-61.7, -33.6], [-23.3, -33.7], [-23.2, -14.2], [-13.9, -14.2], [-13.9, 28.8], [-43.7, 28.9], [-43.8, 19.7], [-52.5, 11.1], [-67.7, 11], [-67.7, -1.7], [-61.7, -1.7]], 7.4, C);
  { const f = a[10]; for (const x of [2.4, 7.8, 13.2]) { m.panel('stone', f, f.len - x - 3.6, f.len - x, m.h(-0.2), m.h(6), 0.03, '#33383a', 1, PLAIN); m.panel('glass', f, f.len - x - 3.2, f.len - x - 0.4, m.h(0.1), m.h(2.7), 0.06, '#ffffff', 0.9, PANE.curtain); m.panel('stone', f, f.len - x - 3.2, f.len - x - 0.4, m.h(2.9), m.h(5.6), 0.06, '#7b878c', 1, PLAIN); } }
  { const f = a[0]; m.sign(f, 3.2, 5.7, 0.85, 'NORSK TEKNISK MUSEUM', '#26282a', { bold: 0.5 }); m.lights(f, 1, 25, 9, 2.3, 0.6, 2.4, PANE.wide, FRAME); for (const x of [23, 25, 27]) m.shape('stone', f, Array.from({ length: 12 }, (_, i): [number, number] => [x + 0.55 * Math.cos((i / 6) * Math.PI), m.h(5.2) + 0.55 * Math.sin((i / 6) * Math.PI)]), 0.05, '#2a3034'); }
  for (const i of [4, 5, 6]) m.lights(a[i], 1, a[i].len - 1, Math.max(2, Math.round(a[i].len / 3.4)), 2.2, 1.2, 2.9, PANE.wide, FRAME); for (const f of [a[7], a[8]]) { m.panel('stone', f, 0, f.len, m.h(-0.5), m.h(7.1), 0.03, '#b9c0c3', 1, PLAIN); for (let x = 0.4; x < f.len; x += 0.8) m.slab('stone', f, x, x + 0.12, m.h(0.4), m.h(7), 0, 0.2, '#e6eaeb', 1, false); }
  // Grey steel with a strip of glass round it, set back over the brick.
  { const w = m.flatted([[-53, -32.6], [-24, -32.6], [-24, -14.2], [-13.9, -14.2], [-13.9, 21], [-25, 21], [-28, 7], [-39, -2.5], [-42, -7.4], [-53, -7.4]], 10.9, GREY, 7.3); for (const f of w) { m.panel('stone', f, 0, f.len, m.h(7.5), m.h(9.1), 0.04, '#2c3438', 1, PLAIN); for (let x = 0; x < f.len; x += 3) m.slab('stone', f, x, x + 0.25, m.h(7.4), m.h(9.2), 0, 0.2, CON); } m.flatted(box(-44, -22, -23.2, -15), 13.9, { ...GREY, over: 0.1 }, 10.8); m.flatted([[-23.3, -23], [-20.2, -23], [-19, -21.9], [-19, -17.9], [-23.3, -17.8]], 13.9, { ...C }); }
  // The great hall: high along the middle, with a beam of steel over the roof every 12 m.
  { const [u0, u1, v0, k, v1] = [-13.9, 64.6, -14.1, 7, 22.1], [y0, yk, y1] = [11.4, 13.9, 11.4], w = m.shell(box(u0, v0, u1, v1), y0, C); m.block([u0, v0, u1, v1], m.h(-5), m.h(y0));
    for (const f of [w[1], w[3]]) { const x = f === w[1] ? k - v0 : v1 - k; m.shape('brick', f, [[0, m.h(y0)], [f.len, m.h(y0)], [x, m.h(yk)]], 0, RED); m.lights(f, 3, f.len - 3, 6, 3.2, 1.4, 3.6, PANE.wide, FRAME); m.panel('stone', f, 0.4, f.len - 0.4, m.h(8.8), m.h(10.8), 0.04, '#8d959a', 1, PLAIN); }
    m.tilt([[u0 - 0.3, v0 - 0.3, y0], [u1 + 0.3, v0 - 0.3, y0], [u1 + 0.3, k, yk], [u0 - 0.3, k, yk]], '#7f8587', 26); m.tilt([[u1 + 0.3, v1 + 0.3, y1], [u0 - 0.3, v1 + 0.3, y1], [u0 - 0.3, k, yk], [u1 + 0.3, k, yk]], '#777d7f', 26);
    for (let u = -12; u < 62; u += 12) { const f = House.face([u, v0], [u, v1]); for (const [a, b, p, q] of [[0, k - v0, y0 + 1.6, yk + 1.9], [k - v0, f.len, yk + 1.9, y1 + 1.6]]) m.rake('stone', f, [a, m.h(p)], [b, m.h(q)], 0.5, -0.25, 0.25, '#b9bfc1'); for (let x = 0; x <= f.len; x += 4.5) { const t = x < k - v0 ? x / (k - v0) : 1 - (x - k + v0) / (v1 - k); m.slab('stone', f, x, x + 0.2, m.h(y0 + (yk - y0) * t - 0.1), m.h(y0 + 1.4 + (yk + 0.3 - y0) * t), -0.1, 0.1, '#b9bfc1'); } }
    const g = w[2]; m.panel('stone', g, 0, g.len, m.h(4), m.h(8.2), 0.03, '#56646c', 1, PLAIN); for (let i = 0; i < 26; i++) m.panel('glass', g, 0.3 + i * 3, 2.9 + i * 3, m.h(4.2), m.h(8), 0.05, '#ffffff', 0.85, PANE.curtain); const h = w[0]; m.lights(h, 52, 76, 7, 2.2, 5, 7, PANE.wide, FRAME); }
  { const w = m.flatted([[-18.8, 22], [64.5, 22], [64.5, 28.4], [63.1, 28.4], [62.9, 34.7], [37, 34.7], [36.6, 28.8], [-18.8, 28.8]], 4, { ...C, roof: '#7a7f78' }); for (const f of [w[5 - 1], w[6]]) m.lights(f, 1, f.len - 1, Math.round(f.len / 3.2), 2.4, 0.7, 2.8, PANE.wide, FRAME); const t = m.flatted(ngon(65.1, 25.2, 2.7, 10), 4.6, C); for (const f of t) m.lights(f, 0.2, f.len - 0.2, 1, 1.1, 0.8, 3, PANE.slit, FRAME); }
  { const w = m.flatted(box(-0.9, -34.6, 50.7, -22.3), 12.4, C); m.flatted(box(0.9, -22.5, 49, -14), 11.3, { ...C, wall: RED }); m.flatted(box(4, -17.6, 48, -14), 13.8, { ...GREY, over: 0.1 }, 11.2); for (const f of [w[0], w[1], w[3]]) { m.lights(f, 1.5, f.len - 1.5, Math.round(f.len / 4.2), 2.6, 5, 6.7, PANE.wide, FRAME); m.lights(f, 1.5, f.len - 1.5, Math.round(f.len / 4.2), 2.6, 8.6, 10.3, PANE.wide, FRAME); } }
  // The way in through a tower of steel tubes.
  { const [u0, v0, u1, v1] = [-67, -6.6, -61.9, -2.5]; for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) m.box('stone', [u - 0.12, v - 0.12, u + 0.12, v + 0.12], m.h(-1), m.h(11.4), '#c9d0d3'); for (const f of [House.face([u0, v0], [u1, v0]), House.face([u1, v0], [u1, v1]), House.face([u1, v1], [u0, v1]), House.face([u0, v1], [u0, v0])]) for (const y of [3.9, 7.8, 11.2]) m.slab('stone', f, 0, f.len, m.h(y), m.h(y + 0.2), -0.1, 0.1, '#c9d0d3', 1, false); m.box('stone', [u0 - 0.4, v0 - 0.3, u1, v1 + 0.3], m.h(3.5), m.h(3.9), '#dfe5e6'); const f = House.face([u0, v1], [u0, v0]); m.panel('stone', f, 0.1, f.len - 0.1, m.h(4.3), m.h(7.6), 0.05, '#dbe3e6', 1, PLAIN); m.sign(f, f.len / 2, 5, 0.85, 'TEKNISK', '#c22f45', { middle: true, bold: 0.8 }); m.lights(House.face([-61.9, v1], [-61.9, v0]), 0.2, 3.9, 3, 1.1, 0.1, 3.1, PANE.curtain, FRAME); }
  return m;
}

/** Kunstnernes hus: a closed block of brown brick on a ground floor of white posts and glass, with a roof out over the terrace. */
export function artists(site: Site): House {
  const m = new House(site), RED = '#b9745f', WHITE = '#e9e7df', DARK = '#2c2e2e', GREEN = '#8db1a4', B = { wall: RED, layer: 'brick', edge: '#7c4b3e', roof: '#6d716f', over: -0.02 } as const, F = 5.5; m.deep = 3;
  const g = m.shell(box(-21.6, -12, 11, 11), F, { wall: WHITE }), w = m.flatted(box(-21.8, -12.2, 11, 11.2), 15.4, B, F), r = m.flatted([[11, -10.3], [20.2, -10.3], [20.2, 9.1], [11, 9.1]], 14.4, { wall: '#d9d3c5', edge: '#b9b2a3', roof: '#75736e' }); m.block([-21.6, -12, 11, 11], m.h(-3), m.h(F)); m.flatted(box(11, 9, 15.7, 12.2), 8, { wall: '#d9d3c5' }); m.flatted(box(20.1, -2.7, 21.8, 1.5), 12, { wall: '#d9d3c5' });
  // One brick in every few stands out from the wall and throws a small shadow.
  for (const f of [w[0], w[2], w[3]]) { for (let y = F + 0.7; y < 15; y += 0.9) for (let x = 0.7 + (Math.round(y / 0.9) % 2) * 0.65; x < f.len - 0.3; x += 1.3) if (f !== w[3] || y > 11.6 || Math.abs(x - f.len / 2) > 2.5) m.panel('stone', f, x, x + 0.2, m.h(y), m.h(y + 0.09), 0.03, '#5d362c', 1, PLAIN); }
  // The front: a tall window with a balcony, the name, posts and glass, and the roof over the terrace.
  { const f = w[3], x = f.len / 2, e = g[3], s = e.len / 2; for (const [p, q, y, z] of [[x - 2.2, x - 1.7, F, 11.2], [x + 1.7, x + 2.2, F, 11.2], [x - 2.2, x + 2.2, 10.75, 11.2]]) m.slab('stone', f, p, q, m.h(y), m.h(z), 0, 0.25, '#efe9da'); m.panel('stone', f, x - 1.7, x + 1.7, m.h(F), m.h(10.8), 0.04, DARK, 1, PLAIN); for (const [p, q] of [[-1.6, -0.6], [-0.5, 0.5], [0.6, 1.6]]) m.panel('glass', f, x + p, x + q, m.h(6.2), m.h(10.6), 0.07, '#ffffff', 0.9, PANE.strip);
    m.slab('stone', f, x - 2.4, x + 2.4, m.h(6), m.h(6.14), 0, 0.9, DARK); for (let d = -2.4; d <= 2.4; d += 0.3) m.slab('stone', f, x + d - 0.02, x + d + 0.02, m.h(6.1), m.h(7), 0.84, 0.88, DARK, 1, false); m.slab('stone', f, x - 2.4, x + 2.4, m.h(7), m.h(7.06), 0.82, 0.9, DARK, 1, false); m.sign(f, x, 5.35, 0.42, 'KUNSTNERNES HUS', '#c9c6bb', { middle: true, out: 0.95, bold: 0.6 });
    m.panel('stone', e, 0.3, e.len - 0.3, m.h(4.1), m.h(5.1), 0.03, DARK, 1, PLAIN); for (let i = 0; i <= 8; i++) m.slab('stone', e, Math.max(0, (e.len * i) / 8 - 0.3), Math.min(e.len, (e.len * i) / 8 + 0.3), m.h(-1), m.h(F), 0, 0.12, WHITE); m.slab('stone', e, -1, e.len + 1, m.h(3.5), m.h(3.75), 0, 3.6, '#dedcd2'); m.slab('stone', e, -1, e.len + 1, m.h(3.75), m.h(3.85), 0, 3.7, GREEN);
    for (let i = 0; i < 8; i++) { const c = ((i + 0.5) * e.len) / 8; if (Math.abs(c - s) > 2.9) { m.lights(e, c - 1.05, c + 1.05, 1, 2.1, 0.9, 3.3, PANE.front, DARK); } else m.panel('stone', e, c - 1.1, c + 1.1, m.h(0.9), m.h(3.3), 0.04, DARK, 1, PLAIN); } m.panel('glass', e, s - 0.9, s + 0.9, m.h(1), m.h(3.2), 0.07, '#ffffff', 0.9, PANE.nine);
    for (const [p, q] of [[-0.8, s - 3], [s + 3, e.len + 0.8]]) { m.slab('stone', e, p, q, m.h(-1.2), m.h(0.9), 0, 5, WHITE); for (const h of [1.3, 1.7]) m.slab('stone', e, p, q, m.h(h), m.h(h + 0.05), 4.8, 4.85, DARK, 1, false); } for (let i = 0; i < 6; i++) m.slab('stone', e, s - 3, s + 3, m.h(-1), m.h(0.9 - i * 0.16), 0, 3.2 + i * 0.36, '#aaa198'); }
  for (const f of [g[0], g[2]]) { m.panel('stone', f, 0.5, f.len - 0.5, m.h(4.1), m.h(5.1), 0.03, DARK, 1, PLAIN); for (let i = 0; i <= 11; i++) m.slab('stone', f, Math.max(0, (f.len * i) / 11 - 0.2), Math.min(f.len, (f.len * i) / 11 + 0.2), m.h(-1), m.h(F), 0, 0.1, WHITE); m.lights(f, 1, f.len - 1, 10, 1.7, 1.2, 3.2, PANE.wide, DARK); }
  for (const f of [r[0], r[1], r[2]]) for (const y of [1.2, 4.4, 7.6, 10.8]) m.lights(f, 0.8, f.len - 0.8, Math.max(2, Math.round(f.len / 2.6)), 1.3, y, y + 1.6, PANE.room, '#8b8577');
  // Lanterns of green copper and glass that light the halls from above.
  for (const [v0, v1, y] of [[-8.9, -4.8, 18.1], [4.8, 8.9, 18.1], [-3, -1, 16.9]]) { m.loft(box(-19.6, v0, 8.6, v1), m.h(15.2), box(-18.6, v0 + 0.7, 7.6, v1 - 0.7), m.h(y), GREEN, false); m.cap(box(-18.6, v0 + 0.7, 7.6, v1 - 0.7), m.h(y), '#a9c4ba'); for (const f of [House.face([-19.6, v0 + 0.1], [8.6, v0 + 0.1]), House.face([8.6, v1 - 0.1], [-19.6, v1 - 0.1])]) for (let x = 1; x < f.len - 1; x += 1.6) m.slab('stone', f, x, x + 0.1, m.h(15.3), m.h(y - 0.3), -0.55, -0.1, '#5f7f74', 1, false); }
  for (const v of [-13.4, 12.4]) m.post(-27.4, v, m.h(-1), m.h(14), 0.09, '#6b7f76', 6);
  return m;
}
