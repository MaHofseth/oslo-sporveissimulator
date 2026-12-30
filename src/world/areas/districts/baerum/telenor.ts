/** The telephone company's offices at Fornebu: two long bent houses on either side of a raised square, each with wings behind it: a long block, a hall of glass, a lower block and a square one. A pavilion stands on the square, and a bridge of glass crosses it. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PLAIN } from '../../../jernbanetorget/kit';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

type Pt = [number, number];
const DARK = '#2b3235', METAL = '#8f9698', FRAME = '#4a5154', ROOF = '#9b9b95', PALE = '#cbc6bc', PIPE = '#d3d7d8';
const PALEC: Coat = { wall: PALE, roof: ROOF, edge: FRAME }, GREY: Coat = { wall: METAL, roof: '#8b8d8a', edge: FRAME }, GLAZED: Coat = { wall: FRAME, roof: ROOF, edge: FRAME };
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** An outline the right way round, without a corner twice. */
const round = (all: Pt[]): Pt[] => { const p = all.filter((q, i) => q !== all[(i + 1) % all.length]); return p.reduce((s, [u, v], i) => { const [a, b] = p[(i + 1) % p.length]; return s + u * b - a * v; }, 0) > 0 ? p : [...p].reverse(); };
/** `n` + 1 spots evenly along a line of corners. */
function along(p: readonly Pt[], n: number): Pt[] {
  const l = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])), all = l.reduce((a, b) => a + b, 0);
  return Array.from({ length: n + 1 }, (_, k) => { let d = (k / n) * all, i = 0; while (i < l.length - 1 && d > l[i]) d -= l[i++]; return mix(p[i], p[i + 1], Math.min(1, d / l[i])); });
}

class Campus extends House {
  /** Rows of windows, one for each floor of 3.8 m, round the walls that are long enough. `glass`: panes from floor to floor. */
  floors(w: Face[], y0: number, y1: number, skip: readonly number[] = [], glass = false): void {
    const n = Math.max(1, Math.round((y1 - y0) / 3.8)), t = (y1 - y0) / n;
    w.forEach((f, i) => { if (f.len < 4 || skip.includes(i)) return; const c = Math.max(1, Math.round((f.len - 1) / 3)), x = (f.len - 1) / c; for (let k = 0; k < n; k++) for (let j = 0; j < c; j++) this.panel('glass', f, 0.5 + j * x + 0.05, 0.5 + (j + 1) * x - 0.05, this.h(y0 + k * t + (glass ? 0.12 : 0.95)), this.h(y0 + k * t + (glass ? 3.3 : 2.75)), 0.04, glass ? ['#e4efec', '#cfe0dd', '#f4fafa'][(j * 2 + k * 3) % 3] : '#ffffff', 0.8 + 0.05 * ((j * 3 + k * 5) % 4), glass ? PANE.one : PANE.dark); });
  }
  /** A block with windows all round; `skip`: the walls that stand against something. */
  office(p: Pt[], y: number, c: Coat, skip: readonly Pt[] = [], from?: number, low = 0): void {
    const q = round(p), w = this.flatted(q, y, c, from), hid = q.flatMap((a, i) => (skip.includes(a) && skip.includes(q[(i + 1) % q.length]) ? [i] : [])); this.floors(w, from ?? low, y - 0.4, hid, c === GLAZED);
  }
  /** A front of glass towards the square, from a dark ground floor up to an eave that stands out. */
  front(line: readonly Pt[], y0: number, y1: number): void {
    for (let i = 0; i + 1 < line.length; i++) {
      const f = House.face(line[i], line[i + 1]), n = Math.max(1, Math.round(f.len / 3)), x = f.len / n, t = (y1 - y0 - 5) / 4;
      this.panel('stone', f, 0, f.len, this.h(y0), this.h(y0 + 4.2), 0.03, '#1d2325', 1, PLAIN);
      for (let j = 0; j < n; j++) {
        this.panel('glass', f, j * x + 0.35, (j + 1) * x - 0.05, this.h(y0 + 0.2), this.h(y0 + 3.6), 0.06, '#ffffff', 0.7, PANE.dark); if (j % 2 === 0) this.slab('stone', f, j * x - 0.2, j * x + 0.2, this.h(y0), this.h(y0 + 4.2), 0, 0.5, METAL, 1, false);
        for (let k = 0; k < 4; k++) this.panel('glass', f, j * x + 0.04, (j + 1) * x - 0.04, this.h(y0 + 4.3 + k * t), this.h(y0 + 4.2 + (k + 1) * t), 0.07, ['#e4efec', '#cfe0dd', '#f4fafa'][(j * 2 + k * 3) % 3], 0.86, PANE.one);
      }
      for (let k = 0; k <= 4; k++) this.slab('stone', f, 0, f.len, this.h(y0 + 4.1 + k * t), this.h(y0 + 4.32 + k * t), 0, k % 2 ? 0.55 : 0.2, FRAME, 1, false);
      this.slab('stone', f, -0.3, f.len + 0.3, this.h(y1 - 0.5), this.h(y1 + 0.05), -0.3, i ? 1.5 : 0.3, '#565b5c');
    }
  }
  /**
   * The wings behind one stretch of a house. The corners come in the order of the outline: a at the house, b, c and d the tip of the long block, e, f its inner corner, then (not everywhere) the tip of the hall and the square block, and p to x round the lower block, back to the house.
   */
  wing(o: { a: Pt; b: Pt; c: Pt; d: Pt; e: Pt; f: Pt; tip: Pt; square?: [i: Pt, j: Pt, k: Pt, l: Pt, m: Pt, n: Pt, o: Pt]; low: [p: Pt, q: Pt, r: Pt, s: Pt, t: Pt, w: Pt, x: Pt] }, hut: number): void {
    const { a, b, c, d, e, f, tip, low: [p, q, r, s, t, w, x] } = o;
    // Where the long block's inner side, which runs as its outer one does, meets the house.
    const du = a[0] - b[0], dv = a[1] - b[1], gu = x[0] - a[0], gv = x[1] - a[1], g = ((a[0] - f[0]) * gv - (a[1] - f[1]) * gu) / (du * gv - dv * gu), B: Pt = [f[0] + du * g, f[1] + dv * g];
    const D = mix(B, x, 0.7), E = o.square ? mix(p, f, 0.28) : p;
    this.office([a, b, c, d, e, f, B], 22.5, PALEC, [a, B, f]); const A1 = mix(a, B, 0.42), F1 = mix(f, e, 0.65), A2: Pt = [A1[0] + F1[0] - B[0], A1[1] + F1[1] - B[1]]; this.office([A1, A2, mix(A2, F1, 0.96), mix(A1, B, 0.96)], 27, GREY, [], 22.3);
    this.office([D, E, p, q, r, s, t, w, x], 19.3, PALEC, [D, E, x]);
    const r1 = mix(r, q, 0.12), r2 = mix(r, q, 0.85), h1 = mix(D, E, 0.15), h2 = mix(D, E, 0.82); this.office([h1, h2, mix(h2, r2, 0.6), mix(h1, r1, 0.6)], hut, GREY, [h1, h2], 19.1);
    // The hall between them: walls of glass at its end, a roof of glass that falls away from the house, and white trusses over it.
    const R = 24, L = 20, hall = round([B, f, tip, E, D]), end = round([f, tip, E, mix(E, D, 0.1), mix(f, B, 0.1)]);
    for (const [i, u] of end.entries()) { const v = end[(i + 1) % end.length]; if (![u, v].includes(tip)) continue; const w0 = House.face(u, v), n = Math.max(2, Math.round(w0.len / 1.8)), z = w0.len / n; this.panel('stone', w0, 0, w0.len, this.h(-3), this.h(L), 0, FRAME); for (let j = 0; j < n; j++) for (let k = 0; k < 5; k++) this.panel('glass', w0, j * z + 0.05, (j + 1) * z - 0.05, this.h(0.2 + k * 3.9), this.h(3.95 + k * 3.9), 0.04, '#ffffff', 0.86 + 0.04 * ((j + k) % 3), PANE.one); }
    this.prism(hall, this.h(-3), this.h(L)); this.tilt(round([f, tip, E]).map(([u, v]): [number, number, number] => [u, v, L]), '#a9bcc0');
    const at = (s0: number, t0: number): [number, number, number] => { const q0 = mix(mix(B, f, t0), mix(D, E, t0), s0); return [q0[0], q0[1], R + (L - R) * t0]; }, N = 9;
    const turn = round([B, D, E, f])[1] === D || (round([B, D, E, f])[0] === B && round([B, D, E, f])[1] === D);
    for (let i = 0; i < N; i++) { const [t0, t1] = [i / N, (i + 0.86) / N], q0 = [at(0, t0), at(1, t0), at(1, t1), at(0, t1)]; this.tilt(turn ? q0 : [...q0].reverse(), i % 2 ? '#a3b8bd' : '#b4c6ca', 5); const up = (z: [number, number, number], y: number): { p: [number, number, number]; r: number } => ({ p: [z[0], this.h(z[2] + y), z[1]], r: 0.16 }); this.tube([up(at(0, t1 + 0.02), 0.1), up(at(0.5, t1 + 0.02), 1.5), up(at(1, t1 + 0.02), 0.1)], PIPE, 4); this.tube([up(at(0, t1 + 0.02), 0.05), up(at(1, t1 + 0.02), 0.05)], PIPE, 4); }
    this.tilt((turn ? [at(0, 0), at(1, 0), at(1, 1), at(0, 1)] : [at(0, 1), at(1, 1), at(1, 0), at(0, 0)]).map(([u, v, y]): [number, number, number] => [u, v, y - 0.25]), FRAME);
    if (!o.square) return;
    const [i, j, k, l, m, n, z] = o.square; this.office([tip, z, p, E], 10, GLAZED, [p, E]); this.office([tip, i, j, k, l, m, n, z], 14.7, PALEC, [tip, z]);
    const sq = (u: number, v: number): Pt => mix(mix(i, l, u), mix(j, k, u), v); this.office([sq(0.05, 0), sq(0.6, 0), sq(0.6, 0.52), sq(0.05, 0.52)], 19, GREY, [], 14.5);
  }
}

/** The house north of the square, with four stretches of wings. */
export function telenorNorth(site: Site): House {
  const m = new Campus(site); m.deep = 4;
  const south: Pt[] = [[-115.1, -96.4], [-93.5, -79.2], [-71.2, -73.5], [-52.3, -61.7], [-35.5, -52.5], [-20.1, -44.3], [-1.8, -35.8], [14.7, -29.2], [35, -21.6], [44.1, -19.9], [70.7, -19.7], [97, -20.6], [112.1, -22.5]];
  const north: Pt[] = [[118, -12], [153.4, -11.8], [153.4, -3.8], [118.3, 1.2], [79.6, 4.6], [49.3, 4.9], [11, -4.3], [-2.6, -9.5], [-18.4, -16.3], [-53, -33.8], [-67.2, -41.8], [-82.7, -49.5], [-111, -71.8], [-118.7, -77.8]];
  const w = m.flatted([...south, ...north], 26.3, GLAZED); m.front(south, 7, 26.3); m.floors(w, 0, 26, [...south.keys(), 16, 18, 21, 24], true);
  m.office([[112.1, -22.5], [129.8, -30.1], [136.4, -28.3], [176.3, -21], [170.5, -12.3], [153.4, -11.8], [118, -12]], 23, GLAZED, [[153.4, -11.8]], undefined, 3);
  m.wing({ a: [79.6, 4.6], b: [81, 41.3], c: [83.1, 69.8], d: [98.1, 61.2], e: [99, 56.9], f: [98.1, 38.5], tip: [108.8, 46.8], low: [[109.7, 36.7], [124.4, 38.2], [126.8, 10.9], [121.8, 10.3], [122.3, 6.8], [117.8, 6.3], [118.3, 1.2]] }, 24);
  m.wing({ a: [11, -4.3], b: [6.2, 38.4], c: [4, 66.8], d: [19.9, 60.8], e: [21.5, 56.3], f: [23.6, 38], tip: [31.2, 46.4], square: [[30.2, 54], [32.4, 70.7], [53.7, 69.6], [52.5, 49.4], [44.5, 49.9], [44.2, 47.2], [38.8, 47.5]], low: [[40.8, 39.7], [49.4, 41.9], [55.9, 15.2], [51.2, 14], [51.9, 11.7], [47.9, 10.7], [49.3, 4.9]] }, 24);
  m.wing({ a: [-53, -33.8], b: [-70.7, -1.5], c: [-83.7, 23.9], d: [-66.7, 24.4], e: [-63.4, 20.8], f: [-54.4, 4.5], tip: [-50.8, 15.2], square: [[-54.8, 22.1], [-58.8, 38.2], [-38.8, 45.3], [-31.9, 26.5], [-39.7, 23.6], [-38.9, 21.4], [-44, 19.6]], low: [[-39.1, 13], [-32.1, 18.1], [-15.9, -3.9], [-19.8, -6.7], [-17.4, -9.7], [-21.3, -12.5], [-18.4, -16.3]] }, 24);
  m.wing({ a: [-111, -71.8], b: [-133.3, -41.4], c: [-149.8, -19.5], d: [-133.5, -16.5], e: [-129.4, -19.4], f: [-117.9, -34.5], tip: [-116.2, -23.2], square: [[-120.9, -17.1], [-127.6, -1.5], [-108.7, 8.7], [-99.1, -9.2], [-106.4, -13.2], [-105.3, -15.4], [-110.1, -18]], low: [[-104.4, -23.8], [-98, -17.6], [-78.7, -36.8], [-82.2, -40.3], [-79.4, -42.8], [-82.7, -46.3], [-79.4, -49.5]] }, 24);
  return m;
}

/** The house south of the square, whose front leans back, with the posts and the bridge on the square, which lies over a car park. */
export function telenorSouth(site: Site): House {
  const m = new Campus(site), DECK = 7, TOP = 23; m.deep = 5;
  const edge: Pt[] = [[126, 83], [110, 76], [80, 60.5], [56, 51], [32, 43], [14, 37], [-10, 32], [-40, 27.5], [-64, 25], [-104, 21.5], [-130, 19]], foot: Pt[] = [[126.8, 87.8], [100.6, 72.8], [74.7, 60.9], [33.6, 46.7], [5.7, 39.5], [-11, 36.3], [-36.5, 33], [-90, 28.2], [-103, 24.5], [-131, 21]];
  const back: Pt[] = [[-135.7, 9], [-130, 9], [-126.9, 0.6], [-103.7, 2.6], [-80.8, 6.8], [-53.8, 8.1], [-15.4, 13.3], [6.2, 17.5], [15, 18.5], [52.4, 29.6], [73.1, 36.7], [81.4, 39], [117, 55], [134, 66]];
  const w = m.flatted([...edge, ...back], TOP, GLAZED); m.floors(w, 0, TOP - 0.3, [...edge.keys(), 14, 16, 19, 22], true);
  // The leaning front, five rows of panes over a dark ground floor.
  const n = 88, P = along(foot, n), Q = along(edge, n), y = [DECK, DECK + 4, DECK + 6.6, DECK + 9.2, DECK + 11.8, DECK + 14, TOP], at = (i: number, k: number): [number, number, number] => { const q = mix(P[i], Q[i], (y[k] - DECK) / (TOP - DECK)); return [q[0], m.h(y[k]), q[1]]; };
  for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) m.quad('glass', at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), k === 0 ? '#8f999b' : k === 5 ? '#ffffff' : ['#bccbd1', '#d3dfe3', '#a9bac2'][(i * 2 + k * 5) % 3], k === 0 ? PANE.dark : PANE.one, 0.9);
  for (let i = 0; i < n; i++) { const f = House.face(Q[i], Q[i + 1]); m.slab('stone', f, 0, f.len, m.h(TOP - 0.35), m.h(TOP + 0.08), -0.3, 0.9, '#a6abac'); }
  for (let i = 0; i < n; i += 4) m.tube([{ p: [P[i][0], m.h(DECK - 0.5), P[i][1]], r: 0.2 }, { p: [at(i, 1)[0], m.h(DECK + 4), at(i, 1)[2]], r: 0.2 }], METAL, 5);

  m.wing({ a: [-53.8, 8.1], b: [-50.2, -28.4], c: [-47.9, -56], d: [-33.3, -46.7], e: [-32.6, -42.3], f: [-33.8, -24], tip: [-25.1, -30.8], square: [[-24.7, -38.4], [-19.1, -54.4], [1.5, -49.2], [-3.3, -29.6], [-11.2, -31.6], [-12, -29.2], [-17.4, -30.6]], low: [[-17, -22.3], [-7.9, -22.9], [-6.4, 4.5], [-11.2, 4.9], [-10.8, 8.5], [-15.7, 8.9], [-15.4, 13.3]] }, 22.5);
  m.wing({ a: [15, 18.5], b: [24.2, -17.3], c: [30.3, -43.8], d: [43.3, -33], e: [43.5, -28.1], f: [39.3, -10.1], tip: [49, -15.6], square: [[50.7, -23], [58.5, -38.1], [78, -29.9], [70.4, -11.3], [63, -14.4], [61.9, -12.1], [56.4, -14.4]], low: [[55.8, -6.2], [65.1, -5.2], [62.4, 22], [57.7, 21.6], [57.6, 24.1], [52.9, 23.6], [52.4, 29.6]] }, 23);
  m.wing({ a: [81.4, 39], b: [95.8, 5], c: [106, -20.5], d: [117.2, -7.8], e: [116.6, -2.8], f: [109.8, 14.2], tip: [120.4, 10.3], square: [[123.1, 3.2], [132.9, -10.5], [151.1, 0.5], [140.7, 17.8], [133.7, 13.6], [132.4, 15.7], [127.8, 12.9]], low: [[125.8, 20.7], [134.5, 22.9], [129, 49], [124, 48], [123.5, 50.5], [119, 49.5], [117, 55]] }, 23);
  // The west end: a hook round a yard, with a higher block on it.
  m.office([[-133.9, -1.6], [-134.4, -8.4], [-134.3, -12.1], [-133.8, -17.5], [-132.3, -24.2], [-130.5, -29.8], [-127, -37.1], [-124.2, -41.6], [-121.2, -38.7], [-116.3, -41.3], [-85.7, -58], [-85.8, -55.4], [-62.8, -60.3], [-62.6, -49.4], [-61.4, -43.8], [-87.4, -38.6], [-92.3, -36], [-90.7, -28.4], [-81.5, -30.3], [-76, -3.4], [-80.9, -2.5], [-80.8, 6.8], [-101, 3], [-101.1, -1.9], [-111.6, -21.8], [-118.7, -16.2], [-126.5, -4.2], [-132.2, -3.9]], TOP, GLAZED);
  m.office([[-90, -28], [-82.2, -29.6], [-76.8, -4], [-84.6, -2.5]], 27, GREY, [], TOP - 0.2);

  // The square itself is the land, raised (tools/raised.mjs); this is the wall at its east end, by the last block.
  const wall: Pt[] = [[117, 60], [126, 24], [134.5, 22.9], [133.1, 28.5], [144.1, 34.8], [143.8, 39], [133.5, 63.8], [135.8, 72.4], [135.7, 93], [126.8, 87.8]]; m.shell(wall, DECK + 0.02, { wall: '#8a8984' }); m.cap(wall, m.h(DECK + 0.02), '#8d8b86'); m.prism(wall, m.h(-4), m.h(DECK));
  // Striped posts in two bows across the square: one side red, green or blue, the next black and white.
  const post = (u: number, v: number, css: string): void => { const r = 0.34, y0 = m.h(DECK), y1 = m.h(DECK + 4); m.box('stone', [u - r, v - r, u + r, v + r], y0, y1, css); for (const [a, b] of [[-r, -r], [r, r]] as const) { const f = House.face([u + a, v + b], [u - a, v + b]); for (let i = 0; i < 5; i++) m.panel('stone', f, i * 0.136, (i + 1) * 0.136, y0, y1, 0.015, i % 2 ? '#1c1e20' : '#f1f1ee', 1, PLAIN); } };
  for (let i = 0; i < 11; i++) { const t = i / 10; post(-70 + t * 190, 34 + t * 66 - 14 * Math.sin(Math.PI * t), ['#1f8a5b', '#c8392c', '#27356f'][i % 3]); post(-40 + t * 165, 82 + t * 44 - 8 * Math.sin(Math.PI * t) + (i < 4 ? 4 : 0), ['#27356f', '#1f8a5b', '#c8392c'][i % 3]); }
  // The bridge of glass from house to house, one floor up, by way of the pavilion.
  for (const [a, b] of [[[-20.5, 28], [-20.5, 66]], [[-19, 91], [-18.6, 102]]] as [Pt, Pt][]) {
    const p: Pt[] = [[a[0] - 1.6, a[1]], [a[0] + 1.6, a[1]], [b[0] + 1.6, b[1]], [b[0] - 1.6, b[1]]], y0 = DECK + 4.2, y1 = DECK + 7.8; m.flatted(p, y1, { wall: DARK, roof: '#5d6365', edge: FRAME }, y0); m.tilt([...p].reverse().map(([u, v]): [number, number, number] => [u, v, y0]), DARK);
    for (const f of [House.face(p[1], p[2]), House.face(p[3], p[0])]) { const k = Math.max(2, Math.round(f.len / 2.6)), x = f.len / k; for (let i = 0; i < k; i++) m.panel('glass', f, i * x + 0.06, (i + 1) * x - 0.06, m.h(y0 + 0.4), m.h(y1 - 0.3), 0.04, '#e3f0ef', 0.95, PANE.one); }
    if (b[1] - a[1] > 20) m.box('stone', [a[0] - 0.35, a[1] + 15, a[0] + 0.35, a[1] + 16.2], m.h(DECK), m.h(y0), PIPE);
  }
  return m;
}

/** The pavilion on the square: green slate without windows in the west, a front of coloured glass in a grey frame in the east. */
export function telenorSquare(site: Site): House {
  const m = new Campus(site), DECK = 3.5, SLATE = '#5a6150', RIM = '#a7a9a8'; m.deep = 4;
  // The slate, its roof rising to the east.
  const s: Pt[] = [[-28.7, -18.4], [-9.5, -11.8], [-6, 13], [-10.1, 11.2], [-26, 2.7]], ys = [10.6, 12.4, 13, 12.6, 11]; const w = m.sided(s, ys, { wall: SLATE }); m.tilt(s.map(([u, v], i): [number, number, number] => [u, v, ys[i]]), '#63695a', 0);
  for (const i of [0, 3, 4]) { const f = w[i], lo = Math.min(ys[i], ys[(i + 1) % 5]); for (let y = DECK + 0.6; y < lo - 0.2; y += 0.62) m.panel('stone', f, 0, f.len, m.h(y), m.h(y + 0.05), 0.016, SLATE, 0.76, PLAIN); } m.panel('stone', w[0], 14, 15.4, m.h(DECK), m.h(DECK + 5), 0.05, DARK, 1, PLAIN);
  // Dark glass between the two.
  const g = m.flatted([[-9.5, -11.6], [6, -6.2], [10, 17], [-6, 12.6]], 13.4, { wall: DARK, roof: ROOF, edge: FRAME }); for (const f of [g[0], g[2]]) { const n = Math.round(f.len / 2.4), x = f.len / n; for (let i = 0; i < n; i++) for (const y of [DECK + 0.1, DECK + 3.4, DECK + 6.7]) m.panel('glass', f, i * x + 0.06, (i + 1) * x - 0.06, m.h(y), m.h(y + 3.1), 0.05, '#ffffff', 0.84, PANE.dark); }
  // The coloured end.
  const e = m.flatted([[6, -6.6], [61.4, 11.9], [40, 26.2], [10, 17.2]], 14, { wall: RIM, roof: '#a3a5a2', edge: RIM }), C = ['#7d2a26', '#b4502c', '#a96a22', '#8d4a45', '#8c3427'];
  for (const [q, f] of e.slice(0, 3).entries()) { const n = Math.round((f.len - 1.6) / 2.7), x = (f.len - 1.6) / n; for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const y = DECK + 0.25 + k * 1.4, z = (i * 5 + k * 7 + q * 3 + ((i * k) % 4)) % 9, a = 0.8 + i * x + 0.05, b = 0.8 + (i + 1) * x - 0.05; if (k < 4 && z < 5 && k !== 2) m.panel('stone', f, a, b, m.h(y), m.h(y + 1.32), 0.04, C[z], 1, PLAIN); else m.panel('glass', f, a, b, m.h(y), m.h(y + 1.32), 0.04, '#e3efec', 0.9, PANE.one); } }
  return m;
}
