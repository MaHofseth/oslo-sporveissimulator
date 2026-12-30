/** The arena at Fornebu: a hall for football and concerts in a shell of silver cloth that bulges between its ribs, with a long block of offices along one side. The side away from the roundabout follows the one towards it. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

type Pt = [number, number];
/** How far the roof has fallen from its top at some places across the hall and along it, from the laser. */
const ACROSS: readonly Pt[] = [[-51, 9.6], [-45, 8.4], [-40, 7], [-35, 5.9], [-25, 3.1], [-10, 1], [5, 0], [15, 0], [25, 1], [35, 2], [45, 4], [50, 5], [55, 7], [60, 8.2], [68, 11]], ALONG: readonly Pt[] = [[0, 0], [45, 0.2], [50, 1], [55, 2], [60, 3], [65, 4], [70, 5.4], [79, 7.6]];
const read = (t: readonly Pt[], x: number): number => { for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, p] = t[i - 1], [b, q] = t[i]; return p + ((q - p) * Math.max(0, x - a)) / (b - a); } return t[t.length - 1][1]; };
const TOP = 34, roof = ([u, v]: Pt): number => TOP - read(ACROSS, v) - read(ALONG, Math.abs(u));

export function arena(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), SKIN = '#b4babf', RIB = '#8e959a', PALE = '#cdd2d5', DARK = '#5d6265', ROOF = '#bcbfbe';
  // The outline, its long sides cut into bays.
  const C: readonly Pt[] = [[-57.8, -50.5], [58.2, -50.5], [67.9, -48.1], [75.2, -40.5], [78, -30.4], [77.8, 46.9], [75.1, 57], [67.6, 64.5], [57.7, 67.2], [-58.1, 66.8], [-67.9, 64], [-75.2, 56.5], [-78, 46.6], [-77.6, -30.8], [-74.6, -40.9], [-67.5, -48.1]], P: Pt[] = [];
  C.forEach((a, i) => { const b = C[(i + 1) % C.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 11)); for (let k = 0; k < n; k++) P.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); });
  /** The outline drawn `d` metres in. */
  const inner = ([u, v]: Pt, d: number): Pt => [u * (1 - d / 78), 8 + (v - 8) * (1 - d / 59)], N = P.length;
  const rings = [0.9, 5, 11, 18, 27, 38, 50].map((d) => P.map((p) => inner(p, d))); for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, q = [rings[r][i], rings[r][j], rings[r + 1][j], rings[r + 1][i]]; m.tilt(q.map((p): [number, number, number] => [p[0], p[1], roof(p)]), ROOF); }
  { const last = rings[rings.length - 1]; for (let i = 0; i < N; i++) { const a = last[i], b = last[(i + 1) % N]; m.tilt([[a[0], a[1], roof(a)], [b[0], b[1], roof(b)], [0, 8, TOP]], ROOF); } }
  // The shell: it leans out from its foot, stands up, and bends in under the edge of the roof.
  const FOOT = 6.4; for (let i = 0; i < N; i++) {
    const a = P[i], b = P[(i + 1) % N]; if (a[1] < -50 && b[1] < -50) continue; const ya = roof(inner(a, 0.9)), yb = roof(inner(b, 0.9)), a1 = inner(a, 1.5), b1 = inner(b, 1.5), a2 = inner(a, 0.9), b2 = inner(b, 0.9), f = House.face(a, b), L = f.len;
    m.tilt([[...a1, FOOT], [...b1, FOOT], [...b, 11], [...a, 11]], SKIN); m.shape('stone', f, [[0, H(11)], [L, H(11)], [L, H(yb - 1.5)], [0, H(ya - 1.5)]], 0, SKIN); m.tilt([[...a, ya - 1.5], [...b, yb - 1.5], [...b2, yb], [...a2, ya]], PALE);
    for (const y of [14, 17.2]) if (y < Math.min(ya, yb) - 2) m.panel('stone', f, 0, L, H(y), H(y + 0.05), 0.02, RIB); m.slab('stone', f, -0.12, 0.12, H(11), H(ya - 1.5), 0, 0.16, RIB); if (L > 9.5) { const w = L * 0.2, t = (x: number): number => ya + ((yb - ya) * x) / L - 1.5; m.shape('stone', f, [[0.2, H(t(0.2) - 3.4)], [w * 0.7, H(t(w) - 2.9)], [w * 1.25, H(t(w * 1.25) - 1.6)], [w * 1.4, H(t(w * 1.4))], [0.2, H(t(0.2))]], 0.05, PALE); }
    // The floor on the ground, set back under it, with pillars, a strip of glass and doors.
    const a3 = inner(a, 3.2), b3 = inner(b, 3.2), g = House.face(a3, b3); m.tilt([[...b1, FOOT], [...a1, FOOT], [...a3, FOOT], [...b3, FOOT]], '#6f7578'); m.panel('stone', g, 0, g.len, H(-4), H(FOOT), 0, DARK); m.post(...inner(a, 1.8), H(-4), H(FOOT), 0.4, '#9ba1a4', 8);
    if (L > 7) { m.lights(g, 0.8, g.len - 0.8, 4, (g.len - 1.6) / 4 - 0.12, 4, 5.2, PANE.dark); m.slab('stone', g, g.len / 2 - 2.6, g.len / 2 + 2.6, H(-0.5), H(3), 0, 0.12, '#3c4143'); for (const s of [-1.3, 0, 1.3]) m.panel('stone', g, g.len / 2 + s - 0.03, g.len / 2 + s + 0.03, H(-0.5), H(3), 0.13, '#767c7f'); }
  }
  m.prism(P.map((p) => inner(p, 3.2)), H(-4), H(FOOT)); m.prism(P.map((p) => inner(p, 0.5)), H(FOOT), H(20.5));
  for (const [f, x] of [[House.face([78, -30.4], [77.8, 46.9]), 46], [House.face([-78, 46.6], [-77.6, -30.8]), 31]] as const) m.sign(f, x, 8.9, 2.3, 'Unity Arena', '#f2f4f5', { middle: true, out: 0.35, bold: 0.9 });
  for (const [u, v] of [[-36, 12], [0, 12], [36, 12], [0, -14]]) for (let k = -4; k <= 4; k++) m.box('stone', [u + k * 2.2 - 0.8, v - 0.7, u + k * 2.2 + 0.8, v + 0.7], H(roof([u + k * 2.2, v]) - 0.4), H(roof([u + k * 2.2, v]) + 0.5), '#d9dcdc');
  offices(m); return m;
}

/** The block of offices: a frame of dark grey, with a white one in it round four rows of windows. */
function offices(m: House): void {
  const H = (y: number): number => m.h(y), GREY = '#666a6c', WHITE = '#e4e5e3', C: Coat = { wall: GREY, roof: '#54585a', edge: '#4c5052' }, w = m.flatted(box(-57.8, -67.2, 58.2, -50.5), 25.2, C), f = w[0], L = f.len;
  const row = (g: Face, x0: number, x1: number, y0: number, y1: number, wide: number, css = '#ffffff'): void => { const n = Math.max(1, Math.round((x1 - x0) / wide)), d = (x1 - x0) / n; for (let i = 0; i < n; i++) m.panel('glass', g, x0 + i * d + 0.06, x0 + (i + 1) * d - 0.06, H(y0), H(y1), 0.36, css, 0.86 + 0.05 * ((i * 5 + Math.round(y0)) % 3), PANE.one); };
  m.panel('stone', f, 1.5, L - 1.5, H(-0.5), H(6.2), 0.03, '#3a4144'); row(f, 1.8, L - 1.8, 0, 2.8, 1.5); row(f, 1.8, L - 1.8, 3, 5.9, 1.5); for (let x = 1.6; x < L; x += 7.52) m.slab('stone', f, x - 0.35, x + 0.35, H(-4), H(6.4), 0, 0.7, '#8c9194');
  m.slab('stone', f, 2.4, L - 2.4, H(6.4), H(21), 0, 0.3, WHITE); for (let k = 0; k < 4; k++) { const y = 7.6 + k * 3.45; m.panel('stone', f, 3.6, L - 3.6, H(y - 0.05), H(y + 2.05), 0.33, '#50575a'); row(f, 3.7, L - 3.7, y, y + 2, 1.42); }
  m.panel('stone', f, 1.5, L - 1.5, H(21.3), H(23.9), 0.03, '#3a4144'); row(f, 1.8, L - 1.8, 21.4, 23.8, 1.9); for (const [a, b, p, q] of [[0, 1.2, -4, 25.2], [L - 1.2, L, -4, 25.2], [0, L, 24, 25.2]]) m.slab('stone', f, a, b, H(p), H(q), 0, 0.75, GREY);
  for (const g of [w[1], w[3]]) { const far = g === w[1]; for (let y = 1.5; y < 24; y += 2.4) m.panel('stone', g, 0, g.len, H(y), H(y + 0.05), 0.02, '#55595b'); const a = far ? g.len - 5.6 : 0.2, b = far ? g.len - 0.2 : 5.6; m.panel('stone', g, a, b, H(0), H(24.4), 0.05, '#454c4f'); for (let k = 0; k < 7; k++) row(g, a + 0.1, b - 0.1, 0.4 + k * 3.45, 3.4 + k * 3.45, 1.3); }
  for (const [u0, u1, v0, v1, y] of [[-40, -29, -60, -53, 28], [-12, 0, -57, -52, 27.3], [10, 24, -58, -53, 28.2], [47, 57, -57, -51, 27.4]]) m.flatted(box(u0, v0, u1, v1), y, { wall: '#6f7578', roof: '#5d6163', edge: '#7e8487' }, 25);
}
