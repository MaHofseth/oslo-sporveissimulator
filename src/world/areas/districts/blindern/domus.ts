/** Domus Medica on Gaustad, where the doctors are taught: long low houses of dark red brick round two yards, a hall under an arched roof, a tower that can be seen from the ring road, and in front of it the half-round lecture hall of grey metal with a black slab beside it. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

type Rect = [number, number, number, number];
type Spot = [number, number];
type F = ReturnType<typeof House.face>;
const box = ([u0, v0, u1, v1]: Rect): Spot[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

export function domus(site: Site): House {
  const m = new House(site); m.deep = 7; const H = (y: number): number => m.h(y), BRICK = '#6d4038', FELT = '#5e6062', DARK = '#2f3235', GREY = '#767b7f', WHITE = '#d9dbd8';
  const brick: Coat = { wall: BRICK, layer: 'brick', roof: FELT, edge: '#54342f', over: 0.1 }, plant: Coat = { wall: '#7f8385', roof: '#6d7072', edge: '#5f6365', over: 0.05 }, dark: Coat = { wall: '#53585c', roof: '#6a6e70', edge: '#3d4144', over: 0.08 };
  /** Windows side by side in a band, with white bars, from y0 to y1. */
  const band = (f: F, a: number, b: number, y0: number, y1: number, bar = WHITE, wide = 1.8): void => { if (b - a < 1) return; const n = Math.max(1, Math.round((b - a) / wide)), w = (b - a) / n; m.panel('stone', f, a, b, H(y0), H(y1), 0.02, bar); for (let i = 0; i < n; i++) m.panel('glass', f, a + i * w + 0.07, a + (i + 1) * w - 0.07, H(y0 + 0.08), H(y1 - 0.08), 0.04, '#b9c6cd', 0.9, PANE.two); };
  /** Two storeys of them along a wall from a to b, and a third below where the land falls away. */
  const wall = (a: Spot, b: Spot, low = false, bar = WHITE): void => { const f = House.face(a, b), e = f.len - 1.2; for (const y of low ? [4.6, 1, -2.7] : [4.6, 1]) for (let x = 1.2; x < e - 2; x += 11.4) band(f, x, Math.min(x + 10.2, e), y, y + 1.9, bar); };

  // ---------- the houses in the west, round a small yard ----------
  m.flatted(box([-93.4, -52.3, -68.6, -3.6]), 8, brick); m.flatted(box([-68.7, -46.4, -49, -26.5]), 8, brick); m.flatted(box([-68.7, -26.6, -61.5, -3.5]), 8, brick); m.flatted(box([-68.6, -4, -49, 14.4]), 8, brick); m.flatted(box([-61.6, -26.6, -52, -19.5]), 4.4, brick);
  m.flatted([[-87.4, -1.3], [-68.4, -1.3], [-68.4, 20.2], [-71.8, 23.5], [-87, 23.5], [-90.5, 20], [-90.4, 5], [-87.5, 2.2]], 10, brick); m.flatted(box([-87.4, -3.7, -68.5, -1.2]), 8, brick);
  for (const r of [[-64, -16, -57, -7], [-69.5, -21.5, -62.5, -15.5]] as Rect[]) m.flatted(box(r), r[0] > -65 ? 12.9 : 11, plant);
  wall([-93.4, -3.6], [-93.4, -52.3]); wall([-93.4, -52.3], [-68.6, -52.3]); wall([-68.6, -46.4], [-51.4, -46.4]); { const f = House.face([-71.8, 23.5], [-87, 23.5]); band(f, 1, f.len - 1, 6.4, 8.6); band(f, 1, f.len - 1, 2.6, 4.8); const g = House.face([-90.5, 20], [-90.4, 5]); band(g, 1, g.len - 1, 6.4, 8.6); band(g, 1, g.len - 1, 2.6, 4.8); }
  for (let v = -45; v < -8; v += 7) m.box('stone', [-88, v, -76, v + 0.7], H(8), H(8.7), '#7b7f81', 1, false);

  // ---------- the hall under the arch: glass in both its ends ----------
  { const w = m.vaulted([-50.5, -43.4, -32.4, -1.2], 10.4, 15.3, 'v', { wall: BRICK, layer: 'brick', roof: '#7d8387', edge: '#5b6063', metal: true, over: 0.4 }, 2); const f = w[0], top: Spot[] = []; for (let i = 0; i <= 10; i++) { const x = 1.4 + ((f.len - 2.8) * i) / 10, t = (x / f.len) * 2 - 1; top.push([x, H(10.1 + 4.6 * (1 - t * t))]); }
    m.shape('stone', f, [[1.4, H(8.2)], [f.len - 1.4, H(8.2)], ...top.reverse()], 0.06, DARK); for (let x = 2.6; x < f.len - 2; x += 1.7) { const t = (x / f.len) * 2 - 1; m.panel('glass', f, x - 0.7, x + 0.7, H(8.4), H(9.8 + 4.4 * (1 - t * t)), 0.1, '#9fb0b9', 0.7, PANE.dark); } }

  // ---------- the wings round the large yard ----------
  m.flatted(box([-51.4, -52.4, -11.4, -41]), 8, brick); m.flatted(box([-33, -16.5, -26.4, -3.4]), 8, brick); m.flatted(box([-26.5, -16.5, -11.4, -3.4]), 4, brick);
  m.flatted(box([-36.5, -3.5, -3.3, 2.6]), 11.1, brick); m.flatted(box([-43.6, -3, -34.4, 3.2]), 14, brick); m.flatted(box([-57.5, 2.5, -8.4, 20.5]), 8, brick); m.flatted(box([-8.5, 2.5, -3.3, 14.5]), 8, brick);
  m.flatted(box([-11.5, -43, 9.4, 2.4]), 11.1, brick); m.flatted(box([-11.5, -52.4, 9.4, -42.9]), 8, brick); m.flatted(box([-1.2, -32, 4.6, -25]), 12.5, plant, 10);
  // The two stair towers: brick, with lighter boards near the corners.
  for (const [r, y] of [[[-2.8, -47, 4.6, -36.5], 14.6], [[-2.8, -10.5, 4.5, 3.2], 14.1]] as [Rect, number][]) { const w = m.flatted(box(r), y, brick); for (const f of w) for (const x of [1.2, f.len - 1.2]) m.panel('stone', f, x - 0.12, x + 0.12, H(11.4), H(y - 0.4), 0.04, '#94695a'); }
  wall([-51.4, -52.4], [-11.4, -52.4]); { const f = House.face([-11.5, -52.4], [9.4, -52.4]); band(f, 1.4, 8.6, 1, 6.6, WHITE, 1.2); band(f, 11.6, 19.4, 4.4, 6.6, WHITE, 1.3); band(f, 11.6, 19.4, 1, 3, WHITE, 1.3); }
  wall([9.4, -52.4], [9.4, -28.4]); { const f = House.face([9.4, -42.9], [9.4, -11]); band(f, 1, 30.8, 8.6, 10.4); const g = House.face([-11.5, 2.4], [-11.5, -43]); band(g, 7, 43, 8.6, 10.4); band(g, 21, 43, 4.6, 6.6); band(g, 21, 43, 1, 3); const s = House.face([-32.6, -3.5], [-12, -3.5]); band(s, 1, 20, 8.6, 10.4); }
  wall([-11.5, -41], [-32.4, -41]); wall([-32.4, -3.5], [-32.4, -41], true); wall([-8.4, 20.5], [-57.5, 20.5], true); { const f = House.face([-3.4, 2.6], [-36, 2.6]); band(f, 1, 31, 8.6, 10.4); }

  // ---------- the wide house in the east, with roof lights in the middle ----------
  m.flatted(box([-3.4, 1.8, 51.6, 50.5]), 8, brick); wall([51.6, 50.5], [-3.4, 50.5], true); wall([-3.4, 50.5], [-3.4, 14.6], true); wall([51.6, 4.2], [51.6, 50.5], true); { const f = House.face([-3.4, 1.8], [51.6, 1.8]); band(f, 14, 53, 4.9, 7); }
  m.flatted(box([2.7, 50.3, 6.1, 52.4]), 7.6, brick);
  m.flatted(box([3.4, 25, 9.6, 45.6]), 11, plant); for (const [u, v] of [[3.4, 6.6], [42.5, 7], [42.5, 38.4]]) m.flatted(box([u, v, u + 6.2, v + 7.6]), 11, brick);
  for (let i = 0; i < 4; i++) { const u = 18 + i * 4.2; m.lean([u, 14, u + 2.7, 38.6], 8.4, 10.8, 'u', { wall: '#8b9194', roof: '#a7b4bb', edge: '#6b7174', metal: true, over: 0.05 }); }

  // ---------- the foyer, the lecture hall and the black slab ----------
  { const lit = (a: Spot, b: Spot, y0 = 0.3): void => { const f = House.face(a, b); band(f, 0.4, f.len - 0.4, y0, 3.5, DARK, 1.5); }; m.flatted(box([9.3, -28.3, 27, 2]), 4.1, dark); m.flatted(box([26.9, -4.4, 60.2, 2]), 4.1, dark); lit([9.4, -28.3], [27, -28.3]); lit([27, -21.9], [27, -4.4], 1.4); lit([27.2, -4.4], [38.8, -4.4], 1.4); lit([51.8, -4.4], [60, -4.4], 1.4); }
  { const round: Spot[] = [[51.8, -7.1], [50.4, -4.3], [40.4, -4.3], [38.8, -9.7], [36.6, -11.7], [34.5, -14.6], [33.2, -17.6], [32.8, -20.7], [32.9, -24.1], [33.7, -27.2], [35.5, -30.5], [37.1, -32.5], [38.6, -34], [41, -35.4], [63.2, -18.8], [62.4, -16.2], [61.6, -14.3], [60, -12.1], [58.4, -10.4], [56.4, -9], [53.9, -7.7]], w = m.flatted(round, 11.5, { wall: GREY, roof: '#85898b', edge: '#4c5154', over: 0.05 }); w.forEach((f, i) => { for (let x = 0.6; x < f.len - 0.1; x += 1.2) m.panel('stone', f, x - 0.04, x + 0.04, H(-1), H(11.2), 0.03, i === 13 ? '#6b7074' : '#62676b'); });
    band(w[13], 3, 24.6, 0.9, 1.9, DARK, 2.4); const s = m.flatted(box([27, -37.1, 30.2, -21.9]), 11.3, { wall: '#34373a', roof: '#3f4245', edge: '#26282a', over: 0.02 }); for (const f of s) { m.panel('stone', f, 0.1, f.len - 0.1, H(6), H(11.2), 0.02, '#222426'); for (let x = 0.8; x < f.len; x += 0.8) m.panel('stone', f, x - 0.02, x + 0.02, H(-1), H(11.2), 0.035, '#45494d'); } for (const v of [-24, -29]) m.box('stone', [30, v, 33.4, v + 1.8], H(3.6), H(4), '#5a5f63', 1, false); }

  // ---------- the house of the newer laboratories, tied on in the east ----------
  { m.flatted(box([60, 1.9, 73.2, 50.5]), 9.2, dark); m.flatted(box([73, 1.9, 79.6, 50.5]), 11.6, dark); m.flatted(box([60, -4.5, 79.6, 5]), 11.3, dark); m.flatted(box([60, 43.6, 73.2, 50.6]), 11.2, dark); m.flatted(box([79.4, 1.8, 93.4, 48.9]), 8.3, dark); for (const u of [63, 66.4, 69.8]) m.flatted(box([u, 8, u + 1.5, 41]), 10, plant);
    const glass = (a: Spot, b: Spot, ys: readonly number[]): void => { const f = House.face(a, b); for (const y of ys) band(f, 0.8, f.len - 0.8, y, y + 2, DARK, 1.6); }; glass([93.4, 1.8], [93.4, 48.9], [5.4, 1.9, -1.6]); glass([93.4, 48.9], [79.6, 48.9], [5.4, 1.9, -1.6]); glass([79.6, 1.8], [93.4, 1.8], [5.4, 1.9, -1.6]); glass([60, -4.5], [79.6, -4.5], [8.4, 5, 1.6]); glass([60, 43.6], [60, 5], [5.8, 2.2, -1.4]); glass([79.5, 50.6], [60, 50.6], [8.2, 5, 1.6, -1.8]); glass([79.6, 1.8], [79.6, 48], [9]); }
  return m;
}
