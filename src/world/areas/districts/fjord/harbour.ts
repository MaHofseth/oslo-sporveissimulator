/** Sjursøya, the city's container harbour: the yellow grain silo and the pale cement silos by the water, the oil tanks, the blue cranes on the quay with their booms raised, and the red ones that ride over the stacks in the yard. Where the containers stand differs from day to day. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

type Rect = [number, number, number, number];
type Spot = readonly [number, number];
type F = ReturnType<typeof House.face>;
const box = ([u0, v0, u1, v1]: Rect): [number, number][] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const FACES = ['#33608f', '#93412f', '#bdb9ac', '#41705a', '#d4d3cb', '#a9512c', '#5d6770', '#2d4167', '#7a2f2b', '#c98a34'];

/** The grain silo: rows of round shafts of yellow concrete, with a house for the lifts along two sides. */
export function grain(site: Site): House {
  const m = new House(site); const H = (y: number): number => m.h(y), SHAFT = '#c0a679', HEAD = '#cbb88f', PALE = '#d9d4c4', GREY = '#8d9291';
  const head: Coat = { wall: HEAD, roof: '#8a8983', edge: '#b7a47c', over: 0.1 }, low: Coat = { wall: PALE, roof: '#85898a', edge: '#a9a79d', over: 0.2 };
  m.shell(box([-11.6, -27.6, 18.6, 8]), 49.6, { wall: SHAFT }); m.cap(box([-11.6, -27.6, 18.6, 8]), H(49.6), '#9a958a'); m.block([-14.5, -30.6, 21.4, 23.4], H(-3), H(50));
  for (let i = 0; i < 5; i++) { const u = -10.9 + i * 7.2; m.lathe('stone', [u, -27], [[3.55, H(-3)], [3.55, H(50)], [0, H(50.3)]], SHAFT, 14); } for (let j = 0; j < 5; j++) { const v = -19.9 + j * 7.1; m.lathe('stone', [-10.9, v], [[3.55, H(-3)], [3.55, H(50)], [0, H(50.3)]], SHAFT, 14); m.lathe('stone', [17.9, v], [[3.55, H(-3)], [3.55, H(50)], [0, H(50.3)]], SHAFT, 14); }
  const small = (f: F, ys: readonly number[], n: number): void => { for (const y of ys) m.lights(f, 0.8, f.len - 0.8, n, 1.1, y, y + 1.3, PANE.two, '#8f7f5d'); };
  { const w = m.flatted(box([-14.6, 8, 21.6, 23.6]), 56, head); small(w[2], [51.6, 46, 40.4, 34.8, 29.2, 23.6, 18, 12.4], 5); small(w[3], [51.6, 46, 35, 24], 2); const e = m.flatted(box([13.2, -4, 21.7, 8.2]), 55.8, head); small(e[1], [51.6, 44, 36, 28], 2); m.flatted(box([-9, 18, -3.5, 23.4]), 59, head, 55); m.post(4, 21, H(56), H(64), 0.12, '#c9c9c5'); }
  m.flatted(box([-9.6, -14.8, 11.4, -10.6]), 53.2, head, 49); m.flatted(box([-1.5, -14.8, 9, -10.8]), 56, head, 53);
  // The lower houses at its foot, and the belt that comes up from the quay.
  { const w = m.flatted(box([-29.4, 11.2, -14.2, 22.8]), 29, low); small(w[3], [24, 19, 14, 9, 4], 2); small(w[2], [24, 19, 14, 9, 4], 3); m.flatted(box([-29.4, -0.6, -14.2, 11.4]), 10.4, low); }
  { const w = m.flatted(box([-20.6, -26.6, -14, -4]), 18.4, low); small(w[3], [13, 8, 3], 5); m.flatted(box([-23.4, -21, -20.4, -4]), 7, low); const n = m.flatted(box([-11.6, 23.4, 21.6, 29.4]), 9, low); small(n[2], [5.4], 9); const e = m.flatted(box([21.4, -28.4, 27.4, 25]), 10, low); m.panel('stone', e[1], 4, 9, H(0), H(5), 0.04, '#5c6468'); m.panel('stone', e[1], 24, 29, H(0), H(5), 0.04, '#5c6468'); small(e[1], [6.6], 12); m.flatted(box([-10, -36, 19, -30]), 6.4, low); m.flatted(box([-29.6, -33, -26, -30]), 3, low); }
  m.tube([{ p: [-26.6, H(17.4), 23], r: 1.5 }, { p: [-38.6, H(6), 33], r: 1.5 }], GREY, 4, Math.PI / 4); for (const t of [0.35, 0.8]) m.post(-26.6 - 12 * t, 23 + 10 * t, H(-1), H(16.4 - 11.4 * t), 0.25, GREY);
  return m;
}

/** The cement silos: white shafts in an angle, lower ones behind them, a plain grey hall beside, and the belts between. */
export function cement(site: Site): House {
  const m = new House(site); const H = (y: number): number => m.h(y), WHITE = '#dcdedb', CLAD = '#b9c6cd', GREY = '#9aa1a4', clad: Coat = { wall: CLAD, roof: '#90989b', edge: '#8d979b', over: 0.06 }, pale: Coat = { wall: '#ced2d1', roof: '#8b9192', edge: '#a3a8a8', over: 0.1 };
  const shaft = (u: number, v: number, r: number, h: number): void => { m.lathe('stone', [u, v], [[r, H(-2)], [r, H(h - 0.4)], [r + 0.12, H(h - 0.4)], [r + 0.12, H(h)], [0, H(h + 0.3)]], WHITE, 18); m.block([u - r * 0.8, v - r * 0.8, u + r * 0.8, v + r * 0.8], H(-2), H(h)); };
  for (const [u, v] of [[-28.9, 11.6], [-28.7, 21.6], [-17.6, 24.4], [-7.8, 24.4]]) shaft(u, v, 5.1, 49.4); shaft(1, 24, 4.4, 47); for (const [u, v] of [[-16, 12.4], [-7, 12], [2, 11.6]]) shaft(u, v, 4.6, 30.4);
  m.flatted(box([-31.3, 21.5, -1, 26.5]), 52.6, pale, 49); m.flatted(box([-31, 9, -26, 21.6]), 53.6, pale, 49); m.flatted(box([-30, 15, -26.8, 19]), 57, pale, 53);
  { const w = m.flatted(box([4, 5.6, 22, 20.6]), 28.6, pale); for (const f of [w[1], w[2]]) for (const y of [23, 18, 13, 8]) m.lights(f, 1.5, f.len - 1.5, 3, 1.3, y, y + 1.4, PANE.two, GREY); m.flatted(box([-6.4, -6.6, 14.6, 5.8]), 12.2, pale); }
  { const w = m.flatted(box([-10.4, -20.4, 62.4, -8.2]), 31, clad); for (const f of w) for (let x = 1.2; x < f.len; x += 2.4) m.panel('stone', f, x - 0.05, x + 0.05, H(0), H(30.6), 0.03, '#a6b4bb'); for (const x of [8, 30, 52]) m.panel('stone', w[0], x, x + 5, H(0), H(5.4), 0.05, '#6f7a80'); m.flatted(box([-24.6, -20.8, -10.2, -7.6]), 16.4, clad); m.flatted(box([-24.6, -20.8, -20.6, -7.6]), 25.2, clad); }
  { const at = (v: number, y: number): [number, number, number] => [23.6, H(y), v]; m.tube([{ p: at(39, 7), r: 1.3 }, { p: at(33, 14), r: 1.3 }, { p: at(18, 21), r: 1.3 }, { p: at(-8, 28), r: 1.3 }], GREY, 4, Math.PI / 4); for (const [v, y] of [[33, 13], [22, 18.6], [8, 23], [-3, 26]]) { m.post(22.8, v, H(-1), H(y), 0.2, GREY); m.post(24.4, v, H(-1), H(y), 0.2, GREY); } }
  return m;
}

/** Oil tanks: where they stand (from the site), how wide and how high. */
const TANKS: readonly (readonly [number, number, number, number])[] = [[1716.5, 3236.1, 7.9, 16], [1702.6, 3250.7, 7.9, 16], [1728.7, 3250.3, 7.9, 16], [1686.4, 3273.2, 8, 18], [1681, 3288.2, 6.4, 16], [1698.6, 3291.7, 8, 28], [1715.7, 3286.6, 8, 18], [1729.9, 3275.6, 4.9, 10], [1741.2, 3271.6, 4.9, 10], [1730, 3310.6, 6.2, 27], [1746.2, 3307.4, 7, 24], [1752.6, 3335.9, 8, 16.5], [1703.2, 3417.9, 8.1, 17], [1708.6, 3434.4, 8.3, 17], [1647.3, 3363.7, 5.8, 15], [1643.6, 3378, 4.3, 12.6], [1653.4, 3375.4, 4.3, 12.6], [1739.9, 3444.6, 4.2, 9], [1749.7, 3442.7, 5.2, 13], [1760.3, 3440.6, 5.1, 13], [1772.6, 3437.2, 6.4, 16], [1787.3, 3433.2, 7.1, 17], [1773, 3453.3, 7, 9], [1788, 3451, 7.4, 11], [1759.6, 3457.6, 5.5, 3.4], [1764.4, 3471, 4.2, 2.4], [1778.8, 3465.4, 4.2, 2.4]];
export function tanks(site: Site): House {
  const m = new House(site); const H = (y: number): number => m.h(y), to = (x: number, z: number): Spot => { const a = x - site.x, b = z - site.z; return [a * site.ux + b * site.uz, a * site.uz - b * site.ux]; };
  TANKS.forEach(([x, z, r, h], i) => { const [u, v] = to(x, z), css = i % 5 === 3 ? '#c8cfd0' : '#dedfd9'; m.lathe('stone', [u, v], [[r, H(-2.6)], [r, H(h)]], css, 20); m.lathe('stone', [u, v], [[r + 0.16, H(h - 0.35)], [r + 0.16, H(h)], [0, H(h + r * 0.09)]], '#c3c6c2', 20); m.block([u - r * 0.8, v - r * 0.8, u + r * 0.8, v + r * 0.8], H(-1.5), H(h));
    if (h < 6) return; const turn = Math.min(2.6, h / r); m.tube(Array.from({ length: 9 }, (_, k) => { const a = i + (turn * k) / 8; return { p: [u + (r + 0.5) * Math.cos(a), H((h * k) / 8), v + (r + 0.5) * Math.sin(a)] as [number, number, number], r: 0.32 }; }), '#8f9596', 4); });
  // The low walls round them, and the pipes along the road.
  for (const [a, b] of [[[1690, 3405], [1722, 3405]], [[1722, 3405], [1726, 3444]], [[1690, 3405], [1696, 3450]], [[1668, 3300], [1722, 3300]], [[1668, 3262], [1668, 3300]]] as const) { const [p, q] = [to(a[0], a[1]), to(b[0], b[1])]; m.tube([{ p: [p[0], H(0.7), p[1]], r: 0.8 }, { p: [q[0], H(0.7), q[1]], r: 0.8 }], '#b2b0a8', 4, Math.PI / 4); }
  for (const o of [0, 0.7, 1.4]) { const p = to(1668, 3352 + o), q = to(1740, 3333 + o); m.tube([{ p: [p[0], H(1.2), p[1]], r: 0.2 }, { p: [q[0], H(1.2), q[1]], r: 0.2 }], '#a9adab', 5); }
  return m;
}

/** What stands in a yard: cranes on the quay (u, v, colour), cranes over the stacks (u, v, and at which end their engine is), stacks of containers (u0, v0, u1, v1, how high at the most, how full) and masts with lamps. */
interface Yard { quay: readonly [number, number, string][]; yard: readonly [number, number, 1 | -1][]; stacks: readonly [number, number, number, number, number, number][]; lamps: readonly Spot[] }
function yard(site: Site, y: Yard): House {
  const m = new House(site); const H = (h: number): number => m.h(h), bar = (a: readonly [number, number, number], b: readonly [number, number, number], r: number, css: string): void => m.tube([{ p: [a[0], H(a[2]), a[1]], r }, { p: [b[0], H(b[2]), b[1]], r }], css, 4, Math.PI / 4);
  const put = (u0: number, v0: number, u1: number, v1: number, a: number, b: number, css: string): void => m.box('stone', [u0, v0, u1, v1], H(a), H(b), css);
  for (const [u, v, css] of y.quay) {
    for (const j of [-9.5, 9.5]) { for (const i of [-8.6, 8.6]) { put(u + i - 0.75, v + j - 0.75, u + i + 0.75, v + j + 0.75, 1.6, 44.5, css); put(u + i - 3.4, v + j - 0.5, u + i + 3.4, v + j + 0.5, 0, 1.4, '#c9a02f'); m.block([u + i - 1, v + j - 1, u + i + 1, v + j + 1], H(-1), H(8)); } put(u - 9, v + j - 0.6, u + 9, v + j + 0.6, 2, 3.6, css); put(u - 9, v + j - 0.7, u + 9, v + j + 0.7, 43, 45.4, css); }
    for (const i of [-8.6, 8.6]) { put(u + i - 0.5, v - 9.5, u + i + 0.5, v + 9.5, 13.4, 15.4, css); bar([u + i, v + 9.5, 15.4], [u + i, v - 9.5, 42], 0.5, css); bar([u + i, v - 9.5, 45], [u + Math.sign(i) * 1.6, v - 8.4, 63], 0.55, css); bar([u + Math.sign(i) * 1.6, v - 8.4, 62.6], [u + i * 0.35, v + 13, 46], 0.35, css); bar([u + Math.sign(i) * 1.6, v - 8.4, 62.6], [u + Math.sign(i) * 2.2, v + 41, 46], 0.16, css); }
    for (const i of [-2.2, 2.2]) { put(u + i - 0.45, v - 11, u + i + 0.45, v + 43, 43.2, 45.6, css); bar([u + i, v - 11.4, 45], [u + i, v - 19.5, 91], 0.6, css); } put(u - 2.6, v + 42.4, u + 2.6, v + 43.4, 42.6, 46.4, css); for (let k = 1; k < 8; k++) bar([u - 2.2, v - 11.4 - k * 1.01, 45 + k * 5.7], [u + 2.2, v - 11.4 - k * 1.01, 45 + k * 5.7], 0.2, css);
    bar([u, v - 8.4, 63], [u, v - 16.4, 73], 0.14, css); put(u - 4, v + 6, u + 4.4, v + 17, 45.8, 51.6, '#c4cbcf'); put(u - 1.4, v - 3, u + 1.4, v + 0.4, 39.4, 42.6, '#dfe3e4'); put(u - 1.9, v - 9.2, u + 1.9, v - 7.6, 62.4, 64, css);
  }
  const RED = '#a93a2c';
  for (const [u, v, end] of y.yard) {
    for (const i of [-4.4, 4.4]) { for (const j of [-17, 17]) { put(u + i - 0.45, v + j - 0.5, u + i + 0.45, v + j + 0.5, 1.4, 21.6, RED); m.block([u + i - 1, v + j - 1, u + i + 1, v + j + 1], H(-1), H(6)); for (const k of [-0.9, 0.9]) put(u + i + k - 0.75, v + j - 0.35, u + i + k + 0.75, v + j + 0.35, 0, 1.4, '#26282a'); } put(u + i - 0.5, v - 18.4, u + i + 0.5, v + 18.4, 21.4, 23.2, RED); }
    for (const j of [-17, 17]) { put(u - 5.4, v + j - 0.45, u + 5.4, v + j + 0.45, 1.2, 2.2, RED); put(u - 4.6, v + j - 0.4, u + 4.6, v + j + 0.4, 20.4, 21.6, RED); } const t = v + end * 13.2; put(u - 4.2, t - 2.8, u + 4.2, t + 2.8, 23.2, 24, RED); put(u - 3, t - 2, u + 3, t + 2, 24, 25, '#8f9698'); put(u - 1.1, t - end * 4.4 - 1, u + 1.1, t - end * 4.4 + 1, 18.6, 21.2, '#d7dbdb'); put(u + 4.9, v - end * 17 - 1.4, u + 6.6, v - end * 17 + 1.4, 2.4, 5, '#8f9698');
  }
  // Containers of twelve metres, side by side and one on the other; those that nobody sees inside a stack are left out.
  let n = 7; const luck = (): number => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648; };
  for (const [u0, v0, u1, v1, top, full] of y.stacks) {
    const A = 12.8, B = 2.62, C = 2.6, cols = Math.floor((u1 - u0) / A), rows = Math.floor((v1 - v0) / B), high = Array.from({ length: cols }, () => { const k = luck() < full ? 0.55 + 0.45 * luck() : 0.25 * luck(); return Array.from({ length: rows }, () => (luck() < 0.12 ? 0 : Math.min(top, Math.round(top * k + luck() - 0.4)))); }), h = (i: number, j: number): number => high[i]?.[j] ?? 0;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) for (let k = 0; k < h(i, j); k++) { if (k + 1 < h(i, j) && h(i - 1, j) > k && h(i + 1, j) > k && h(i, j - 1) > k && h(i, j + 1) > k) continue; const a = u0 + i * A, b = v0 + j * B; m.box('stone', [a, b, a + 12.2, b + 2.44], H(k * C), H((k + 1) * C - 0.06), FACES[Math.floor(luck() * FACES.length)], 1, false); }
    for (let i = 0; i < cols; i++) if (Math.max(...high[i])) m.block([u0 + i * A, v0, u0 + i * A + 12.2, v0 + rows * B], H(-1), H(Math.max(...high[i]) * C));
  }
  for (const [u, v] of y.lamps) { m.post(u, v, H(-2.6), H(30), 0.32, '#a7abab'); m.lathe('stone', [u, v], [[1.3, H(29.2)], [1.3, H(30.2)], [0, H(30.4)]], '#7d8384', 8); }
  return m;
}
const BRIGHT = '#2f82b8', PALE = '#8ea6b4';
/** The western half: the four cranes on the quay, and the yard behind them. */
export const westyard = (site: Site): House => yard(site, { quay: [[-114.8, -64.2, PALE], [-85.4, -64.1, PALE], [45, -59.9, BRIGHT], [103.4, -58.9, BRIGHT]], yard: [[23.5, 21.8, 1], [-49.3, -18.9, -1], [-27.8, -18.3, -1], [-9, -18, -1]], stacks: [[32, 9, 112, 33, 3, 0.7], [-139, -30, -56, -6, 3, 0.6], [22, -8, 70, 0, 2, 0.4], [104, -4, 118, 8, 4, 1]], lamps: [[-79, -9.6], [-3, 10], [80, 84]] });
/** The eastern half: two rows under the red cranes, and high stacks in front of them. */
export const eastyard = (site: Site): House => yard(site, { quay: [], yard: [[-120.2, -4, 1], [-88.4, -2.8, 1], [66.8, 0.8, 1], [126.2, 2.4, 1], [-139.4, -43.6, -1], [-89.5, -41.2, -1], [-74.2, -41.2, -1], [113, -36.8, -1], [129.1, -36.1, -1]], stacks: [[-160, -14, -126, 10, 3, 0.7], [-82, -13, 58, 11, 2, 0.6], [73, -12, 118, 12, 3, 0.6], [-66, -53, 106, -29, 3, 0.55], [-98, 27, 4, 41, 4, 0.7], [16, 31, 120, 46, 5, 0.8], [70, 84, 84, 108, 5, 1], [88, 82, 102, 106, 5, 1]], lamps: [[-22.6, 73.4], [64.9, 75.1], [140, 70], [146.5, 19.6], [155, -30]] });
