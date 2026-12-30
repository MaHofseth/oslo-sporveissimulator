/** Røde Kors klinikk at Frogner, ochre under steep dark roofs, with a dome; and the house of MF, the school of theology at Majorstuen (1972). */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Face, Rect } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

/** Long wings round two yards. The steep part of each roof is full of windows with gables of their own. */
export function clinic(site: Site): House {
  const m = new House(site), W = '#dba04c', STONE = '#ddd5c3', ROOF = '#46494c', FRAME = '#5b2f28', COPPER = '#5f5b57'; m.deep = 3.5;
  /** A wing: walls up to the eaves, then a steep roof up to `knee` and a flatter one to the ridge. */
  const wing = ([u0, v0, u1, v1]: Rect, eaves: number, knee: number, ridge: number, hip = 0.55): Face[] => {
    const f = m.shell(box(u0, v0, u1, v1), eaves, { wall: W }), i = 1.35, o = 0.45, long = u1 - u0 >= v1 - v0, half = Math.min(u1 - u0, v1 - v0) / 2 - 0.15, e = half * hip; m.prism(box(u0, v0, u1, v1), m.h(-3.5), m.h(eaves));
    for (const g of f) { m.slab('stone', g, -0.4, g.len + 0.4, m.h(eaves - 0.35), m.h(eaves), 0, 0.45, STONE); m.panel('stone', g, 0, g.len, m.h(-3.5), m.h(0.6), 0.07, '#4e4c49', 1, PLAIN); }
    m.loft(box(u0 - o, v0 - o, u1 + o, v1 + o), m.h(eaves), box(u0 + i, v0 + i, u1 - i, v1 - i), m.h(knee), ROOF); m.loft(box(u0 + i, v0 + i, u1 - i, v1 - i), m.h(knee), long ? box(u0 + e + i, v0 + half, u1 - e - i, v1 - half) : box(u0 + half, v0 + e + i, u1 - half, v1 - e - i), m.h(ridge), '#565a5d'); return f;
  };
  const rows = (f: Face, a: number, b: number, n: number, ys: readonly number[], up = 0): void => { for (const y of ys) m.lights(f, a, b, n, 1.25, y, y + 2, PANE.room, FRAME); if (up) for (let i = 0; i < n; i++) m.dormer(f, a + ((i + 0.5) / n) * (b - a), 1.6, up, up + 2.1, -0.4, 1.6, { wall: '#3c3f42', roof: ROOF, edge: '#3c3f42' }, PANE.room, FRAME); }, quoins = (f: Face, top: number): void => { for (const x of [0, f.len - 0.8]) for (let y = 0.8, i = 0; y < top; y += 0.95, i++) m.slab('stone', f, x + (x ? (i % 2) * 0.25 : 0), x + 0.8 - (x ? 0 : (i % 2) * 0.25), m.h(y), m.h(y + 0.78), 0, 0.08, STONE, 1, false); };
  const back = wing([6.5, -36.6, 18.9, 3], 13.4, 16.8, 21.3), main = wing([4.8, 2.2, 21.5, 30], 15.2, 19, 25.5), cross = wing([-18.3, 19.4, 14.4, 36.6], 15, 17.9, 25, 0.75), west = wing([-38.4, 19.4, -18, 32.3], 13.6, 16.8, 19), link = wing([18.5, -15.4, 23.4, -4], 10.4, 12.6, 15.4);
  rows(back[1], 25.2, 39, 5, [1.4, 5.3, 9.3], 14.2); rows(back[1], 0.8, 20.6, 7, [1.4, 5.3, 9.3], 14.2); rows(back[3], 0.8, 38.6, 13, [1.4, 5.3, 9.3], 14.2); rows(back[0], 1, 11.4, 3, [1.4, 5.3, 9.3], 14.2); quoins(back[0], 13);
  rows(main[1], 0.9, 27, 9, [1.5, 6, 10.6], 16); rows(main[0], 0.4, 1.6, 1, [6, 10.6]); rows(main[3], 11.2, 27, 5, [1.5, 6, 10.6], 16); quoins(main[1], 14.8); rows(main[2], 0.5, 7, 2, [1.5, 6, 10.6], 16);
  rows(cross[2], 0.9, 31.8, 11, [1.5, 6, 10.6], 15.8); rows(cross[0], 0.9, 22.6, 7, [1.5, 6, 10.6], 15.8); rows(cross[1], 6.9, 16.6, 3, [1.5, 6, 10.6], 15.8); quoins(cross[2], 14.6); rows(cross[3], 0.6, 4, 1, [1.5, 6, 10.6]);
  rows(west[0], 0.9, 19.6, 6, [1.4, 5.3, 9.6], 14.3); rows(west[2], 0.6, 19.6, 6, [1.4, 5.3, 9.6], 14.3); rows(west[3], 0.9, 12, 4, [1.4, 5.3, 9.6], 14.3); quoins(west[3], 13.2); rows(link[2], 0.4, 4.4, 2, [4.4, 7.6]);
  // The door in the long front, under a small roof with an oval window over it.
  { const f = main[1], x = 11.6; m.slab('stone', f, x - 1.9, x + 1.9, m.h(-0.5), m.h(3.7), 0, 0.5, STONE); m.arched(f, x, 1.7, -0.2, 3.1, '#4b3a30', '#c9c0ad', 0.56); m.shape('stone', f, [[x - 2.2, m.h(3.7)], [x + 2.2, m.h(3.7)], [x, m.h(5)]], 0.55, STONE); for (const [p, q] of [[[x - 2.4, 3.7], [x, 5.15]], [[x, 5.15], [x + 2.4, 3.7]]] as [[number, number], [number, number]][]) m.rake('stone', f, [p[0], m.h(p[1])], [q[0], m.h(q[1])], 0.2, 0, 0.9, ROOF); const o = (r: number, d: number, css: string): void => m.shape('stone', f, Array.from({ length: 16 }, (_, i): [number, number] => [x + r * 0.7 * Math.cos((i / 8) * Math.PI), m.h(6.6) + r * Math.sin((i / 8) * Math.PI)]), d, css); m.panel('stone', f, x - 1.5, x + 1.5, m.h(5.2), m.h(8.2), 0.04, W, 1, PLAIN); o(1.25, 0.08, STONE); o(0.85, 0.11, '#39434a'); }
  { const f = m.flatted(box(34.7, -11.2, 38.3, -5.3), 3.2, { wall: W, roof: '#6d6f6d', edge: STONE }); m.lights(f[1], 0.6, 5.3, 3, 1.1, 0.7, 2.3, PANE.room, FRAME); }
  // The house with the dome, and a lantern with a clock on that.
  { const r: Rect = [22.9, -15.8, 34.7, -4.2], w = m.shell(box(...r), 14, { wall: W }); m.prism(box(...r), m.h(-3.5), m.h(14)); for (const f of w) { m.panel('stone', f, 0, f.len, m.h(-3.5), m.h(3), 0.07, '#a89f90', 1, PLAIN); quoins(f, 13.6); rows(f, 0.9, f.len - 0.9, 4, [3.9, 7.4, 10.8]); m.slab('stone', f, -0.4, f.len + 0.4, m.h(13.6), m.h(14.1), 0, 0.5, STONE); }
    const c = [28.8, -10], at = (e: number): [number, number][] => { const k = e * 0.28; return [[c[0] - e + k, c[1] - e], [c[0] + e - k, c[1] - e], [c[0] + e, c[1] - e + k], [c[0] + e, c[1] + e - k], [c[0] + e - k, c[1] + e], [c[0] - e + k, c[1] + e], [c[0] - e, c[1] + e - k], [c[0] - e, c[1] - e + k]]; }, dome = [[6.3, 14.1], [6, 15.6], [5.2, 17.3], [3.9, 18.8], [2.3, 19.8], [1.2, 20.2]]; for (let i = 1; i < dome.length; i++) m.loft(at(dome[i - 1][0]), m.h(dome[i - 1][1]), at(dome[i][0]), m.h(dome[i][1]), COPPER);
    m.lathe('stone', [c[0], c[1]], [[1.35, m.h(20)], [1.2, m.h(20.5)], [1.1, m.h(23.4)], [1.4, m.h(23.6)], [1.35, m.h(23.9)], [0.95, m.h(24.7)], [0.2, m.h(25.3)], [0.06, m.h(26.3)]], '#6b5a50', 12); for (const [du, dv] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const p: [number, number] = [c[0] + du * 1.18, c[1] + dv * 1.18], f = House.face([p[0] + dv * 0.5, p[1] - du * 0.5], [p[0] - dv * 0.5, p[1] + du * 0.5]); m.shape('stone', f, Array.from({ length: 14 }, (_, i): [number, number] => [0.5 + 0.46 * Math.cos((i / 7) * Math.PI), m.h(22.6) + 0.46 * Math.sin((i / 7) * Math.PI)]), 0, '#efece2'); }
    for (const f of w) m.dormer(f, f.len / 2, 1.5, 14.8, 16.6, -0.5, 1.4, { wall: '#5a5652', roof: COPPER, edge: '#4a4744' }, PANE.room, FRAME); }
  for (const [u, v, y] of [[13.2, 8, 24], [13.2, 20, 24], [-8, 28, 24], [4, 28, 24], [12.7, -12, 20.6], [12.7, -28, 20.6]]) { m.box('stone', [u - 1.1, v - 0.7, u + 1.1, v + 0.7], m.h(y - 1.5), m.h(y + 1.9), '#3f4245'); m.box('stone', [u - 1.25, v - 0.85, u + 1.25, v + 0.85], m.h(y + 1.6), m.h(y + 1.9), '#2f3234'); }
  return m;
}

/** Bands from end to end: windows with red frames, brown brick and pale concrete by turns, over a storey of glass, and a top storey of grey metal. The ends are clad in dark tiles. */
export function theology(site: Site): House {
  const m = new House(site), CON = '#c6c0b3', BRICK = '#8f5442', RED = '#a03c2c', METAL = '#a7b1b8', TILE = '#5b443c', C: Coat = { wall: TILE, roof: '#74787a', edge: METAL, over: 0.05 }; m.deep = 2.5;
  const w = m.flatted(box(-39.1, -10.5, 39.2, 10.5), 17.2, C); m.flatted(box(-29, -4, 33, 3.4), 19.4, { wall: '#8c959b', roof: '#74787a', edge: METAL }, 17);
  for (const f of [w[0], w[2]]) {
    const n = 42, s = f.len / n, band = (y0: number, y1: number, css: string, out: number, layer: 'stone' | 'brick' = 'stone'): void => { if (out > 0.06) m.slab(layer, f, 0, f.len, m.h(y0), m.h(y1), 0, out, css); else m.panel(layer, f, 0, f.len, m.h(y0), m.h(y1), out, css, 1, layer === 'stone' ? PLAIN : undefined); };
    m.panel('stone', f, 0, f.len, m.h(-2.5), m.h(0.2), 0.1, '#8a857b', 1, PLAIN); for (let i = 0; i < n; i++) m.panel('glass', f, i * s, (i + 1) * s, m.h(0.2), m.h(4), 0.05, '#ffffff', 0.8 + 0.05 * (i % 3), PANE.curtain); for (let i = 0; i <= n; i++) { const x = Math.min(f.len - 0.06, i * s); m.slab('stone', f, x, x + 0.06, m.h(0.2), m.h(4), 0, 0.1, RED, 1, false); } for (const y of [1.4, 2.8]) m.slab('stone', f, 0, f.len, m.h(y), m.h(y + 0.07), 0, 0.1, RED);
    for (const y of [4, 7.4, 10.8]) { band(y, y + 0.75, CON, 0.3); band(y + 0.75, y + 1.75, BRICK, 0.05, 'brick'); m.slab('stone', f, 0, f.len, m.h(y + 1.72), m.h(y + 1.84), 0, 0.12, RED); m.slab('stone', f, 0, f.len, m.h(y + 3.3), m.h(y + 3.4), 0, 0.12, RED); for (let i = 0; i < n; i++) { m.panel('glass', f, i * s + 0.05, (i + 1) * s - 0.05, m.h(y + 1.84), m.h(y + 3.3), 0.05, '#ffffff', 0.84 + 0.05 * ((i * 5 + Math.round(y)) % 4), PANE.sky); m.slab('stone', f, i * s, i * s + 0.09, m.h(y + 1.84), m.h(y + 3.3), 0, 0.1, RED, 1, false); } }
    band(14.2, 14.9, CON, 0.3); for (let i = 0; i < n; i++) m.panel('glass', f, i * s + 0.05, (i + 1) * s - 0.05, m.h(14.9), m.h(16.2), 0.05, '#ffffff', 0.9, PANE.sky); band(16.2, 17.15, METAL, 0.12);
  }
  for (const f of [w[1], w[3]]) { for (let y = 0.6; y < 16.8; y += 0.6) m.panel('stone', f, 0, f.len, m.h(y), m.h(y + 0.04), 0.02, '#3f2e28', 1, PLAIN); m.panel('stone', f, f.len / 2 - 0.6, f.len / 2 + 0.6, m.h(1), m.h(16), 0.04, '#39444b', 1, PLAIN); }
  { const f = w[2]; m.porch(f, f.len / 2 - 4, f.len / 2 + 4, 3.4, 3, '#8e3a2d', '#c6c0b3', 0.4); } return m;
}
