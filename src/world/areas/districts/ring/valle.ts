/** The football ground at Valle Hovin: four stands round a sunken pitch, each under a striped roof on leaning pillars, and the school that is built into the longest of them. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

type P3 = [number, number, number];
const LIGHT = '#c9cbca', DARK = '#7b7e80', STEEL = '#d5d8d8', CONCRETE = '#b9b8b2', GREY = '#484e53', BLUE = '#4a7db6', RED = '#9c3f5c', WHITE = '#e8e9e6';
/** One stand: `spot` turns metres along it and metres back from the middle of the pitch into u and v. The seats climb from b0 to b1, the roof reaches from r0 to r1 and falls or climbs from y0 to y1. */
interface Stand { spot: (a: number, b: number) => [number, number]; a0: number; a1: number; b0: number; b1: number; top: number; r0: number; r1: number; y0: number; y1: number; stripes: number; foot: number }
const FRONT = -1.9;

function stand(m: House, s: Stand): void {
  /** A sloping piece whose good side is up, or down if `under`, whichever way its corners run. */
  const lay = (q: readonly P3[], css: string, under = false): void => {
    const p = q.map(([a, b, y]): P3 => [...s.spot(a, b), y]); let area = 0; p.forEach(([u, v], i) => { const [w, x] = p[(i + 1) % p.length]; area += u * x - w * v; });
    m.tilt(area > 0 === under ? p.reverse() : p, css);
  };
  /** A wall along the stand at `b`, looking back from the pitch or towards it. */
  const wall = (a0: number, a1: number, b: number, out: boolean): Face => { const p = s.spot(a0, b), q = s.spot(a1, b), c = s.spot(a0, b + 1), turn = (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]) > 0; return turn === out ? House.face(q, p) : House.face(p, q); };
  const rect = (a0: number, b0: number, a1: number, b1: number): [number, number, number, number] => { const [u, v] = s.spot(a0, b0), [w, x] = s.spot(a1, b1); return [Math.min(u, w), Math.min(v, x), Math.max(u, w), Math.max(v, x)]; };
  const { a0, a1, b0, b1 } = s, L = a1 - a0, H = (y: number): number => m.h(y), n = 13, d = (b1 - b0) / n, r = (s.top - FRONT) / n, parts = Math.max(5, Math.round(L / 14)), wide = L / parts, aisle = 0.7;
  // The seats, blue in the middle and red at the ends, with grey stairs between, and the wall along the pitch.
  for (let k = 0; k < n; k++) {
    const b = b0 + k * d, y = FRONT + k * r; for (let i = 0; i < parts; i++) { const p = a0 + i * wide + aisle, q = a0 + (i + 1) * wide - aisle, css = i === 0 || i === parts - 1 ? RED : BLUE; lay([[p, b, y], [q, b, y], [q, b + 0.6 * d, y + r], [p, b + 0.6 * d, y + r]], css); lay([[p, b + 0.6 * d, y + r], [q, b + 0.6 * d, y + r], [q, b + d, y + r], [p, b + d, y + r]], '#8d9293'); }
  }
  for (let i = 0; i <= parts; i++) { const p = a0 + i * wide; lay([[Math.max(a0, p - aisle), b0, FRONT + 0.1], [Math.min(a1, p + aisle), b0, FRONT + 0.1], [Math.min(a1, p + aisle), b1, s.top + 0.1], [Math.max(a0, p - aisle), b1, s.top + 0.1]], '#a9acaa'); }
  { const f = wall(a0, a1, b0, false); m.panel('stone', f, 0, f.len, H(-4.4), H(FRONT + 0.6), 0.02, '#2c3f63'); }
  // The ways in, halfway up.
  for (const t of parts > 6 ? [0.2, 0.4, 0.6, 0.8] : [0.22, 0.5, 0.78]) { const a = a0 + t * L, b = b0 + 4.5 * d, y = FRONT + 4 * r; m.box('stone', rect(a - 1.9, b, a + 1.9, b + 4.5), H(y), H(y + 3.3), CONCRETE); m.panel('stone', wall(a - 1.4, a + 1.4, b, false), 0, 2.8, H(y + 0.2), H(y + 2.8), 0.03, '#23282c'); }
  // Behind and below: the bare underside, the gables, and the row of doors where one comes in.
  const back = b1 - 7, low = s.foot + 3.6; lay([[a0, back, low], [a1, back, low], [a1, b1, s.top - 0.4], [a0, b1, s.top - 0.4]], '#8b8d8a', true); { const f = wall(a0, a1, b1, true); m.panel('stone', f, 0, f.len, H(s.top - 0.5), H(s.top + 1.1), 0.02, '#5d6468'); const g = wall(a0, a1, b1, false); m.panel('stone', g, 0, g.len, H(s.top), H(s.top + 1.1), 0.02, '#8d9293'); }
  { const f = wall(a0, a1, back, true); m.panel('stone', f, 0, f.len, H(-4.4), H(low), 0, GREY); m.panel('stone', f, 0.4, f.len - 0.4, H(low - 1.1), H(low - 0.2), 0.04, '#27478c'); for (let x = 5; x + 3 < f.len; x += 9) m.panel('glass', f, x, x + 3, H(s.foot), H(s.foot + 2.4), 0.05, '#ffffff', 0.9, PANE.dark); }
  for (const e of [a0, a1]) { const p = s.spot(e, b0), q = s.spot(e, b1), c = s.spot(e === a0 ? e - 1 : e + 1, b0), left = (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]) > 0, x = (b: number): number => (left ? b1 - b : b - b0), f = left ? House.face(q, p) : House.face(p, q), o: [number, number][] = [[x(b0), H(-4.4)], [x(back), H(-4.4)], [x(back), H(low)], [x(b1), H(s.top)], [x(b0), H(FRONT)]]; m.shape('stone', f, left ? o.reverse() : o, 0, CONCRETE); }
  m.block(rect(a0, b0, a1, back), H(-4.4), H(FRONT + 0.6)); m.block(rect(a0, b0 + 4 * d, a1, back), H(-4.4), H(FRONT + 4 * r));
  // The roof: stripes of light and dark sheet, a thin edge, and under it a truss on a leaning pillar for each bay.
  const e0 = a0 - 1.5, w = (L + 3) / s.stripes, thick = 0.35; for (let i = 0; i < s.stripes; i++) lay([[e0 + i * w, s.r0, s.y0], [e0 + (i + 1) * w, s.r0, s.y0], [e0 + (i + 1) * w, s.r1, s.y1], [e0 + i * w, s.r1, s.y1]], i % 2 ? DARK : LIGHT);
  lay([[e0, s.r0, s.y0 - thick], [e0 + L + 3, s.r0, s.y0 - thick], [e0 + L + 3, s.r1, s.y1 - thick], [e0, s.r1, s.y1 - thick]], '#b3b7b7', true);
  for (const [b, y, out] of [[s.r0, s.y0, false], [s.r1, s.y1, true]] as const) { const f = wall(e0, e0 + L + 3, b, out); m.panel('stone', f, 0, f.len, H(y - thick), H(y), 0, STEEL); }
  for (const e of [e0, e0 + L + 3]) { const p = s.spot(e, s.r0), q = s.spot(e, s.r1), c = s.spot(e === e0 ? e - 1 : e + 1, s.r0), left = (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]) > 0, f = left ? House.face(q, p) : House.face(p, q); m.rake('stone', f, [0, H(left ? s.y1 : s.y0)], [f.len, H(left ? s.y0 : s.y1)], thick, -0.05, 0.05, STEEL); }
  const bays = Math.round(L / 9.2), roof = (b: number): number => s.y0 + ((s.y1 - s.y0) * (b - s.r0)) / (s.r1 - s.r0) - thick; for (let i = 0; i <= bays; i++) {
    const a = a0 + 0.5 + ((L - 1) * i) / bays, at = (b: number, y: number): P3 => { const [u, v] = s.spot(a, b); return [u, H(y), v]; }, bar = (b: number, y: number, c: number, z: number, t: number): void => m.tube([{ p: at(b, y), r: t }, { p: at(c, z), r: t }], STEEL, 4);
    const root = s.r1 - 1.2, foot = back + 2.2, deep = 2.6; bar(foot, s.foot - 0.5, root - 1, roof(root) - deep, 0.42); bar(root, roof(root), root - 1, roof(root) - deep, 0.16); bar(root - 1, roof(root) - deep, s.r0 + 0.6, roof(s.r0) - 0.5, 0.17);
    const k = 4, low = (t: number): [number, number] => [root - 1 + (s.r0 + 0.6 - root + 1) * t, roof(root) - deep + (roof(s.r0) - 0.5 - roof(root) + deep) * t]; for (let j = 0; j < k; j++) { const [b, y] = low(j / k), c = low((j + 0.5) / k)[0], [e, z] = low((j + 1) / k); bar(b, y, c, roof(c), 0.08); bar(c, roof(c), e, z, 0.08); }
  }
}

export function valle(site: Site): House {
  const m = new House(site); m.deep = 4.5; const H = (y: number): number => m.h(y);
  // The pitch, mown in stripes, and its lines.
  const G0 = -49, G1 = 55, W = 34, Y = -3.17, mid = (G0 + G1) / 2, line = (u0: number, v0: number, u1: number, v1: number): void => m.tilt(box(Math.min(u0, u1) - 0.07, Math.min(v0, v1) - 0.07, Math.max(u0, u1) + 0.07, Math.max(v0, v1) + 0.07).map(([u, v]): P3 => [u, v, Y + 0.03]), '#f2f4ef');
  m.tilt([[G0 - 4, -W - 3.2, Y - 0.03], [G1 + 4, -W - 3.2, Y - 0.03], [G1 + 4, W + 3.2, Y - 0.03], [G0 - 4, W + 3.2, Y - 0.03]], '#4c7a2c'); for (let i = 0; i < 18; i++) { const a = G0 + ((G1 - G0) * i) / 18, b = G0 + ((G1 - G0) * (i + 1)) / 18; m.tilt([[a, -W, Y], [b, -W, Y], [b, W, Y], [a, W, Y]], i % 2 ? '#548a30' : '#4d812d'); }
  for (const v of [-W, W]) line(G0, v, G1, v); for (const u of [G0, mid, G1]) line(u, -W, u, W); for (const [u, k] of [[G0, 1], [G1, -1]] as const) {
    for (const [d, w] of [[16.5, 20.15], [5.5, 9.15]]) { line(u + k * d, -w, u + k * d, w); for (const v of [-w, w]) line(u, v, u + k * d, v); }
    for (const v of [-3.66, 3.66]) m.post(u, v, H(Y), H(Y + 2.44), 0.07, '#f4f5f2', 6); m.tube([{ p: [u, H(Y + 2.44), -3.66], r: 0.07 }, { p: [u, H(Y + 2.44), 3.66], r: 0.07 }], '#f4f5f2', 6);
  }
  for (let i = 0; i < 28; i++) { const a = (i / 28) * 2 * Math.PI, b = ((i + 1) / 28) * 2 * Math.PI, p = (t: number, r: number): P3 => [mid + r * Math.cos(t), r * Math.sin(t), Y + 0.03]; m.tilt([p(a, 9.08), p(a, 9.22), p(b, 9.22), p(b, 9.08)], '#f2f4ef'); }

  stand(m, { spot: (a, b) => [a, -b], a0: -51, a1: 57.5, b0: 37.4, b1: 62, top: 10.4, r0: 40.8, r1: 67.3, y0: 16.7, y1: 14.2, stripes: 13, foot: 0.6 });
  stand(m, { spot: (a, b) => [a, b], a0: -52.5, a1: 57.5, b0: 37.4, b1: 60, top: 10.8, r0: 36.8, r1: 76.6, y0: 22.4, y1: 24.6, stripes: 14, foot: 0.4 });
  stand(m, { spot: (a, b) => [-b, a], a0: -41, a1: 34.6, b0: 53.6, b1: 78, top: 10.2, r0: 56.4, r1: 82, y0: 16.7, y1: 15, stripes: 9, foot: 0.4 });
  stand(m, { spot: (a, b) => [b, a], a0: -41, a1: 34, b0: 59, b1: 82, top: 10.2, r0: 60, r1: 86.6, y0: 16.8, y1: 15, stripes: 9, foot: 0.4 });
  { const f = House.face([-82.1, 36], [-82.1, -42]); m.sign(f, 36, 12.1, 2.5, 'Intility Arena', '#f4f6f6', { middle: true, out: 0.3, bold: 0.6 }); }
  // The corner of the square in front of it, with a wall round.
  { const w = m.flatted([[-55.4, -67.4], [-55.4, -50.9], [-99.4, -51], [-107.6, -43.5], [-118.4, -53.8], [-93.5, -77.6], [-86.2, -69.5]], 0.6, { wall: CONCRETE, roof: '#a5a49e', edge: '#c9c8c2', over: 0.05 }); for (const i of [3, 4, 5]) m.slab('stone', w[i], 0, w[i].len, H(0.6), H(1.5), -0.25, 0, CONCRETE); }
  school(m); return m;
}

/** The school: a long white frame round a wall of glass, up on pillars under the roof of the west stand, and a dark hall beside it. */
function school(m: House): void {
  const H = (y: number): number => m.h(y), B: Coat = { wall: WHITE, roof: '#5b6063', edge: '#d4d6d3', over: 0.1 }, D: Coat = { wall: GREY, roof: '#6a6e70', edge: '#3d4246', over: 0.12 };
  // The white frame, higher at its north end where no roof covers it.
  const [, east, west, south] = m.flatted(box(-62.2, 61.5, 87, 75.8), 16.8, B, 7.4), L = west.len; m.panel('stone', west, 1, L - 7, H(8.6), H(15.6), 0.03, '#56666e');
  for (let i = 0, n = 60, w = (L - 8.4) / n; i < n; i++) { m.panel('glass', west, 1.2 + i * w + 0.05, 1.2 + (i + 1) * w - 0.05, H(8.7), H(12), 0.06, '#ffffff', 0.86 + 0.05 * (i % 3), PANE.one); m.panel('glass', west, 1.2 + i * w + 0.05, 1.2 + (i + 1) * w - 0.05, H(12.25), H(15.5), 0.06, '#ffffff', 0.84 + 0.05 * ((i * 3) % 4), PANE.one); if (i % 2) m.slab('stone', west, 1.2 + i * w - 0.05, 1.2 + i * w + 0.05, H(8.6), H(15.6), 0, 0.35, '#cfd3d2'); }
  for (const f of [east, south]) { m.lights(f, f.len / 2 + 1, f.len / 2 + 2.6, 1, 1.5, 9, 15, PANE.dark, '#5a6063'); }
  m.sign(south, 1.2, 14.2, 0.8, 'Valle Hovin', '#3c4246'); m.sign(south, 1.2, 12.9, 0.8, 'skole', '#3c4246');
  // Under it: the deck, a wall set back, red in places, and the pillars down to the ice rink.
  m.flatted(box(-62, 60, 87, 77.4), 0.3, { wall: CONCRETE, roof: '#a5a49e', edge: '#c9c8c2', over: 0.1 }); { const w = m.shell(box(-52, 58, 87, 66), 7.4, { wall: '#5a5f62' }, 0.3)[2]; for (let x = 4; x + 14 < w.len; x += 22) { m.panel('stone', w, x, x + 12, H(0.4), H(7.2), 0.03, '#8f3f33'); m.lights(w, x + 13, x + 21, 4, 1.7, 0.5, 5.2, PANE.dark); } }
  for (let u = -60; u < 87; u += 8.1) { m.post(u, 74.4, H(-5), H(7.4), 0.4, '#a9aba7', 8); m.block([u - 0.4, 74, u + 0.4, 74.8], H(0.3), H(7.4)); } { const f = House.face([87, 77.3], [-62, 77.3]); m.panel('stone', f, 0, f.len, H(1.2), H(1.3), 0.02, STEEL); for (let x = 0.5; x < f.len; x += 2) m.panel('stone', f, x, x + 0.07, H(0.3), H(1.3), 0.02, STEEL); }
  // The low roofs in the corner and the hall.
  m.flatted(box(59.5, 35.4, 90.8, 61.5), 8.7, D); m.flatted(box(66, 46, 77, 54), 12.2, { ...D, wall: '#565c60' }, 8.6); m.flatted(box(80.5, 38, 90.8, 60), 9.8, D, 8.6); m.flatted(box(87, 61.5, 112, 74.5), 0.4, { wall: CONCRETE, roof: '#a5a49e' });
  const h = m.flatted(box(90.8, 35.2, 122.2, 67.5), 10, D); for (const f of [h[0], h[1], h[2]]) { m.boards(f, 3.4, 9.8, '#3a4044', { step: 1.2 }); if (f !== h[2]) { m.panel('stone', f, 0, f.len, H(-1), H(3.1), 0.04, '#a9502f'); for (let x = 2.6; x < f.len; x += 2.6) m.panel('stone', f, x, x + 0.06, H(-1), H(3.1), 0.05, '#8c4126'); } m.lights(f, 2, f.len - 2, Math.round(f.len / 4), 2.4, 5, 6.3, PANE.dark, '#2f3437'); }
  // The low rooms under the square to the south, with glass towards the street.
  const q = m.flatted(box(-121.8, 46.6, -80, 63), 0.3, { wall: '#4e5558', roof: '#b1b0aa', edge: CONCRETE, over: 0.5 }); for (const f of [q[0], q[3]]) m.lights(f, 1, f.len - 1, Math.round(f.len / 2.4), 2.1, -3.4, -0.6, PANE.dark, '#30363a');
}
