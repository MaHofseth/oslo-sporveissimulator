/** R5, the ministries' house of 1996 in the bend of Akersgata: columns of brown stone, white frames round the tall windows by the pavement, tiers of glass under curved roofs of zinc, and a round court in the middle of the block. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

type Spot = [number, number];
type F = ReturnType<typeof House.face>;

export function bend(site: Site): House {
  const m = new House(site); m.deep = 9; const H = (y: number): number => m.h(y), STONE = '#a78674', COLUMN = '#b3917c', WHITE = '#e8e4da', ZINC = '#7f8a92', DARK = '#2f3538', PANEL = '#737d85', SLATS = '#4d342b', EDGE = '#8d989f';
  const stone: Coat = { wall: STONE, roof: '#77797a', edge: '#8b7265', over: 0.05 }, zinc: Coat = { wall: '#5c666d', roof: ZINC, edge: EDGE, over: 0.55 };
  /** A line moved `d` metres inwards, to its left. */
  const inset = (l: readonly Spot[], d: number): Spot[] => l.map((p, i): Spot => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - ((b[1] - a[1]) / n) * d, p[1] + ((b[0] - a[0]) / n) * d]; });
  const arc = (r: number, from: number, to: number): Spot[] => Array.from({ length: 13 }, (_, i): Spot => { const a = ((from + ((to - from) * i) / 12) * Math.PI) / 180; return [-9 + r * Math.cos(a), 12 + r * Math.sin(a)]; });
  /** A row of glass between y0 and y1 with a bar every metre and a half. */
  const glass = (f: F, y0: number, y1: number): void => { if (f.len < 0.8) return; m.panel('stone', f, 0, f.len, H(y0), H(y1), 0.02, DARK); const n = Math.max(1, Math.round(f.len / 1.5)), w = f.len / n; for (let i = 0; i < n; i++) m.panel('glass', f, i * w + 0.06, (i + 1) * w - 0.06, H(y0 + 0.1), H(y1 - 0.1), 0.04, '#bccbd3', 0.9, PANE.one); };
  /** The two floors by the pavement: tall windows in frames of white stone. `split`: a lintel between the floors. */
  const street = (f: F, wide: number, split: boolean): void => { const n = Math.max(1, Math.round(f.len / wide)), w = f.len / n; for (let i = 0; i < n; i++) { const a = i * w + 0.45, b = (i + 1) * w - 0.45; m.panel('stone', f, a, b, H(-3), H(6.7), 0.1, WHITE); m.panel('stone', f, a + 0.32, b - 0.32, H(0.9), H(6.3), 0.12, DARK); if (!split) { m.panel('glass', f, a + 0.4, b - 0.4, H(1), H(6.2), 0.14, '#9fb1ba', 0.9, PANE.two); continue; } m.panel('glass', f, a + 0.4, b - 0.4, H(3.9), H(6.2), 0.14, '#9fb1ba', 0.9, PANE.three); m.panel('stone', f, a, b, H(-3), H(3.6), 0.13, WHITE); m.panel('glass', f, a + 0.7, b - 0.7, H(1), H(3.2), 0.16, '#8fa0a8', 0.85, PANE.two); } if (split) m.slab('stone', f, 0, f.len, H(3.55), H(3.75), 0, 0.24, '#6b4a3f'); };
  /** Floors of windows in pairs, with grey sheets between them. */
  const pairs = (f: F, ys: readonly number[], wide = 3.4): void => { const n = Math.floor(f.len / wide); if (!n) return; const w = f.len / n; for (let i = 0; i < n; i++) { const x = (i + 0.5) * w; m.panel('stone', f, x - 1.05, x + 1.05, H(ys[ys.length - 1]), H(ys[0] + 2.1), 0.02, PANEL); for (const y of ys) for (const s of [-0.56, 0.56]) m.panel('glass', f, x + s - 0.45, x + s + 0.45, H(y), H(y + 2), 0.05, (i * 5 + Math.round(y)) % 4 ? '#b4c4cc' : '#e6e4dc', 0.9, PANE.one); } };

  // ---------- the long front to the south of the entrance ----------
  const south: Spot[] = [[10.6, -41], [13.4, -37.7], [19, -32.3], [25.3, -26.1], [32.1, -18.5], [36.4, -12.9], [40, -7.5], [45, 0.3]], in1: Spot[] = [[31.5, 11.5], [1.5, -28], [-2, -30.5]];
  { const w = m.flatted([...south, ...in1], 23.6, { ...stone, roof: ZINC, edge: EDGE, over: 0.6 });
    w.slice(0, 6).forEach((f, k) => { street(f, 3.3, false); if (k < 1) { pairs(f, [17.4, 14.1, 10.8, 7.5]); glass(f, 20.7, 23.2); return; } for (let y = 7.1; y < 20; y += 3.3) { m.panel('stone', f, 0, f.len, H(y), H(y + 0.85), 0.03, PANEL); glass(f, y + 0.85, y + 3.3); } glass(f, 20.7, 23.2); const n = Math.max(1, Math.round(f.len / 2.6)); for (let i = 0; i <= n; i++) { const x = Math.min(f.len - 0.25, Math.max(0.25, (f.len * i) / n)); m.slab('stone', f, x - 0.27, x + 0.27, H(6.8), H(20.3), 0, 0.55, COLUMN); } m.slab('stone', f, 0, f.len, H(20.2), H(20.7), 0, 0.6, COLUMN); });
    // The entrance: a bay of glass between dark slats, with a door as high as two floors.
    { const f = w[6], l = f.len; for (const [a, b] of [[0.3, 2.3], [l - 2.3, l - 0.3]]) { m.panel('stone', f, a, b, H(6.8), H(22.6), 0.12, SLATS); for (let y = 7.1; y < 22.4; y += 0.45) m.panel('stone', f, a, b, H(y), H(y + 0.12), 0.15, '#6c4a3d'); m.panel('stone', f, a, b, H(-3), H(6.7), 0.1, WHITE); m.panel('glass', f, a + 0.45, b - 0.45, H(1), H(6.2), 0.14, '#9fb1ba', 0.9, PANE.one); }
      for (const x of [0.15, 2.5, l - 2.5, l - 0.15]) m.slab('stone', f, x - 0.25, x + 0.25, H(-3), H(23.4), 0, 0.7, COLUMN); for (let y = 7.1; y < 20; y += 3.3) { m.panel('stone', f, 2.75, l - 2.75, H(y), H(y + 0.8), 0.06, PANEL); m.lights(f, 2.8, l - 2.8, 2, (l - 5.8) / 2, y + 0.8, y + 3.2, PANE.two, DARK, 0.08); } glass(f, 20.7, 23.2); m.slab('stone', f, 2.7, l - 2.7, H(6.2), H(6.8), 0, 0.8, WHITE); m.panel('stone', f, 2.8, l - 2.8, H(0), H(6.2), 0.03, DARK); m.lights(f, 3, l - 3, 2, (l - 6.4) / 2, 0.6, 3.6, PANE.room, '#8b7a5c', 0.06); m.slab('stone', f, -0.4, l + 0.5, H(23.4), H(24.1), 0, 1.5, EDGE); } }
  for (const [d, y0, y1] of [[2.4, 23.4, 26.9], [5.2, 26.7, 30.4]]) { const l = inset(south, d), w = m.flatted([...l, ...in1], y1, zinc, y0); for (const f of w.slice(0, l.length - 1)) glass(f, y0 + 0.9, y1 - 0.5); }

  // ---------- the front to the north of it, in smooth stone ----------
  const north: Spot[] = [[43.9, 0.8], [46.2, 6.1], [47.3, 10.2], [48.4, 17], [49.2, 23.3]], in2: Spot[] = [[38, 25.3], [36.6, 23], [34.3, 22.1], [31.5, 22.6], [29.4, 25.3], [24.5, 20], [25, 17], [31.5, 11.5]];
  { const w = m.flatted([...north, ...in2], 17.7, stone); for (const f of w.slice(0, 4)) { street(f, 3.2, true); pairs(f, [14.2, 11, 7.8], 3.1); } }
  for (const [d, y0, y1] of [[1.7, 17.5, 20.9], [3.4, 20.7, 24.2], [6.4, 24, 27.3]]) { const l = inset(north, d), w = m.flatted([...l, [37, 23.6], ...in2.slice(2)], y1, { ...zinc, over: d < 2 ? 0.1 : 0.55 }, y0); for (const f of w.slice(0, 4)) glass(f, y0 + 0.7, y1 - 0.5); }

  // ---------- the block round the court ----------
  { const west: Spot[] = [[-9, 36], [-45.4, 36], [-45.4, 15.2], [-40.6, 10.7], [-31.3, 2.8], [-21, -6.9], [-14.9, -12.2], [-18.1, -16.5], [-9, -24.4], ...arc(11.7, 270, 90)], east: Spot[] = [[-9, -24.4], [-7.5, -25.7], [25, 17], [24.1, 36], [-9, 36], ...arc(11.7, 90, -90)];
    for (const [p, n] of [[west, 8], [east, 4]] as const) { const w = m.flatted(p, 30.2, stone); w.forEach((f, i) => { if (i < n) pairs(f, [26.4, 23.1, 19.8, 16.5, 13.2, 9.9, 6.6, 3.3], 3.2); else if (f.len > 2.5 && f.len < 4) for (let y = 4; y < 29; y += 3.3) glass(f, y, y + 2.2); }); }
    // The ring over the court: walls of glass, and a roof that slopes both ways.
    const c: Spot = [-9, 12], R: [number, number][] = [[18.1, H(30)], [18.1, H(36.1)]]; m.lathe('stone', c, R, '#68737a', 36); for (const [y0, y1] of [[30.9, 32.8], [33.8, 35.7]]) m.lathe('glass', c, [[18.16, H(y0)], [18.16, H(y1)]], '#a9bac3', 36); m.lathe('stone', c, [[18.8, H(35.9)], [18.8, H(36.2)], [14.9, H(37.3)], [11.4, H(36.4)], [11.4, H(36.1)]], '#a3adb3', 36); m.lathe('stone', c, [[11.7, H(36.2)], [11.7, H(29.8)]], '#68737a', 36);
    for (const [r0, y0, r1, y1] of [[23, 30.1, 18, 33.2]]) m.lathe('stone', c, [[r0, H(y0)], [r0, H(y0 + 1.6)], [r1, H(y1)]], ZINC, 36); }
  // Lower along the street to the north and at the end to the west.
  { const w = m.flatted([[-48.4, 35.4], [24.1, 35.4], [24.1, 40.8], [-42.9, 40.9], [-48.4, 40.4]], 16.2, stone); for (const f of [w[2], w[3], w[1]]) { street(f, 3.4, true); pairs(f, [12.8, 9.8], 3.2); } const t = m.flatted([[-45, 35.6], [24.1, 35.6], [24.1, 38.2], [-45, 38.2]], 24, zinc, 16); glass(t[2], 17.2, 19.4); glass(t[2], 20.8, 23.2); }
  { const w = m.flatted([[-49, 15.6], [-45, 15.2], [-45, 36], [-48.4, 36]], 26, stone); pairs(w[3], [22.4, 19.1, 15.8, 12.5, 9.2]); street(w[3], 3.4, true); }

  // ---------- between the two: a roof of glass, a round stair, and the open yard ----------
  m.flatted([[14.2, 2.8], [23, 0.4], [31.6, 11.6], [25, 17]], 8.6, { wall: '#5c666d', roof: '#7e99a6', edge: EDGE, over: 0.05 }); for (let i = 1; i < 7; i++) { const t = i / 7, a: Spot = [14.2 + 10.8 * t, 2.8 + 14.2 * t], b: Spot = [23 + 8.6 * t, 0.4 + 11.2 * t]; m.tube([{ p: [a[0], H(8.7), a[1]], r: 0.09 }, { p: [b[0], H(8.7), b[1]], r: 0.09 }], EDGE, 4); }
  m.lathe('stone', [14.6, -6], [[3.4, H(0)], [3.4, H(28)]], '#8a959b', 16); m.lathe('stone', [14.6, -6], [[3.7, H(28)], [3.7, H(28.4)], [0, H(29.4)]], ZINC, 16); m.flatted([[7, -8.6], [12, -12.4], [21, -1.4], [15.6, 3]], 20.6, zinc);
  return m;
}
