/** The oil company's offices at Fornebu: five long white blocks of three floors each, laid across one another like sticks, with a roof of glass between them. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House } from '../kit';

type Pt = [number, number];
type Block = readonly [Pt, Pt, Pt, Pt];
const WHITE = '#e9eae8', JOINT = '#cfd2d1', DARK = '#23282b', FIN = '#3b4145', ROOF = '#b9bcba', GLASS = '#a9bcc3', RIM = 0.9;
/** The picture under the end by the square. */
const PAINT = ['#c8452a', '#d8622f', '#e08a35', '#b8332c', '#8c4a2b', '#c9a35a', '#6d7a35', '#9a3a4a', '#d9b79a', '#4d5a33'];
/** A number from 0 to 1 that is always the same for the same place. */
const pick = (a: number, b: number): number => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

export function equinor(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y); m.deep = 6;
  // Each block goes from the end of its first two corners to that of its last two.
  const A: Block = [[73.5, 16.8], [73.5, 40.3], [-70.4, 39.7], [-70.4, 16.9]], B: Block = [[69.9, -46.2], [72, -22.7], [-71.4, -9.8], [-73.5, -33.2]];
  const C: Block = [[-44.7, -65.6], [-21.2, -65.7], [-21.4, 70.3], [-44.9, 70.2]], D: Block = [[6.5, -65.9], [29.7, -70.3], [55.1, 63.3], [31.9, 67.6]], E: Block = [[42.2, -64.2], [59, -47.6], [-49.2, 61.9], [-66, 45.3]];
  block(m, A, 0, 13, 1); block(m, B, 0, 13, 2); block(m, C, 13, 25.9, 3); block(m, D, 13, 25.9, 4); block(m, E, 25.9, 38.3, 5);

  // Many colours under the end of the block that hangs out over the square.
  const [p, q] = D, L = Math.hypot(q[0] - p[0], q[1] - p[1]), a: Pt = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], at = (x: number, d: number): [number, number, number] => [p[0] + a[0] * x - a[1] * d, p[1] + a[1] * x + a[0] * d, 12.96];
  for (let i = 0; i < 12; i++) for (let k = 0; k < 13; k++) { const x = 1 + i * 1.8, d = 1 + k * 1.75, big = pick(i >> 2, (k >> 1) + 9), c = PAINT[Math.floor((pick(i, k) < 0.55 ? big : pick(k, i + 5)) * PAINT.length)]; m.tilt([at(x, d), at(x, d + 1.75), at(x + 1.8, d + 1.75), at(x + 1.8, d)], c); }

  // Walls of glass where the upper blocks bridge the gaps between the lower ones, and along the lowest floor where the land falls away.
  for (const f of [House.face([-44.2, 16.9], [-44.2, -12.2]), House.face([39, -19.8], [45.8, 16.8])]) { const n = Math.round(f.len / 2.4), w = f.len / n; m.panel('stone', f, 0, f.len, H(-4), H(13), 0, FIN); for (let i = 0; i < n; i++) for (const y of [0.1, 4.4, 8.7]) m.panel('glass', f, i * w + 0.07, (i + 1) * w - 0.07, H(y), H(y + 4.1), 0.06, '#ffffff', 0.86 + 0.05 * ((i * 3 + Math.round(y)) % 3), PANE.one); }
  m.prism([[-44.2, -12.4], [-20, -14.4], [39, -19.8], [45.8, 16.8], [-44.2, 16.9]], H(-4), H(12.8));
  { const f = House.face([50.7, 40.3], [-21.3, 39.9]), n = 30, w = f.len / n; m.panel('stone', f, 0, f.len, H(-6), H(-0.3), 0.05, FIN); for (let i = 0; i < n; i++) m.panel('glass', f, i * w + 0.08, (i + 1) * w - 0.08, H(-5), H(-0.6), 0.1, '#ffffff', 0.88, PANE.dark); }

  // The roof of glass over the hall in the middle: one wing up to the top block on either side of it.
  const wing = (mid: [number, number, number], r: [number, number, number][]): void => r.forEach((v, i) => { const w = r[(i + 1) % r.length]; m.tilt([mid, v, w], GLASS, 6); });
  wing([9.5, 9, 30], [[-4.8, 17, 13.2], [22.3, 17, 13.2], [20.5, 7, 19], [18.6, -2.5, 25.5], [13.6, -1.5, 34], [4, 8, 36]]); wing([-15, -8, 17], [[-21.3, 0, 25.6], [-21.3, -14.3, 13], [-5.4, -15.9, 13], [-13.4, -8.2, 30]]);
  return m;
}

/** A block from `y0` to `y1`: its long sides white with windows in three rows that never quite line up, its ends of dark glass, set back in a white rim. */
function block(m: House, p: Block, y0: number, y1: number, seed: number): void {
  const H = (y: number): number => m.h(y), up = y0 > 0, len = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]), d: Pt = [(p[2][0] - p[1][0]) / len, (p[2][1] - p[1][1]) / len], move = ([u, v]: Pt, s: number): Pt => [u + d[0] * s, v + d[1] * s];
  const inner: Pt[] = [move(p[0], RIM), move(p[1], RIM), move(p[2], -RIM), move(p[3], -RIM)], w = m.flatted(inner, y1, { wall: WHITE, roof: ROOF, edge: WHITE }, up ? y0 : undefined);
  if (up) m.tilt([p[3], p[2], p[1], p[0]].map(([u, v]): [number, number, number] => [u, v, y0]), '#dcdedc');
  for (const f of [w[0], w[2]]) {
    const L = f.len, b = up ? y0 : -6, low = up ? y0 + 0.9 : 0.4; for (const [a, c, s, t] of [[0, 0.7, b, y1], [L - 0.7, L, b, y1], [0.7, L - 0.7, y1 - 0.7, y1], [0.7, L - 0.7, b, low]]) m.slab('stone', f, a, c, H(s), H(t), 0, RIM, WHITE);
    m.panel('stone', f, 0.7, L - 0.7, H(low), H(y1 - 0.7), 0.02, DARK); const n = 9, x = (L - 1.4) / n, h = (y1 - 0.7 - low) / 3; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) m.panel('glass', f, 0.74 + i * x, 0.66 + (i + 1) * x, H(low + k * h + 0.08), H(low + (k + 1) * h - 0.25), 0.05, '#ffffff', 0.8 + 0.06 * ((i * 5 + k) % 3), PANE.dark);
    for (let i = 1; i < 27; i++) m.slab('stone', f, 0.7 + (i * (L - 1.4)) / 27 - 0.04, 0.7 + (i * (L - 1.4)) / 27 + 0.04, H(low), H(y1 - 0.7), 0.05, 0.4, FIN, 1, false);
  }
  for (const [j, f] of [w[1], w[3]].entries()) {
    const L = f.len, n = Math.round((L - 3) / 1.35), x = (L - 3) / n, floor = (y1 - y0 - 0.8) / 3; for (let k = 1; k < 3; k++) m.panel('stone', f, 0, L, H(y0 + 0.4 + k * floor), H(y0 + 0.46 + k * floor), 0.02, JOINT); for (let i = 0; i <= n; i += 4) m.panel('stone', f, 1.5 + i * x - 0.03, 1.5 + i * x + 0.03, H(y0 + 0.2), H(y1 - 0.35), 0.02, JOINT);
    for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const s = pick(i + seed * 31, k + j * 7); if (s < 0.17) continue; const y = y0 + 0.4 + k * floor, lo = [0.75, 1.15, 1.6][Math.floor(pick(i + seed, k * 3 + j) * 3)], hi = [2.75, 3.1, 3.5][Math.floor(pick(k + j * 5, i + seed * 2) * 3)]; m.panel('glass', f, 1.5 + i * x + 0.05, 1.5 + (i + 1) * x - 0.05, H(y + lo), H(y + hi), 0.04, '#ffffff', 0.84 + 0.12 * s, PANE.one); }
  }
}
