/** Hydrobygget by Solli plass, the Red Cross in Hausmanns gate, and Historisk museum. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

/** Norsk Hydro's old head office from 1963: fifteen storeys of rough concrete with deep windows, an open strip under its roof, and a lower house behind made the same way. */
export function hydro(site: Site): House {
  const m = new House(site, false), W = '#b3a790', D = '#8d8370', C: Coat = { wall: W, roof: '#86847e', edge: '#5d5a52', over: 0 }; m.deep = 8;
  const pod = m.flatted([[-7.8, -34], [41.4, -34], [41.4, -6.1], [23.6, -6], [23.6, 11.5], [29.4, 11.5], [29.3, 33.8], [0.1, 33.7], [0.2, 13.8], [-7.7, 13.8]], 4.3, { ...C, edge: '#a39985' });
  const t = m.flatted([[4.6, -23.6], [22.7, -23.6], [22.7, 28.6], [4.6, 28.6]], 44.6, C), low = m.flatted([[-32.5, 27.9], [-41.5, 34], [-34.9, 13.4], [-27.4, 3.9], [-22.9, -17.2], [-16.2, -31.2], [-12.4, -23.8], [-8, -23.8], [-7.7, 27.9]], 16.2, { ...C, edge: '#a39985' });
  for (const f of pod) if (f.len > 7) { const n = Math.round(f.len / 2.4); m.panel('stone', f, 0.8, f.len - 0.8, m.h(0.5), m.h(3.1), 0.02, '#575248', 1, PLAIN); for (let i = 0; i < n; i++) m.panel('glass', f, 0.9 + (i / n) * (f.len - 1.8), 0.7 + ((i + 1) / n) * (f.len - 1.8), m.h(0.6), m.h(3), 0.04, '#ffffff', 0.8 + 0.06 * (i % 4), PANE.dark); }
  // The roof floats over a gap, on short posts.
  m.flatted([[7.5, -20], [19.8, -20], [19.8, 25], [7.5, 25]], 46.8, { ...C, wall: '#6d685e' }, 44.5); m.box('stone', [4.2, -24, 23.1, 29], m.h(46.8), m.h(47.3), '#6d675c'); for (const u of [5.2, 22.1]) for (let v = -23; v <= 28.1; v += 5.1) m.box('stone', [u - 0.25, v - 0.25, u + 0.25, v + 0.25], m.h(44.5), m.h(46.8), W); m.flatted([[-21, -10], [-11.5, -10], [-11.5, 14], [-21, 14]], 19.8, C, 16);
  const rows = (f: Face, n: number, y0: number, count: number, x0: number, x1: number): void => { for (let k = 0; k < count; k++) { const y = y0 + k * 2.86; m.panel('stone', f, x0, x1, m.h(y), m.h(y + 1.75), 0.02, '#6a6456', 1, PLAIN); m.slab('stone', f, x0, x1, m.h(y - 0.16), m.h(y), 0, 0.3, W); for (let i = 0; i < n; i++) { const p = x0 + (i / n) * (x1 - x0), q = x0 + ((i + 1) / n) * (x1 - x0); m.panel('glass', f, p + 0.22, q - 0.22, m.h(y + 0.08), m.h(y + 1.7), 0.04, '#ffffff', 0.8 + 0.06 * ((i * 3 + k * 5) % 4), PANE.dark); m.slab('stone', f, p - 0.11, p + 0.11, m.h(y), m.h(y + 1.75), 0, 0.28, W, 0.95, false); } } };
  for (const f of [t[1], t[3]]) { rows(f, 25, 5.6, 13, 0.6, f.len - 0.6); m.panel('glass', f, 0.6, f.len - 0.6, m.h(4.3), m.h(5.2), 0.04, '#ffffff', 0.9, PANE.dark); } for (const f of [t[0], t[2]]) for (let k = 0; k < 13; k++) for (const dy of [0, 0.5, 1]) m.panel('stone', f, f.len / 2 - 3.4, f.len / 2 + 3.4, m.h(6.2 + k * 2.86 + dy), m.h(6.45 + k * 2.86 + dy), 0.03, D, 0.6, PLAIN);
  for (const f of low) if (f.len > 9) rows(f, Math.round(f.len / 2.3), 1.6, 5, 0.6, f.len - 0.6); return m;
}

/** The Red Cross: a tower of red brick on the corner with its entrance cut out below, and lower wings under a storey of dark metal set back. */
export function redcross(site: Site): House {
  const m = new House(site), C: Coat = { wall: '#c98471', layer: 'brick', roof: '#55585b', edge: '#3f4447', over: 0.08, foot: '#8a857d' }, METAL: Coat = { wall: '#4a4f53', roof: '#55585b', edge: '#3a3f42', over: 0.25 }, DARK = '#3a4043'; m.deep = 5;
  const a = m.flatted([[-31.4, -24.6], [12.4, -24.6], [12.4, -6.3], [-26, -6.2], [-26, -9.5], [-31.4, -9.5]], 11.4, C), b = m.flatted([[12, -8], [28.6, -8], [31.5, 24.6], [16.9, 25.6], [13.2, 23.7]], 13.9, C); m.flatted([[-31, -24.2], [12.4, -24.2], [12.4, -7.5], [-25, -7.5], [-25, -16.5], [-31, -16.5]], 14.3, METAL, 11.3); m.flatted([[12, -6], [26.9, -6], [29.2, 20], [14.6, 21]], 17.3, METAL, 13.8);
  const c = m.flatted([[12.3, -25.4], [27.2, -25.9], [28.1, -7], [12.3, -7]], 17.4, C); m.flatted([[13.3, -24], [26, -24.4], [26.8, -8], [13.3, -8]], 20.4, METAL, 17.3);
  const ribbon = (f: Face, x0: number, x1: number, rows: readonly number[]): void => { const n = Math.round((x1 - x0) / 3.4); for (const y of rows) { m.slab('stone', f, x0, x1, m.h(y - 0.35), m.h(y - 0.2), 0, 0.08, '#b9aa9c'); for (let i = 0; i < n; i++) m.lights(f, x0 + (i / n) * (x1 - x0), x0 + ((i + 1) / n) * (x1 - x0), 1, 2.8, y, y + 1.7, PANE.ribbon, DARK); } };
  ribbon(a[0], 1, a[0].len - 1, [1.2, 4.7, 8.2]); ribbon(a[2], 1, a[2].len - 1, [1.2, 4.7, 8.2]); ribbon(b[1], 1.5, b[1].len - 1, [1.2, 4.7, 8.2, 11.2]); ribbon(b[3], 1, b[3].len - 1, [1.2, 4.7, 8.2, 11.2]);
  for (const f of [c[0], c[1]]) { const l = f.len; m.panel('stone', f, f === c[0] ? l - 5.4 : 0.6, f === c[0] ? l - 0.6 : 5.4, m.h(0), m.h(6.2), 0.05, '#2d3235', 1, PLAIN); m.panel('glass', f, f === c[0] ? l - 5 : 1, f === c[0] ? l - 1 : 5, m.h(0.1), m.h(5.2), 0.08, '#ffffff', 0.9, PANE.dark); const p = f === c[0] ? l - 6.5 : 0.7; m.lights(f, p, p + 5.8, 1, 5.4, 7, 9, PANE.ribbon, DARK); for (const [y, z] of [[4.6, 6.2], [7.6, 9.2], [10.6, 12.3], [13.8, 15.5]]) m.lights(f, 0.8, l - 0.8, 5, 1.1, y > 5 && y < 9.5 ? 10.6 : y, y > 5 && y < 9.5 ? 12.3 : z, PANE.nine, DARK); }
  m.panel('stone', c[1], 6.2, 7.4, m.h(5), m.h(15), 0.3, '#e9e6e0', 1, PLAIN); m.sign(c[0], 6, 3.4, 0.55, 'NORGES RØDE KORS', '#efe9e0', { middle: true, bold: 0.5 }); const x = 27, v = -25; m.tube([{ p: [x, m.h(20.3), v + 1], r: 0.07 }, { p: [x, m.h(24.8), v + 1], r: 0.04 }], '#e6e7e6', 5); return m;
}

/** Historisk museum by Henrik Bull (1902): yellow brick over a foot of granite, round turrets on its corners, and tall windows with round heads on the upper floor. */
export function historisk(site: Site): House {
  const m = new House(site), T = '#cdb07c', S = '#a9a195', C: Coat = { wall: '#f0c283', layer: 'brick', roof: '#5f6466', metal: true, edge: '#8a7a58', over: 0.45, foot: S }; m.deep = 4;
  const long = m.hipped([-1.4, -27.7, 11.3, 27.6], 11.6, 13.8, C, undefined, 40), wing = m.hipped([-14, -27.7, 11.3, -15.8], 11.9, 14.2, C, undefined, 14), mid = m.hipped([0, -7.4, 13.9, 7.5], 14.6, 17, C, undefined, 5), s1 = m.flatted([[-2.6, 5.6], [5, 5.6], [5, 13], [-2.6, 12.9]], 15.7, C), s2 = m.flatted([[-2.1, -12.8], [5, -12.8], [5, -5.6], [-2.1, -5.6]], 15.7, C);
  const storeys = (f: Face, x0: number, x1: number, n: number, up = 0): void => {
    m.slab('stone', f, 0, f.len, m.h(1.9), m.h(2.15), 0, 0.18, S); m.slab('stone', f, 0, f.len, m.h(6.1), m.h(6.4), 0, 0.14, T); m.slab('brick', f, 0, f.len, m.h(10.6 + up), m.h(11.5 + up), 0, 0.2, '#f0c283'); for (let x = 0.2; x < f.len - 0.2; x += 0.55) m.slab('stone', f, x, x + 0.26, m.h(10.2 + up), m.h(10.6 + up), 0, 0.17, T, 0.9, false);
    for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) / n) * (x1 - x0); m.arched(f, x, 1.5, 0.4, 1.6, '#3b4347', S); for (const d of [-0.62, 0.62]) { m.arched(f, x + d, 0.95, 2.9, 5.3, PANE.nine, T); m.arched(f, x + d, 0.95, 6.9, 9.7 + up, PANE.nine, T); } }
  };
  storeys(long[1], 2.2, 19.4, 5); storeys(long[1], 35.9, 53.4, 5); storeys(long[2], 1, 11.6, 3); storeys(long[3], 1.4, 14, 3); storeys(wing[0], 2, 23.4, 6); storeys(wing[3], 1.4, 10.4, 3); storeys(wing[2], 13.4, 24, 3); storeys(mid[1], 1.6, 13.3, 3, 2.6); for (const f of [s1[3], s2[3]]) for (const y of [3, 7, 11]) m.lights(f, 0.8, f.len - 0.8, 2, 1.2, y, y + 2.4, PANE.nine, T);
  // Round turrets, the two by the entrance higher than the wall behind.
  for (const [u, v, y, r] of [[13.6, -7.2, 16.6, 1.5], [13.6, 7.2, 16.6, 1.5], [11, -27.4, 12.6, 1.7], [-13.7, -27.4, 12.6, 1.5], [11, 27.3, 12.4, 1.5]] as const) { m.lathe('brick', [u, v], [[r, site.ground - 3], [r, m.h(y - 1.6)]], '#f0c283', 14); m.lathe('stone', [u, v], [[r + 0.02, m.h(y - 1.6)], [r + 0.12, m.h(y - 1.3)], [r + 0.12, m.h(y - 0.2)], [r + 0.2, m.h(y)], [0.2, m.h(y + 0.7)], [0, m.h(y + 0.8)]], T, 14); m.lathe('stone', [u, v], [[r + 0.12, site.ground - 3], [r + 0.12, m.h(2)], [r, m.h(2.2)]], S, 14); }
  { const f = mid[1], x = f.len / 2; m.panel('stone', f, x - 1.9, x + 1.9, m.h(-0.5), m.h(5.2), 0.12, S, 1, PLAIN); m.arched(f, x, 2.2, 0.2, 4.6, '#4a3524', S, 0.18); for (let i = 0; i < 5; i++) m.slab('stone', f, x - 2.6, x + 2.6, m.h(-1.2), m.h(0.1 - i * 0.22), i * 0.35, i * 0.35 + 0.35, S); m.sign(f, x, 5.6, 0.5, 'HISTORISK MUSEUM', '#6b5a3a', { middle: true, out: 0.06, bold: 0.5 }); }
  m.chimney(4, 20, 13.4, 15.2, '#c99c5e'); m.chimney(5, -20.5, 14, 16, '#c99c5e'); return m;
}
