/** Polhøgda (1901), the house Fridtjof Nansen drew for himself at Lysaker, and Diamanten, the glass office house at Fornebu. */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

/** A house of red plaster, and at its corner the tower where he worked, wider at the top. */
export function polhogda(site: Site): House {
  const m = new House(site), W = '#cf8f78', T = '#dba08a', ROOF = '#5b5a58', C: Coat = { wall: W, roof: ROOF, edge: '#8d6a5c', over: 0.45, foot: '#9b9086' }, F = '#ece4d6'; m.deep = 4;
  const a = m.hipped([-8.2, -9.2, 7.4, 11.8], 8.4, 13.4, C, undefined, 8), s = m.flatted([[-8.7, -12], [7.1, -12], [7.1, -9.1], [-8.7, -9.1]], 5.2, C), e = m.flatted([[7.3, -0.5], [9.4, -0.5], [9.4, 3], [7.3, 3]], 5.2, C), t = m.flatted([[-9.3, 4.7], [-3, 4.7], [-3, 12], [-9.3, 12]], 12.4, C), top = m.flatted([[-9.8, 4.2], [-2.5, 4.2], [-2.5, 12.5], [-9.8, 12.5]], 14.8, { ...C, over: 0.25 }, 12.6); m.loft([[-9.3, 4.7], [-3, 4.7], [-3, 12], [-9.3, 12]], m.h(11.6), [[-9.8, 4.2], [-2.5, 4.2], [-2.5, 12.5], [-9.8, 12.5]], m.h(12.6), T, false);
  for (const f of top) m.lights(f, f.len / 2 - 1.6, f.len / 2 + 1.6, 3, 0.75, 13, 14.1, PANE.nine, F); for (const [f, n] of [[t[0], 1], [t[2], 2], [t[3], 2]] as const) for (const [y, z] of [[1.4, 3.2], [5.2, 7], [8.8, 10.4]]) m.lights(f, 1, f.len - 1, n, 1.1, y, z, PANE.nine, F);
  for (const [f, p, q, n] of [[a[1], 0.8, 8, 3], [a[1], 13, 20.4, 3], [a[2], 0.6, 9.6, 4], [a[3], 8, 20.4, 5]] as const) { m.lights(f, p, q, n, 1.2, 1.4, 3.3, PANE.nine, F); m.lights(f, p, q, n, 1.2, 5.2, 7, PANE.nine, F); } m.lights(a[0], 2, 13.6, 4, 1.2, 6, 7.6, PANE.nine, F);
  // The round-arched gallery with its stairs, and the door in its small house.
  for (let i = 0; i < 5; i++) m.arched(s[0], 2 + i * 2.95, 1.7, 0.5, 4, i === 2 ? '#4a3b30' : PANE.nine, T, 0.07); m.arched(s[1], 1.45, 1.4, 0.8, 3.8, PANE.nine, T); m.arched(s[3], 1.45, 1.4, 0.8, 3.8, PANE.nine, T); for (let i = 0; i < 6; i++) m.slab('stone', s[0], 6, 9.8, m.h(-2), m.h(0.3 - i * 0.18), i * 0.32, i * 0.32 + 0.32, '#a89c90'); for (const [f, x0, x1] of [[s[0], 0, 15.8], [s[1], 0, 2.9], [s[3], 0, 2.9]] as const) { m.slab('stone', f, x0, x1, m.h(6), m.h(6.12), -0.15, 0, F); for (let x = x0 + 0.1; x < x1; x += 0.5) m.slab('stone', f, x, x + 0.1, m.h(5.2), m.h(6), -0.12, -0.03, F, 1, false); }
  m.arched(e[1], e[1].len / 2, 1.5, 0, 3.2, '#4a3b30', T, 0.07); m.chimney(1.5, -3, 12.6, 14.8, '#b97f6c'); m.chimney(1.2, 6, 12.6, 14.8, '#b97f6c'); return m;
}

/** Blocks of dark blue glass in a white grid, all their corners cut off, round a hall under a pyramid of glass. */
export function diamond(site: Site): House {
  const m = new House(site), GLASS = '#4d7391', GRID = '#dfe5e8', C: Coat = { wall: '#5b7f9b', roof: '#8b9396', edge: '#c9d2d6', over: 0.05 }; m.deep = 4;
  const p: Plan = [[20.4, -34.8], [20.5, -22.7], [23, -20.5], [23.1, -8.1], [25.3, -6], [25.4, 6.3], [21.2, 10.6], [14, 10.4], [9.4, 10.5], [7.2, 12.9], [-8, 13], [-12.7, 8.1], [-23.6, 8.2], [-27.4, 4.4], [-27.5, -4.4], [-23.4, -8.5], [-10.1, -8.6], [-10.1, -16.9], [-18.8, -16.9], [-22.7, -21], [-22.7, -29.8], [-18.7, -33.8], [-8, -33.9], [-3.2, -38.6], [16.5, -38.6]];
  const q: Plan = [[14, 18.9], [21.2, 18.9], [23.7, 19], [27.4, 22.7], [27.5, 34.9], [23.7, 38.6], [11.4, 38.6], [7.8, 34.8], [7.8, 22.6], [11.6, 19]], l: Plan = [[14, 10.3], [21.2, 10.3], [21.2, 19], [14, 19]];
  const glaze = (f: ReturnType<House['flatted']>[0], y: number): void => { m.panel('stone', f, 0, f.len, site.ground - 3.8, m.h(0.9), 0.12, '#b3ada1', 1, PLAIN); m.panel('stone', f, 0, f.len, m.h(0.9), m.h(y - 0.3), 0.03, GLASS, 1, PLAIN); const n = Math.max(1, Math.round(f.len / 2.4)); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) m.panel('glass', f, (i / n) * f.len + 0.05, ((i + 1) / n) * f.len - 0.05, m.h(0.95 + k * 3.03), m.h(3.9 + k * 3.03), 0.05, '#ffffff', 0.86 + 0.14 * (((i * 5 + k * 3) % 4) / 3), PANE.dark); for (let i = 0; i <= n; i++) m.slab('stone', f, (i / n) * f.len - 0.05, (i / n) * f.len + 0.05, m.h(0.9), m.h(y - 0.3), 0, 0.12, GRID, 1, false); for (let k = 0; k <= 6; k++) m.slab('stone', f, 0, f.len, m.h(0.9 + k * 1.51), m.h(0.98 + k * 1.51), 0, 0.12, GRID, 1, false); };
  for (const f of m.flatted(p, 10.3, C)) if (f.len > 0.4) glaze(f, 10.3); for (const f of m.flatted(q, 10.4, C)) if (f.len > 0.4) glaze(f, 10.4); { const w = m.flatted(l, 10.5, C); glaze(w[1], 10.5); glaze(w[3], 10.5); }
  // The pyramid over the hall.
  { const c: [number, number] = [2.6, -13.5], R = 12.2, b: Plan = Array.from({ length: 8 }, (_, i): [number, number] => [c[0] + R * Math.cos(((i + 0.5) / 4) * Math.PI), c[1] + R * Math.sin(((i + 0.5) / 4) * Math.PI)]), k: Plan = b.map(([u, v]): [number, number] => [c[0] + (u - c[0]) * 0.1, c[1] + (v - c[1]) * 0.1]); m.loft(b, m.h(10.9), k, m.h(16), '#a9c3cf', false); m.loft(b, m.h(10), b, m.h(10.9), '#a9c3cf', false); m.cap(k, m.h(16), '#c9d9e0');
    b.forEach(([u, v], i) => { m.tube([{ p: [u, m.h(10.95), v], r: 0.1 }, { p: [k[i][0], m.h(16.05), k[i][1]], r: 0.08 }], GRID, 4); const [x, z] = b[(i + 1) % 8]; for (const t of [0.33, 0.66]) { const at = (a: number, o: number): number => a + (o - a) * (1 - 0.9 * t); m.tube([{ p: [at(c[0], u), m.h(10.95 + 5.1 * t), at(c[1], v)], r: 0.06 }, { p: [at(c[0], x), m.h(10.95 + 5.1 * t), at(c[1], z)], r: 0.06 }], GRID, 4); } }); }
  return m;
}
