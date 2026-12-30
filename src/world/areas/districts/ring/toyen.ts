/** The botanical garden at Tøyen: the museums of zoology (1908), geology (1916) and botany (Lids hus, 1913), Tøyen hovedgård and Palmehuset. The museums are Holger Sinding-Larsen's. */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Face, Rect } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { ahead, ngon } from '../../stortorvet/kit';
import { House, box, type Coat } from '../kit';

const STONE = '#b5a096', TRIM = '#c4b5a9', IRON = '#4d4a45';

/** Under a roof with its ridge along u: a gable of stone at u0, and a slope of its own at u1. */
function gabled(m: House, [u0, v0, u1, v1]: Rect, eaves: number, ridge: number, c: Coat): Face[] {
  const w = m.shell(box(u0, v0, u1, v1), eaves, c), half = (v1 - v0) / 2, mid = (v0 + v1) / 2, over = c.over ?? 0.8, k = (ridge - eaves) / half, y = m.h(eaves - k * over + 0.15), t = m.h(ridge + 0.15), css = c.roof!, end = u1 - half, f = w[3];
  m.shape('stone', f, [[0, m.h(eaves)], [f.len, m.h(eaves)], [half, m.h(ridge)]], 0, c.wall);
  m.slope([u0 - 0.2, y, v0 - over], [u1 + over, y, v0 - over], [end, t, mid], [u0 - 0.2, t, mid], css); m.slope([u1 + over, y, v1 + over], [u0 - 0.2, y, v1 + over], [u0 - 0.2, t, mid], [end, t, mid], css, 0.94); m.slope([u1 + over, y, v0 - over], [u1 + over, y, v1 + over], [end, t, mid], [end, t, mid], css, 0.97);
  for (const g of w.slice(0, 3)) m.slab('stone', g, -0.2, g.len + 0.2, y - 0.25, y, over - 0.14, over + 0.02, c.edge!);
  m.rake('stone', f, [-0.3, y], [half, t + 0.1], 0.5, -0.5, 0.25, TRIM); m.rake('stone', f, [half, t + 0.1], [f.len + 0.3, y], 0.5, -0.5, 0.25, TRIM); m.block([u0, v0, u1, v1], m.site.ground - m.deep, m.h(eaves)); return w;
}
/** A window of `n` lights side by side and two rows of them, with posts of light stone between. */
function group(m: House, f: Face, x: number, n: number, y0: number, y1: number, w = 0.95): void {
  const a = x - (n * w + (n + 1) * 0.16) / 2, b = 2 * x - a, y = y0 + (y1 - y0) * 0.52; m.panel('stone', f, a, b, m.h(y0), m.h(y1), 0.02, TRIM, 1, PLAIN);
  for (let i = 0; i < n; i++) for (const [p, q] of [[y0 + 0.12, y - 0.08], [y + 0.08, y1 - 0.12]]) m.panel('glass', f, a + 0.16 + i * (w + 0.16), a + 0.16 + i * (w + 0.16) + w, m.h(p), m.h(q), 0.05, '#ffffff', 0.86 + 0.05 * ((i * 5 + Math.round(x)) % 3), PANE.nine);
  for (let i = 0; i <= n; i++) m.slab('stone', f, a + i * (w + 0.16), a + i * (w + 0.16) + 0.16, m.h(y0), m.h(y1), 0, 0.16, TRIM); for (const h of [y0 - 0.2, y - 0.08, y1]) m.slab('stone', f, a - 0.12, b + 0.12, m.h(h), m.h(h + 0.2), 0, 0.18, TRIM);
}
/** What is not the same on the two great museums: eaves and ridge of the ends and of the middle, and the two storeys of windows. */
interface Kind { name: string; year: string; ends: [number, number]; mid: [number, number]; rows: [number, number, number, number]; north: Rect; middle: Rect; south: Rect; door: string; roof: string }
function museum(site: Site, k: Kind): House {
  const m = new House(site, false), C = { wall: STONE, roof: k.roof, edge: '#565049', over: 0.8, foot: '#a08c83' } as const; const [a0, a1, b0, b1] = k.rows; m.deep = 5;
  const n = gabled(m, k.north, k.ends[0], k.ends[1], C), c = m.pitched(k.middle, k.mid[0], k.mid[1], 'u', C), s = m.hipped(k.south, k.ends[0], k.ends[1] - 0.4, C);
  for (const f of [n[0], n[2]]) for (const t of [0.17, 0.4, 0.63, 0.85]) { group(m, f, f.len * t, 3, a0, a1); group(m, f, f.len * t, 3, b0, b1); }
  for (const f of [c[0], c[2]]) for (let i = 0; i < 7; i++) { const x = 2.4 + i * ((f.len - 4.8) / 6); group(m, f, x, 2, a0, a1); group(m, f, x, 2, b0, b1); }
  for (const f of [s[0], s[2]]) for (const t of [0.2, 0.5, 0.8]) { group(m, f, f.len * t, 3, a0, a1); group(m, f, f.len * t, 3, b0, b1); }
  for (const f of [n[0], n[2], c[0], c[2], s[0], s[2]]) m.lights(f, 1.5, f.len - 1.5, Math.round(f.len / 3.4), 1.1, 0.7, 1.5, PANE.ribbon, TRIM);
  for (const t of [0.25, 0.5, 0.75]) { const f = n[3]; group(m, f, f.len * t, 3, a0 + 2.6, a1 + 2.2); group(m, f, f.len * t, 2, b0 + 1.2, b1); } group(m, n[3], n[3].len / 2, 2, k.ends[0] + 1.4, k.ends[0] + 3.8);
  // The end with the door: a great window of three parts over the name, and steps between low walls.
  { const f = s[1], x = f.len / 2; m.panel('stone', f, x - 3.1, x + 3.1, m.h(0), m.h(b1 + 0.9), 0.02, TRIM, 1, PLAIN); group(m, ahead(f, 0.04), x, 3, b0 - 0.3, b1); for (const d of [-2.45, 2.45]) group(m, ahead(f, 0.04), x + d, 1, b0 - 0.3, b1, 0.8); m.slab('stone', f, x - 3.3, x + 3.3, m.h(b1 + 0.75), m.h(b1 + 1), 0, 0.3, TRIM);
    m.sign(f, x, b0 - 1.35, 0.46, k.name, '#33453d', { middle: true, bold: 0.6 }); m.sign(f, x, b0 - 2.05, 0.46, 'MUSEUM', '#33453d', { middle: true, bold: 0.6 }); m.sign(f, x, b0 - 2.4, 0.2, k.year, '#33453d', { middle: true });
    m.slab('stone', f, x - 1.6, x + 1.6, m.h(4.6), m.h(4.85), 0, 0.2, TRIM); m.panel('glass', f, x - 1.4, x + 1.4, m.h(3.5), m.h(4.6), 0.06, '#ffffff', 1, PANE.ribbon); m.panel('stone', f, x - 1.4, x + 1.4, m.h(1), m.h(3.5), 0.05, '#3d3a36', 1, PLAIN); m.panel('stone', f, x - 0.8, x + 0.8, m.h(1), m.h(3.45), 0.08, k.door, 1, PLAIN); m.panel('stone', f, x - 0.02, x + 0.02, m.h(1), m.h(3.45), 0.1, IRON, 1, PLAIN);
    for (const d of [-2.1, 2.1]) { m.slab('stone', f, x + d - 0.17, x + d + 0.17, m.h(3.2), m.h(4), 0.1, 0.42, '#4f7565'); m.panel('stone', f, x + d * 1.14 - 0.18, x + d * 1.14 + 0.18, m.h(1.6), m.h(2.7), 0.04, '#26282a', 1, PLAIN); }
    for (let i = 0; i < 6; i++) m.slab('stone', f, x - 2.4, x + 2.4, m.h(-0.6), m.h(1 - i * 0.17), i * 0.36, 1.2 + i * 0.36, '#aca19a'); for (const d of [-2.9, 2.9]) m.slab('stone', f, x + d - 0.5, x + d + 0.5, m.h(-0.8), m.h(1.5), 0, 2.6, TRIM); }
  for (const u of [k.north[0] + 18.5, k.south[0] + 9.6]) m.chimney(u, (k.north[1] + k.north[3]) / 2, k.ends[1] - 1.4, k.ends[1] + 1.2, '#6a6764', 0.8);
  for (const [r, e, t] of [[k.north, k.ends[0], k.ends[1]], [k.middle, k.mid[0], k.mid[1]]] as const) for (const side of [-1, 1]) for (let i = 1; i < 5; i++) { const u = r[0] + ((r[2] - r[0]) * i) / 5.4, mv = (r[1] + r[3]) / 2, h = (r[3] - r[1]) / 2, p = (d: number): [number, number] => [mv + side * h * (1 - d), e + (t - e) * d + 0.24], [va, ya] = p(0.3), [vb, yb] = p(0.44); m.tilt(side < 0 ? [[u, va, ya], [u + 0.9, va, ya], [u + 0.9, vb, yb], [u, vb, yb]] : [[u + 0.9, va, ya], [u, va, ya], [u, vb, yb], [u + 0.9, vb, yb]], '#8fa3ad'); }
  return m;
}

/** Rough pink granite under black tiles, and a round stair out from the west side. */
export function zoology(site: Site): House {
  const m = museum(site, { name: 'ZOOLOGISK', year: 'OPFØRT 1904-08', ends: [14.9, 23.9], mid: [14.8, 22.7], rows: [3.2, 6.5, 8.7, 12.4], north: [-39.6, -9.85, -10.4, 11.1], middle: [-10.5, -7.8, 20.2, 9.55], south: [20.1, -9.6, 39.6, 11.1], door: '#8a4a2c', roof: '#4b4f55' });
  const p = ngon(30.2, -9.2, 2.5, 12), w = m.shell(p, 8.6, { wall: STONE }); m.spire(ngon(30.2, -9.2, 2.8, 12), m.h(8.6), m.h(10.2), '#4b4f55'); for (const f of w) m.lights(f, 0.15, f.len - 0.15, 1, 0.8, 6, 7.8, PANE.nine, TRIM); return m;
}
export const geology = (site: Site): House => museum(site, { name: 'GEOLOGISK', year: 'OPFØRT 1911-17', ends: [12.5, 20.9], mid: [12.2, 20.2], rows: [2.4, 5.4, 7.1, 10.4], north: [-39.6, -10.2, -10.4, 10.6], middle: [-10.5, -8.5, 20.3, 8.6], south: [20.2, -10.2, 39.6, 10.5], door: '#2f4a40', roof: '#44484e' });

/** Lids hus, once the museum of botany: rough brown plaster under red tiles, and the door in a round arch of stone. */
export function botany(site: Site): House {
  const m = new House(site), WALL = '#9c7a66', GREY = '#a59a92', GREEN = '#4c6a55', C = { wall: WALL, roof: '#b0573a', edge: '#dcdcd4', over: 0.7, foot: GREY } as const;
  const w = m.hipped([-23, -7.2, 23, 7.2], 14.1, 20.9, C, undefined, 31), p = m.hipped([-5.8, -8.5, 5.9, 8.5], 14.5, 18.9, C);
  const three = (f: Face, x: number, wide = 1.75): void => { m.lights(f, x, x + wide, 1, wide, 3.2, 5.9, PANE.front, GREEN); for (const [a, b] of [[7.4, 9], [10, 11.6]]) m.lights(f, x, x + wide, 1, wide, a, b, PANE.wide, GREEN); m.lights(f, x, x + wide, 1, wide, 0.5, 1.4, PANE.ribbon, GREY); };
  for (const f of [w[0], w[2]]) { for (let i = 0; i < 4; i++) { three(f, 1.6 + i * 3.8); three(f, f.len - 3.35 - i * 3.8); } m.slab('stone', f, 0, f.len, m.h(-1), m.h(1.9), 0, 0.12, GREY); }
  for (const f of [w[1], w[3]]) { for (const t of [0.2, 0.5, 0.8]) three(f, f.len * t - 0.6, 1.2); m.slab('stone', f, 0, f.len, m.h(-1), m.h(1.9), 0, 0.12, GREY); }
  { const f = p[2]; for (const d of [-3.4, 0, 3.4]) three(f, f.len / 2 + d - 0.9); }
  { const f = p[0], x = f.len / 2, r = 2.45, y = 4.3, arc = (q: number, n = 16): [number, number][] => [[x - q, m.h(1.6)], [x + q, m.h(1.6)], ...Array.from({ length: n + 1 }, (_, i): [number, number] => [x + q * Math.cos((i / n) * Math.PI), m.h(y) + q * Math.sin((i / n) * Math.PI)])];
    m.lights(f, x - 3, x + 3, 3, 1.4, 10.2, 11.7, PANE.wide, GREEN); m.panel('stone', f, x - 2.9, x + 2.9, m.h(8.9), m.h(9.7), 0.05, GREY, 1, PLAIN); m.sign(f, x, 9.05, 0.5, 'BOTANISK MUSEUM', '#5d4d43', { middle: true, bold: 0.6 }); m.slab('stone', f, 0, f.len, m.h(-1), m.h(3.4), 0, 0.12, GREY);
    m.shape('stone', f, arc(3.7), 0.13, GREY); m.shape('stone', f, arc(r), 0.15, '#2b3a35'); for (const d of [-1.3, 1.3]) m.slab('stone', f, x + d - 0.08, x + d + 0.08, m.h(1.6), m.h(6.2), 0.1, 0.26, GREEN); for (const h of [4.1, 5, 5.8]) { const s = Math.sqrt(Math.max(0, r * r - Math.max(0, h - y) ** 2)); m.slab('stone', f, x - s, x + s, m.h(h), m.h(h + 0.1), 0.1, 0.24, GREEN); }
    for (const d of [-1.85, 1.85]) { m.panel('stone', f, x + d - 0.5, x + d + 0.5, m.h(1.6), m.h(4.05), 0.18, GREEN, 1, PLAIN); m.panel('glass', f, x + d - 0.35, x + d + 0.35, m.h(2.6), m.h(3.8), 0.2, '#ffffff', 1, PANE.nine); }
    { const [u, , v] = m.at(f, x, 0, 0.2); m.lathe('stone', [u, v], [[1.15, m.h(1.5)], [1.15, m.h(4.1)], [1.35, m.h(4.2)], [1.35, m.h(4.4)], [1.05, m.h(4.8)], [0.5, m.h(5.1)], [0.02, m.h(5.2)]], '#6d9484', 14); for (let i = 1; i < 7; i++) { const a = [f.dv, -f.du], t = ((i - 3.5) / 6) * Math.PI * 0.8, c = Math.cos(t), s = Math.sin(t), du = a[0] * c - a[1] * s, dv = a[0] * s + a[1] * c, q: [number, number] = [u + du * 1.17, v + dv * 1.17], g = House.face([q[0] - dv * 0.2, q[1] + du * 0.2], [q[0] + dv * 0.2, q[1] - du * 0.2]); m.panel('glass', g, 0, 0.4, m.h(2), m.h(3.9), 0.02, '#ffffff', 0.9, PANE.nine); } }
    for (let i = 0; i < 9; i++) m.slab('stone', f, x - 3.2, x + 3.2, m.h(-1), m.h(1.6 - i * 0.18), 0.1, 1.9 + i * 0.32, '#a59c95'); for (const d of [-3.8, 3.8]) m.slab('stone', f, x + d - 0.6, x + d + 0.6, m.h(-1), m.h(1.7), 0.1, 3.9, GREY); }
  m.lathe('stone', [0, 0], [[0.9, m.h(20.2)], [0.9, m.h(22)], [1.15, m.h(22.1)], [1.1, m.h(22.3)], [0.05, m.h(22.9)]], '#aeb6b3', 8); for (const u of [-14.5, 14.5]) m.chimney(u, 0, 20, 22.1, '#cfcdc6', 0.55); return m;
}

/** The long yellow house of the farm (1679, rebuilt later): one storey of boards under a broken roof of red tiles, with small windows in it. */
export function farm(site: Site): House {
  const m = new House(site), YELLOW = '#d8ae55', RED = '#a8512f', WOOD = '#7a6a48', C = { wall: YELLOW, foot: '#dedbd2' } as const, U = 19.2, V = 5.6, B = 4.25, E = 4.1, K = 7.7, T = 10; m.deep = 3;
  const w = m.shell(box(-U, -V, U, V), E, C); m.block([-U, -V, U, V], m.h(-3), m.h(E));
  for (const f of [w[1], w[3]]) { m.shape('stone', f, [[0, m.h(E)], [f.len, m.h(E)], [V + B, m.h(K)], [V, m.h(T)], [V - B, m.h(K)]], 0, YELLOW); const e: [number, number][] = [[-0.35, E - 0.1], [V - B - 0.1, K + 0.15], [V, T + 0.2], [V + B + 0.1, K + 0.15], [f.len + 0.35, E - 0.1]]; for (let i = 0; i < 4; i++) m.rake('stone', f, [e[i][0], m.h(e[i][1])], [e[i + 1][0], m.h(e[i + 1][1])], 0.22, 0.2, 0.36, WOOD); }
  const X = U + 0.3, a = (s: number): void => { const p = (u: number, v: number, y: number): [number, number, number] => [s * u, m.h(y), s * v]; m.slope(p(-X, -V - 0.35, E - 0.1), p(X, -V - 0.35, E - 0.1), p(X, -B, K + 0.1), p(-X, -B, K + 0.1), RED, s < 0 ? 0.94 : 1); m.slope(p(-X, -B - 0.25, K + 0.05), p(X, -B - 0.25, K + 0.05), p(X, 0, T + 0.15), p(-X, 0, T + 0.15), RED, s < 0 ? 0.92 : 0.98); }; a(1); a(-1);
  for (const f of w) m.boards(f, 0.5, E, YELLOW, { step: 0.42, k: 0.82 });
  for (const f of [w[0], w[2]]) {
    m.slab('stone', f, -0.3, f.len + 0.3, m.h(E - 0.3), m.h(E - 0.12), 0, 0.4, WOOD); const n = 14; for (let i = 0; i < n; i++) if (i !== 6 && i !== 7) { const x = 1.6 + i * ((f.len - 3.2) / (n - 1)); m.lights(f, x - 0.55, x + 0.55, 1, 1.1, 1.15, 2.85, PANE.room, WOOD); }
    { const x = f.len / 2; m.panel('stone', f, x - 1, x + 1, m.h(0.4), m.h(3.1), 0.05, WOOD, 1, PLAIN); m.panel('glass', f, x - 0.8, x + 0.8, m.h(1.1), m.h(2.95), 0.07, '#ffffff', 1, PANE.nine); for (let i = 0; i < 3; i++) m.slab('stone', f, x - 1.6, x + 1.6, m.h(-0.6), m.h(0.4 - i * 0.16), 0, 1 + i * 0.35, '#a7a39c'); }
    // Dormers with small panes, and flat windows in the tiles between them.
    for (let i = 0; i < 7; i++) { const x = 3 + i * ((f.len - 6) / 6); if (i % 2 === 0) { m.crate('stone', f, x - 0.75, x + 0.75, m.h(5.5), m.h(7), -1.3, -0.35, YELLOW); m.panel('glass', f, x - 0.5, x + 0.5, m.h(5.7), m.h(6.85), -0.32, '#ffffff', 0.9, PANE.room); m.slab('stone', f, x - 0.95, x + 0.95, m.h(7), m.h(7.16), -1.6, -0.1, RED); } }
  }
  for (const f of [w[1], w[3]]) { m.lights(f, 1.6, f.len - 1.6, 3, 1.1, 1.15, 2.85, PANE.room, WOOD); m.lights(f, 3, f.len - 3, 2, 1.1, 4.9, 6.5, PANE.room, WOOD); } for (const u of [-11, 0.5, 11]) m.chimney(u, 0.6, 8.6, 11, '#9b9a94', 0.45); return m;
}

/** Palmehuset: a white house with a small square tower towards the lawn, and the palms under glass behind it. */
export function palms(site: Site): House {
  const m = new House(site), WHITE = '#e4e2da', GREY = '#5a615e', C = { wall: WHITE, roof: '#8d8f90', edge: '#cfcdc5', over: 0.35, foot: '#bba79c' } as const, GLASS = '#a9c0c4', BAR = '#eef0ec'; m.deep = 3;
  const l = m.lean([-19.1, -0.9, -6.9, 5.8], 7, 4.5, 'v', C), r = m.lean([6.9, -0.9, 19.1, 5.8], 7, 4.5, 'v', C), c = m.flatted(box(-7, 1.4, 7, 5.8), 8.2, { ...C, roof: '#8f918f' }), t = m.flatted(box(-0.9, 2.6, 2.5, 5.95), 11, { ...C, over: 0.2 });
  for (const f of [l[2], r[2]]) m.lights(f, 0.8, f.len - 0.8, 4, 1.15, 1.3, 3.1, PANE.room, GREY); for (const f of [l[3], r[1]]) m.lights(f, 0.6, f.len - 0.6, 2, 1.1, 1.3, 3.1, PANE.room, GREY);
  { const f = c[2]; m.lights(f, 0.3, 4.3, 2, 1.1, 5.2, 7, PANE.room, GREY); m.lights(f, 8.6, 13.4, 2, 1.1, 5.2, 7, PANE.room, GREY); m.slab('stone', f, 0, f.len, m.h(4.3), m.h(4.6), 0, 0.14, WHITE); m.lights(f, 9.6, 12.6, 1, 1.2, 1.4, 3, PANE.room, GREY); m.lights(f, 0.6, 2.4, 1, 1.2, 1.4, 3, PANE.room, GREY); for (const [x, w] of [[3.2, 0.75]]) { m.panel('stone', f, x - w, x + w, m.h(0.1), m.h(2.7), 0.05, GREY, 1, PLAIN); m.panel('glass', f, x - w + 0.1, x + w - 0.1, m.h(2.1), m.h(2.6), 0.07, '#ffffff', 1, PANE.ribbon); } m.sign(f, 3.6, 3.5, 0.34, 'PALMEHUSET', '#4a4b48', { middle: true }); }
  { const f = t[2]; m.panel('stone', f, 1, 2.4, m.h(0.1), m.h(2.8), 0.05, GREY, 1, PLAIN); m.panel('glass', f, 1.12, 2.28, m.h(1), m.h(2.6), 0.07, '#ffffff', 1, PANE.nine); m.lights(f, 1.1, 2.3, 1, 1.1, 5.2, 7, PANE.room, GREY); for (const s of [t[1], t[2], t[3]]) m.lights(s, 0.5, s.len - 0.5, 3, 0.42, 8.9, 10.2, PANE.slit, GREY); }
  // A railing round the roof, and the houses of glass: one high in the middle, two low ones that lean on the wall.
  for (const f of c) { for (const h of [8.7, 9.1]) m.slab('stone', f, 0, f.len, m.h(h), m.h(h + 0.04), -0.2, -0.15, '#8b908d', 1, false); for (let x = 0; x <= f.len; x += 1.75) m.slab('stone', f, x - 0.02, x + 0.02, m.h(8.2), m.h(9.14), -0.2, -0.15, '#8b908d', 1, false); }
  const pane = (p: readonly (readonly [number, number, number])[], n: number): void => { m.tilt(p, GLASS); for (let i = 0; i <= n; i++) { const e = (a: readonly number[], b: readonly number[]): [number, number, number] => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, a[2] + ((b[2] - a[2]) * i) / n + 0.06], q = e(p[0], p[1]), s = e(p[3], p[2]), d = [(p[1][0] - p[0][0]) / n, (p[1][1] - p[0][1]) / n].map((x) => x * 0.06); m.tilt([[q[0] - d[0], q[1] - d[1], q[2]], [q[0] + d[0], q[1] + d[1], q[2]], [s[0] + d[0], s[1] + d[1], s[2]], [s[0] - d[0], s[1] - d[1], s[2]]], BAR); } };
  const wall = (f: Face, y: number, n: number): void => { m.panel('stone', f, 0, f.len, m.h(0.6), m.h(y), 0.02, GLASS, 0.9, PLAIN); for (let i = 0; i <= n; i++) m.slab('stone', f, Math.max(0, (f.len * i) / n - 0.04), Math.min(f.len, (f.len * i) / n + 0.04), m.h(0.6), m.h(y), 0, 0.08, BAR, 1, false); for (let h = 2.2; h < y; h += 1.6) m.slab('stone', f, 0, f.len, m.h(h), m.h(h + 0.07), 0, 0.08, BAR, 1, false); m.slab('stone', f, 0, f.len, m.h(-1), m.h(0.6), 0, 0.12, WHITE); };
  { const g = m.shell(box(-7, -5.8, 7, 1.5), 7.2, { wall: WHITE }); m.block([-7, -5.8, 7, 1.5], m.h(-3), m.h(7.2)); for (const f of [g[0], g[1], g[3]]) wall(f, 7.2, f === g[0] ? 12 : 6); m.shape('stone', g[0], [[0, m.h(7.2)], [14, m.h(7.2)], [7, m.h(10.8)]], 0, GLASS); pane([[7, -5.8, 7.2], [7, 1.5, 7.2], [0, 1.5, 10.8], [0, -5.8, 10.8]], 7); pane([[-7, 1.5, 7.2], [-7, -5.8, 7.2], [0, -5.8, 10.8], [0, 1.5, 10.8]], 7); m.shape('stone', House.face([7, 1.5], [-7, 1.5]), [[0, m.h(7.2)], [14, m.h(7.2)], [7, m.h(10.8)]], 0, WHITE); }
  for (const [a, b] of [[-19.1, -7], [7, 19.1]]) { const P: Plan = box(a, -5.8, b, -0.8), g = m.sided(P, [2.7, 2.7, 4.5, 4.5], { wall: WHITE }); wall(g[0], 2.7, 10); m.panel('stone', g[a < 0 ? 3 : 1], 0.3, 4.7, m.h(0.6), m.h(2.6), 0.03, GLASS, 0.9, PLAIN); pane([[a, -5.8, 2.7], [b, -5.8, 2.7], [b, -0.8, 4.5], [a, -0.8, 4.5]], 10); }
  return m;
}
