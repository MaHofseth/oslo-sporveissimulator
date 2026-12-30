/** Økern Portal: a horseshoe of black offices under one long sloping roof with a running track on it, held up by leaning concrete columns, and the red hotel beside it. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

type Plan = [number, number][];
type High = [u: number, v: number, y: number];
const BLACK = '#23262a', GLASS = ['#6d655c', '#5f5a55', '#77706a', '#565656'], CONCRETE = '#c6c4bd', STRIP = ['#e4e5e4', '#c9cbcb', '#a2a5a6'], FLOOR = 3.9;

/** The height at (u, v) of the plane through three spots. */
const plane = ([a, b, c]: readonly High[], u: number, v: number): number => { const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), s = ((u - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (v - a[1])) / d, t = ((b[0] - a[0]) * (v - a[1]) - (u - a[0]) * (b[1] - a[1])) / d; return a[2] + (b[2] - a[2]) * s + (c[2] - a[2]) * t; };

export function portal(site: Site): House {
  const m = new House(site); m.deep = 9; const H = (y: number): number => m.h(y), SOFFIT = 3.4;
  /** A black front from (a) to (b), whose top slopes with the roof: a strip of windows at each floor, white plates in two rows between them, and columns before it down to the ground. */
  const front = (a: High, b: High, foot: number, o: { plates?: boolean; clear?: readonly [number, number][]; columns?: readonly (readonly [number, number])[]; ground?: readonly [number, number] } = {}): void => {
    const f = House.face([a[0], a[1]], [b[0], b[1]]), top = (x: number): number => a[2] + ((b[2] - a[2]) * x) / f.len, n = Math.max(1, Math.round(f.len / 4.4)), w = f.len / n;
    m.shape('stone', f, [[0, H(foot)], [f.len, H(foot)], [f.len, H(b[2])], [0, H(a[2])]], 0, BLACK);
    for (let y = Math.max(SOFFIT, foot), k = 0; y < Math.max(a[2], b[2]) - 1.5; y += FLOOR, k++) {
      for (let i = 0; i < n; i++) { const hi = Math.min(y + FLOOR - 0.35, Math.min(top(i * w), top((i + 1) * w)) - 0.9); if (hi > y + 1.6) m.panel('glass', f, i * w + 0.06, (i + 1) * w - 0.06, H(y + 0.95), H(hi), 0.03, GLASS[(i * 3 + k) % 4], 0.8 + 0.07 * ((i * 5 + k * 3) % 4), PANE.curtain); }
      if (!o.plates || k === 0) continue;
      for (let x = 0, j = 0; x < f.len - 0.5; j++) {
        const long = 1.3 + ((j * 7 + k * 11) % 5) * 0.55, end = Math.min(f.len, x + long), r = (j * 13 + k * 7) % 9;
        if (y + 1.2 < Math.min(top(x), top(end)) && !o.clear?.some(([p, q]) => end > p && x < q)) { m.panel('stone', f, x, end, H(y + 0.12), H(y + 0.62), 0.09, STRIP[r % 3]); if (r < 8) m.panel('stone', f, x + 0.3, Math.min(f.len, end + 0.4), r % 2 ? H(y + 0.62) : H(y - 0.38), r % 2 ? H(y + 1.1) : H(y + 0.12), 0.1, STRIP[(r + 1) % 3]); }
        x = end;
      }
    }
    m.shape('stone', f, [[0, H(a[2] - 0.5)], [f.len, H(b[2] - 0.5)], [f.len, H(b[2])], [0, H(a[2])]], 0.06, '#33373b');
    for (const [x, by] of o.columns ?? []) { const y0 = -8, p = m.at(f, x, H(top(x) - 0.4), 0.42), q = m.at(f, x + by, H(y0), 0.42); m.tube([{ p: q, r: 0.42 }, { p, r: 0.42 }], CONCRETE, 4); }
  };
  // The three outer corners, and the yard within: heights are the edge of the roof.
  const N0: High = [13.4, -66, 40], N1: High = [15.8, -67.9, 40], N2: High = [40.1, -38, 38.8], N3: High = [40.1, -38, 36], E: High = [72.6, 1.9, 35.2], S: High = [28.2, 67.9, 32.4], W0: High = [-72.3, 67.9, 25.6], W1: High = [-72.6, 35.5, 25.3], Y0: High = [-27.3, 38.2, 27.4], Y1: High = [16.7, 40.5, 31.4], Y2: High = [39.5, 6.9, 35], Y3: High = [31, -1.6, 37.4], Y4: High = [-12.7, -44.6, 39.8], T0: High = [38.7, -9.4, 37.6], T1: High = [9.6, -38, 39.4];
  const pillars = (len: number, from: number): [number, number][] => { const out: [number, number][] = []; for (let x = from, i = 0; x < len - 4; x += 7.9, i++) out.push([x, [3.2, 0, -3.4, 0, 2.8, -2.8][i % 6]]); return out; };
  front(N1, N2, SOFFIT, { plates: true, clear: [[21, 29]], columns: pillars(38, 1) }); front(N3, E, SOFFIT, { plates: true, clear: [[14, 19]], columns: pillars(51.5, 2.5) });
  front(E, S, SOFFIT, { plates: true, clear: [[29, 41]], columns: pillars(79.5, 5) }); front(S, W0, -9, { plates: true, clear: [[46, 52]], columns: pillars(100, 4) }); front(W0, W1, -4, { plates: true });
  front(W1, Y0, -9, { plates: true }); front(Y0, Y1, -9, { plates: true }); front(Y1, Y2, -9, { plates: true }); front(Y2, Y3, -9, { plates: true }); front(Y3, Y4, -9, { plates: true }); front(Y4, N0, -4, { plates: true }); front(N0, N1, -4);
  { const f = House.face([72.6, 1.9], [28.2, 67.9]); m.sign(f, 14, 29.6, 1.7, 'Økern Portal', '#f4f5f5', { middle: true, out: 0.5 }); }
  // The ground floor stands back behind the columns, all of glass, under a black ceiling.
  const low: Plan = [[13.4, -66], [69.5, 2], [25.2, 67.9]], out: Plan = [[15.8, -67.9], [72.6, 1.9], [28.2, 67.9]];
  for (let i = 0; i < 2; i++) {
    const f = House.face(low[i], low[i + 1]), n = Math.round(f.len / 4.2), w = f.len / n; m.panel('stone', f, 0, f.len, site.ground - 9, H(SOFFIT), 0, BLACK);
    for (let j = 0; j < n; j++) for (const [y0, y1] of [[-5, -1.2], [-0.8, 3.1]]) m.panel('glass', f, j * w + 0.1, (j + 1) * w - 0.1, H(y0), H(y1), 0.03, '#b9d3dc', 0.85 + 0.04 * ((j * 3) % 4), PANE.curtain);
    m.tilt([[out[i][0], out[i][1], SOFFIT], [low[i][0], low[i][1], SOFFIT], [low[i + 1][0], low[i + 1][1], SOFFIT], [out[i + 1][0], out[i + 1][1], SOFFIT]], '#303336');
  }
  // The roof: a terrace that climbs from the west, round the corner, and a storey more along the yard to the north.
  const A: High[] = [[-72.3, 67.9, 24.7], [-72.6, 35.5, 24.6], [16.7, 40.5, 30.4], [28.2, 67.9, 31.4]], B: High[] = [[28.2, 67.9, 31.4], [16.7, 40.5, 30.4], [39.5, 6.9, 33.8], [72.6, 1.9, 33.8]], C: High[] = [[72.6, 1.9, 33.8], [39.5, 6.9, 33.8], [31, -1.6, 33.8], [38.7, -9.4, 33.8], [9.6, -38, 33.8], [40.1, -38, 33.8]], ROOF = '#7d7f78', RED = '#b4452f', GREEN = '#6c7a48';
  for (const p of [A, B]) m.tilt(p, ROOF); m.tilt([C[0], C[1], C[2], C[3]], ROOF); m.tilt([C[0], C[3], C[4], C[5]], ROOF);
  m.tilt([Y3, Y4, [9.6, -38, 38.9], [38.7, -9.4, 36.8]].map(([u, v], i): High => [u, v, [36.8, 38.9, 38.9, 36.8][i]]), '#55585a'); m.tilt([[-12.7, -44.6, 38.9], [13.4, -66, 38.9], [15.8, -67.9, 38.9], [40.1, -38, 38.9], [9.6, -38, 38.9]], '#55585a');
  for (const [a, b] of [[N2, T1], [T1, T0], [T0, Y3]]) { const f = House.face([a[0], a[1]], [b[0], b[1]]); m.shape('stone', f, [[0, H(33.6)], [f.len, H(33.6)], [f.len, H(b[2])], [0, H(a[2])]], 0, '#8d9091'); m.lights(f, 1, f.len - 1, Math.round(f.len / 4), 2, 34.4, 36.4, PANE.dark, BLACK); }
  /** A strip on the roof, laid as its plane lies. */
  const strip = (p: readonly High[], at: Plan, css: string, up: number): void => m.tilt(at.map(([u, v]): High => [u, v, plane(p, u, v) + up]), css);
  const a1 = [A[0], A[2], A[3]], b1 = [B[0], B[2], B[3]];
  strip(a1, [[-60, 65.6], [-60, 61.4], [22.3, 61.4], [26.2, 65.6]], RED, 0.35); strip(b1, [[26.2, 65.6], [22.3, 61.4], [64, 4.8], [69.4, 3.4]], RED, 0.35); strip(C, [[69.4, 3.4], [64, 4.8], [34.5, -34], [39.8, -34]], RED, 0.35);
  strip(a1, [[-58, 60.4], [-57, 54], [-4, 54], [16, 60.4]], GREEN, 0.3); strip(b1, [[26, 53], [23.5, 48], [50, 13], [55.6, 13.4]], GREEN, 0.3); strip(C, [[59, 1.8], [52, 1.4], [31, -26], [36, -28.5]], GREEN, 0.3);
  for (const [p, y0, y1] of [[[[52, -9], [63, -3], [60, 1.6], [50, -3]], 33.6, 37.5], [[[-51, 47.5], [-38, 48], [-38, 52.5], [-51, 52]], 25, 30], [[[12.5, -46], [18, -46], [18, -39.5], [12.5, -39.5]], 38.6, 41.9]] as [Plan, number, number][]) m.flatted(p, y1, { wall: '#7f8385', roof: '#5b5f61', edge: '#3a3d40' }, y0);
  // What one can walk into: the arms, each as low as its roof.
  for (const [p, y0, y1] of [[[[-72.3, 67.9], [-72.6, 35.5], [-27.3, 38.2], [-27, 67.9]], -9, 25], [[[-27, 67.9], [-27.3, 38.2], [16.7, 40.5], [25.2, 67.9]], -9, 28], [[[25.2, 67.9], [16.7, 40.5], [39.5, 6.9], [69.5, 2]], -9, 31], [[[69.5, 2], [39.5, 6.9], [31, -1.6], [-12.7, -44.6], [13.4, -66]], -9, 34]] as [Plan, number, number][]) m.prism(p, H(y0), H(y1));
  // The shaft of the road tunnel, out by the street.
  m.flatted([[88.9, 34.6], [94, 34.6], [94, 39.6], [88.9, 39.6]], 17.3, { wall: '#c2bba8', roof: '#8d8a80', edge: '#a9a392', over: -0.1 }); m.lathe('stone', [91.45, 37.1], [[0, H(18.5)], [1.7, H(18.5)], [1.7, H(17.2)]], '#aab0b3', 14);
  return m;
}

/** The hotel: a red box with a tall narrow window for each room, pale gables towards the offices, on a low black base. */
export function redbox(site: Site): House {
  const m = new House(site); m.deep = 5; const RED = '#a5302f', PALE = '#aeaba0', c: Coat = { wall: RED, roof: '#55595a', edge: '#7c2626', over: 0.02 };
  const tall = m.flatted([[-22.9, -17.9], [-4, -17.9], [-4, -15], [10.9, -15], [10.9, 2.5], [17.4, 2.5], [17.4, 10.9], [4.5, 10.9], [4.5, -1], [-9.5, -1], [-9.5, 10.9], [-22.9, 10.9]], 37.9, c, 4), lower = m.flatted([[-4, -17.9], [17.4, -17.9], [17.4, 2.5], [10.9, 2.5], [10.9, -15], [-4, -15]], 33.3, c, 4);
  for (const [f, n, top] of [...tall.map((f, i) => [f, i, 37.9] as const), ...lower.map((f, i) => [f, i + 20, 33.3] as const)]) {
    if ([1, 2, 3, 4, 22, 23, 24, 25].includes(n)) continue;
    if (n === 6 || n === 10) { m.panel('stone', f, 0, f.len, m.h(4), m.h(top - 0.3), 0.04, PALE); continue; }
    for (let y = 5; y + 2.6 < top; y += 3.3) { m.lights(f, 0.4, f.len - 0.4, Math.max(1, Math.round((f.len - 0.8) / 2.5)), 1.05, y, y + 2.3, PANE.dark, '#6f2021'); m.panel('stone', f, 0, f.len, m.h(y - 0.62), m.h(y - 0.5), 0.02, '#7f2526'); }
  }
  const base = m.flatted([[-22.4, -20.8], [17, -20.8], [17, 17.8], [11.8, 17.8], [11.8, 20.8], [-21.8, 20.8]], 4.1, { wall: '#26292c', roof: '#6f726f', edge: '#1d2022', over: 0.1 });
  m.flatted([[17, -17.8], [22.9, -17.8], [22.9, 10.9], [17, 10.9]], 0.3, { wall: '#8c8a84', roof: '#9b9890', edge: '#b3b0a8' }); // the terrace on the side of the street
  for (const f of base) if (f.len > 4) m.lights(f, 0.6, f.len - 0.6, Math.round((f.len - 1.2) / 3.2), 2.8, 0.5, 3.3, PANE.curtain, BLACK);
  return m;
}
