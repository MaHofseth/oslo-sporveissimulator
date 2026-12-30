/**
 * The wall behind the driver of the SL79, after a photograph of one of the last fifteen: the board with the fuses high up (23, Sikringstavle,
 * in the drivers' manual), a coat hook, a grey box with a clear holder for papers, and the notices round the corner, towards the way in. The
 * labels cannot be read in the photograph, so they are only strokes. In the frame of the nose: x to the right, y up, d metres back.
 */
import * as THREE from 'three';
import { at, type Mesher } from '../mesh';
import { CEILING, SL79, WALL } from './plan';

const METAL = '#c3c7c6', BLACK = '#17181a', PRINT = '#e3c04a', PALE = '#d9d3c4', CLEAR = '#cfd8da', GREY = '#85848a';
/** The board: its corner by the way in, and its size. Places on it go from 0 to 1, from there to the window and downwards. */
const BOARD = { x: 0.1, y: 2.72, w: 0.74, h: 0.38 } as const;
/** The columns of dark breakers: how many, from where to where, and where the two parts of their labels are. The last two of the third have white labels. */
const COLUMNS = [
  { n: 14, u: [0.38, 0.44], v: [0.13, 0.84], name: [0.24, 0.31], code: [0.333, 0.36], white: 0 },
  { n: 14, u: [0.58, 0.64], v: [0.13, 0.84], name: [0.46, 0.52], code: [0.54, 0.567], white: 0 },
  { n: 11, u: [0.785, 0.84], v: [0.14, 0.69], name: [0.66, 0.72], code: [0.74, 0.765], white: 2 },
] as const;
/** Something from 0 to 1 that looks like chance and is always the same. */
const some = (i: number): number => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); };

/** All of it, on a wall whose face is at WALL.front. `blue` is the colour of the narrow board round the corner. */
export function backwall(to: Mesher, cab: THREE.Matrix4, blue: string): void {
  let on = cab.clone().multiply(at(WALL.end - 0.14, 0, 0)); // what hangs on it keeps its distance from the end by the way in
  const face = WALL.front, put = (g: THREE.BufferGeometry, hex: string, m: THREE.Matrix4) => void to.add(g, hex, on.clone().multiply(m));
  /** A box on the wall, from it to `out` in front of it, or from there on. */
  const box = (x: number, y: number, w: number, h: number, out: number, hex: string, from = 0) => put(new THREE.BoxGeometry(w, h, out - from), hex, at(x, y, face - (from + out) / 2));
  /** One so small that three of its sides do: the front, the top and the foot. */
  const tick = (x: number, y: number, w: number, h: number, out: number, hex: string, from: number) => { const m = (out + from) / 2; flat(x, y, w, h, out, hex); for (const e of [-1, 1]) put(new THREE.PlaneGeometry(w, out - from), hex, at(x, y + (e * h) / 2, face - m, (-e * Math.PI) / 2)); };
  /** Something flat that far in front of the wall, seen from the cab. */
  const flat = (x: number, y: number, w: number, h: number, out: number, hex: string) => put(new THREE.PlaneGeometry(w, h), hex, at(x, y, face - out, 0, Math.PI));
  const p = (x: number, y: number, out: number) => new THREE.Vector3(x, y, face - out).applyMatrix4(on), v3 = (q: THREE.Vector3) => q.toArray() as [number, number, number];
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, hex: string) => void to.rod(v3(a), v3(b), r, hex, 5);
  const screw = (x: number, y: number, out: number, r = 0.006) => put(new THREE.CircleGeometry(r, 8), METAL, at(x, y, face - out - 0.0015, 0, Math.PI));

  // The fuses.
  const X = (u: number) => BOARD.x - u * BOARD.w, Y = (v: number) => BOARD.y - v * BOARD.h, T = 0.008;
  const on2 = (u0: number, u1: number, v: number, h: number, out: number, hex: string) => flat(X((u0 + u1) / 2), Y(v), (u1 - u0) * BOARD.w, h, out, hex);
  /** A label in one line or two, set from the left. */
  const label = (u0: number, u1: number, v: number, k: number, hex: string = PRINT) => { const two = some(k) > 0.55; for (const e of two ? [-1, 1] : [0]) on2(u0, u0 + (u1 - u0) * (0.55 + 0.45 * some(k * 7 + e)), v + e * 0.0105, 0.0032, T + 0.001, hex); };
  box(X(0.5), Y(0.5), BOARD.w, BOARD.h, T, BLACK);
  for (const u of [0.11, 0.21, 0.83, 0.905]) for (const v of [0.035, 0.965]) screw(X(u), Y(v), T);
  // The pale ones: four large, and ten small ones below them.
  const pale = [0.07, 0.9] as const, unit = (pale[1] - pale[0]) / 18, wide = 0.11 * BOARD.w; box(X(0.175), Y((pale[0] + pale[1]) / 2), wide, (pale[1] - pale[0]) * BOARD.h, T + 0.014, PALE, T);
  for (let i = 0; i < 14; i++) {
    const large = i < 4, v = pale[0] + unit * (large ? 2 * i + 1 : 8 + i - 4 + 0.5), high = unit * BOARD.h * (large ? 2 : 1);
    if (i) flat(X(0.175), Y(v) + high / 2, wide, 0.0014, T + 0.0148, '#8f8a7d');
    tick(X(0.183), Y(v), large ? 0.02 : 0.016, high * (large ? 0.55 : 0.72), T + 0.024, '#1b1b1d', T + 0.014);
  }
  for (let i = 0; i < 8; i++) { const v = [0.1, 0.19, 0.28, 0.37, 0.47, 0.6, 0.71, 0.82][i]; label(0.015, 0.06, v, i + 3); on2(0.078, 0.1, v, 0.004, T + 0.001, PRINT); }
  COLUMNS.forEach((c, j) => {
    const step = (c.v[1] - c.v[0]) / c.n; box(X(c.u[0] - 0.008), Y((c.v[0] + c.v[1]) / 2), 0.005, (c.v[1] - c.v[0]) * BOARD.h + 0.004, T + 0.012, '#a9a294', T); box(X((c.u[0] + c.u[1]) / 2), Y((c.v[0] + c.v[1]) / 2), (c.u[1] - c.u[0]) * BOARD.w, (c.v[1] - c.v[0]) * BOARD.h, T + 0.014, '#3a2f31', T);
    for (let i = 0; i < c.n; i++) {
      const v = c.v[0] + step * (i + 0.5), k = 20 + j * 17 + i, mid = (c.u[0] + c.u[1]) / 2, white = i >= c.n - c.white;
      flat(X(mid), Y(v) - (step * BOARD.h) / 2, (c.u[1] - c.u[0]) * BOARD.w, 0.0016, T + 0.0143, '#0c0a0b'); tick(X(mid + 0.006), Y(v) + 0.001, 0.016, 0.0065, T + 0.022, '#7d4d44', T + 0.014);
      if (white) { const from = i % 2 ? 0.655 : 0.64; on2(from, 0.775, v, step * BOARD.h - 0.002, T + 0.0012, '#e6e2d8'); label(from + 0.01, 0.76, v, k, '#8b8880'); } else { label(c.name[0], c.name[1], v, k); on2(c.code[0], c.code[1], v, 0.004, T + 0.001, PRINT); }
    }
  });

  // The coat hook, and screws that hold nothing any more.
  for (const e of [-1, 1]) screw(-0.82, 2.57 + e * 0.022, 0.004, 0.005);
  box(-0.82, 2.57, 0.018, 0.07, 0.005, METAL); to.tube([p(-0.820, 2.56, 0.004), p(-0.822, 2.565, 0.03), p(-0.830, 2.6, 0.05), p(-0.838, 2.645, 0.056), p(-0.840, 2.665, 0.07)], 0.005, METAL, 7).tube([p(-0.820, 2.555, 0.004), p(-0.822, 2.538, 0.025), p(-0.826, 2.545, 0.043), p(-0.827, 2.558, 0.046)], 0.005, METAL, 7);
  for (const [x, y] of [[-0.28, 2.225], [-0.28, 2.207], [-0.48, 2.237], [-0.48, 2.212], [-0.48, 2.199], [-0.81, 2.44], [-0.81, 2.426]]) screw(x, y, 0, 0.0035);

  // The grey box, open in the middle of its front, with the holder on top and a cord in a loop.
  const [x0, x1, y0, y1, deep] = [-0.97, -0.64, 1.87, 2.1, 0.13], mid = (x0 + x1) / 2;
  box(mid, (y0 + y1) / 2, x1 - x0, y1 - y0, deep, GREY); flat(mid - 0.01, y1 - 0.068, 0.125, 0.136, deep + 0.001, '#4c4b4e'); box(mid - 0.01, y1 - 0.137, 0.125, 0.003, deep + 0.004, '#c9c6c0', deep);
  for (const x of [x0 + 0.02, x1 - 0.02]) for (const y of [y0 + 0.02, y1 - 0.02]) flat(x, y, 0.008, 0.008, deep + 0.0015, '#2d2c2e');
  { // Sides of clear plastic, of which one sees the edges: upright at the back, and leaning out over a low front.
    const l = x1 - 0.03, r = l - 0.28, side = (x: number) => [p(x, y1, 0.012), p(x, y1 + 0.1, 0.012), p(x, y1 + 0.1, 0.05), p(x, y1 + 0.045, 0.085), p(x, y1, 0.09)];
    const a = side(l), b = side(r); for (const s of [a, b]) s.forEach((q, i) => rod(q, s[(i + 1) % s.length], 0.0016, CLEAR)); a.forEach((q, i) => rod(q, b[i], 0.0016, CLEAR));
  }
  const cx = x0 + 0.045, loop = [[0.03, y1 - 0.004], [0.032, 1.96], [0.034, 1.84], [0.026, 1.795], [0, 1.78], [-0.026, 1.795], [-0.034, 1.84], [-0.032, 1.96], [-0.03, y1 - 0.004]];
  to.tube(loop.map(([dx, y]) => p(cx - dx, y, deep + 0.006)), 0.003, '#ddd3bf', 6);

  // A small lamp up under the ceiling, turned to the desk.
  { const lamp = at(0.05, CEILING - 0.14, face - 0.06, 0.55, 0, 0.12); put(new THREE.CylinderGeometry(0.03, 0.034, 0.11, 14), '#27365c', lamp); put(new THREE.CircleGeometry(0.029, 14), '#efdcb4', lamp.clone().multiply(at(0, -0.0555, 0, Math.PI / 2))); rod(p(0.05, CEILING - 0.02, 0.03), p(0.05, CEILING - 0.1, 0.055), 0.008, BLACK); }

  on = cab;
  // Round the corner, towards the way in: a narrow board with notices one above another.
  const side = (y: number, w: number, h: number, hex: string, out: number, d = 2.198) => put(new THREE.PlaneGeometry(w, h), hex, at(WALL.end + 0.012 + out, y, d, 0, Math.PI / 2));
  put(new THREE.BoxGeometry(0.012, 1.7, 0.19), blue, at(WALL.end + 0.006, 1.9, 2.19));
  for (const y of [1.1, 1.9, 2.68]) put(new THREE.CircleGeometry(0.006, 8), METAL, at(WALL.end + 0.0135, y, 2.108, 0, Math.PI / 2));
  const lines = (y: number, h: number, n: number, k: number) => { side(y, 0.15, h, '#d8d6cf', 0.001); for (let i = 0; i < n; i++) { const w = 0.12 * (0.6 + 0.4 * some(k + i)); side(y + h / 2 - 0.02 - (i * (h - 0.04)) / (n - 1), w, 0.004, '#77777a', 0.0016, 2.198 + (0.12 - w) / 2); } };
  side(2.6, 0.15, 0.2, '#d8d6cf', 0.001); put(new THREE.CircleGeometry(0.06, 24), '#1d2c46', at(WALL.end + 0.0136, 2.6, 2.198, 0, Math.PI / 2)); // the sign with an i
  side(2.587, 0.014, 0.05, '#e6e4de', 0.0022); side(2.63, 0.014, 0.014, '#e6e4de', 0.0022);
  lines(2.37, 0.22, 9, 5); lines(2.13, 0.22, 11, 31);
  side(1.86, 0.15, 0.27, '#d8d6cf', 0.001); { const red = '#8f2f33'; put(new THREE.RingGeometry(0.028, 0.038, 20), red, at(WALL.end + 0.0138, 1.9, 2.198, 0, Math.PI / 2)); for (const e of [-1, 1]) put(new THREE.PlaneGeometry(0.011, 0.075), red, at(WALL.end + 0.0138, 1.832, 2.198 + e * 0.016, e * 0.35, Math.PI / 2)); }
  lines(1.55, 0.26, 8, 57);

  // By the driver's window a pale roller blind, a little way down; and the grille for warm air on the shelf at the foot of the windscreen.
  { const [d0, d1] = [0.72, 1.98], y = [2.8, 2.6] as const, x = -1.14, m = (up: number, out: number) => at(x + out, up, (d0 + d1) / 2, 0, Math.PI / 2);
    put(new THREE.PlaneGeometry(d1 - d0, y[0] - y[1]), '#b9b0a6', m((y[0] + y[1]) / 2, 0)); put(new THREE.PlaneGeometry(d1 - d0, 0.014), '#d6d0c6', m(y[1], 0.004)); }
  { const [x, d, w, long] = [-0.56, SL79.eye[1] - 0.82, 0.38, 0.2], y = 1.5; put(new THREE.BoxGeometry(w, 0.004, long), '#0e0f10', at(x, y + 0.002, d));
    for (const e of [-1, 1]) { put(new THREE.BoxGeometry(w + 0.016, 0.008, 0.008), '#5b5e5f', at(x, y + 0.004, d + (e * long) / 2)); put(new THREE.BoxGeometry(0.008, 0.008, long), '#5b5e5f', at(x + (e * w) / 2, y + 0.004, d)); }
    for (let i = 1; i < 10; i++) put(new THREE.PlaneGeometry(w, 0.007), '#4a4d4e', at(x, y + 0.0065, d - long / 2 + (i * long) / 10, -Math.PI / 2)); }
}
