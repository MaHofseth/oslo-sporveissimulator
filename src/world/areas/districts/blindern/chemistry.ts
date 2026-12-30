/** Kjemibygningen at Blindern: blocks of red brick with flat roofs and long bands of windows, built round light yards down the slope. The sides towards the yards and the hill are guessed. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

const BRICK: Coat = { wall: '#c4785f', layer: 'brick', roof: '#6b6a67', edge: '#4d4a47' }, YARD: Coat = { ...BRICK, wall: '#c9826a' };
type Wall = ReturnType<House['flatted']>[number];

/** Bands of windows along a wall: `n` storeys of 3.5 m, the uppermost a tall edge of brick below the roof at `y`. */
function bands(m: House, f: Wall, y: number, n: number, a = 1.1, b = f.len - 1.1): void {
  const k = Math.max(1, Math.round((b - a) / 1.45)), w = (b - a) / k;
  for (let i = 0; i < n; i++) {
    const t = y - 3 - i * 3.5; m.panel('stone', f, a - 0.08, b + 0.08, m.h(t - 1.58), m.h(t + 0.08), 0.02, '#2f3633'); m.slab('stone', f, a - 0.1, b + 0.1, m.h(t - 1.68), m.h(t - 1.56), 0, 0.09, '#8d8a84');
    for (let j = 0; j < k; j++) { const blind = (j * 7 + i * 5 + Math.round(f.len)) % 5 < 2; m.panel('glass', f, a + j * w + 0.05, a + (j + 1) * w - 0.05, m.h(t - 1.5), m.h(t), 0.04, '#ffffff', blind ? 1 : 0.9, blind ? PANE.curtain : j % 3 ? PANE.one : PANE.room); }
  }
}
/** What stands on a flat roof: a hut for the fans, and pipes. */
const fans = (m: House, u: number, v: number, y: number): void => { m.box('stone', [u - 2.2, v - 1.4, u + 2.2, v + 1.4], m.h(y - 0.3), m.h(y + 1.1), '#8c8f90'); for (const d of [3.2, 4.1]) m.lathe('stone', [u + d, v], [[0.3, m.h(y - 0.3)], [0.3, m.h(y + 1.3)], [0.42, m.h(y + 1.35)], [0, m.h(y + 1.6)]], '#a2a5a6', 8); };

export function chemistry(site: Site): House {
  const m = new House(site, false), E = 6.3; m.deep = 7;
  const west = m.flatted(box(-39.1, -20.3, -25.5, 20.3), 13, BRICK), east = m.flatted(box(-9, -20.3, 4.6, 20.3), 13, BRICK), a = m.flatted(box(-25.5, -20.3, -9, -10), 13, BRICK), b = m.flatted(box(-25.5, 10, -9, 20.3), 13, BRICK); m.flatted(box(4.6, -13.6, E, 13.6), 12.4, BRICK);
  bands(m, west[3], 13, 3); for (const [p, q, s] of [[west[0], east[0], a[0]], [east[2], west[2], b[2]]]) { bands(m, p, 13, 3, 1.1, p.len); bands(m, q, 13, 3, 0, q.len - 1.1); bands(m, s, 13, 3, 0, s.len); }
  for (const f of [House.face([4.62, -20], [4.62, -13.8]), House.face([4.62, 13.8], [4.62, 20])]) bands(m, f, 13, 2, 0.6, 5.6); bands(m, House.face([6.32, -13], [6.32, 13]), 12.4, 1);
  // The yard, a storey deeper than the street, with lower rooms along two of its sides.
  m.cap(box(-25.5, -10, -9, 10), m.h(-3.6), '#77766f'); for (const [p, i] of [[box(-25.5, -10, -9, -7.5), 2], [box(-25.5, 7.5, -9, 10), 0]] as const) bands(m, m.flatted(p, 10.2, YARD)[i], 10.2, 3); bands(m, west[1], 13, 4, 13.3, 27.3); bands(m, east[3], 13, 4, 13.3, 27.3);
  // The lecture halls towards the hill: low, with a higher middle.
  const low = m.flatted(box(4.6, -20.3, 39.1, 20.3), 4.3, BRICK); m.flatted(box(8.8, -13.6, 34.6, 13.6), 6.5, BRICK, 4); bands(m, low[0], 5.2, 1, 3, 16); bands(m, low[2], 5.2, 1, 18.4, 31.4); bands(m, low[1], 5.2, 1, 4, 14); { const f = low[1]; m.panel('stone', f, 18, 24, m.h(0), m.h(2.9), 0.03, '#2f3633'); m.lights(f, 18.1, 23.9, 4, 1.35, 0.1, 2.8, PANE.room); m.porch(f, 17.4, 24.6, 3.3, 1.6, '#4d4a47', '#6b6a67'); }
  fans(m, -33, 4, 13); fans(m, -17, 15, 13); fans(m, -4, -12, 13); return m;
}

export function chemistryhall(site: Site): House {
  const m = new House(site, false); m.deep = 7;
  const w = m.flatted(box(-22, -20.4, -9, 20.4), 17, BRICK), e = m.flatted(box(9, -20.4, 22, 20.4), 17, BRICK), n = m.flatted(box(-9, -20.4, 9, -10), 16.95, BRICK), s = m.flatted(box(-9, 10, 9, 20.4), 16.95, BRICK);
  bands(m, w[3], 17, 5); bands(m, e[1], 17, 4); for (const [p, q, r] of [[w[0], e[0], n[0]], [e[2], w[2], s[2]]]) { bands(m, p, 17, 4, 1.1, p.len); bands(m, q, 17, 4, 0, q.len - 1.1); bands(m, r, 17, 4, 0, r.len); }
  m.cap(box(-9, -10, 9, 10), m.h(0.4), '#77766f'); for (const [p, i] of [[box(-9, -10, 9, -6.6), 2], [box(-9, 6.6, 9, 10), 0]] as const) bands(m, m.flatted(p, 14.3, YARD)[i], 14.3, 4); bands(m, w[1], 17, 4, 14, 26.8); bands(m, e[3], 17, 4, 14, 26.8);
  fans(m, -15, -6, 17); fans(m, 14, 8, 17); return m;
}

export function chemistrylow(site: Site): House {
  const m = new House(site, false); m.deep = 5; for (const f of m.flatted(box(-16.9, -11.4, 16.9, 11.4), 13, BRICK)) bands(m, f, 13, 3); fans(m, -8, 0, 13); fans(m, 7, 3, 13); return m;
}
