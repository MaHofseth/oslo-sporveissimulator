/** Vega scene in Hausmanns gate, Blitzhuset in Pilestredet, and the house of the German congregation in Eilert Sundts gate. */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

/** The cinema: a front of glass between red ribs, and red sheets of metal round the rest. */
export function vega(site: Site): House {
  const m = new House(site), R = '#9c2430', D = '#7c1b26', L = '#c04450', C: Coat = { wall: R, roof: '#6f6a69', edge: D, over: 0.05 }; m.deep = 4;
  const main: Plan = [[-14.2, -14], [14.5, -14], [17.9, 8.1], [10.6, 9.4], [1.5, 11.1], [-10.8, 13.4]], front: Plan = [[-17.9, -14], [-14.1, -14], [-10.7, 13.4], [-13.9, 14], [-16.7, -5.5]], a = m.flatted(main, 19, C), b = m.flatted(front, 15.5, C); m.tilt([[-10.9, 13.2, 15.6], [-13.4, 13.4, 15.6], [-17.2, -13.4, 15.6], [-14.2, -13.6, 15.6]], '#6f6a69');
  for (const f of a) for (let x = 0.4; x < f.len; x += 0.6) m.slab('stone', f, x, x + 0.1, m.h(0.4), m.h(18.7), 0, 0.1, D, 1, false); for (const [f, t] of [[a[0], 1], [a[1], 0], [a[2], 1], [a[3], 1]] as const) if (t) m.lights(f, 1.5, f.len - 1.5, Math.max(1, Math.round(f.len / 5)), 1.6, 1, 2.8, PANE.room, D, 0.12);
  // The front bends once. Its glass begins over the pavement, under a red band with white strokes.
  const wall = b.filter((f) => { const p = m.at(f, f.len / 2, 0, 0); return f.len > 5 && p[0] < -13.5; }); const last = [...wall].sort((p, q) => m.at(p, 0, 0, 0)[2] - m.at(q, 0, 0, 0)[2])[0];
  for (const f of wall) {
    m.panel('glass', f, 0.3, f.len - 0.3, m.h(0.2), m.h(3.9), 0.04, '#ffffff', 0.95, PANE.room); m.slab('stone', f, 0, f.len, m.h(4), m.h(5.1), 0, 0.5, R); for (let x = 0.5, i = 0; x < f.len - 0.6; x += 0.9, i++) m.rake('stone', f, [x, m.h(4.3 + (i % 3) * 0.1)], [x + 0.45, m.h(4.3 + ((i * 2) % 3) * 0.25)], 0.09, 0.5, 0.53, '#f0e6e4');
    const n = Math.round(f.len / 1.05), c = f === last; for (let i = 0; i < n; i++) { const p = (i / n) * f.len, q = ((i + 1) / n) * f.len; m.panel('glass', f, p, q, m.h(5.2), m.h(c ? 11.4 : 15.2), 0.04, '#ffffff', 0.8 + 0.1 * (i % 3), PANE.dark); m.slab('stone', f, p - 0.05, p + 0.05, m.h(0.2), m.h(4), 0, 0.12, D, 1, false); m.slab('stone', f, p - 0.05, p + 0.05, m.h(5.1), m.h(15.4), 0, 0.42, R, 1, false); } for (const y of [7.4, 9.5, 11.5, 13.5]) m.slab('stone', f, 0, f.len, m.h(y), m.h(y + 0.1), 0, 0.2, R, 1, false);
    if (c) { m.panel('stone', f, 0, f.len, m.h(11.5), m.h(15.4), 0.44, L, 0.92, PLAIN); for (let x = 0.3; x < f.len; x += 0.45) m.slab('stone', f, x, x + 0.06, m.h(11.5), m.h(15.4), 0.4, 0.5, R, 1, false); m.sign(f, f.len - 3.2, 12.6, 1.3, 'VEGA', '#f2ece9', { middle: true, out: 0.56, bold: 0.6 }); }
  }
  for (const f of b.filter((g) => !wall.includes(g) && g.len < 6)) for (let x = 0.3; x < f.len; x += 0.6) m.slab('stone', f, x, x + 0.1, m.h(0.4), m.h(15.2), 0, 0.1, D, 1, false);
  m.box('stone', [-4, -6, 4, 1], m.h(18.9), m.h(19.9), '#8c8f90'); m.box('stone', [8, -9, 11, -5], m.h(18.9), m.h(19.8), '#8c8f90'); return m;
}

/** The youth house on the corner: yellow plaster over a ground floor painted black. */
export function blitz(site: Site): House {
  const m = new House(site), W = '#dcc684', T = '#efe5c4', DARK = '#2e2d2f', C: Coat = { wall: W, roof: '#6a6664', edge: T, over: 0.35, foot: '#7b7770' }; m.deep = 3;
  const p: Plan = [[-7.8, -5.9], [9.4, -5.9], [9.7, 5.7], [-4.6, 5.8], [-9.7, -2.7]], w = m.flatted(p, 12.4, C); const r: Plan = [[-6, -0.6], [9.5, -0.6], [9.6, 0.6], [-4.6, 0.6], [-6, 0]]; m.loft([[-8.1, -6.2], [9.5, -6.2], [9.8, 6], [-4.8, 6.1], [-10, -2.7]], m.h(12.5), r, m.h(14.8), '#6a6664'); m.cap(r, m.h(14.8), '#6a6664');
  for (const f of w) { if (f === w[1]) continue; const n = Math.max(1, Math.round(f.len / 2.35)); for (const [y, z] of [[5.1, 7.3], [8.7, 10.8]]) { m.lights(f, 0.4, f.len - 0.4, n, 1.15, y, z, PANE.nine, T, 0.05); for (let i = 0; i < n; i++) { const x = 0.4 + ((i + 0.5) / n) * (f.len - 0.8); m.slab('stone', f, x - 0.8, x + 0.8, m.h(z + 0.2), m.h(z + 0.4), 0, 0.22, T); } } m.panel('stone', f, 0, f.len, site.ground - 2.8, m.h(3.9), 0.06, DARK, 1, PLAIN); m.slab('stone', f, 0, f.len, m.h(3.9), m.h(4.3), 0, 0.22, T); m.slab('stone', f, 0, f.len, m.h(8), m.h(8.2), 0, 0.14, T); m.slab('stone', f, 0, f.len, m.h(11.7), m.h(12.3), 0, 0.35, T); m.lights(f, 0.4, f.len - 0.4, Math.max(1, Math.round(f.len / 3)), 1.4, 1, 3, PANE.room, '#55524f', 0.09); }
  // Paintings on the black wall, only as fields of colour.
  for (const [f, x, c] of [[w[4], 0.5, '#b8322c'], [w[3], 2.4, '#b8322c'], [w[3], 6.2, '#b9b6ae'], [w[0], 3.2, '#8d6a94']] as const) if (f.len > x + 1.2) m.panel('stone', f, x, Math.min(f.len - 0.2, x + 1.9), m.h(0.5), m.h(3.2), 0.12, c, 1, PLAIN);
  { const f = w[0]; m.panel('stone', f, 8.4, 9.8, m.h(0), m.h(2.9), 0.13, '#6d2a28', 1, PLAIN); } for (const u of [-2, 5]) m.chimney(u, 0, 14.6, 16.2, '#a4573f'); return m;
}

/** A yellow villa from the 1890s with a bay of three sides on its corner, where the German congregation has its hall. */
export function german(site: Site): House {
  const m = new House(site), W = '#d9b765', T = '#f1ead6', C: Coat = { wall: W, roof: '#5f6160', metal: true, edge: T, over: 0.4, foot: '#e2dfd6' }; m.deep = 3;
  const a = m.hipped([-10.1, -5.4, 11.7, 7.7], 9.3, 12.9, C, undefined, 15), hall = m.flatted([[-4.7, -7.7], [11.5, -7.6], [11.6, -5.2], [-4.7, -5.2]], 4.6, C), bay = m.flatted([[-10, -3.9], [-10, 0.7], [-10.7, 0.8], [-11.9, -0.5], [-11.9, -2.6], [-10.5, -3.9]], 9, { ...C, over: 0.15 });
  for (const f of a) { const n = Math.round(f.len / 2.6); if (f !== a[0]) m.lights(f, 0.6, f.len - 0.6, n, 1.1, 1.3, 3.4, PANE.nine, T); m.lights(f, 0.6, f.len - 0.6, n, 1.1, 5.4, 7.6, PANE.nine, T); m.slab('stone', f, 0, f.len, m.h(4.4), m.h(4.7), 0, 0.16, T); m.slab('stone', f, 0, f.len, m.h(8.3), m.h(8.9), 0, 0.22, T); for (const x of [0, f.len - 0.5]) for (let y = 0.6; y < 8.2; y += 0.7) m.slab('stone', f, x, x + 0.5, m.h(y), m.h(y + 0.62), 0, 0.09, W, 1.06, false); }
  for (const f of bay) { if (f.len < 0.9 || f.len > 4) continue; for (const [y, z] of [[1.3, 3.5], [5.2, 7.8]]) m.lights(f, 0.1, f.len - 0.1, 1, Math.min(1.2, f.len - 0.35), y, z, PANE.nine, T); m.slab('stone', f, 0, f.len, m.h(4.3), m.h(4.8), 0, 0.14, T); m.slab('stone', f, 0, f.len, m.h(8.2), m.h(8.9), 0, 0.2, T); }
  { const f = hall[0]; m.lights(f, 0.4, f.len - 0.4, 5, 2.4, 1, 3.5, PANE.room, '#5b4a38'); m.slab('stone', f, 0, f.len, m.h(5.4), m.h(5.5), -0.1, 0.02, '#3b5a45'); for (let x = 0.1; x < f.len; x += 0.3) m.slab('stone', f, x, x + 0.05, m.h(4.6), m.h(5.4), -0.08, -0.03, '#3b5a45', 1, false); }
  for (const x of [4.5, 10.9, 17.3]) m.dormer(a[0], x, 1.7, 9.5, 11.1, -0.9, 2, C, PANE.nine, T); m.chimney(-3, 1.2, 12.3, 14.1, '#a4573f'); m.chimney(5, 1.2, 12.3, 14.1, '#a4573f'); return m;
}
