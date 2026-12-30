/** Verkstedgården at Akershus, the army's old workshops (Schirmer and von Hanno): a long house of brick with a hall across it, two towers towards the yard, one under a spire and one that carries the chimney. The wall towards the glass bridge in the south is guessed. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { ngon } from '../../stortorvet/kit';
import { House, type Coat } from '../kit';

const BRICK = '#dcc2ad', BAND = '#b89a85', RING = '#8a6656', DEEP = '#8a6655', TILE = '#b9532f', ZINC = '#8d979c', DOOR = '#7e3a30', STONE = '#a39a8e';

export function workshop(site: Site): House {
  const m = new House(site, false), H = (y: number): number => m.h(y), C: Coat = { wall: BRICK, layer: 'brick', roof: TILE, edge: '#5e6467', over: 0.1 };
  const long = m.pitched([-33.1, -12.9, 33, 0.85], 10.7, 14.6, 'u', C), end = m.pitched([21.5, -6, 33.05, 5.7], 9.7, 14.3, 'v', C), hall = m.pitched([-12.4, -13.15, 5.25, 10.4], 14.2, 20.3, 'v', C);
  const win = (f: Face, x: number, w: number, y0: number, y1: number, pane: string | readonly [number, number, number, number] = PANE.nine, out = 0.07): void => { m.arched(f, x, w, y0, y1, pane as never, RING, out); m.slab('stone', f, x - w / 2 - 0.12, x + w / 2 + 0.12, H(y0 - 0.16), H(y0), 0, 0.14, STONE); };
  const rows = (f: Face, a: number, b: number, n: number, w: number, ys: readonly (readonly [number, number])[]): void => { for (let i = 0; i < n; i++) for (const [y0, y1] of ys) win(f, a + ((i + 0.5) / n) * (b - a), w, y0, y1); };
  /** The wall of a gable goes up over the roof, under a coping of zinc that ends in a flat piece at the top. */
  const coping = (f: Face, eaves: number, ridge: number): void => {
    const c = f.len / 2, k = (ridge - eaves) / c, t = 0.95;
    for (const s of [-1, 1]) { const p: [number, number] = [c + s * c, H(eaves + 0.1)], q: [number, number] = [c + s * t, H(ridge - k * t + 0.1)], [a, b] = s < 0 ? [p, q] : [q, p]; m.rake('brick', f, a, b, 0.6, -0.45, 0.06, BRICK); m.rake('stone', f, [a[0], a[1] + 0.6], [b[0], b[1] + 0.6], 0.12, -0.5, 0.14, ZINC); m.slab('stone', f, c + s * c - 0.35, c + s * c + 0.35, H(eaves - 0.2), H(eaves + 0.75), -0.45, 0.16, STONE); }
    m.slab('brick', f, c - t, c + t, H(ridge - 1), H(ridge + 0.75), -0.45, 0.06, BRICK); m.slab('stone', f, c - t - 0.1, c + t + 0.1, H(ridge + 0.75), H(ridge + 0.88), -0.5, 0.16, ZINC);
  };
  coping(long[1], 10.7, 14.6); coping(long[3], 10.7, 14.6); coping(end[2], 9.7, 14.3); coping(hall[0], 14.2, 20.3); coping(hall[2], 14.2, 20.3);
  // Bands under the eaves, and a foot of stone.
  const band = (f: Face, y: number, a = 0, b = f.len): void => { m.slab('brick', f, a, b, H(y - 0.75), H(y - 0.6), 0, 0.08, BAND); for (let x = a + 0.3; x < b; x += 0.6) m.slab('brick', f, x - 0.13, x + 0.13, H(y - 0.6), H(y - 0.3), 0, 0.1, BAND, 1, false); m.slab('brick', f, a, b, H(y - 0.3), H(y - 0.02), 0, 0.14, BAND); };
  band(long[0], 10.7, 0, 20.6); band(long[0], 10.7, 38.4, 66); band(long[2], 10.7, 11.6, 27.7); band(long[2], 10.7, 45.5, 66); band(hall[1], 14.2); band(hall[3], 14.2); band(end[1], 9.7, 6.8); band(end[3], 9.7, 0, 4.8);
  for (const f of [...long, ...end, ...hall]) m.slab('stone', f, 0, f.len, H(-4), H(0.35), 0, 0.1, STONE);

  // Towards the street: two rows of round-headed windows on both sides of the hall.
  rows(long[0], 0.6, 20.3, 8, 1.15, [[1.9, 4.3], [6.1, 8.3]]); rows(long[0], 38.8, 65.4, 11, 1.15, [[1.9, 4.3], [6.1, 8.3]]);
  // The gable of the hall: three tall arches with two windows and a round one in each, and a small arch over them.
  { const f = hall[0], c = f.len / 2, disc = (x: number, y: number, r: number, out: number, css: string): void => m.shape('stone', f, Array.from({ length: 12 }, (_, i): [number, number] => [x + r * Math.cos((i / 6) * Math.PI), H(y) + r * Math.sin((i / 6) * Math.PI)]), out, css);
    for (const s of [-1, 0, 1]) { const x = c + s * 5.2; m.arched(f, x, 3.5, 1.3, 10.6, '#8f6c5c', DEEP, 0.05); for (const d of [-0.82, 0.82]) win(f, x + d, 1.25, 1.6, 8.5, PANE.strip, 0.1); m.slab('stone', f, x - 1.6, x + 1.6, H(4.7), H(4.85), 0, 0.14, '#4d443f'); disc(x, 9.45, 0.5, 0.09, RING); disc(x, 9.45, 0.34, 0.11, '#39434b'); }
    m.arched(f, c, 3, 12, 15.4, '#8f6c5c', DEEP, 0.05); for (const [d, y] of [[-0.8, 14], [0, 14.8], [0.8, 14]]) win(f, c + d, 0.5, 12.3, y, PANE.slit, 0.1); for (const [dx, dy] of [[-0.24, 0], [0.24, 0], [0, 0.24], [0, -0.24]]) disc(c + dx, 18.4 + dy, 0.24, 0.05, '#4a3a33'); for (const s of [-2.6, 2.6]) { m.slab('stone', f, c + s - 0.05, c + s + 0.05, H(11.6), H(13), 0, 0.1, '#33312f'); m.slab('stone', f, c + s - 0.25, c + s + 0.25, H(12.5), H(12.6), 0, 0.1, '#33312f'); } }
  // Towards the yard: the low walls between the hall and the ends, with doors of dark red.
  rows(long[2], 12.3, 27.3, 6, 1.1, [[6.2, 8.4]]); for (let i = 0; i < 6; i++) { const x = 13.55 + i * 2.5; if (i % 3 === 1) win(long[2], x, 1.4, 0.1, 3.4, DOOR); else win(long[2], x, 1.15, 1.4, 3.9); }
  rows(long[2], 46, 65.4, 8, 1.1, [[1.4, 3.9], [6.2, 8.4]]); rows(long[1], 0.8, 13, 4, 1.15, [[1.6, 4.2]]); rows(long[3], 1, 13, 4, 1.15, [[1.6, 4.2], [6.1, 8.3]]);
  // Tall windows round the hall in the north, and in its gable a wheel over two windows, a window and a door.
  rows(end[1], 6.7, 11.2, 2, 1.5, [[1.1, 4.3], [6, 9]]); rows(end[3], 0.4, 4.6, 1, 1.4, [[1.4, 4.2], [6.1, 8.6]]);
  { const f = end[2], c = f.len / 2, y = H(11.1), at = (r: number, a: number): [number, number] => [c + r * Math.cos(a), y + r * Math.sin(a)], wheel = (r: number, out: number, css: string): void => m.shape('stone', f, Array.from({ length: 18 }, (_, i) => at(r, (i / 9) * Math.PI)), out, css); wheel(1.35, 0.06, RING); wheel(1.1, 0.08, '#56656f'); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI + 0.2, [x0, y0] = at(1.1, a), [x1, y1] = at(1.1, a + Math.PI), d = 0.04, n: [number, number] = [-Math.sin(a) * d, Math.cos(a) * d]; m.shape('stone', f, [[x1 - n[0], y1 - n[1]], [x0 - n[0], y0 - n[1]], [x0 + n[0], y0 + n[1]], [x1 + n[0], y1 + n[1]]], 0.1, '#33393d'); }
    for (const s of [-2, 2]) win(f, c + s, 1.3, 5.7, 8.7); win(f, c + 2, 1.3, 1.2, 4); win(f, c - 2, 1.35, -0.1, 3.5, DOOR); }
  // The sides of the hall towards the yard.
  for (const [f, a, b] of [[hall[1], 14.4, 21.6], [hall[3], 1.8, 9.2]] as const) rows(f, a, b, 3, 1.35, [[1.4, 3.8], [5.6, 8.2], [10, 12.7]]);
  // Between the towers a great arch in three steps, with a window as high as the hall.
  { const f = hall[2], c = f.len / 2; for (const [w, top, out, css] of [[6.6, 14.9, 0.05, RING], [5.7, 14.4, 0.07, DEEP], [4.9, 13.9, 0.09, '#8f6c5c']] as const) m.arched(f, c, w, 0.3, top, css, RING, out); for (const d of [-1.35, 0, 1.35]) win(f, c + d, 1.05, 6.2, d ? 11.4 : 12.4, PANE.strip, 0.13); m.slab('stone', f, c - 1.5, c + 1.5, H(-0.2), H(3.3), 0, 0.14, DOOR); m.slab('stone', f, c - 0.03, c + 0.03, H(-0.2), H(3.3), 0, 0.16, '#4d211b'); }

  // The towers, eight-sided, with corbels under the eaves.
  const T = Math.PI / 8, tower = (u: number, v: number): void => {
    const p = ngon(u, v, 2.6, 8, T), w = m.shell(p, 17, C); m.prism(p, H(-4), H(17)); for (const f of w) { for (const x of [0.25, 0.74, 1.24, 1.74]) m.slab('brick', f, x - 0.12, x + 0.12, H(16), H(16.7), 0, 0.2, BAND, 1, false); m.slab('stone', f, 0, f.len, H(-4), H(0.35), 0, 0.1, STONE); }
    m.loft(ngon(u, v, 2.85, 8, T), H(16.7), ngon(u, v, 2.85, 8, T), H(17.5), DEEP, false); for (const i of [0, 1, 2, 3, 7]) { const f = w[i]; for (const [y0, y1] of [[7, 8.7], [11.2, 12.9], [14, 15.6]] as const) if (i % 2 === 1) win(f, f.len / 2, 0.5, y0, y1, PANE.slit); }
    m.loft(ngon(u, v, 3.2, 8, T), H(17.4), ngon(u, v, 3.2, 8, T), H(17.55), ZINC, false); m.cap(ngon(u, v, 3.2, 8, T), H(17.55), ZINC);
  };
  tower(4.55, 10.45); tower(-11.75, 10.45);
  const roof = (u: number, v: number, steps: readonly (readonly [number, number])[]): void => { for (let i = 0; i + 1 < steps.length; i++) m.loft(ngon(u, v, steps[i][0], 8, T), H(steps[i][1]), ngon(u, v, steps[i + 1][0], 8, T), H(steps[i + 1][1]), i % 2 ? '#949ea3' : ZINC, false); };
  roof(4.55, 10.45, [[3.2, 17.55], [2.35, 18.2], [1.75, 19], [1.2, 20.6], [0.08, 23.9]]); m.post(4.55, 10.45, H(23.7), H(25.4), 0.04, '#4b5256', 4); m.slab('stone', hall[2], 0.55, 1.25, H(24.7), H(24.75), 0, 0.05, '#4b5256');
  { const p = ngon(2.75, 10.45, 0.5, 6), q = ngon(2.75, 10.45, 0.62, 6); m.loft(p, H(18.6), p, H(19.9), ZINC, false); m.loft(q, H(19.9), ngon(2.75, 10.45, 0.03, 6), H(21.4), ZINC, false); } // the small turret on the spire
  roof(-11.75, 10.45, [[3.2, 17.55], [2.5, 18.1], [2, 18.9], [1.7, 19.5], [1.75, 19.6], [0.75, 20.6]]); m.lathe('brick', [-11.75, 10.45], [[0.75, H(20.5)], [0.62, H(25)], [0.78, H(25.1)], [0.78, H(25.5)]], BRICK, 10); m.cap(ngon(-11.75, 10.45, 0.78, 10), H(25.5), '#4d4540');
  return m;
}
