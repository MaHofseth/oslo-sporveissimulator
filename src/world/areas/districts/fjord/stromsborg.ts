/** Strømsborg on Bygdøy: a white villa of wood from the 1850s, two tall floors and an attic with small windows in pairs, and a veranda of glass at one end. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

export function stromsborg(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), WHITE = '#e8eaeb', LINE = '#ccd1d4', TRIM = '#f4f5f4', FOOT = '#dcdcd6', C: Coat = { wall: WHITE, roof: '#55585a', edge: '#c4c8ca', over: 0.45 };
  /** A window in a white frame, with a small pointed roof over it. */
  const light = (f: Face, x: number, y0: number, y1: number): void => { m.lights(f, x - 0.5, x + 0.5, 1, 1, y0, y1, PANE.nine, TRIM, 0.05); m.slab('stone', f, x - 0.72, x + 0.72, H(y1 + 0.2), H(y1 + 0.3), 0, 0.2, TRIM); m.shape('stone', f, [[x - 0.72, H(y1 + 0.3)], [x + 0.72, H(y1 + 0.3)], [x, H(y1 + 0.52)]], 0.18, TRIM); };
  const dress = (f: Face, top: number): void => { const L = f.len; m.panel('stone', f, 0, L, H(-4), H(0.95), 0.05, FOOT); m.boards(f, 1.1, top, LINE, { step: 0.24, wide: 0.03, k: 0.95 }); for (const [y, h, d] of [[0.95, 0.12, 0.12], [3.85, 0.1, 0.08], [4.65, 0.1, 0.1]]) m.slab('stone', f, 0, L, H(y), H(y + h), 0, d, TRIM); for (const x of [0, L - 0.2]) m.slab('stone', f, x, x + 0.2, H(0.95), H(top), 0, 0.07, TRIM); };
  const w = m.hipped([-8.2, -4.3, 10.5, 4.3], 9.7, 10.7, C); m.panel('stone', w[3], 0.1, 8.5, H(8.2), H(8.3), 0.05, TRIM);
  for (const f of w) { const L = f.len; dress(f, 9.6); m.slab('stone', f, 0, L, H(8.15), H(8.3), 0, 0.1, TRIM); for (let x = 0.25; x < L - 0.1; x += 0.3) m.slab('stone', f, x, x + 0.14, H(7.98), H(8.15), 0, 0.07, TRIM); }
  const pair = (f: Face, x: number): void => { m.lights(f, x - 0.62, x + 0.62, 2, 0.4, 8.75, 9.2, PANE.one, TRIM, 0.05); }, cellar = (f: Face, x: number): void => { m.lights(f, x - 0.6, x + 0.6, 2, 0.4, 0.25, 0.65, PANE.dark, '#c9c9c2', 0.08); };
  // The two long sides: five windows across, and the door in the middle towards the garden.
  for (const [f, front] of [[w[0], true], [w[2], false]] as const) { const L = f.len, at = (k: number): number => (front ? k : 1 - k) * L; for (const k of [0.11, 0.335, 0.505, 0.665, 0.875]) { light(f, at(k), 4.95, 6.95); pair(f, at(k)); if (k !== 0.505) { light(f, at(k), 1.5, 3.3); cellar(f, at(k)); } } for (const k of [0.225, 0.77]) m.slab('stone', f, at(k) - 0.09, at(k) + 0.09, H(0.95), H(9.6), 0, 0.09, TRIM);
    const x = at(0.505); m.slab('stone', f, x - 0.75, x + 0.75, H(0.9), H(3.5), 0, 0.1, TRIM); m.panel('stone', f, x - 0.55, x + 0.55, H(0.95), H(3.2), 0.13, '#dfe2e3'); m.panel('stone', f, x - 0.015, x + 0.015, H(0.95), H(3.2), 0.14, '#9aa0a3'); m.shape('stone', f, [[x - 0.85, H(3.5)], [x + 0.85, H(3.5)], [x, H(3.8)]], 0.2, TRIM);
    for (let i = 0; i < 4; i++) { const r = 1.9 - i * 0.36; m.slab('stone', f, x - 0.8 - (r - 0.8) * 0.5, x + 0.8 + (r - 0.8) * 0.5, H(-1), H(0.22 + i * 0.2), 0, r, '#a08d84'); } }
  for (const k of [0.24, 0.76]) for (const [a, b] of [[1.5, 3.3], [4.95, 6.95]]) light(w[1], k * w[1].len, a, b); for (const k of [0.2, 0.5, 0.8]) { pair(w[1], k * w[1].len); if (k !== 0.5) cellar(w[1], k * w[1].len); }
  // The veranda: glass in white bars on both floors, with a flat roof over it.
  const v = m.hipped([-10.5, -3.8, -8.2, 3.8], 7.6, 8.2, { ...C, roof: '#8a4a3a', over: 0.3 }); for (const f of [v[0], v[2], v[3]]) { const L = f.len, n = Math.max(2, Math.round(L / 1.1)), d = (L - 0.3) / n; dress(f, 7.5); for (let i = 0; i < n; i++) for (const [a, b] of [[1.6, 3.6], [5.1, 7.1]]) { const x = 0.15 + i * d; m.panel('glass', f, x + 0.06, x + d - 0.06, H(a), H(b), 0.06, '#ffffff', 0.9, PANE.nine); m.slab('stone', f, x - 0.05, x + 0.05, H(a - 0.1), H(b + 0.1), 0, 0.1, TRIM); } }
  m.chimney(1.6, 0.6, 10.2, 11.4, '#8d8f8e', 0.35); m.chimney(4.4, 0.6, 10.2, 11.2, '#c9c9c4', 0.3); return m;
}
