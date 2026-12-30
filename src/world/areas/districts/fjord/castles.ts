/** Oscarshall (Johan Henrik Nebelong, 1852) and Villa Grande (Christian Morgenstierne and Arne Eide, begun 1917) on Bygdøy. */
import type { Face } from '../../../landmarks/builder';
import { PLAIN, face, walls, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { ngon } from '../../stortorvet/kit';
import { House, box } from '../kit';

const WHITE = '#ffffff', OAK = '#8a5a33';

export function oscarshall(site: Site): House {
  const m = new House(site), WALL = '#efe8d6', SHADE = '#ddd4bf', LEAD = '#7d817f'; m.deep = 6;
  /** Teeth along the top of a wall, over a row of little arches. */
  const crown = (f: Face, y: number, size = 0.62): void => {
    const n = Math.max(2, Math.round(f.len / (size * 2))), w = f.len / n; m.slab('stone', f, -0.12, f.len + 0.12, m.h(y - 0.75), m.h(y - 0.45), -0.3, 0.24, WALL); m.slab('stone', f, -0.12, f.len + 0.12, m.h(y - 0.45), m.h(y), -0.12, 0.2, WALL);
    for (let i = 0; i < n; i++) { m.slab('stone', f, i * w, i * w + w * 0.56, m.h(y), m.h(y + size), -0.12, 0.2, WALL); m.slab('stone', f, i * w + w * 0.2, i * w + w * 0.75, m.h(y - 1.3), m.h(y - 0.75), 0, 0.18, SHADE, 1, false); }
  };
  const body = (p: Plan, y: number, from?: number): Face[] => { const w = m.shell(p, y, { wall: WALL }, from); m.cap(p, m.h(y - 0.5), LEAD); for (const f of w) crown(f, y); m.prism(p, m.h(from ?? -6), m.h(y)); return w; };
  /** Two or three narrow lights with pointed heads side by side under one moulding. */
  const group = (f: Face, x: number, n: number, w: number, y0: number, y1: number, cell = PANE.one): void => { for (let i = 0; i < n; i++) m.lancet(f, x + (i - (n - 1) / 2) * (w + 0.22), w, m.h(y0), m.h(y1), cell); const r = (n * (w + 0.22)) / 2 + 0.1; m.slab('stone', f, x - r, x + r, m.h(y1 + 0.15), m.h(y1 + 0.32), 0, 0.2, WALL); for (const s of [-1, 1]) m.slab('stone', f, x + s * r - 0.08, x + s * r + 0.08, m.h(y1 - 0.5), m.h(y1 + 0.32), 0, 0.2, WALL, 1, false); m.slab('stone', f, x - r, x + r, m.h(y0 - 0.2), m.h(y0), 0, 0.16, SHADE); };
  /** An open hall of flat pointed arches with a terrace on top. */
  const hall = (p: Plan, open: readonly number[], n: number, y: number): void => { const w = walls(p); w.forEach((f, i) => { if (open.includes(i)) { const k = i === 0 || i === 2 ? n : 1, b = f.len / k; m.panel('stone', f, 0, f.len, m.h(-6), m.h(y), 0, WALL, 1, PLAIN); for (let j = 0; j < k; j++) { m.lancet(f, (j + 0.5) * b, b * 0.68, m.h(0.9), m.h(y - 1.6), PANE.dark, 0.04, 0.8); m.slab('stone', f, (j + 0.5) * b - 0.5, (j + 0.5) * b + 0.5, m.h(1), m.h(3.4), 0, 0.07, OAK, 0.8, false); } } else m.panel('stone', f, 0, f.len, m.h(-6), m.h(y), 0, WALL, 1, PLAIN); m.slab('stone', f, -0.1, f.len + 0.1, m.h(y - 0.35), m.h(y - 0.1), -0.2, 0.2, WALL); m.balustrade(f, 0, f.len, m.h(y - 0.1), m.h(y - 0.1), 1, WALL, 0.1, 0.25); }); m.cap(p, m.h(y - 0.1), SHADE); m.prism(p, m.h(-6), m.h(y)); for (const [u, v] of p) m.pinnacle(u, v, m.h(y), 0.2, 1.1, 1.7, WALL, WALL); };

  const B = box(-14.4, -6.4, -2.1, 5.6), b = body(B, 17.1); hall(box(-13.9, 5.5, -2.6, 8.6), [1, 2, 3], 4, 7.4); hall([[-13.8, -8.6], [-4.8, -8.5], [-4.8, -6.3], [-13.8, -6.3]], [0], 3, 7.4);
  for (const [u, v] of B) { m.tube([{ p: [u, m.h(8), v], r: 0.42 }, { p: [u, m.h(18.3), v], r: 0.42 }], WALL, 8); m.pinnacle(u, v, m.h(18.2), 0.34, 0.5, 1.4, WALL, WALL); }
  for (const f of [b[0], b[2]]) for (const x of [2.8, 6, 9.3]) { if (f === b[0] && x > 9) continue; group(f, x, 3, 0.5, 12.7, 14.7); group(f, x, 2, 0.8, 8.9, 11.4, PANE.oak); } for (const x of [3.4, 8.6]) { group(b[3], x, 3, 0.5, 12.7, 14.7); group(b[3], x, 2, 0.8, 7.9, 10.6); group(b[3], x, 2, 0.8, 2.4, 5.2); group(b[1], x, 3, 0.5, 12.7, 14.7); }
  for (const f of b) m.slab('stone', f, 0, f.len, m.h(7.2), m.h(7.5), 0, 0.12, SHADE, 1, false);
  // The tower: eight sides, open under the top, which stands out on brackets.
  const C: [number, number] = [-2.1, -6.9], oct = (r: number): Plan => ngon(C[0], C[1], r, 8, Math.PI / 8); m.loft(oct(2.9), m.h(-6), oct(2.6), m.h(1.6), WALL, false); m.loft(oct(2.55), m.h(1.6), oct(2.45), m.h(18.6), WALL, false);
  for (const [i, f] of walls(oct(2.45)).entries()) { m.slab('stone', f, -0.1, f.len + 0.1, m.h(18.6), m.h(18.9), 0, 0.25, WALL); for (const y of [18.9, 20.4]) { m.panel('stone', f, 0, f.len, m.h(y), m.h(y + 1.5), 0, WALL, 1, PLAIN); for (const x of [0.52, 1.35]) m.lancet(f, x, 0.56, m.h(y + 0.15), m.h(y + 1.35), PANE.dark, 0.04); } if (i % 2) for (const y of [4 + i, 11 + i * 0.6]) m.lancet(f, f.len / 2, 0.42, m.h(y), m.h(y + 1.5), PANE.dark, 0.06); }
  m.loft(oct(2.5), m.h(21.8), oct(3), m.h(22.5), WALL, false, 0.85); m.loft(oct(3), m.h(22.5), oct(3), m.h(23.6), WALL, false); m.cap(oct(3), m.h(23.4), LEAD); for (const f of walls(oct(3))) for (const x of [0.02, 0.9, 1.78]) m.slab('stone', f, x, x + 0.48, m.h(23.6), m.h(24.4), -0.25, 0.04, WALL); m.post(C[0], C[1], m.h(23), m.h(29.5), 0.07, '#5b5f60', 6); m.block([C[0] - 2.3, C[1] - 2.3, C[0] + 2.3, C[1] + 2.3], m.h(-6), m.h(23));
  // The dining hall in a low wing with a round end over the slope, and the passage to it through an arch.
  const w = body([[3.3, -8.3], [10.8, -8.3], [10.8, 5.5], [3.4, 5.5]], 6.9), end: Plan = Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + (i / 8) * Math.PI; return [10.7 + Math.cos(a) * 3.75, -1.4 + Math.sin(a) * 3.5]; }), e = body([...end, [10.6, 2.1], [10.6, -4.9]], 5.8);
  group(w[0], 3.75, 2, 1.2, 1.3, 4.6, PANE.two); group(w[2], 3.75, 2, 1.2, 1.3, 4.6, PANE.two); for (const f of e.slice(0, 8)) m.lancet(f, f.len / 2, 0.85, m.h(0.6), m.h(4), PANE.one, 0.04); for (const [u, v] of [[3.4, -8.3], [10.8, -8.3], [10.8, 5.5], [3.4, 5.5]]) m.pinnacle(u, v, m.h(7), 0.3, 0.9, 1.9, WALL, WALL);
  const l = body([[-2.2, -0.6], [3.5, -0.6], [3.5, 3.6], [-2.2, 3.6]], 6.6); for (const f of [l[0], l[2]]) m.lancet(f, 2.85, 3.4, m.h(-2), m.h(4.6), PANE.dark, 0.04, 0.8);
  return m;
}

export function grande(site: Site): House {
  const m = new House(site), WALL = '#e9dfc6', STONE = '#b3a496', COPPER = '#78a593', coat = { wall: WALL, roof: '#8d4634', edge: '#5e4a3d', over: 0.45 }, FRAME = '#6d6a62'; m.deep = 9;
  /** The foot of rough stone that the whole house stands on. */
  const foot = (f: Face, x0: number, x1: number, y = 2.6): void => m.panel('yellow', f, x0, x1, m.h(-9), m.h(y), 0.12, STONE);
  /** Two or three rows of small-paned windows. */
  const rows = (f: Face, x0: number, x1: number, n: number, ys: readonly number[]): void => { for (const y of ys) m.lights(f, x0, x1, n, 1.15, y, y + 1.7, PANE.nine, FRAME); };
  // The long house along the hill, a lower one that carries it on, and the wing towards the entrance court.
  const a = m.pitched([-18.9, -20.7, -5.8, 13.8], 9.6, 19, 'v', coat); foot(a[0], 0, a[0].len); foot(a[1], 0, 22); foot(a[3], 0, a[3].len, 1); foot(a[2], 0, a[2].len, 1); rows(a[3], 2, 33, 9, [1.7, 4.6, 7.2]); rows(a[1], 1, 8.5, 2, [4.2, 7]); rows(a[1], 27.5, 34, 2, [4.2, 7]); rows(a[0], 1.4, 11.7, 3, [4.2, 7]); rows(a[2], 1.4, 11.7, 3, [4.2, 7, 11]); m.lights(a[2], 4.4, 8.7, 2, 1, 13.4, 14.8, PANE.nine, FRAME);
  const c = m.pitched([-12.5, -33.6, -5.9, -20.5], 8.3, 14.2, 'v', coat); foot(c[0], 0, c[0].len); foot(c[1], 0, c[1].len); foot(c[3], 0, c[3].len); rows(c[1], 1.5, 12, 4, [3.6, 6]); rows(c[3], 1.5, 12, 4, [3.6, 6]); rows(c[0], 1, 5.6, 2, [3.6, 6]); m.flatted(box(-6, -17.8, 0.9, -13.6), 3.2, { wall: STONE, layer: 'yellow', roof: '#4c5a55' });
  const d = m.pitched([-9.2, -3.4, 14.4, 6.4], 10.8, 16.2, 'u', coat); foot(d[0], 6, d[0].len); foot(d[1], 0, d[1].len, 1); foot(d[2], 0, d[2].len, 0.6); rows(d[0], 7.5, 23, 6, [3.6, 6.2, 8.6]); rows(d[2], 1, 23, 8, [1.6, 4.6, 7.8]); for (const x of [4.6, 9.6]) { m.pitched([x - 0.9, -2.6, x + 0.9, 0.5], 13, 14, 'v', { ...coat, wall: '#8d3a2c', over: 0.15 }, 10.8); }
  const g = m.pitched([14.3, -2.1, 21, 6.4], 4.6, 9, 'u', coat); foot(g[1], 0, g[1].len); foot(g[0], 0, g[0].len); foot(g[2], 0, g[2].len); rows(g[1], 1, 7.5, 2, [1.6]); rows(g[2], 1, 6, 2, [1.6]); for (const x of [2.7, 5.4]) m.lights(g[1], x - 0.4, x + 0.4, 1, 1, 4.6, 5.8, PANE.nine, FRAME);
  // The bay in the corner of the court under a roof of copper.
  { const p: Plan = [[-5.9, -11.4], [-4.6, -11.3], [-2.1, -9], [-2.1, -5.5], [-4.5, -3.2], [-5.9, -3.2]], w = m.shell(p, 11, coat); w.slice(0, 4).forEach((f, i) => { foot(f, 0, f.len); if (i) for (const y of [4.2, 7.2]) m.lights(f, 0, f.len, 1, 1.15, y, y + 1.9, PANE.nine, FRAME); }); m.spire(p.map(([u, v]): [number, number] => [u + (u > -5.8 ? 0.35 : 0), v + (v < -7 ? -0.35 : 0.35)]), m.h(11), m.h(14.2), COPPER, [-5.9, -7.3]); m.prism(p, m.h(-9), m.h(11)); }
  // The great tower with its steep roof of copper, and the tall chimney beside it.
  { const T = box(-17.4, -11.4, -10.4, -3.4), w = m.shell(T, 22.4, coat, 9); for (const f of w) { m.lights(f, 1, f.len - 1, 2, 1, 19.6, 21.3, PANE.nine, FRAME); m.slab('stone', f, -0.35, f.len + 0.35, m.h(22.3), m.h(22.6), 0, 0.4, '#5e4a3d'); } m.loft(box(-17.8, -11.8, -10, -3), m.h(22.5), box(-14.9, -8.3, -12.9, -6.5), m.h(28.6), COPPER); m.spire(box(-14.9, -8.3, -12.9, -6.5), m.h(28.6), m.h(29.4), COPPER); m.flatted(box(-21, -11.1, -18.8, -3), 7.6, coat); m.post(-13.9, -7.4, m.h(29.2), m.h(32.6), 0.05, '#4a4d4c', 5); m.block([-17.4, -11.4, -10.4, -3.4], m.h(9), m.h(22.4)); m.box('stone', [-9.9, -9.6, -8.5, -8], m.h(13), m.h(24.6), WALL); m.box('stone', [-10.05, -9.75, -8.35, -7.85], m.h(24.6), m.h(24.9), STONE); }
  for (const [u, v, y] of [[-12.4, 9, 20.6], [2, 1.5, 17.8], [11.8, 1.5, 17.8], [-9.2, -29, 15.6]] as const) m.box('stone', [u - 0.6, v - 0.45, u + 0.6, v + 0.45], m.h(y - 5), m.h(y), WALL);
  // The covered way in, and the glass lift tower of our time.
  m.pitched([-1.8, -9.4, 4.4, -3.6], 2.7, 4.4, 'v', { wall: '#6b5b4b', roof: '#55685f', metal: true, edge: '#5b4a3c', over: 0.3 }); { const p = box(6, -6.2, 9, -3.4), w = walls(p); for (const f of w) for (let k = 0; k < 4; k++) m.panel('glass', f, 0, f.len, m.h(-0.6 + k * 2.6), m.h(2 + k * 2.6), 0, '#e8f4f6', 1, PANE.sky); m.cap(p, m.h(9.8), '#9fb0b4'); m.block([6, -6.2, 9, -3.4], m.h(-1), m.h(9.8)); }
  // Terraces of stone down the hill.
  const T: Plan = [[-9.2, 6.3], [21, 6.3], [20.8, 17.4], [20.7, 26.9], [11.1, 26.9], [11.1, 30.8], [3.4, 30.8], [3.3, 33.6], [-6, 33.6], [-6, 25.4], [-7.6, 25.4], [-7.6, 27.8], [-15.4, 27.2], [-15.5, 13.7], [-9.2, 13.7]], t = m.shell(T, 0.5, { wall: STONE, layer: 'yellow' }); m.cap(T, m.h(0.3), '#a09a8d'); for (const f of t.slice(1, 13)) m.slab('stone', f, 0, f.len, m.h(0.45), m.h(0.65), -0.35, 0.08, '#c0b7a8'); m.prism(T, m.h(-9), m.h(0.4));
  m.panel('glass', face([4, -3.41], [6, -3.41]), 0, 2, m.h(0), m.h(2.4), 0.16, WHITE, 0.7, PANE.oak);
  return m;
}
