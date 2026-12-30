/** The houses of the old Gaustad asylum, opened in 1855: red brick with corners of a paler one, roofs of slate, stepped gables, and turrets with eight sides. The sides towards the yards are partly guessed. */
import type { Plan } from '../../../jernbanetorget/kit';
import type { Point, Rect } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

type Wall = ReturnType<House['flatted']>[number];
const RED = '#c47a62', PALE = '#d9b990', SLATE = '#7b8077', WOOD = '#a97c4d', C: Coat = { wall: RED, layer: 'brick', roof: SLATE, edge: '#7d5140', over: 0.35 };

/** Teeth of pale brick up along both ends of a wall. */
const quoins = (m: House, f: Wall, y1: number, y0 = 0.9, wide = 0.42): void => { for (let y = y0, i = 0; y < y1 - 0.2; y += 0.5, i++) { const w = i % 2 ? wide * 0.55 : wide; m.panel('stone', f, 0, w, m.h(y), m.h(Math.min(y1, y + 0.5)), 0.015, PALE); m.panel('stone', f, f.len - w, f.len, m.h(y), m.h(Math.min(y1, y + 0.5)), 0.015, PALE); } };
/** A foot of grey stone and a band of pale brick between the storeys. */
const foot = (m: House, f: Wall, band?: number): void => { m.slab('stone', f, -0.03, f.len + 0.03, m.site.ground - m.deep, m.h(0.75), 0, 0.1, '#a19c92'); if (band) m.panel('stone', f, 0, f.len, m.h(band), m.h(band + 0.16), 0.02, PALE); };
/** A window under a low arch of brick, with a sill. */
function light(m: House, f: Wall, x: number, y0: number, y1: number, w = 1.1): void {
  m.panel('stone', f, x - w / 2 - 0.12, x + w / 2 + 0.12, m.h(y1), m.h(y1 + 0.24), 0.02, '#9d5b47'); m.panel('stone', f, x - w / 2 - 0.05, x + w / 2 + 0.05, m.h(y0 - 0.05), m.h(y1 + 0.05), 0.025, '#5c2f26'); m.panel('glass', f, x - w / 2 + 0.03, x + w / 2 - 0.03, m.h(y0), m.h(y1), 0.04, '#ffffff', 0.86 + 0.045 * (Math.round(x * 3 + y0) & 3), PANE.nine); m.slab('stone', f, x - w / 2 - 0.12, x + w / 2 + 0.12, m.h(y0 - 0.17), m.h(y0 - 0.03), 0, 0.12, PALE);
}
const rows = (m: House, f: Wall, n: number, storeys: readonly (readonly [number, number])[], a = 0.8, b = f.len - 0.8, w = 1.1): void => { for (const [y0, y1] of storeys) for (let i = 0; i < n; i++) light(m, f, a + ((i + 0.5) / n) * (b - a), y0, y1, w); };
/** A stepped gable on a wall that has a triangle over it. */
const stepped = (m: House, f: Wall, eaves: number, ridge: number): void => { m.shape('brick', f, [[0, m.h(eaves)], [f.len, m.h(eaves)], [f.len / 2, m.h(ridge)]], 0, RED); m.steps(f, eaves, ridge, 5, C); };
/** A small roof of boards on two posts over a door. */
const door = (m: House, f: Wall, x: number): void => {
  m.panel('stone', f, x - 0.75, x + 0.75, m.h(0.3), m.h(2.9), 0.05, '#5a3a26'); m.panel('stone', f, x - 0.03, x + 0.03, m.h(0.3), m.h(2.9), 0.06, '#33201a'); m.slab('stone', f, x - 1.3, x + 1.3, m.h(-0.6), m.h(0.28), 0, 1.9, '#a7a298');
  for (const s of [-1, 1]) { const p = m.at(f, x + s * 1.25, 0, 1.7); m.post(p[0], p[2], m.h(0.2), m.h(2.9), 0.08, WOOD, 6); m.rake('stone', f, s < 0 ? [x - 1.7, m.h(2.8)] : [x, m.h(3.9)], s < 0 ? [x, m.h(3.9)] : [x + 1.7, m.h(2.8)], 0.14, -0.1, 2, SLATE); } m.shape('stone', f, [[x - 1.4, m.h(2.95)], [x + 1.4, m.h(2.95)], [x, m.h(3.8)]], 1.85, WOOD);
};

export interface Pavilion { u0: number; u1: number; v0: number; v1: number; eaves: number; ridge: number; /** Which end has the turrets, 1 where u is highest; the other has a gable. */ side: 1 | -1; turrets: readonly (readonly [number, number])[]; /** A shallow part before the long side: from u to u, and how far out. */ bay?: Rect | readonly [number, number, number]; /** The same with a roof of its own. */ wing?: readonly [number, number, number]; /** A lower end beyond the gable: from u to u, eaves and ridge. */ low?: readonly [number, number, number, number] }

export function pavilion(site: Site, o: Pavilion): House {
  const m = new House(site, false), { u0, u1, v0, v1, eaves, ridge, side } = o, H = (y: number): number => m.h(y), mid = (v0 + v1) / 2, half = (v1 - v0) / 2, S = [[1.7, 3.8], [6.2, 8.4]] as const, over = 0.4, e = eaves - 0.25;
  const [a, b, c, d] = m.shell(box(u0, v0, u1, v1), eaves, C), gable = side > 0 ? d : b, hip = side > 0 ? b : d; m.block([u0, v0, u1, v1], H(-m.deep), H(eaves));
  // The roof: a gable at one end, and a slope between the turrets at the other.
  const l = side > 0 ? u0 : u0 + half, r = side > 0 ? u1 - half : u1, L = side > 0 ? u0 : u0 - over, R = side > 0 ? u1 + over : u1, p = (u: number, y: number, v: number): Point => [u, H(y), v];
  m.slope(p(L, e, v0 - over), p(R, e, v0 - over), p(r, ridge, mid), p(l, ridge, mid), SLATE); m.slope(p(R, e, v1 + over), p(L, e, v1 + over), p(l, ridge, mid), p(r, ridge, mid), SLATE);
  if (side > 0) m.slope(p(R, e, v0 - over), p(R, e, v1 + over), p(r, ridge, mid), p(r, ridge, mid), SLATE); else m.slope(p(L, e, v1 + over), p(L, e, v0 - over), p(l, ridge, mid), p(l, ridge, mid), SLATE);
  stepped(m, gable, eaves, ridge); for (const f of [a, b, c, d]) { foot(m, f, 4.9); if (f !== gable) { m.slab('stone', f, -0.3, f.len + 0.3, H(e - 0.12), H(e + 0.06), 0.1, over + 0.03, '#4c4f4a'); m.slab('brick', f, 0, f.len, H(eaves - 0.55), H(eaves - 0.2), 0, 0.12, '#a9654f'); } quoins(m, f, eaves - 0.5); }
  // The turrets, each with a pointed roof of eight sides.
  o.turrets.forEach(([tu, tv]) => {
    const t = Math.sign(tv - mid), turn = ((side * t > 0 ? 7 : -7) * Math.PI) / 180, ring = (q: number): Plan => Array.from({ length: 8 }, (_, i): [number, number] => { const g = turn + (i * Math.PI) / 4; return [tu + q * Math.cos(g), tv + q * Math.sin(g)]; }), w = m.shell(ring(3.45), eaves + 0.2, C), up = ring(3.9), top: Point = [tu, H(eaves + 5.4), tv]; m.prism(ring(3.45), H(-m.deep), H(eaves));
    w.forEach((f, i) => { const j = (i + 1) % 8; m.slope([up[i][0], H(eaves), up[i][1]], [up[j][0], H(eaves), up[j][1]], top, top, i % 2 ? SLATE : '#6e736b'); const q = m.at(f, f.len / 2, 0, 0.8); if (q[0] > u0 && q[0] < u1 && q[2] > v0 && q[2] < v1) return; foot(m, f, 4.9); quoins(m, f, eaves - 0.3, 0.9, 0.34); m.slab('brick', f, 0, f.len, H(eaves - 0.45), H(eaves - 0.05), 0, 0.14, '#a9654f'); for (const [y0, y1] of S) light(m, f, f.len / 2, y0, y1, 0.95); });
    m.tube([{ p: [tu, H(eaves + 5.2), tv], r: 0.09 }, { p: [tu, H(eaves + 6.3), tv], r: 0.03 }], '#4c4f4a', 5);
  });
  // Windows in two storeys, and what stands out before the long side.
  const out = o.bay ?? o.wing, from = side > 0 ? 1 : 5, to = side > 0 ? 5 : 1; rows(m, a, 11, S, from, a.len - to); for (const y of S) if (hip.len > 9) light(m, hip, hip.len / 2, y[0], y[1], 1.1);
  if (out) {
    const [p0, p1, q] = out as readonly [number, number, number], x = (u: number): number => u1 - u, before = p0 - (side < 0 ? u0 + 4 : u0 + 0.6), after = (side > 0 ? u1 - 4 : u1 - 0.6) - p1; if (after > 3) rows(m, c, Math.round(after / 3.4), S, x(p1 + after), x(p1)); if (before > 3) rows(m, c, Math.round(before / 3.4), S, x(p0), x(p0 - before));
    const plan: Plan = o.bay ? [[p0, v1 - 0.1], [p1, v1 - 0.1], [p1, q - 1.7], [p1 - 1.6, q], [p0 + 1.6, q], [p0, q - 1.7]] : box(p0, v1 - 0.1, p1, q), w = m.shell(plan, eaves, C); m.prism(plan, H(-m.deep), H(eaves)); const n = w.length;
    w.forEach((f, i) => { if (i === 0) return; foot(m, f, 4.9); quoins(m, f, eaves - 0.5); m.slab('stone', f, -0.2, f.len + 0.2, H(e - 0.12), H(e + 0.06), 0.1, over + 0.03, '#4c4f4a'); const k = Math.max(1, Math.round(f.len / 3)); if (f.len > 1.6) rows(m, f, k, f === w[Math.floor(n / 2)] ? [S[1]] : S, 0.4, f.len - 0.4, f.len < 3 ? 0.8 : 1.1); });
    const f = w[o.bay ? 3 : 2], k = Math.round(f.len / 3); door(m, f, f.len / 2); for (let i = 0; i < k; i++) { const X = 0.4 + ((i + 0.5) / k) * (f.len - 0.8); if (Math.abs(X - f.len / 2) > 1.9) light(m, f, X, S[0][0], S[0][1]); }
    if (o.bay) { const t = eaves + 1.9, tv = v1 - 2.1; m.slope(p(p1 - 1.4, e, q + over), p(p0 + 1.4, e, q + over), p(p0 + 0.6, t, tv), p(p1 - 0.6, t, tv), SLATE); m.slope(p(p1 + over, e, v1 + 0.3), p(p1 - 1.4, e, q + over), p(p1 - 0.6, t, tv), p(p1 - 0.6, t, tv), SLATE); m.slope(p(p0 + 1.4, e, q + over), p(p0 - over, e, v1 + 0.3), p(p0 + 0.6, t, tv), p(p0 + 0.6, t, tv), SLATE); }
    else { const u = (p0 + p1) / 2, h = (p1 - p0) / 2, t = Math.min(ridge - 0.4, eaves + h * 0.72), z = q - h * 0.8; m.slope(p(p1 + over, e, v1 - 0.5), p(p1 + over, e, q + over), p(u, t, z), p(u, t, mid + 0.4), SLATE); m.slope(p(p0 - over, e, q + over), p(p0 - over, e, v1 - 0.5), p(u, t, mid + 0.4), p(u, t, z), SLATE); m.slope(p(p1 + over, e, q + over), p(p0 - over, e, q + over), p(u, t, z), p(u, t, z), SLATE); }
  }
  if (o.low) { const [p0, p1, y, t] = o.low, w = m.pitched([p0, v0 + 0.4, p1, v1 - 0.6], y, t, 'u', C); w.forEach((f, i) => { if (i === (side > 0 ? 1 : 3)) return; foot(m, f); quoins(m, f, y - 0.2); rows(m, f, Math.round(f.len / 3.6), y > 6 ? [S[0], [5, 6.2]] : [S[0]]); }); }
  for (const t of [0.12, 0.38, 0.62, 0.86]) m.chimney(l + (r - l) * t, mid + (t > 0.5 ? 0.9 : -0.9), ridge - 1.4, ridge + 1.3, '#4d5153', 0.42, 0.55); return m;
}

/** The house in the middle, with a gateway and a clock in its tower. */
export function tower(site: Site): House {
  const m = new House(site, false), H = (y: number): number => m.h(y), S = [[1.8, 4.3], [6.8, 9.2]] as const, G = '#5d7f70', K = '#3f4a47'; m.deep = 5;
  const body = m.pitched([-19.5, -10, 6, 9.7], 12, 16.4, 'u', C), front = m.pitched([5.6, -9.9, 14.9, 9.7], 11.4, 16.6, 'v', C), back = m.pitched([-21.4, -5.5, -19.4, 5], 12.4, 16.6, 'u', C);
  for (const f of [...body, ...front, ...back]) foot(m, f, 5.4); for (const f of [body[3], front[1], back[3]]) quoins(m, f, 11);
  for (const f of [front[0], front[2]]) { m.steps(f, 11.4, 16.6, 5, C); quoins(m, f, 11); rows(m, f, 2, S, 0.8, f.len - 0.8, 1.3); m.arched(f, f.len / 2, 1.2, 11, 13.6, '#8f4f3c', PALE, 0.04); } m.steps(back[3], 12.4, 16.6, 5, C); rows(m, back[3], 3, S);
  for (const i of [0, 2]) { rows(m, body[i], 3, S, 0.8, 14, 1.2); rows(m, body[i], 2, [S[1]], 14.5, 23.5, 1.2); }
  { const f = front[1]; for (const x of [2.9, f.len - 2.9]) for (const [y0, y1] of S) for (const d of [-0.62, 0.62]) light(m, f, x + d, y0, y1, 1.05); }
  // Two low wings that reach out to the walks, with stepped gables.
  for (const s of [-1, 1]) { const w = m.pitched(s > 0 ? [-3.2, 9.6, 3.6, 22.2] : [-3.1, -22.2, 3.6, -9.9], 6.6, 9.4, 'v', C), g = w[s > 0 ? 2 : 0]; m.steps(g, 6.6, 9.4, 3, C); for (const f of [w[1], w[3]]) { foot(m, f); rows(m, f, 4, [S[0]], 0.6, f.len - 0.6); } foot(m, g); m.pitched(s > 0 ? [-5.4, 13.7, -3.1, 17.5] : [-5.3, -18.1, -3, -14.1], 6, 8, 'u', C); }
  // The tower: a broad foot with the gateway, a shaft with tall blind arches, and a roof of copper that swells.
  const base = m.shell(box(14.8, -4.1, 21.4, 4), 12, C); m.block([14.8, -4.1, 21.4, 4], H(-5), H(12)); for (const i of [0, 1, 2]) { foot(m, base[i], 5.4); quoins(m, base[i], 11.6, 0.9, 0.6); m.slab('stone', base[i], -0.1, base[i].len + 0.1, H(11.8), H(12.15), -0.3, 0.2, PALE); }
  { const f = base[1], x = f.len / 2; m.arched(f, x, 4.4, -0.2, 4.4, '#2b2624', PALE, 0.06); for (const s of [-1, 1]) { m.slab('stone', f, x + s * 2.6 - 0.35, x + s * 2.6 + 0.35, H(-0.5), H(3), 0, 0.5, PALE); m.slab('stone', f, x + s * 2.6 - 0.45, x + s * 2.6 + 0.45, H(3), H(3.25), 0, 0.6, '#c2a27a'); } for (const d of [-0.75, 0.75]) light(m, f, x + d, 6.9, 9.5, 1.25); m.arched(f, x, 3.4, 6.6, 10.4, RED, PALE, 0.012); }
  const s = m.shell(box(14.9, -3.4, 21.2, 3.4), 22, C, 12); m.block([14.9, -3.4, 21.2, 3.4], H(12), H(22)); for (const f of s) { quoins(m, f, 21.6, 12.3, 0.5); m.slab('stone', f, -0.15, f.len + 0.15, H(21.7), H(22.05), 0, 0.25, PALE); const x = f.len / 2; for (const d of [-2, 2]) m.arched(f, x + d, 0.8, 13.6, 20.4, '#9d5b47', RED, 0.02); light(m, f, x, 13.2, 15.6, 1.2); m.arched(f, x, 1.4, 16.4, 19.6, '#9d5b47', PALE, 0.02);
    m.shape('stone', f, Array.from({ length: 13 }, (_, i): [number, number] => [x + 1.35 * Math.cos((i / 12) * Math.PI * 2), H(22.6) + 1.35 * Math.sin((i / 12) * Math.PI * 2)]).slice(0, 12), 0.5, G); m.shape('stone', f, Array.from({ length: 12 }, (_, i): [number, number] => [x + Math.cos((i / 12) * Math.PI * 2), H(22.6) + Math.sin((i / 12) * Math.PI * 2)]), 0.54, '#e9e4d2'); }
  const cu = 18.05, sq = (a: number): Plan => box(cu - a, -a * 1.04, cu + a, a * 1.04), DOME = [[3.25, 22.05], [3.65, 23.4], [3.4, 24.8], [2.5, 26], [2.15, 26.6]] as const; for (let i = 1; i < DOME.length; i++) m.loft(sq(DOME[i - 1][0]), H(DOME[i - 1][1]), sq(DOME[i][0]), H(DOME[i][1]), G); m.cap(sq(2.15), H(26.6), G);
  const round = (q: readonly (readonly [number, number])[], css: string, n = 8): void => m.lathe('stone', [cu, 0], q.map(([r, y]): [number, number] => [r, H(y)]), css, n);
  round([[2.15, 26.6], [2.15, 27.5], [2.3, 27.5], [2.3, 27.65], [1.95, 27.65], [1.95, 26.6]], K); for (let i = 0; i < 8; i++) { const g = ((i + 0.5) * Math.PI) / 4; m.post(cu + 1.6 * Math.cos(g), 1.6 * Math.sin(g), H(26.6), H(31), 0.17, K, 6); } round([[1.45, 30], [1.85, 30], [1.85, 31]], K); round([[0.1, 28.2], [0.75, 28.2], [0.55, 28.6], [0.42, 29.3], [0.1, 29.5]], '#8a7440', 10);
  round([[1.8, 31], [2.4, 31.1], [2.45, 31.4], [2.2, 32.4], [1.4, 33.5], [0.7, 34.2], [0.55, 34.8], [0.34, 38], [0.2, 41], [0.08, 45.6]], G); round([[0.1, 37.2], [0.5, 37.6], [0.1, 38]], '#c79f3d'); round([[0.06, 43.4], [0.42, 43.8], [0.06, 44.2]], '#c79f3d'); m.box('stone', [cu - 0.55, -0.03, cu + 0.45, 0.03], H(45.6), H(46.2), '#c79f3d'); m.box('stone', [cu + 0.2, -0.03, cu + 0.5, 0.03], H(46), H(46.7), '#c79f3d');
  for (const [u, v] of [[-14, 1], [-8, -1], [-2, 1], [10.2, 5.4], [10.2, -5.4]]) m.chimney(u, v, 15, 17.8, '#4d5153', 0.45); return m;
}

/** The house at the south of the yard, with two storeys under a plain roof. */
export function east(site: Site): House {
  const m = new House(site, false), w = m.pitched([-16.8, -6.5, 18.2, 6.5], 7.6, 12.2, 'u', C), S = [[1.4, 3.3], [4.9, 6.7]] as const; for (const f of w) { foot(m, f, 4.1); quoins(m, f, 7.3); } for (const i of [0, 2]) rows(m, w[i], 11, S); for (const i of [1, 3]) { rows(m, w[i], 4, S); light(m, w[i], 6.5, 8.6, 10.2); }
  const porch = m.pitched([-18.2, -2.1, -16.7, 2.5], 3, 4.4, 'u', C)[3]; m.slab('stone', porch, porch.len / 2 - 0.85, porch.len / 2 + 0.85, m.h(-0.1), m.h(2.45), 0, 0.05, PALE); m.slab('stone', porch, porch.len / 2 - 0.65, porch.len / 2 + 0.65, m.h(-0.1), m.h(2.25), 0, 0.09, '#5b4030'); for (const u of [-10, 0, 10]) m.chimney(u, 0.8, 11, 13.6, '#4d5153'); return m;
}
/** A chimney 55 m tall about (u, v), whose foot is `up` metres over the ground at the site, with bands of paler brick and iron. */
function chimney(m: House, u: number, v: number, up: number): void {
  const H = (y: number): number => m.h(y + up), r = (y: number): number => 2.1 - (y / 55) * 0.85, line = (a: number, b: number, d: number, css: string, layer: 'brick' | 'stone'): void => m.lathe(layer, [u, v], [[r(a) + d, H(a)], [r(b) + d, H(b)]], css, 12);
  m.lathe('stone', [u, v], [[2.5, H(-4)], [2.5, H(1.2)], [2.1, H(1.5)]], '#a19c92', 12); for (let y = 1.2; y < 55; y += 5.38) line(y, Math.min(55, y + 5.38), 0, y > 48 ? '#a8604a' : RED, 'brick'); for (let y = 6; y < 54; y += 4) m.lathe('stone', [u, v], [[r(y), H(y)], [r(y) + 0.05, H(y)], [r(y) + 0.05, H(y + 0.12)], [r(y), H(y + 0.12)]], '#3b3a38', 12);
  m.lathe('stone', [u, v], [[r(52), H(52)], [r(52) + 0.3, H(52.4)], [r(52) + 0.3, H(53.2)], [r(53), H(53.4)]], PALE, 12); m.lathe('stone', [u, v], [[r(55), H(54.9)], [r(55) + 0.12, H(54.9)], [r(55) + 0.12, H(55.2)], [0.8, H(55.2)], [0.8, H(53)], [0, H(53)]], '#4a4744', 12);
  for (let y = 2; y < 54; y += 0.9) m.box('stone', [u + r(y) - 0.02, v - 0.22, u + r(y) + 0.2, v + 0.22], H(y), H(y + 0.05), '#3b3a38'); m.prism(Array.from({ length: 8 }, (_, i): [number, number] => [u + 2.1 * Math.cos((i * Math.PI) / 4), v + 2.1 * Math.sin((i * Math.PI) / 4)]), H(-4), H(55));
}
/** The boiler house, a hall with tall windows and a lower end, and its chimney. */
export function boilers(site: Site): House {
  const m = new House(site, false), w = m.pitched([-9.8, -6.8, 22, 9.4], 7.5, 11.5, 'u', C), l = m.pitched([-22, -6.4, -9.8, 9.2], 2.9, 6.4, 'u', C); for (const f of [...w, ...l]) foot(m, f); for (const f of w) quoins(m, f, 7.2); for (const i of [0, 2]) { rows(m, w[i], 7, [[1.6, 5.8]], 0.8, w[i].len - 0.8, 1.7); m.slab('brick', w[i], 0, w[i].len, m.h(6.7), m.h(7.1), 0, 0.12, '#a9654f'); rows(m, l[i], 3, [[0.9, 2.3]]); }
  { const f = w[1]; rows(m, f, 2, [[1.6, 5.4]], 0.8, 5.6, 1.4); rows(m, f, 2, [[1.6, 5.4]], f.len - 5.6, f.len - 0.8, 1.4); m.panel('stone', f, f.len / 2 - 1.6, f.len / 2 + 1.6, m.h(0), m.h(3.8), 0.05, '#4a5a52'); m.arched(f, f.len / 2, 1.6, 7, 9.4, PANE.nine, PALE); } m.flatted(box(4.8, -9.4, 9, -6.7), 6.8, C); m.box('stone', [2, 0.4, 12, 2.2], m.h(11), m.h(12.4), '#6d706c'); chimney(m, -1.05, -9.3, 0.8); return m;
}
/** Rows of posts under a narrow roof of slate, `n` metres to each side of the middle, over boards at the height of a chair. */
function gallery(m: House, [u0, v0, u1, v1]: Rect, low: number, sides: readonly (0 | 1)[]): void {
  const n = Math.round((u1 - u0) / 2.6), H = (y: number): number => m.h(y); for (const j of sides) { const v = j ? v1 - 0.12 : v0 + 0.12; for (let i = 0; i <= n; i++) { const u = u0 + 0.15 + (i / n) * (u1 - u0 - 0.3); m.box('stone', [u - 0.09, v - 0.09, u + 0.09, v + 0.09], H(-m.deep), H(low), WOOD); if (i < n) for (const [a, b] of [[0.09, 0.75], [2.4, 1.75]]) m.tube([{ p: [u + a, H(low - 0.75), v], r: 0.05 }, { p: [u + b, H(low - 0.08), v], r: 0.05 }], WOOD, 4); } m.box('stone', [u0, v - 0.1, u1, v + 0.1], H(low - 0.12), H(low + 0.12), WOOD); m.box('stone', [u0, v - 0.04, u1, v + 0.04], H(-m.deep), H(0.75), '#8d6a45'); m.block([u0, v - 0.05, u1, v + 0.05], H(-m.deep), H(0.9)); }
}
export function walk(site: Site, half: number, low: number, high: number): House {
  const m = new House(site, false), H = (y: number): number => m.h(y), v = 2.3, o = 0.45, y = low - 0.12; m.deep = 3; gallery(m, [-half, -v, half, v], low, [0, 1]);
  m.slope([-half, H(y), -v - o], [half, H(y), -v - o], [half, H(high), 0], [-half, H(high), 0], SLATE); m.slope([half, H(y), v + o], [-half, H(y), v + o], [-half, H(high), 0], [half, H(high), 0], SLATE); for (const w of [House.face([half, -v], [half, v]), House.face([-half, v], [-half, -v])]) m.shape('stone', w, [[0, H(low)], [2 * v, H(low)], [v, H(high - 0.08)]], 0, WOOD); m.box('stone', [-half, -v, half, v], H(-2), H(0.08), '#a19c92'); return m;
}
/** The kitchen between the pavilions, with a walk along its side. */
export function kitchen(site: Site): House {
  const m = new House(site, false), H = (y: number): number => m.h(y), w = m.pitched([-6.3, -5.7, 10.5, 1.2], 5.2, 7.4, 'u', C); w.forEach((f, i) => { foot(m, f); if (i !== 2) { quoins(m, f, 5); rows(m, f, Math.max(2, Math.round(f.len / 2.8)), [[1.5, 3.7]]); } }); m.chimney(6, -2, 6.8, 9, '#4d5153');
  gallery(m, [-16.9, 1.2, 16.9, 5.7], 3.6, [1]); m.lean([-16.9, 1.2, 16.9, 1.4], 4.9, 4.9, 'v', { wall: '#8d6a45', edge: WOOD, over: 0.05 }); m.slope([17.1, H(3.55), 6.1], [-17.1, H(3.55), 6.1], [-17.1, H(5.2), 1.2], [17.1, H(5.2), 1.2], SLATE); return m;
}
