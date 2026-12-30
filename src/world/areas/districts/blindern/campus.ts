/** The upper campus at Blindern (Leif Olav Moen and others, 1959-1972): long blocks with bands of dark steel and glass between gables of red brick, and the library of black granite (Are Telje, 1999). */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Cell, Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export const STEEL = '#4a5054', RED = '#e3ae9b';
export const BRICK: Coat = { wall: RED, layer: 'brick', edge: '#3a3d3f', roof: '#686b69' };
const DARK: Coat = { wall: STEEL, edge: '#2b2f31', roof: '#686b69', over: 0.05 }, SHED: Coat = { wall: '#41474a', edge: '#2f3335', roof: '#74787a' };

export interface Strip { band?: string; sill?: number; w?: number; from?: number; to?: number; pane?: Cell; bar?: string }
/** `n` storeys one over the other from `y0`: a band as high as `sill`, and over it a strip of windows from end to end. */
export function strips(m: House, f: Face, y0: number, n: number, step: number, o: Strip = {}): void {
  const a = o.from ?? 0, b = o.to ?? f.len, k = Math.max(1, Math.round((b - a) / (o.w ?? 4.6))), s = (b - a) / k, sill = o.sill ?? 1.5;
  for (let i = 0; i < n; i++) {
    const y = y0 + i * step; m.slab('stone', f, a, b, m.h(y), m.h(y + sill), 0, 0.12, o.band ?? STEEL, 1, false);
    for (let j = 0; j < k; j++) m.panel('glass', f, a + j * s + 0.04, a + (j + 1) * s - 0.04, m.h(y + sill), m.h(y + step - 0.06), 0.03, '#ffffff', 0.78 + 0.055 * ((j * 7 + i * 3) % 5), o.pane ?? PANE.ribbon);
  }
  if (o.bar) for (let j = 0; j <= k; j++) m.slab('stone', f, Math.max(a, a + j * s - 0.05), Math.min(b, a + j * s + 0.05), m.h(y0), m.h(y0 + n * step), 0, 0.2, o.bar, 1, false);
}
/** Windows of one kind in rows, `gap` metres from one to the next. */
export function rows(m: House, f: Face, y0: number, n: number, step: number, w: number, h: number, gap: number, pane: Cell, frame?: string, edge = 0.8): void {
  const k = Math.round((f.len - 2 * edge) / gap); if (k > 0) for (let i = 0; i < n; i++) m.lights(f, edge, f.len - edge, k, w, y0 + i * step, y0 + i * step + h, pane, frame);
}
/** A gable of brick over the whole end of a block, with a joint for each storey. */
function gable(m: House, f: Face, y0: number, y1: number): void { m.panel('brick', f, 0, f.len, m.h(y0), m.h(y1), 0.14, RED); m.slab('stone', f, 0, f.len, m.h(y1 - 0.5), m.h(y1), 0, 0.2, STEEL, 1, false); }
/** The open ground floor under a block: glass in the shadow behind round posts, and a roof over the walk outside. */
function foot(m: House, f: Face, y: number, walk = 0): void {
  m.panel('stone', f, 0, f.len, m.h(-1), m.h(y), 0.13, '#22272a', 1, PLAIN); m.lights(f, 0.6, f.len - 0.6, Math.round(f.len / 3), 2.6, 0.1, y - 0.5, PANE.front, undefined, 0.16);
  if (!walk) return; m.slab('stone', f, 1, f.len - 1, m.h(y - 0.1), m.h(y + 0.25), 0, walk, STEEL); for (let x = 2; x < f.len - 1; x += 4.6) { const p = m.at(f, x, 0, walk - 0.4); m.post(p[0], p[2], m.h(-3), m.h(y), 0.09, '#1f2224', 6); }
}
/** Bars of steel that stand out under the edge of the roof and shade the windows. */
function shades(m: House, f: Face, y: number, d = 1.7): void { for (let i = 0; i < 4; i++) m.slab('stone', f, 0, f.len, m.h(y - i * 0.05), m.h(y + 0.05 - i * 0.05), 0.35 + (i * d) / 4, 0.55 + (i * d) / 4, '#555b5e', 1, false); for (let x = 0.4; x < f.len; x += 4.6) m.slab('stone', f, x, x + 0.08, m.h(y - 0.35), m.h(y + 0.05), 0, d, '#3f4548'); }

/** Niels Henrik Abels hus: twelve storeys of mathematics on a low terrace. */
export function abel(site: Site): House {
  const m = new House(site); m.deep = 9; m.flatted([[-32, -11.7], [32, -11.7], [32, -6.3], [25.6, -6.3], [25.6, 11.7], [-32, 11.7]], 0.6, { wall: '#a39b8e', edge: '#8f887c', roof: '#9b958b' });
  const w = m.flatted(box(-21, -7, 25.6, 11.6), 38.9, DARK); for (const f of [w[0], w[2]]) { foot(m, f, 4, f === w[0] ? 4.4 : 0); strips(m, f, 4, 11, 3.1); m.slab('stone', f, 0, f.len, m.h(38.1), m.h(38.95), 0, 0.3, STEEL); } gable(m, w[1], 0, 38.9); gable(m, w[3], 0, 38.9);
  m.flatted(box(-10, 0, 18, 5.4), 41.8, SHED, 38.7); m.flatted(box(-15, 6, 24, 9.4), 39.7, SHED, 38.7); m.post(8, 2, m.h(41.6), m.h(43.6), 0.12, '#6b7174', 6); return m;
}
/** Vilhelm Bjerknes' hus: three storeys of teaching rooms with a light well along the middle. */
export function bjerknes(site: Site): House {
  const m = new House(site), w = m.flatted(box(-33.9, -14.7, 33.9, 14.7), 10.1, DARK); for (const f of [w[0], w[2]]) { foot(m, f, 2.6); strips(m, f, 2.6, 2, 3.5, { sill: 1.3 }); shades(m, f, 10); } gable(m, w[1], 0, 10.1); gable(m, w[3], 0, 10.1);
  for (const f of [w[1], w[3]]) strips(m, f, 0.6, 3, 3.1, { from: f.len / 2 - 2.4, to: f.len / 2 + 2.4, sill: 0.9 });
  m.flatted(box(-31.5, -6.6, 31.5, 3), 10.7, SHED, 9.9); for (let u = -28; u < 24; u += 4) m.box('stone', [u, -4.4, u + 2.6, 0.8], m.h(10.6), m.h(10.85), '#b9c4c8'); m.flatted(box(27.4, -12.6, 31.4, -7.4), 12, SHED, 9.9); return m;
}
/** Sophus Lies auditorium: a closed box of brick with a lower way in round one corner. */
export function lie(site: Site): House {
  const m = new House(site); m.deep = 8; const w = m.flatted(box(-12.6, -12.4, 15.3, 15.2), 7.7, BRICK); for (const f of w) { m.slab('stone', f, 0, f.len, m.h(6.5), m.h(7.7), 0, 0.14, STEEL); for (let x = 2.3; x < f.len; x += 4.6) m.panel('stone', f, x, x + 0.06, m.h(-1), m.h(6.5), 0.02, '#8b4c3d', 1, PLAIN); }
  const p = m.flatted([[-15.4, -15.2], [-0.9, -15.2], [-0.9, -12.4], [-12.6, -12.4], [-12.6, -1.1], [-15.4, -1.1]], 6.1, DARK); for (const f of [p[0], p[5]]) { m.lights(f, 0.4, f.len - 0.4, Math.round(f.len / 2.4), 2.1, 0.1, 3.2, PANE.curtain); m.slab('stone', f, 0, f.len, m.h(3.6), m.h(6), 0, 0.15, STEEL); }
  m.flatted(box(-2, 0, 9, 9), 8.4, SHED, 7.5); return m;
}
/** Frederikke, the students' house: shops and the canteen behind long bands of dark steel, on a pale ground floor. */
export function frederikke(site: Site): House {
  const m = new House(site), w = m.flatted(box(-37.8, -24.4, 37.8, 11), 9.3, DARK); m.deep = 4;
  for (const f of w) { m.panel('stone', f, 0, f.len, m.h(-0.5), m.h(3.1), 0.04, '#cfc8c0', 1, PLAIN); const n = Math.round(f.len / 5.4), s = f.len / n; for (let i = 0; i < n; i++) if (i % 5 === 3) m.panel('stone', f, i * s + 0.3, i * s + 5, m.h(0), m.h(2.9), 0.07, '#8b5a3c', 1, PLAIN); else m.lights(f, i * s + 0.3, (i + 1) * s - 0.3, 2, 2.1, 0.2, 2.8, PANE.front, '#3a3331'); strips(m, f, 3.1, 1, 4.6, { sill: 1.7, w: 5.4, pane: PANE.front }); m.slab('stone', f, 0, f.len, m.h(7.7), m.h(9.3), 0, 0.5, STEEL); for (let x = 0.6; x < f.len; x += 0.9) m.panel('stone', f, x, x + 0.08, m.h(7.8), m.h(9.1), 0.52, '#262a2c', 1, PLAIN); }
  { const t = m.flatted(box(-31, -10.4, 35, -5), 11.7, SHED, 9.1); strips(m, t[0], 9.6, 1, 1.9, { sill: 0.5 }); } for (const [a, b] of [[-24, -14], [-10, 8], [12, 24]]) m.flatted(box(a, -4, b, 1.8), 10, { ...SHED, wall: '#8a9296' }, 9.1); m.flatted(box(34.4, 5.4, 37.6, 10.8), 15, BRICK, 9.1);
  m.flatted([[-37.9, 11], [-33, 11], [-33.1, 20.6], [-31.3, 20.6], [-31.3, 24.4], [-37.9, 24.4]], 2.3, { wall: '#a39b8e', edge: '#8f887c', roof: '#9b958b' }); return m;
}
/** Idrettsbygningen: the sports hall, closed below and with a strip of light under the roof. */
export function sports(site: Site): House {
  const m = new House(site), w = m.flatted(box(-11, -22.8, 22.8, 22.8), 8.8, BRICK), l = m.flatted(box(-22.9, -6.8, -11, 7), 5.8, DARK); for (const f of w) { strips(m, f, 6, 1, 2.1, { sill: 0.3 }); m.slab('stone', f, 0, f.len, m.h(8), m.h(8.8), 0, 0.3, STEEL); if (f !== w[3]) m.lights(f, 2, f.len - 2, Math.round(f.len / 5), 2.4, 0.9, 2.3, PANE.wide, '#3a3331'); }
  for (const f of [l[0], l[2], l[3]]) { m.lights(f, 0.4, f.len - 0.4, Math.round(f.len / 2.4), 2.1, 0.1, 2.9, PANE.front); strips(m, f, 3.1, 1, 2.2, { sill: 0.9 }); }
  { const t = m.flatted(box(12, -11, 20.4, 11), 11.6, SHED, 8.6); strips(m, t[1], 9.2, 1, 2, { sill: 0.4 }); strips(m, t[3], 9.2, 1, 2, { sill: 0.4 }); } m.flatted(box(-11, 12, -9, 22.8), 13.3, BRICK, 8.6); return m;
}
/** Kristian Ottosens hus: offices about a covered street of glass. */
export function ottosen(site: Site): House {
  const m = new House(site), w = m.flatted(box(-18.3, -25.7, 18.3, 25.7), 8, { ...DARK, wall: '#4a4f52' }); for (const f of w) { strips(m, f, 0.4, 2, 3.7, { sill: 1.1, w: 3.4, pane: PANE.ribbon, band: '#565c5f', bar: '#2f3436' }); }
  m.pitched([-9, -20.5, 9, 19], 8.3, 10, 'v', { wall: '#a9b8bf', roof: '#8fa3ad', metal: true, edge: '#5b6367', over: 0.2 }, 7.8); for (const f of [w[0], w[2]]) { const x = f.len / 2; m.panel('stone', f, x - 4, x + 4, m.h(-0.5), m.h(7.6), 0.22, '#2c3134', 1, PLAIN); m.lights(f, x - 3.9, x + 3.9, 4, 1.8, 0.1, 7.4, PANE.strip, undefined, 0.25); } return m;
}

/** Georg Sverdrups hus, the university library: black granite, and a hollow front of glass behind tall posts that carry the edge of the roof. */
export function sverdrup(site: Site): House {
  const m = new House(site), STONE = '#3b3e43', C: Coat = { wall: STONE, edge: '#2a2c30', roof: '#5f6263', over: 0.05 }, H = 16.7, front: Plan = [[58.5, 26], [52.3, 23.9], [44.8, 21.8], [39.5, 20.6], [32.5, 19.5], [26.1, 18.8], [19, 18.3], [10.3, 18.4], [2.2, 18.7], [-5.3, 19.2], [-13, 19.8], [-20.2, 20.5], [-32.2, 22], [-42, 23.7], [-53, 23.6]], back: Plan = [[-53, -26], [49.5, -26], [49.4, -20.8], [58.8, -20.9]]; m.deep = 6;
  const set = front.map(([u, v]): [number, number] => [Math.min(56.5, u), v - 5]), body: Plan = [...back, [58.8, 21], ...set], w = m.shell(body, H - 0.9, C); m.prism(body, m.h(-6), m.h(H));
  m.flatted([...back, [58.8, 25.9], ...front], H, C, H - 1.1).forEach((f, i) => { if (i > 3) m.slab('stone', f, 0, f.len, m.h(H - 1.15), m.h(H + 0.05), -0.3, 0.12, '#25272a'); });
  for (let i = 0; i + 1 < front.length; i++) { const a = front[i], b = front[i + 1], c = set[i], d = set[i + 1]; m.tilt([[...b, H - 1.1], [...a, H - 1.1], [...c, H - 1.1], [...d, H - 1.1]], '#54575a'); const f = House.face(c, d), n = Math.max(1, Math.round(f.len / 2.4)); m.panel('stone', f, 0, f.len, m.h(-2), m.h(1), 0.05, '#2b2d31', 1, PLAIN);
    for (const [y, z] of [[0.1, 3.9], [4.1, 7.8], [8, 11.6], [11.8, 15.4]]) m.lights(f, 0.05, f.len - 0.05, n, f.len / n - 0.12, y, z, PANE.curtain, undefined, 0.07); if (i < 13) { const u = a[0] * 0.5 + b[0] * 0.5, v = a[1] * 0.5 + b[1] * 0.5 - 0.9; m.post(u, v, m.h(-5), m.h(H - 1), 0.55, '#26282c', 10); if (i % 2) m.post(u - 1.9, v - 0.1, m.h(-5), m.h(H - 1), 0.55, '#26282c', 10); } }
  for (const f of [w[0], w[2], w[3]]) if (f.len > 9) for (const y of [1.6, 5.4, 9.2, 12.9]) m.lights(f, 1.5, f.len - 1.5, Math.round(f.len / 4), 2.7, y, y + 1.5, PANE.wide, '#1d1f22');
  for (const f of [w[0], w[3], w[4]]) for (let y = 1.2; y < 15; y += 1.25) m.panel('stone', f, 0, f.len, m.h(y), m.h(y + 0.04), 0.012, '#25272a', 1, PLAIN);
  { const t = m.flatted(box(-46, -21.6, 50, -10.4), 21, { ...C, wall: '#4a4e52' }, H - 0.3); for (const f of [t[0], t[2]]) strips(m, f, H, 1, 3.6, { sill: 1, band: '#33363a' }); }
  m.flatted([[-58.8, -22.6], [-53, -22.5], [-53, 13.2], [-54.1, 13.3]], 13.4, C); for (let u = -44; u < 50; u += 8) m.box('stone', [u, -6, u + 5, -3.5], m.h(H - 0.2), m.h(H + 0.35), '#b4c2c8');
  // The little house of glass bricks in a red frame over the side door.
  { const [a, b, c, d] = [-52, 14.4, -47.5, 18]; m.box('stone', [a, b, c, d], m.h(-2), m.h(4.4), '#8f2a35'); for (const f of [House.face([a, d], [a, b]), House.face([c, d], [a, d])]) for (let y = 0.4; y < 4; y += 0.9) for (let x = 0.3; x < f.len - 0.5; x += 0.9) m.panel('stone', f, x, x + 0.84, m.h(y), m.h(y + 0.84), 0.03, '#c3cfcd', 0.95 + 0.05 * (Math.round(x + y) % 2), PLAIN); }
  return m;
}

/** Harriet Holters hus: four storeys for the teachers of teachers. */
export function holter(site: Site): House {
  const m = new House(site), w = m.flatted(box(-28, -9.3, 28, 9.3), 14.5, DARK); for (const f of [w[0], w[2]]) { foot(m, f, 3.4); strips(m, f, 3.4, 3, 3.5); m.slab('stone', f, 0, f.len, m.h(13.7), m.h(14.5), 0, 0.3, STEEL); } gable(m, w[1], 0, 14.5); gable(m, w[3], 0, 14.5); m.flatted(box(-18, -3.6, 18, 3.2), 16.7, SHED, 14.3); return m;
}
/** Sophus Bugges hus: brick on all sides about a hall with light from above. */
export function bugge(site: Site): House {
  const m = new House(site), w = m.flatted(box(-25.5, -19.4, 25.5, 19.4), 10.6, BRICK); for (const f of w) { rows(m, f, 1, 3, 3.3, 2.3, 1.5, 3.4, PANE.wide, '#e5e1d8'); m.slab('stone', f, 0, f.len, m.h(10), m.h(10.65), 0, 0.3, STEEL); }
  { const x = w[0].len / 2; m.panel('stone', w[0], x - 4, x + 4, m.h(-0.5), m.h(6.6), 0.1, '#2c3134', 1, PLAIN); m.lights(w[0], x - 3.9, x + 3.9, 4, 1.8, 0.1, 6.3, PANE.strip, undefined, 0.13); m.slab('stone', w[0], x - 4.6, x + 4.6, m.h(3), m.h(3.3), 0, 2.4, STEEL); }
  const t = m.flatted(box(-11, -7, 11, 7), 12.2, { ...SHED, wall: '#8a9296' }, 10.4); for (const f of t) strips(m, f, 10.6, 1, 1.4, { sill: 0.3 }); return m;
}
