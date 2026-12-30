/** Diakonhjemmet sykehus: the white house of the 1890s in two wings, with red brick round its windows and clipped gables, the brick block with its glass front between them, and the tall brick blocks behind. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

type Rect = [number, number, number, number];
type F = ReturnType<typeof House.face>;
const box = ([u0, v0, u1, v1]: Rect): [number, number][] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

export function hospital(site: Site): House {
  const m = new House(site); m.deep = 7; const H = (y: number): number => m.h(y), WHITE = '#dfddd3', RED = '#a24a35', SLATE = '#4c5054', LINE = '#55524c', FRAME = '#5d6350', STONE = '#8c5a48', BRICK = '#8f5140', DARK = '#33302f';
  const old: Coat = { wall: WHITE, roof: SLATE, edge: '#cfccc0', over: 0.45 }, brick: Coat = { wall: BRICK, layer: 'brick', roof: '#686a69', edge: '#4a4644', over: 0.06 };

  // ---------- the old house ----------
  /** The lines of a wall: a red foot, dark courses, and a red band between the floors with a row of teeth under it. */
  const lines = (f: F): void => {
    m.panel('brick', f, 0, f.len, H(0), H(2), 0.05, STONE); for (const y of [2.9, 3.6, 4.3, 5, 7.4, 8.1, 8.8]) m.panel('stone', f, 0, f.len, H(y), H(y + 0.07), 0.015, LINE);
    for (const y of [5.75, 6.55, 10.1]) m.slab('stone', f, 0, f.len, H(y), H(y + 0.12), 0, 0.05, RED); const n = Math.round(f.len / 0.9); for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n) * f.len; m.shape('stone', f, [[x - 0.26, H(6.5)], [x, H(6.05)], [x + 0.26, H(6.5)]], 0.03, RED); }
  };
  /** Windows in two floors, each under an arch of red brick. */
  const windows = (f: F, at: readonly number[], w = 1.15): void => { for (const x of at) { m.arched(f, x, w, 2.7, 5, PANE.two, RED); m.arched(f, x, w, 7, 9.4, PANE.two, RED); m.slab('stone', f, x - w / 2 - 0.12, x + w / 2 + 0.12, H(6.85), H(6.97), 0, 0.12, FRAME); } };
  const even = (f: F, n: number, a = 0, b = f.len): number[] => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n);
  /** A cross wing: its ridge runs along v, and the tips of its gables are cut off by a slope. */
  const cross = ([u0, v0, u1, v1]: Rect, eaves: number, ridge: number, n: number): F[] => {
    const w = m.shell(box([u0, v0, u1, v1]), eaves, old), mu = (u0 + u1) / 2, half = (u1 - u0) / 2, q = 0.45, cut = eaves + (ridge - eaves) * (1 - q), o = 0.5, low = eaves - ((ridge - eaves) / half) * o, x = q * half; m.prism(box([u0, v0, u1, v1]), H(-7), H(eaves));
    for (const f of [w[0], w[2]]) { m.shape('stone', f, [[0, H(eaves)], [f.len, H(eaves)], [f.len / 2 + x, H(cut)], [f.len / 2 - x, H(cut)]], 0, WHITE); windows(f, even(f, n, 0.7, f.len - 0.7)); for (const d of n > 2 ? [-1.15, 0, 1.15] : [-0.65, 0.65]) m.arched(f, f.len / 2 + d, 0.8, eaves - 0.2, eaves + 1.6, PANE.one, RED); }
    m.tilt([[u1 + o, v0 - o, low], [u1 + o, v1 + o, low], [mu + x, v1 + o, cut], [mu, v1 - 1.5, ridge], [mu, v0 + 1.5, ridge], [mu + x, v0 - o, cut]], SLATE); m.tilt([[u0 - o, v1 + o, low], [u0 - o, v0 - o, low], [mu - x, v0 - o, cut], [mu, v0 + 1.5, ridge], [mu, v1 - 1.5, ridge], [mu - x, v1 + o, cut]], SLATE);
    m.tilt([[mu + x, v1 + o, cut], [mu - x, v1 + o, cut], [mu, v1 - 1.5, ridge]], SLATE); m.tilt([[mu - x, v0 - o, cut], [mu + x, v0 - o, cut], [mu, v0 + 1.5, ridge]], SLATE);
    for (const f of w) lines(f); for (const f of [w[1], w[3]]) m.slab('stone', f, -o, f.len + o, H(low - 0.25), H(low), o - 0.15, o + 0.02, '#cfccc0'); return w;
  };
  // The wing to the west, with its loggia at the end.
  { const e = cross([-84.9, 21.1, -76.9, 36.8], 11.2, 15.6, 2); windows(e[3], [2, 13.7]); const mid = m.pitched([-77, 22.1, -53, 36], 10.8, 14.2, 'u', old); for (const f of [mid[0], mid[2]]) { lines(f); windows(f, even(f, 8, 0.8, f.len - 0.8)); } const h = cross([-53, 17.6, -41.9, 41.3], 11.6, 16.8, 3); windows(h[3], [2.4]); windows(h[1], [2.4]); }
  { const w = m.flatted([[-88.4, 26.3], [-84.8, 26.3], [-84.8, 32.1], [-88.4, 32.1]], 10.6, { wall: '#c9c6bb', roof: SLATE, edge: '#b9b6ab', over: 0.1 }); m.panel('stone', w[3], 0.6, 5.2, H(6.9), H(9.8), 0.03, DARK); m.lights(w[3], 0.6, 5.2, 3, 1.4, 2.6, 5, PANE.nine, FRAME); for (const f of [w[0], w[2]]) { m.panel('stone', f, 0.5, 3, H(6.9), H(9.8), 0.03, DARK); m.lights(f, 0.5, 3, 1, 1.5, 2.6, 5, PANE.nine, FRAME); } m.slab('stone', w[3], 0.6, 5.2, H(6.9), H(7.8), 0.04, 0.1, '#4a4d4a'); }
  // The wing to the east: two cross wings, the way in between them, and a slender spire.
  { const a = cross([18.5, 19.5, 28, 38.8], 11.3, 16.4, 3); windows(a[1], [2.2, 17]); const mid = m.pitched([28, 21.5, 57.4, 37.4], 10.9, 13.9, 'u', old); lines(mid[0]); windows(mid[0], even(mid[0], 10, 0.8, 28.6)); lines(mid[2]); windows(mid[2], [1.9, 4.3, 6.7, 9.1, 20.6, 23, 25.4, 27.6]); const e = cross([57.4, 19.5, 67, 38.8], 11.3, 16.4, 3); windows(e[1], [2.4, 4.4, 16.8]); windows(e[3], [2]); }
  { const w = m.flatted([[39.2, 37], [45.6, 37], [45.6, 40.9], [39.2, 40.9]], 12.6, old), f = w[2]; lines(f); m.arched(f, 3.2, 2.7, 7, 9.9, PANE.nine, RED); m.arched(f, 3.2, 3, 1, 5.2, PANE.nine, RED); m.panel('stone', f, 1.9, 4.5, H(1), H(3.4), 0.07, '#7c2f25'); m.slab('stone', f, 1.2, 5.2, H(3.5), H(3.65), 0, 1.2, SLATE); }
  { const w = m.flatted([[67, 25.1], [70.9, 25.1], [70.9, 34.8], [67, 34.8]], 13.1, old); lines(w[1]); windows(w[1], even(w[1], 4, 0.4, 9.3)); }
  m.lathe('stone', [41, 23], [[1.7, H(9)], [1.7, H(15)], [2, H(15.1)], [1.1, H(17)], [0, H(20)]].reverse() as [number, number][], SLATE, 8);
  for (const [u, v, y] of [[-68, 29, 16.2], [-58, 27, 15.8], [-40.6, 24, 18], [33, 29, 16], [50, 29, 16], [62, 26, 17.4], [-81, 27, 16.8]]) m.chimney(u, v, 10, y, RED);

  // ---------- brick ----------
  /** Windows in bands, with pale blinds in some of them, floor by floor below `top`. */
  const bands = (f: F, top: number, foot: number, floor = 3.5, a = 0.6, b = f.len - 0.6): void => { if (b - a < 2) return; const n = Math.max(1, Math.round((b - a) / 2.4)); for (let y = top - floor + 0.5; y > foot; y -= floor) { m.panel('stone', f, a, b, H(y), H(y + 1.7), 0.02, DARK); for (let i = 0; i < n; i++) { const x = a + ((b - a) * i) / n, w = (b - a) / n; m.panel('glass', f, x + 0.08, x + w - 0.08, H(y + 0.1), H(y + 1.6), 0.04, (i * 7 + Math.round(y)) % 4 ? '#b9c6cb' : '#eceae2', 0.9, PANE.two); } } };
  const block = (r: Rect, top: number, foot: number, floor = 3.5): F[] => { const w = m.flatted(box(r), top, brick); for (const f of w) bands(f, top, foot, floor); return w; };
  // Between the wings: two bands of windows under a long metal roof, and the hall of glass before it to the north, under dark beams.
  { const w = m.pitched([-41.9, 19.6, 18.5, 38.4], 11.2, 17.1, 'u', { ...brick, layer: 'brick', roof: '#565a5e', metal: true, over: 0.6 }); for (const f of [w[0], w[2]]) for (const y of [6.6, 9.3]) m.lights(f, 0.6, f.len - 0.6, 26, 1.7, y, y + 1.2, PANE.two, DARK); }
  { const w = m.flatted(box([-41.8, 38, 1.2, 50.3]), 5.9, brick), hall = m.flatted(box([1, 38, 18.3, 42.2]), 5.6, brick); for (const f of [w[2], w[1], hall[2]]) { m.lights(f, 0.5, f.len - 0.5, Math.round((f.len - 1) / 2.2), 1.95, 1.4, 4.6, PANE.curtain, DARK); m.slab('stone', f, 0, f.len, H(4.9), H(5.2), 0, 1.6, DARK); } }
  // The tall blocks.
  block([-3.3, -47.5, 12.3, 20], 16.1, -2.5); m.flatted(box([-2.6, -50.3, 9, -47.4]), 13.2, brick);
  block([-84.2, -42, -70, 8.5], 18.2, 0); m.flatted(box([-84.3, 8, -70.1, 12.4]), 7, brick);
  block([-70.2, -42.1, -41, -22.8], 21.1, -2); m.flatted(box([-45.4, -46.3, -39, -42]), 14, brick);
  block([-68.8, -83.3, -57.2, -42], 18.1, -4.5); m.flatted(box([-57.4, -87.2, -51, -80]), 14, brick); m.flatted(box([-57.4, -88.8, -41.3, -52.4]), 0, brick); m.flatted(box([-66.4, -50.4, -51, -42]), 18, brick);
  // The lower houses round the yards, and the passages between them.
  block([-56.6, -13, -43.6, 12], 11.4, -0.5); m.flatted(box([-42, -23, -37.6, 19.8]), 9.8, { wall: '#c9cfd0', roof: '#686a69', edge: '#5a5e60' }); for (const u of [-42, -37.6]) { const f = u < -40 ? House.face([-42, 19], [-42, -22]) : House.face([-37.6, -22], [-37.6, 19]); m.lights(f, 0.5, 40.5, 17, 2.1, 5.8, 8.7, PANE.curtain, DARK); }
  block([-38, -32.4, -7, -22.8], 6.1, -1); block([-41, -49, -3.3, -32.2], 10.2, -4); m.flatted(box([-39, 11.4, -3.3, 19.8]), 6.2, brick);
  { const w = block([12, -49.7, 24.9, -30.5], 3.1, -3); bands(w[1], 3.1, -3); } m.flatted(box([19.7, -31, 24.8, -23.3]), 1.4, brick); m.flatted(box([12.2, 11.2, 20.5, 19.6]), 7, brick);
  block([31.4, -13.6, 43.8, 1.4], 4.2, -1); m.flatted(box([28.7, 1.4, 36.5, 9]), 3, brick); block([43.8, 3.9, 58.9, 11.4], 5.6, 0); m.flatted(box([40.4, 3.9, 44, 21.6]), 3.6, { wall: '#c9cfd0', roof: '#686a69' });
  return m;
}
