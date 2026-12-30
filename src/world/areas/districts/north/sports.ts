/** Norges idrettshøgskole by Sognsvann: the great hall under a flat roof with a deep white rim, the long house with its yellow blinds that ties the rest together, the brick house by the road, and the gymnasium with slanting ribs of concrete. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

type Rect = [number, number, number, number];
type F = ReturnType<typeof House.face>;
const box = ([u0, v0, u1, v1]: Rect): [number, number][] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

export function sportscollege(site: Site): House {
  const m = new House(site); m.deep = 8; const H = (y: number): number => m.h(y), BRICK = '#93483a', DARK = '#33363a', WHITE = '#e3e5e3', FELT = '#5b5e60', CONCRETE = '#a8a69e', YELLOW = '#e0a63c', BLUE = '#7f9db3';
  const brick: Coat = { wall: BRICK, layer: 'brick', roof: FELT, edge: '#4b4d4f', over: 0.08 }, pale: Coat = { wall: BLUE, roof: '#8c9093', edge: '#d5d8d8', over: 0.5 }, dark: Coat = { wall: BRICK, layer: 'brick', roof: '#4c4f51', edge: '#45484a', over: 0.35 };
  /** Windows side by side in a band from y0 to y1, some of them with a yellow blind down over the upper half. */
  const band = (f: F, a: number, b: number, y0: number, y1: number, wide = 2.4, blinds = false): void => { const n = Math.max(1, Math.round((b - a) / wide)), w = (b - a) / n; m.panel('stone', f, a, b, H(y0), H(y1), 0.02, DARK); for (let i = 0; i < n; i++) { m.panel('glass', f, a + i * w + 0.07, a + (i + 1) * w - 0.07, H(y0 + 0.08), H(y1 - 0.08), 0.04, '#c6d2d8', 0.92, PANE.two); if (blinds && (i * 7 + 3) % 4) m.panel('stone', f, a + i * w + 0.1, a + (i + 1) * w - 0.1, H(y1 - 0.75), H(y1 - 0.05), 0.12, YELLOW); } };
  /** Single windows of the brick house: two panes under a yellow blind, in a dark frame. */
  const pairs = (f: F, at: readonly number[], ys: readonly number[]): void => { for (const x of at) for (const y of ys) { m.panel('stone', f, x - 1.2, x + 1.2, H(y - 0.6), H(y + 2.1), 0.03, '#5a3a34'); m.panel('glass', f, x - 1.05, x + 1.05, H(y), H(y + 1.95), 0.05, '#cfd8dc', 0.92, PANE.two); m.panel('stone', f, x - 1.05, x + 1.05, H(y + 1.7), H(y + 1.95), 0.08, YELLOW); } };

  // ---------- the great hall ----------
  { const r: Rect = [-67.4, 14.4, 4.4, 68.4], w = m.shell(box(r), 13.4, brick); m.prism(box(r), H(-8), H(15.6)); for (const f of w) { m.panel('stone', f, 0.3, f.len - 0.3, H(11.2), H(13.4), 0.02, DARK); const n = Math.round(f.len / 3); for (let i = 0; i < n; i++) m.panel('glass', f, (f.len * i) / n + 0.4, (f.len * (i + 1)) / n - 0.1, H(11.4), H(13.3), 0.04, '#aebcc4', 0.85, PANE.one); }
    const o = box([-68.2, 13.6, 5.2, 69.2]), i = box([-60, 21, -3, 61]); m.loft(o, H(13.4), o, H(15.4), WHITE); m.loft(o, H(15.4), i, H(16.1), '#a9adaf'); m.cap(i, H(16.1), '#a4a8aa'); for (const f of w) m.slab('stone', f, 0, f.len, H(13.36), H(13.42), 0, 0.8, '#c9ccca'); }
  { const w = m.flatted(box([-78.9, 18.4, -67.3, 64.6]), 11.1, brick); band(w[3], 3, 43, 7.4, 9.6); band(w[2], 1, 9.5, 7.8, 9.6); m.flatted(box([-77.4, 18.25, -67.2, 23.6]), 11.25, { ...brick, wall: '#7e8285', layer: 'stone' }); }

  // ---------- the brick house by the road ----------
  { const w = m.flatted(box([4.8, 22.8, 68.8, 46.5]), 11.1, brick), s = m.flatted(box([4.8, 16.3, 33.9, 23]), 7.2, brick); band(s[0], 8.2, 28.4, 3.8, 6, 2.2, true); band(s[0], 8.2, 28.4, 0.2, 2.8); band(s[1], 0.8, 6, 3.8, 6); pairs(w[2], [8, 14, 20, 26, 32, 38], [7.6, 4.2]); pairs(w[0], [29, 48.6, 58], [7.6, 4.2, 0.8]); band(w[0], 1, 28, 8, 10, 2.2, true);
    const e = m.flatted(box([57.8, 26.2, 73.4, 46.4]), 11.3, brick); pairs(e[1], [3.6, 16.4], [7.6, 4.2, 0.8]); m.panel('stone', e[1], 7.4, 12.8, H(-1), H(10.6), 0.05, DARK); for (const y of [0.2, 3.8, 7.4]) m.lights(e[1], 7.6, 12.6, 3, 1.5, y, y + 2.9, PANE.curtain, '#b9c0c4', 0.08); for (const f of [e[0], e[2]]) pairs(f, [9.5], [7.6, 4.2, 0.8]);
    m.flatted(box([14, 33.4, 41.4, 42.6]), 13.1, { ...brick, wall: '#84888b', layer: 'stone' }, 11); m.flatted(box([12.8, 44.6, 38.8, 49]), 11.1, brick); m.lathe('stone', [66.8, 48], [[2.4, H(-2)], [2.4, H(11.2)], [0, H(11.3)]].reverse() as [number, number][], CONCRETE, 12); }
  // The low round room of glass by the yard.
  { const arc: [number, number][] = [[33.4, 12.6], [43.5, 12.6], [46, 12.9], [48.6, 13.5], [51, 14.4], [53.2, 15.7], [55, 17], [57, 18.7], [58.4, 20.6], [58.4, 23.2], [33.4, 23.2]], w = m.flatted(arc, 4.8, { wall: '#c4c7c5', roof: FELT, edge: '#8d9396', over: 0.5 }); for (const f of w.slice(0, 9)) if (f.len > 1.5) m.lights(f, 0.05, f.len - 0.05, Math.max(1, Math.round(f.len / 1.5)), Math.min(1.4, f.len - 0.3), -0.2, 4, PANE.curtain, DARK); }

  // ---------- the long house in the middle ----------
  { const w = m.flatted(box([-12.9, -41.4, 4.7, 13.9]), 7.5, pale); band(w[1], 1, 54, 4.4, 6.6, 2.2, true); band(w[1], 1, 54, -0.4, 3, 2.2); m.slab('stone', w[1], 0.2, 54.6, H(3.3), H(3.6), 0, 2.6, '#c9cccb'); for (let x = 2; x < 54; x += 6.4) { const [a, , b] = m.at(w[1], x, 0, 2.3); m.post(a, b, H(-6), H(3.3), 0.14, CONCRETE); } band(w[3], 1, 54, 4.4, 6.6, 2.2, true); band(w[3], 1, 54, 0.6, 2.9, 2.2);
    const l = m.flatted(box([4.5, -4.9, 12.4, 16.4]), 4.1, { ...pale, wall: '#9a5145', layer: 'brick' }); band(l[1], 1, 20, 0.2, 3.1, 1.6); m.panel('glass', l[1], 8, 12, H(-0.6), H(2.6), 0.08, '#ffffff', 0.9, PANE.room); }
  { const w = m.flatted(box([-13.3, -60.6, 28.5, -41.2]), 7.8, { ...pale, wall: '#6f8fa6' }); for (const f of [w[0], w[1], w[3]]) band(f, 0.8, f.len - 0.8, 4.6, 6.8, 2.2); band(w[0], 1, 41, 0.8, 3, 2.2); band(w[2], 1, 23.8, 4.6, 6.8, 2.2); m.flatted(box([28.3, -60.6, 33.8, -34.5]), 4, brick); m.flatted(box([4.6, -41.4, 28.5, -34.6]), 4, brick); m.flatted(box([-6.3, -64.8, -1.7, -60.4]), 4, brick); }

  // ---------- the gymnasium ----------
  { const w = m.flatted(box([33.7, -68.9, 79.2, -41.2]), 6.1, dark); for (const f of [w[0], w[2]]) { m.panel('stone', f, 0.6, f.len - 0.6, H(-0.6), H(5.4), 0.02, DARK); const n = 15, s = (f.len - 1.2) / n; for (let i = 0; i <= n; i++) { const x = 0.6 + i * s; m.shape('stone', f, [[x - 0.2, H(-3.5)], [x + 0.2, H(-3.5)], [x + 0.2, H(5.7)], [x - 0.2, H(5.7)]], 0.36, CONCRETE); m.slab('stone', f, x - 0.2, x + 0.2, H(-3.5), H(5.7), 0, 0.35, CONCRETE); if (i < n) { m.panel('glass', f, x + 0.3, x + s - 0.3, H(1.6), H(5.2), 0.05, '#c8d4d9', 0.95, PANE.nine); m.panel('stone', f, x + 0.3, x + s - 0.3, H(-0.4), H(1.4), 0.05, '#8c8a84'); } } } }
  return m;
}
