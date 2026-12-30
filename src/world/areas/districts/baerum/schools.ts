/** Nadderudhallen, sports halls of concrete with blocks of red brick at the doors, and Ringstabekk skole of weathered wood and white panels round its courts. Sides without a photograph follow the ones that have one. */
import type { Face } from '../../../landmarks/builder';
import type { Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

/** Glass between bars, from x0 to x1 and y0 to y1, with panes about `wide` by `high`. */
const grid = (m: House, f: Face, x0: number, x1: number, y0: number, y1: number, bar: string, wide = 1.6, high = 0.9, out = 0.04): void => {
  if (x1 - x0 < 0.4) return; const n = Math.max(1, Math.round((x1 - x0) / wide)), k = Math.max(1, Math.round((y1 - y0) / high)), w = (x1 - x0) / n, h = (y1 - y0) / k; m.panel('stone', f, x0, x1, m.h(y0), m.h(y1), out, bar);
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) m.panel('glass', f, x0 + i * w + 0.05, x0 + (i + 1) * w - 0.05, m.h(y0 + j * h + 0.04), m.h(y0 + (j + 1) * h - 0.04), out + 0.03, '#ffffff', 0.85 + 0.05 * ((i * 3 + j * 5) % 3), PANE.dark);
};

/** Nadderudhallen. */
export function nadderud(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), CON = '#a5a196', DARK = '#6f6c65', OCHRE = '#c1933f', RED = '#9c4a3c', METAL = '#8f989c', C: Coat = { wall: CON, roof: '#7d7b75', edge: '#7a8185' }; m.deep = 7;
  /** The upper storey of a hall: windows in frames of ochre between piers, and a band of concrete with round holes over them. */
  const upper = (f: Face, y0: number, step = 4.4): void => { const n = Math.round(f.len / step), d = f.len / n; for (let i = 0; i < n; i++) { grid(m, f, i * d + 0.35, (i + 1) * d - 0.35, y0, 8.1, OCHRE, 1.25, 1.6); const x = i * d; m.slab('stone', f, Math.max(0, x - 0.3), x + 0.3, H(y0 - 0.4), H(8.9), 0, 0.5, DARK); m.shape('stone', f, Array.from({ length: 10 }, (_, k): [number, number] => [x + d / 2 + 0.22 * Math.cos((k / 5) * Math.PI), H(9) + 0.22 * Math.sin((k / 5) * Math.PI)]), 0.03, '#4f4d48'); } m.slab('stone', f, 0, f.len, H(8.2), H(8.32), 0, 0.12, DARK); };
  const e = m.flatted(box(4.5, -12.7, 53.2, 17.6), 9.9, C), w = m.flatted(box(-50.4, -5.6, -14, 16.8), 9.6, C); for (const f of e) upper(f, 5.2); for (const f of w) upper(f, 5.2);
  m.flatted(box(-54.8, -5.2, -50.3, -2.4), 3.2, C);
  // The low storey round them, with windows under a beam of concrete.
  const low: Face[] = []; for (const r of [box(-54.2, 16.8, -13.5, 23), box(5, 17.6, 54.8, 23)]) low.push(m.flatted(r, 4.4, C)[2]); const mid = m.flatted(box(-14, -13.1, 4.5, 23), 4.5, C), pool = m.flatted(box(-47, -28.3, -16.9, -13.1), 5, C), link = m.flatted(box(-50, -13.2, -14, -5.6), 4.8, C), back = m.flatted(box(4.5, -16.7, 54.2, -12.7), 4, C);
  for (const f of low) { grid(m, f, 0.6, f.len - 0.6, 0.6, 3.3, OCHRE, 1.4, 2.7); m.slab('stone', f, 0, f.len, H(3.4), H(3.6), 0, 0.2, DARK); for (let x = 4.4; x < f.len - 1; x += 4.4) m.slab('stone', f, x - 0.2, x + 0.2, H(-1), H(4.3), 0, 0.3, CON); }
  for (const f of [pool[0], pool[1], pool[3]]) grid(m, f, 1, f.len - 1, 1.2, 3.9, OCHRE, 1.5, 1.35); grid(m, link[3], 0.8, link[3].len - 0.8, 1, 3.4, OCHRE, 1.4, 1.2); grid(m, back[0], 2, back[0].len - 2, 1.6, 3.2, OCHRE, 1.6, 1.6); for (let x = 5; x < back[0].len; x += 6.5) m.slab('stone', back[0], x - 0.2, x + 0.2, H(-7), H(3.9), 0, 0.25, DARK);
  // Four blocks of brick in front, with a band of glass and metal round the top.
  for (const r of [[4.9, 22.5, 9.1, 28.3], [28.9, 22.5, 33.1, 28.3], [49.3, 22.5, 53.4, 28.1], [-13.5, 22.5, -9.3, 28.3]] as const) { const b = m.flatted(box(r[0], r[1], r[2], r[3]), 5.4, { wall: METAL, roof: '#74797b', edge: '#a3abae' }); for (const f of b) { m.panel('stone', f, 0, f.len, H(-7), H(4.1), 0.05, RED); for (let y = 0.4; y < 4; y += 0.4) m.panel('stone', f, 0, f.len, H(y), H(y + 0.03), 0.06, '#8a3f33'); m.slab('stone', f, 0, f.len, H(4.1), H(4.2), 0, 0.12, '#a3abae'); m.panel('glass', f, 0.15, f.len - 0.15, H(4.25), H(4.75), 0.05, '#ffffff', 0.9, PANE.dark); } }
  // The doors: a wall of glass with warm light behind, under a canopy with the name on it.
  { const f = mid[2], x = 6.65; m.panel('stone', f, x - 6.6, x + 6.6, H(-0.2), H(3.4), 0.03, OCHRE); for (let i = 0; i < 8; i++) m.panel('glass', f, x - 5 + i * 1.25 + 0.05, x - 5 + (i + 1) * 1.25 - 0.05, H(0), H(3.2), 0.06, '#f3d9a6', 1, PANE.one);
    m.slab('stone', f, x - 6.1, x + 6.1, H(3.55), H(4), 0, 4.1, '#5c554b'); m.slab('stone', f, x - 6.2, x + 6.2, H(4), H(4.12), 0, 4.2, CON); for (const s of [-4.9, 4.9]) { const p = m.at(f, x + s, 0, 3.4); m.post(p[0], p[2], H(-1), H(3.55), 0.22, '#9b968b', 10); }
    m.sign(f, x, 4.2, 1.02, 'Nadderudhallen', '#c39a4e', { middle: true, out: 3.8, bold: 1 }); }
  return m;
}

/** Ringstabekk skole. */
export function ringstabekk(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), WOOD = '#6d5648', SEAM = '#554136', RAW = '#8a5a3c', WHITE = '#d8dad7', BAR = '#c9cecd', STEEL = '#8d9599', C: Coat = { wall: '#cfd2cf', roof: '#7f8486', edge: STEEL };
  const P: Plan = [[-38, -0.8], [-24.7, -0.8], [-24.7, -15.1], [-31, -15.1], [-31, -33.4], [38, -33.4], [38, -15], [24.8, -15], [24.8, -0.9], [31, -0.9], [31, 17.6], [-38, 17.6]], w = m.flatted(P, 8.1, C);
  /** Weathered boards along a wall. */
  const wood = (f: Face, x0: number, x1: number, y0: number, y1: number, out = 0.1): void => { m.slab('stone', f, x0, x1, H(y0), H(y1), 0, out, WOOD); for (let y = y0 + 0.35; y < y1 - 0.05; y += 0.35) m.panel('stone', f, x0, x1, H(y), H(y + 0.04), out + 0.01, SEAM); };
  const roof = (f: Face, out = 1.2): void => { m.slab('stone', f, 0, f.len, H(7.55), H(7.72), 0, out - 0.05, RAW); m.slab('stone', f, -0.05, f.len + 0.05, H(7.72), H(8.12), 0, out, STEEL); };
  /** Glass in white bars upstairs with a balcony under it. */
  const loggia = (f: Face): void => { grid(m, f, 0.4, f.len - 0.4, 4.4, 7.4, BAR, 1.5, 1); m.slab('stone', f, 0, f.len, H(3.7), H(4.05), 0, 0.9, STEEL); m.slab('stone', f, 0, f.len, H(5), H(5.07), 0.8, 0.87, '#b9c0c2'); for (let x = 0.2; x < f.len; x += 1.4) m.slab('stone', f, x - 0.025, x + 0.025, H(4.05), H(5), 0.81, 0.86, '#b9c0c2'); roof(f); };
  // The court with the doors: glass between two arms, the name on the boards of the left one.
  for (const f of [w[7], w[1]]) { grid(m, f, 0, f.len, -0.1, 7.7, '#4c565b', 1.8, 1.95); const x = f.len * 0.62; m.slab('stone', f, x - 2.3, x + 2.3, H(-0.3), H(3.4), 0, 0.9, '#7b8184'); m.panel('glass', f, x - 1.9, x + 1.9, H(0), H(3), 0.92, '#ffffff', 0.8, PANE.dark); for (const s of [-0.65, 0.65]) m.slab('stone', f, x + s - 0.05, x + s + 0.05, H(0), H(3), 0.9, 0.95, '#2f3436'); }
  for (const f of [w[6], w[8], w[0], w[2]]) { wood(f, 0, f.len, -1, 3.7); loggia(f); }
  { const f = w[6]; m.sign(f, 9, 2.3, 0.5, 'Ringstabekk skole', '#d5d8d6', { middle: true, out: 0.13, bold: 0.5 }); m.slab('stone', f, 1.2, 3.1, H(1), H(2.9), 0, 0.4, STEEL); m.panel('glass', f, 1.55, 2.75, H(1.3), H(2.6), 0.42, '#ffffff', 0.9, PANE.dark); }
  for (const f of [w[9], w[11], w[3]]) { grid(m, f, 0.5, f.len * 0.62, 0.5, 3.2, BAR, 1.6, 0.9); loggia(f); }
  // Towards the terrace: boards with a long band of windows above, glass with white doors below, and two white boxes that stand out.
  const T = w[4], glass = (f: Face): void => { grid(m, f, 0.3, f.len - 0.3, 0.3, 3.1, BAR, 1.7, 0.7); wood(f, 0, f.len, 3.3, 7.7, 0.3); m.slab('stone', f, 0, f.len, H(3.2), H(3.32), 0, 0.3, RAW); m.slab('stone', f, 0, f.len, H(7.7), H(8.12), 0, 0.36, STEEL); };
  glass(T); glass(w[5]); for (const x of [6, 13, 19, 26.4, 35, 39.6, 43.4, 50, 57, 64]) { m.slab('stone', T, x - 0.65, x + 0.65, H(0.1), H(2.9), 0, 0.1, WHITE); m.panel('glass', T, x - 0.35, x + 0.35, H(2.2), H(2.7), 0.12, '#ffffff', 0.8, PANE.dark); }
  const strip = (f: Face, a: number, b: number): void => { for (let n = Math.round((b - a) / 1.75), i = 0; i < n; i++) m.panel('glass', f, a + (i / n) * (b - a) + 0.04, a + ((i + 1) / n) * (b - a) - 0.04, H(5.1), H(5.9), 0.33, '#ffffff', 1, PANE.one); }; strip(T, 24.6, 44.6); strip(T, 53, 65); strip(T, 4, 16); strip(w[5], 3, 14);
  for (const [a, b] of [[-14.3, -6.5], [13.7, 21.4]]) { const t = m.flatted(box(a, -36.6, b, -33.3), 9.1, { wall: WHITE, roof: '#7f8486', edge: STEEL }, 3.3); m.box('stone', [a, -36.6, b, -33.3], H(3.2), H(3.32), RAW); for (const f of [t[0], t[1], t[3]]) { for (const y of [5.2, 7.1]) m.panel('stone', f, 0, f.len, H(y), H(y + 0.04), 0.02, '#aeb1ad'); m.panel('stone', f, f.len / 2 - 0.02, f.len / 2 + 0.02, H(3.35), H(8.8), 0.02, '#aeb1ad'); } m.panel('stone', t[0], 1.6, t[0].len - 1.6, H(5.4), H(6.6), 0.04, '#4e5355'); for (let y = 5.5; y < 6.6; y += 0.2) m.slab('stone', t[0], 1.6, t[0].len - 1.6, H(y), H(y + 0.05), 0, 0.1, '#7b8184'); }
  m.box('stone', [-31, -36.6, 38, -33.4], H(-2), H(0.02), '#7a6555'); m.block([-31, -36.6, 38, -33.4], H(-2), H(0.02));
  // The gymnasium, the room for the fans, and the side towards the back.
  const gym = m.flatted(box(-4, 17.5, 28.4, 36.7), 9.1, { wall: WHITE, roof: '#7f8486', edge: STEEL }), fan = m.flatted(box(-21.3, 8.5, -13.6, 20.7), 9.1, { wall: WHITE, roof: '#7f8486', edge: STEEL }); for (const f of [gym[1], gym[2], gym[3]]) { grid(m, f, 1.5, f.len - 1.5, 6.6, 8.2, BAR, 1.6, 1.6); for (let x = 2.7; x < f.len - 1; x += 2.7) m.panel('stone', f, x - 0.02, x + 0.02, H(-2), H(6.4), 0.02, '#aeb1ad'); }
  grid(m, w[10], 53, 68, 0.6, 3, BAR, 1.6, 0.8); grid(m, w[10], 53, 68, 4.6, 6.8, BAR, 1.6, 1.1); m.panel('stone', fan[2], 1.5, 6.2, H(5.8), H(7.6), 0.04, '#4e5355'); return m;
}
