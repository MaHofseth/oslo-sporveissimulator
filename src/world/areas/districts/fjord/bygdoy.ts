/** The museums on Bygdøy: Framhuset (Bjarne Tøien, 1935) and the house for Gjøa beside it (2013), Kon-Tiki-museet (F. S. Platou, 1957), Norsk Maritimt Museum (Trond Eliassen and Birger Lambertz-Nilssen, 1974) and Vikingskipshuset (Arnstein Arneberg, 1926 to 1957) with the new ring round its garden. */
import type { Face, Point } from '../../../landmarks/builder';
import { PLAIN, face } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box } from '../kit';

const WHITE = '#ffffff', CREAM = '#dccb8e', DARK = '#2b2f31', COPPER = '#6f9a88', BROWN = '#5b4636';

/** A tent of a roof down to the ground, and slanted legs along its foot. */
function tent(m: House, u0: number, u1: number, half: number, foot: number, ridge: number, roof: string, wall: string): Face[] {
  const w = m.pitched([u0, -half, u1, half], foot, ridge, 'u', { wall, roof, metal: true, edge: roof, over: 0.3 });
  for (const s of [-1, 1]) { const f = s < 0 ? w[0] : w[2]; m.panel('glass', f, 0.5, f.len - 0.5, m.h(0.2), m.h(foot - 0.1), 0.04, WHITE, 0.7, PANE.sky); for (let u = u0 + 0.4; u <= u1; u += 2.75) m.tube([{ p: [u, m.h(-1), s * (half + 0.75)], r: 0.2 }, { p: [u, m.h(foot + 0.25), s * (half + 0.12)], r: 0.2 }], wall, 4, 0.8); }
  return w;
}

export function fram(site: Site): House {
  const m = new House(site), TOP = 26.6, H = 12.6, FOOT = 2.4, w = tent(m, -20.9, 29.2, H, FOOT, TOP, '#39474c', CREAM), up = (v: number): number => m.h(TOP - ((TOP - FOOT) * Math.abs(v)) / H + 0.24);
  // A band of glass along both sides of the roof.
  for (const s of [-1, 1]) for (let k = 0; k < 15; k++) { const u = -15 + k * 2.6, a = 7.6, b = 3.9, p = (x: number, v: number): Point => [x, up(v), s * v], q = s < 0 ? [p(u, a), p(u + 2.4, a), p(u + 2.4, b), p(u, b)] : [p(u + 2.4, a), p(u, a), p(u, b), p(u + 2.4, b)]; m.quad('glass', q[0], q[1], q[2], q[3], '#fff6e0', PANE.sky, 1.05); }
  // Towards the fjord: the name, a window as wide as the gable allows, a balcony and portholes.
  { const f = w[1], c = f.len / 2, half = (y: number): number => Math.max(2.35, 2.2 + (16.1 - y) * 0.58);
    for (const [a, b] of [[8.2, 10], [10.3, 13.1], [13.4, 16.1]]) {
      for (let k = 0; k < 3; k++) m.panel('glass', f, c - 2.1 + k * 1.42, c - 0.74 + k * 1.42, m.h(a), m.h(b), 0.05, WHITE, 0.92, PANE.sky);
      for (const s of [-1, 1]) { const l = half(a), t = half(b), p = (x: number, y: number): Point => m.at(f, c + s * x, m.h(y), 0.05), q = [p(2.35, a), p(l, a), p(t, b), p(2.35, b)]; if (s > 0) m.quad('glass', q[0], q[1], q[2], q[3], WHITE, PANE.wide, 0.9); else m.quad('glass', q[1], q[0], q[3], q[2], WHITE, PANE.wide, 0.9); }
    }
    m.slab('stone', f, c - 7.2, c + 7.2, m.h(7.4), m.h(7.65), 0, 1.1, CREAM); for (const y of [8.1, 8.6]) m.slab('stone', f, c - 7.2, c + 7.2, m.h(y), m.h(y + 0.05), 1.02, 1.08, '#e8ecec', 1, false); for (let k = 0; k <= 12; k++) m.slab('stone', f, c - 7.2 + k * 1.195, c - 7.14 + k * 1.195, m.h(7.6), m.h(8.6), 1.02, 1.08, '#e8ecec');
    m.sign(f, c, 17, 1.7, 'Fram', DARK, { middle: true, bold: 0.6 }); m.panel('glass', f, c - 1.9, c + 1.9, m.h(0), m.h(2.6), 0.05, WHITE, 0.7, PANE.front);
    for (const x of [-9, 3.6, 5.4, 7.2, 9]) m.shape('stone', f, Array.from({ length: 10 }, (_, i): [number, number] => [c + x + Math.cos(i * 0.628) * 0.32, m.h(2.6) + Math.sin(i * 0.628) * 0.32]), 0.05, '#39434a'); m.panel('stone', f, c - 0.3, c + 0.3, m.h(21.4), m.h(21.9), 0.05, DARK); }
  // Towards the road: a round window, and two smaller gables one before the other. The outer one is of boards, over the way in.
  { const f = w[3], c = f.len / 2, r = 1.45; m.blind('stone', f, c, r * 2, m.h(17.9 - r), m.h(17.9 + r), PANE.sky, '#3a4448', 0.12); m.shape('stone', f, Array.from({ length: 20 }, (_, i): [number, number] => [c + Math.cos(i * 0.314) * r, m.h(17.9) + Math.sin(i * 0.314) * r]), 0.045, '#4d5d68'); for (const x of [-0.5, 0.5]) m.panel('stone', f, c + x - 0.04, c + x + 0.04, m.h(16.6), m.h(19.2), 0.12, DARK); m.panel('stone', f, c - 1.4, c + 1.4, m.h(17.9), m.h(17.98), 0.12, DARK); m.panel('glass', f, f.len - 3.4, f.len - 1.5, m.h(-0.2), m.h(2.4), 0.05, WHITE, 0.7, PANE.front); }
  m.pitched([-25.4, -7.8, -20.7, 7.8], 1, 15, 'u', { wall: CREAM, roof: '#3f3c39', metal: true, edge: '#3f3c39', over: 0.2 });
  const g = m.pitched([-29.2, -6, -25.2, 6], 2.2, 12.2, 'u', { wall: BROWN, roof: COPPER, metal: true, edge: COPPER, over: 0.25 })[3]; for (let y = 3.3; y < 11.4; y += 0.32) { const x = 6 * ((12.2 - y) / 10); m.slab('stone', g, 6 - x + 0.35, 6 + x - 0.35, m.h(y), m.h(y + 0.05), 0, 0.05, '#46352a', 1, false); }
  m.panel('glass', g, 1.2, 10.8, m.h(-0.2), m.h(2.7), 0.06, WHITE, 0.75, PANE.front); m.sign(g, 6, 5.2, 0.62, 'Fram', '#efe3c4', { middle: true, out: 0.14 }); m.porch(g, 0.6, 11.4, 3.1, 2.6, '#3b3a37', BROWN, 0.3);
  return m;
}

export function gjoa(site: Site): House {
  const m = new House(site), w = tent(m, -26.8, 26.8, 9.7, 0.6, 19.2, COPPER, CREAM), f = w[1], c = f.len / 2;
  // Towards the fjord the gable is sheeted with copper, too.
  m.shape('stone', f, [[0.2, m.h(0)], [f.len - 0.2, m.h(0)], [c, m.h(18.9)]], 0.04, COPPER, 0.86); for (let x = 1.2; x < f.len - 0.6; x += 1.2) { const y = 18.6 * (1 - Math.abs(x - c) / c); m.panel('stone', f, x, x + 0.06, m.h(0), m.h(y), 0.07, COPPER, 0.62); }
  m.panel('glass', f, c - 2.2, c + 2.2, m.h(0), m.h(4), 0.08, WHITE, 0.72, PANE.front); m.sign(f, c, 9.4, 1.1, 'Gjøa', '#eef1ec', { middle: true, out: 0.12 }); m.panel('glass', w[3], c - 1.6, c + 1.6, m.h(0), m.h(2.6), 0.05, WHITE, 0.72, PANE.front);
  return m;
}

/** The hall between Framhuset and the water, in new copper that is still brown. */
export function framhall(site: Site): House {
  const m = new House(site), CU = '#5f4a3d', w = tent(m, -22.9, 22.9, 8.5, 0.6, 17.1, CU, '#6b5a4b');
  for (const f of [w[1], w[3]]) { const c = f.len / 2; for (let x = 0.8; x < f.len - 0.4; x += 0.8) m.panel('stone', f, x, x + 0.05, m.h(0), m.h(0.6 + 16 * (1 - Math.abs(x - c) / c)), 0.04, '#4d4035', 1, PLAIN); m.panel('glass', f, c - 2, c + 2, m.h(0), m.h(3.4), 0.07, WHITE, 0.72, PANE.front); m.panel('glass', f, c - 1.1, c + 1.1, m.h(3.8), m.h(9), 0.07, WHITE, 0.8, PANE.strip); }
  return m;
}

export function kontiki(site: Site): House {
  const m = new House(site), RED = '#8e3a30', WALL = '#e9e8e2', GREY = '#c3c2bb', F = -2.4, EDGE = '#f3f3ef'; m.deep = 6;
  // The hall: a single red slope up from the front, ribbed, that breaks off to a flat part behind.
  const R0 = -13.6, R1 = 0.8, Y0 = 3.5, Y1 = 10.5, end = [face([19.9, R0], [19.9, R1]), face([-20.9, R1], [-20.9, R0])];
  m.shape('stone', end[0], [[0, m.h(-6)], [R1 - R0, m.h(-6)], [R1 - R0, m.h(Y1)], [0, m.h(Y0)]], 0, GREY); m.shape('stone', end[1], [[0, m.h(-6)], [R1 - R0, m.h(-6)], [R1 - R0, m.h(Y0)], [0, m.h(Y1)]], 0, GREY);
  for (const k of [2.4, 5, 7.6]) m.panel('stone', end[0], 0, R1 - R0, m.h(k - 4), m.h(k - 3.96), 0.02, '#9a9a94');
  m.quad('top', [-21.2, m.h(Y0 - 0.15), R0 - 0.3], [20.2, m.h(Y0 - 0.15), R0 - 0.3], [20.2, m.h(Y1), R1], [-21.2, m.h(Y1), R1], RED, PLAIN);
  for (let k = 0; k <= 9; k++) { const u = -21.2 + k * 4.6, p = (x: number, s: number, h: number): Point => [x, m.h(s ? Y1 : Y0 - 0.15) + h, s ? R1 : R0 - 0.3], b = Math.min(20.2, u + 0.35); m.quad('top', p(u, 0, 0.55), p(b, 0, 0.55), p(b, 1, 0.55), p(u, 1, 0.55), RED, PLAIN, 0.92); m.quad('stone', p(u, 0, 0), p(u, 0, 0.55), p(u, 1, 0.55), p(u, 1, 0), RED, PLAIN, 0.62); m.quad('stone', p(b, 1, 0), p(b, 1, 0.55), p(b, 0, 0.55), p(b, 0, 0), RED, PLAIN, 0.8); }
  m.block([-20.9, R0, 19.9, R1], m.h(-6), m.h(Y0));
  m.quad('top', [17.6, m.h(9.3), 4.9], [2.4, m.h(9.3), 4.9], [2.4, m.h(Y1), R1], [17.6, m.h(Y1), R1], '#5e5f5d', PLAIN); m.shell(box(2.4, 0.7, 17.6, 4.9), 9.3, { wall: GREY }); m.shell(box(-20.9, 0.7, 2.5, 3), 8.9, { wall: GREY }); m.cap(box(-20.9, 0.7, 2.5, 3), m.h(8.9), '#5e5f5d'); m.quad('stone', [-20.9, m.h(8.9), 0.81], [2.5, m.h(8.9), 0.81], [2.5, m.h(Y1), 0.81], [-20.9, m.h(Y1), 0.81], GREY, PLAIN, 0.8);
  m.flatted([[-20.8, 2.9], [-10, 2.9], [-10, 4.8], [-20.8, 4.8]], 4, { wall: GREY }); m.flatted(box(-10.2, 2.9, 17.6, 20.3), 6.1, { wall: GREY, edge: EDGE });
  // The front: white wings with a band of windows, and the way in between them under a rounded canopy.
  const L = m.flatted(box(-20.9, -20.3, -6.2, -13.5), 3.7, { wall: WALL, edge: EDGE, over: 0.35, roof: '#8b8c88' }), R = m.flatted([[6.4, -20.3], [20.9, -20.3], [20.9, -9.8], [19.8, -9.8], [19.8, -13.5], [6.4, -13.5]], 4.1, { wall: WALL, edge: EDGE, over: 0.35, roof: '#8b8c88' });
  m.lights(L[0], 0.7, 13.8, 7, 1.75, 1.25, 3, PANE.wide, '#f3f3ef'); m.lights(R[0], 0.6, 13.8, 5, 2.4, 1, 3.4, PANE.wide, '#f3f3ef'); m.lights(L[3], 0.6, 6, 3, 1.6, 1.25, 3, PANE.wide, '#f3f3ef');
  { const f = R[1]; m.panel('stone', f, 0, f.len, m.h(-6), m.h(3.8), 0.03, GREY, 1, PLAIN); for (const k of [-1.4, -0.4, 0.6, 1.6, 2.6]) m.panel('stone', f, 0, f.len, m.h(k), m.h(k + 0.035), 0.05, '#a3a39c'); m.sign(f, 0.6, 1.2, 1, 'Kon-Tiki', '#3f93b4', { bold: 0.7, out: 0.13 }); for (const x of [4.6, 8.4]) m.panel('stone', f, x, x + 1, m.h(F), m.h(F + 2.4), 0.06, '#33272a'); m.panel('glass', f, 5.9, 7, m.h(1.4), m.h(2.6), 0.06, WHITE, 0.8, PANE.dark); }
  const mid = face([-6.2, -16.4], [6.4, -16.4]); m.panel('stone', mid, 0, mid.len, m.h(-6), m.h(3.4), 0, '#5c3a30', 1, PLAIN); m.cap(box(-6.2, -16.4, 6.4, -13.4), m.h(3.4), '#8b8c88'); m.bays(mid, 0.4, 12.2, m.h(F), m.h(0.4), 1.7, PANE.front, 0.05); m.sign(mid, 0.7, 1, 0.85, 'Kon-Tiki', '#d8cdb8', { bold: 0.7 }); m.sign(mid, 8.2, 1, 0.85, 'Ra', '#d8cdb8', { bold: 0.7 });
  const lip = face([-6.6, -16.4], [6.8, -16.4]); m.slab('stone', lip, 0, lip.len, m.h(2.05), m.h(2.4), 0, 5, WALL); m.tube([{ p: [-6.6, m.h(2.2), -21.4], r: 0.42 }, { p: [6.8, m.h(2.2), -21.4], r: 0.42 }], '#a9cfdb', 10); for (const u of [-5.6, 5.9]) m.post(u, -20.6, m.h(-6), m.h(2.1), 0.16, '#a23b2e', 8); m.block([-6.2, -16.4, 6.4, -13.4], m.h(-6), m.h(3.4));
  { const c = m.shell(box(-9.1, -19.2, -6.5, -16.6), 7.1, { wall: WALL }, 3); m.cap(box(-9.1, -19.2, -6.5, -16.6), m.h(7.1), WALL); for (const f of [c[0], c[1]]) for (let k = 0; k < 8; k++) m.panel('stone', f, 0.7, 1.9, m.h(4.6 + k * 0.24), m.h(4.7 + k * 0.24), 0.03, '#6d7072'); }
  // The copy of a statue from Easter Island on its plinth, with a topknot of red stone.
  { const u = 13.4, v = -30, y = F - 0.2, S = '#c39f8d'; m.box('stone', [u - 2.3, v - 2, u + 2.3, v + 2], m.h(y - 2.5), m.h(y + 0.75), '#a5a198'); m.tube([{ p: [u, m.h(y + 0.7), v], r: 1.05, r2: 0.75 }, { p: [u, m.h(y + 3.1), v], r: 0.95, r2: 0.7 }, { p: [u, m.h(y + 3.5), v - 0.1], r: 0.72, r2: 0.62 }, { p: [u, m.h(y + 5.4), v - 0.12], r: 0.86, r2: 0.7 }, { p: [u, m.h(y + 5.9), v], r: 0.7, r2: 0.6 }], S, 8); const f = face([u - 1, v - 0.6], [u + 1, v - 0.6]); m.slab('stone', f, 0.8, 1.2, m.h(y + 3.9), m.h(y + 5), 0, 0.55, S); m.slab('stone', f, 0.35, 1.65, m.h(y + 5), m.h(y + 5.3), 0, 0.42, S); m.slab('stone', f, 0.6, 1.4, m.h(y + 3.55), m.h(y + 3.75), 0, 0.4, S); m.tube([{ p: [u, m.h(y + 5.85), v], r: 0.84 }, { p: [u, m.h(y + 6.9), v], r: 0.88 }, { p: [u, m.h(y + 7), v], r: 0.5 }, { p: [u, m.h(y + 7.35), v], r: 0.45 }], '#7a3a30', 10); m.block([u - 2.3, v - 2, u + 2.3, v + 2], m.h(y - 2), m.h(y + 6)); }
  return m;
}

/** Long bands of windows in brown frames, with a pale strip under them. */
const band = (m: House, f: Face, x0: number, x1: number, y: number, h = 1.7): void => { m.panel('stone', f, x0, x1, m.h(y - 0.35), m.h(y), 0.05, '#d9d5cb', 1, PLAIN); const n = Math.max(1, Math.round((x1 - x0) / 1.9)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) m.panel('glass', f, x0 + i * w + 0.07, x0 + (i + 1) * w - 0.07, m.h(y), m.h(y + h), 0.05, WHITE, 0.82 + ((i * 7) % 4) * 0.05, PANE.wide); for (let i = 0; i <= n; i++) m.slab('stone', f, x0 + i * w - 0.07, x0 + i * w + 0.07, m.h(y), m.h(y + h), 0, 0.12, '#6b3b26'); m.slab('stone', f, x0, x1, m.h(y + h), m.h(y + h + 0.14), 0, 0.14, '#6b3b26'); };
const BRICK = { wall: '#c98f7b', layer: 'brick', edge: '#4a4643', roof: '#5b5d5c', over: 0.25 } as const;

/** The part of the maritime museum that points out into the fjord, five floors high from the water. */
export function prow(site: Site): House {
  const m = new House(site, false); m.deep = 12;
  const hall = m.flatted([[-7.5, -23.8], [4.3, -3.4], [11.4, 8.7], [9.5, 11.3], [-25.7, 11.1], [-26.4, 8.9]], 10.6, BRICK), back = m.flatted([[-31.4, 11], [9.5, 11], [28.5, 11.3], [28.5, 13.6], [32.3, 13.6], [32.2, 23.8], [-32.3, 23.8], [-32.3, 18.9], [-31.3, 17.9]], 10.2, BRICK); m.flatted(box(-20, 9.4, 0, 16.4), 12.4, BRICK, 9);
  for (const [f, a, b] of [[hall[0], 1.2, 22.4], [hall[5], 1.2, 36.4]] as const) { for (const y of [7.4, 3.8]) band(m, f, a, b, y); band(m, f, a + 3, b - 2, 0, 2.2); m.slab('stone', f, 0, f.len, m.h(-0.9), m.h(-0.6), 0, 1.7, '#8f8b83'); for (const y of [-0.1, 0.35]) m.slab('stone', f, 0, f.len, m.h(y), m.h(y + 0.06), 1.62, 1.68, '#3f3c39', 1, false); band(m, f, a + 6, b - 3, -4.6); }
  for (const y of [7, 3.4]) { band(m, back[1], 2, 17, y); band(m, back[7], 0.3, back[7].len - 0.3, y); } band(m, back[5], 3, 61, 6.6); band(m, back[4], 1, 9, 6.6);
  // The quay of wood on posts, out over the water on both sides of the point.
  for (const [f, a, b] of [[hall[5], -4, 37.8], [hall[0], 0, 34]] as const) { m.slab('stone', f, a, b, m.h(-7.6), m.h(-7.3), 0, 5.5, '#5a4a3d'); for (let x = a + 1; x < b; x += 3.6) { const p = m.at(f, x, 0, 5); m.post(p[0], p[2], m.h(-12), m.h(-7.6), 0.15, '#4a3d33', 6); } }
  return m;
}

export function maritime(site: Site): House {
  const m = new House(site, false); m.deep = 7;
  const a = m.flatted(box(-12.1, -6.6, 26.7, 17.1), 7.3, BRICK); band(m, a[1], 1, a[1].len - 1, 4.4); band(m, a[1], 1, a[1].len - 1, 1); band(m, a[2], 1, a[2].len - 1, 4.4); band(m, a[0], 28, 38, 4.4); band(m, a[2], 1, 25, 1);
  m.flatted([[26.6, 12.4], [28.1, 12.4], [26.6, 14.6]], 7.2, BRICK);
  const b = m.flatted([[-22.7, -28.3], [-3.6, -28.3], [-3.6, -6.5], [-22.6, -6.5]], 6.2, BRICK); band(m, b[0], 1, 18, 3.3); band(m, b[0], 1, 18, -0.6); band(m, b[3], 1, 20.5, 3.3); band(m, b[3], 3, 18, -0.6);
  // The part with stepped bays towards the fjord.
  const c = m.flatted([[-3.7, -28.3], [13.9, -28.3], [15.6, -22.3], [14, -22.3], [15.6, -16.9], [13.9, -17], [15.6, -11.6], [14, -11.6], [15.4, -6.5], [-3.7, -6.5]], 9.2, BRICK); band(m, c[0], 0.8, 16.8, 6.2); band(m, c[0], 0.8, 16.8, 2.8); band(m, c[0], 0.8, 16.8, -0.6); for (const i of [1, 3, 5, 7]) { band(m, c[i], 0.4, c[i].len - 0.4, 6.2); band(m, c[i], 0.4, c[i].len - 0.4, 2.8); }
  const d = m.flatted([[-28.1, 3.7], [-25.5, -6.8], [-12, -6.8], [-12, 9.5], [-25.7, 9.4], [-25.3, 3.6]], 4.2, { ...BRICK, over: 0.7 }); m.bays(d[0], 0.5, d[0].len - 0.5, m.h(0), m.h(3.2), 1.8, PANE.front, 0.05); m.bays(d[4], 0.3, d[4].len - 0.3, m.h(0), m.h(3.2), 1.8, PANE.front, 0.05); m.bays(d[3], 0.5, d[3].len - 0.5, m.h(0), m.h(3.2), 1.8, PANE.front, 0.05);
  m.flatted(box(-6.2, -1.5, -1.5, 9.8), 10.4, BRICK, 7); m.flatted(box(-15.1, 17, -0.8, 28.3), 0.9, { wall: '#8f8b83', edge: '#7d7a73', roof: '#8f8b83' });
  // A deck of wood on posts over the water in front.
  { const f = c[0]; m.slab('stone', f, -20, 18, m.h(-2.6), m.h(-2.3), 0, 5, '#5a4a3d'); for (let x = -19; x < 18; x += 3.4) { const p = m.at(f, x, 0, 4.6); m.post(p[0], p[2], m.h(-8), m.h(-2.6), 0.14, '#4a3d33', 6); } }
  return m;
}

export function vikingship(site: Site): House {
  const m = new House(site), WALL = '#ebe7da', coat = { wall: WALL, roof: '#96503a', edge: '#ddd6c4', over: 0.3 }; m.deep = 5; const C = -12.55, M = -1.55;
  // Two long wings and two short ones that meet under a tower.
  const n = m.pitched([-19.7, 5, -5.4, 32.7], 6.9, 15.2, 'v', coat), s = m.pitched([-19.8, -35.7, -5.4, -8], 6.9, 15.2, 'v', coat), west = m.pitched([-39.7, -10.1, -19, 7.1], 6, 14.8, 'u', coat), east = m.pitched([-6, -8.8, 42.5, 5.6], 7, 14.9, 'u', coat);
  m.pitched([-42.5, -6, -39.5, 3.2], 6.4, 13.2, 'u', { ...coat, over: 0.15 }); m.pitched([-15.8, 32.6, -9.2, 35.7], 3.4, 9, 'v', { ...coat, wall: '#5a3d2c', over: 0.2 });
  m.pitched([C - 6, M - 6.6, C + 6, M + 6.6], 12, 15, 'v', { ...coat, over: 0 }); m.hipped([C - 5.9, M - 6, C + 5.9, M + 6], 20.6, 25.2, { ...coat, roof: '#4a4d4c', over: 1.3 }, 10, 0); m.post(C, M, m.h(25), m.h(28.6), 0.05, DARK, 5);
  for (const f of [face([C - 5.9, M - 6], [C + 5.9, M - 6]), face([C + 5.9, M - 6], [C + 5.9, M + 6]), face([C + 5.9, M + 6], [C - 5.9, M + 6]), face([C - 5.9, M + 6], [C - 5.9, M - 6])]) { const c = f.len / 2; m.shape('stone', f, Array.from({ length: 16 }, (_, i): [number, number] => [c + Math.cos(i * 0.3927) * 1, m.h(18.5) + Math.sin(i * 0.3927) * 1]), 0.05, '#4a5a64'); m.archivolt('stone', f, c, m.h(18.5), 1, 0.16, 0.1, WALL); for (const x of [-3.6, 3.6]) m.panel('stone', f, c + x - 0.14, c + x + 0.14, m.h(18), m.h(19.2), 0.05, DARK); }
  // Tall slits in the gables, where the ships stand behind them, and small windows in two rows along the wings.
  for (const [f, y] of [[west[3], 3], [east[1], 2], [s[0], 3], [n[2], 9]] as const) for (let k = -2; k <= 2; k++) m.panel('glass', f, f.len / 2 + k * 1 - 0.24, f.len / 2 + k * 1 + 0.24, m.h(y), m.h(y === 9 ? 12.5 : 11.4 - Math.abs(k) * 0.5), 0.05, WHITE, 0.75, PANE.dark);
  { const f = east[1]; m.panel('stone', f, f.len / 2 - 1.5, f.len / 2 + 1.5, m.h(0.4), m.h(3), 0.07, '#4b3325'); m.slab('stone', f, f.len / 2 - 2.3, f.len / 2 + 2.3, m.h(3.2), m.h(3.4), 0, 1.4, DARK); }
  for (const [f, x0, x1, k] of [[n[1], 2, 26, 8], [n[3], 2, 26, 8], [s[1], 1.5, 26, 8], [s[3], 2, 26, 8], [east[2], 17, 47, 9], [east[0], 2, 27, 8]] as const) { m.lights(f, x0, x1, k, 0.95, 3.6, 5.4, PANE.nine, '#5d6660'); m.lights(f, x0, x1, k, 1, 0.5, 1.3, PANE.dark, '#d2ccbc'); }
  m.crate('stone', face([-13.6, 20], [-11.6, 20]), 0, 2, m.h(14), m.h(16.2), -1, 0, WALL); m.crate('stone', face([14, M - 0.6], [16.4, M - 0.6]), 0, 2.4, m.h(14), m.h(15.9), -1.2, 0, WALL);
  // The arch of steel in memory of the Ingstads, in the angle between the wings.
  { const P: { p: Point; r: number }[] = Array.from({ length: 13 }, (_, i) => { const t = i / 12, a = Math.PI * (0.96 - t * 0.62); return { p: [12 + Math.cos(a) * 9, m.h(-0.5 + Math.sin(a) * 9.4), 15 + t * 5], r: 0.62 * (1 - t * 0.72) }; }); m.tube(P, '#c9d0d3', 6); }
  return m;
}

/** The new ring of the museum: a roof that rises from both sides to a ridge, round a garden that lies nearer to the old house. Its form is the laser's. That the walls are of timber and the roof of pale sheets is taken from the architects' pictures. */
export function ring(site: Site): House {
  const m = new House(site), N = 40, WOOD = '#8a6f52', ROOF = '#9aa09c', D = Math.PI / 180; m.deep = 5;
  /** Outer wall, ridge and inner wall, and how high they are; the inner one is a circle of its own. */
  const LINES = [{ u: 0, v: 0, r: 46.4, a: 13, b: 291.5, y: 10 }, { u: 0, v: 0, r: 37, a: 12, b: 289, y: 15.9 }, { u: 10.5, v: -8, r: 24, a: 31, b: 276.5, y: 8.2 }] as const;
  const spot = (k: number, i: number): [number, number] => { const l = LINES[k], a = (l.a + ((l.b - l.a) * i) / N) * D; return [l.u + Math.cos(a) * l.r, l.v + Math.sin(a) * l.r]; }, at = (k: number, i: number, y: number = LINES[k].y): Point => { const [u, v] = spot(k, i); return [u, m.h(y), v]; };
  for (let i = 0; i < N; i++) {
    m.quad('top', at(0, i), at(0, i + 1), at(1, i + 1), at(1, i), ROOF, PLAIN); m.quad('top', at(1, i), at(1, i + 1), at(2, i + 1), at(2, i), ROOF, PLAIN, 0.94);
    m.quad('top', at(0, i, 10.05), at(1, i, 15.95), at(1, i, 16.2), at(0, i, 10.3), ROOF, PLAIN, 0.7); m.quad('top', at(1, i, 15.95), at(2, i, 8.25), at(2, i, 8.5), at(1, i, 16.2), ROOF, PLAIN, 0.7);
    const o = face(spot(0, i), spot(0, i + 1)), q = face(spot(2, i + 1), spot(2, i));
    m.panel('stone', o, 0, o.len, m.h(-5), m.h(10), 0, WOOD, 1, PLAIN); for (let k = 0; k < 5; k++) m.slab('stone', o, (k * o.len) / 5, (k * o.len) / 5 + 0.14, m.h(-1.5), m.h(9.9), 0, 0.22, '#6f5740', 1, false); if (i % 4 === 1) m.panel('glass', o, 0.5, o.len - 0.5, m.h(0.3), m.h(4.4), 0.06, WHITE, 0.8, PANE.front);
    m.panel('stone', q, 0, q.len, m.h(-5), m.h(8.2), 0, DARK, 1, PLAIN); m.bays(q, 0.1, q.len - 0.1, m.h(0.2), m.h(7.7), 1.4, PANE.front, 0.05); m.prism([spot(2, i), spot(0, i), spot(0, i + 1), spot(2, i + 1)], m.h(-5), m.h(9));
  }
  for (const i of [0, N]) for (const [k, l] of [[2, 1], [1, 0]]) { const q = [at(k, i, -5), at(l, i, -5), at(l, i), at(k, i)] as const; if (i) m.quad('stone', q[1], q[0], q[3], q[2], WOOD, PLAIN); else m.quad('stone', q[0], q[1], q[2], q[3], WOOD, PLAIN); }
  return m;
}
