/** Norges Bank, which fills most of a block by Bankplassen: a grid of pink granite in three storeys along the streets, floors of dark bronze that step back over it, and four towers round two courts and a hall of glass. The sides towards the courts are guessed. */
import type { Plan } from '../../../jernbanetorget/kit';
import type { Rect } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

type Wall = ReturnType<House['flatted']>[number];
/** Sides of a body, in the order of its walls: low v, high u, high v, low u. */
type Sides = readonly [number, number, number, number];
const GRANITE = '#b0958a', RIB = '#bda297', SHADE = '#8d766c', BRONZE = '#5b534e', DARK = '#3b3836', COPPER = '#6d655f', STEPS = [[1, 14.2, 16.1], [3.2, 16.1, 18.9], [5.2, 18.9, 21.4]] as const;

export function bank(site: Site): House {
  const m = new House(site), STONE: Coat = { wall: GRANITE, roof: COPPER, edge: '#4a4441' }, METAL: Coat = { wall: BRONZE, roof: COPPER, edge: '#4a4441', over: 0.12 }, H = (y: number): number => m.h(y); m.deep = 5;
  /** The grid of a street front: bays with a window in each storey, between double ribs of granite. `doors`: bays with doors of copper. */
  const front = (f: Wall, doors: readonly number[] = [], floors = 3): void => {
    const n = Math.max(1, Math.round(f.len / 3.6)), s = f.len / n; m.slab('stone', f, 0, f.len, H(-5), H(0.75), 0, 0.12, SHADE);
    for (let j = 0; j < floors; j++) {
      const a = [1, 5.3, 9.6][j], b = a + 3.15; for (const y of [b + 0.12, b + 0.72]) m.slab('stone', f, 0, f.len, H(y), H(y + 0.34), 0, 0.12, RIB);
      for (let i = 0; i < n; i++) { const x = (i + 0.5) * s, d = j === 0 && doors.includes(i), w = s / 2 - 0.72; m.panel('stone', f, x - w - 0.12, x + w + 0.12, H(d ? 0 : a - 0.12), H(b + 0.12), 0.02, DARK); if (d) { m.panel('stone', f, x - w, x + w, H(0), H(2.7), 0.14, '#a8643f'); m.panel('stone', f, x - 0.03, x + 0.03, H(0), H(2.7), 0.16, '#6f3f27'); } m.panel('glass', f, x - w, x + w, H(d ? 2.85 : a), H(b), 0.04, '#ffffff', 0.86 + 0.045 * ((i * 5 + j * 3) % 4), (i * 3 + j) % 4 ? PANE.one : PANE.room); }
    }
    for (let i = 0; i <= n; i++) for (const d of [-0.44, 0.1]) { const x = Math.min(f.len, Math.max(0, i * s + d)); if (x + 0.34 <= f.len + 0.01) m.slab('stone', f, x, x + 0.34, H(0.75), H(14), 0, 0.2, RIB); }
  };
  /** Plain windows between thinner ribs, towards a court; `y0` to `y1` in storeys of 3.6 m. */
  const court = (f: Wall, y0: number, y1: number, css = BRONZE): void => { const n = Math.max(1, Math.round(f.len / 2.4)), s = f.len / n, k = Math.floor((y1 - y0 - 0.6) / 3.6); for (let j = 0; j < k; j++) { const y = y0 + 0.9 + j * 3.6; m.panel('stone', f, 0.2, f.len - 0.2, H(y - 0.1), H(y + 2.2), 0.015, DARK); for (let i = 0; i < n; i++) m.panel('glass', f, i * s + 0.24, (i + 1) * s - 0.24, H(y), H(y + 2.1), 0.03, '#ffffff', 0.88 + 0.04 * ((i + j * 2) % 4), (i + j) % 3 ? PANE.one : PANE.room); } for (let i = 1; i < n; i++) m.panel('stone', f, i * s - 0.16, i * s + 0.16, H(y0), H(y1 - 0.2), 0.05, css); };
  /** A corner cut off by `c` metres at each end of a side: how the outline of a body runs. `cut`: metres at the corners (low u, low v), (high u, low v), (high u, high v), (low u, high v). */
  const outline = ([u0, v0, u1, v1]: Rect, [a, b, c, d]: Sides): Plan => { const p: [number, number][] = []; if (a) p.push([u0, v0 + a], [u0 + a, v0]); else p.push([u0, v0]); if (b) p.push([u1 - b, v0], [u1, v0 + b]); else p.push([u1, v0]); if (c) p.push([u1, v1 - c], [u1 - c, v1]); else p.push([u1, v1]); if (d) p.push([u0 + d, v1], [u0, v1 - d]); else p.push([u0, v1]); return p; };
  /** A body along the streets: granite up to 14 m, and three floors that step back from the `street` sides, or two if `top` is 0. */
  const body = (r: Rect, street: Sides, cut: Sides = [0, 0, 0, 0], top = 21.4): Wall[] => {
    const w = m.flatted(outline(r, cut), 14.2, STONE);
    STEPS.forEach(([d, y0, y1], i) => {
      if (i === 2 && !top) return;
      const q: Rect = [r[0] + d * street[3], r[1] + d * street[0], r[2] - d * street[1], r[3] - d * street[2]], y = i === 2 ? top : y1, s = m.flatted(outline(q, cut.map((c) => c * 0.8) as unknown as Sides), y, METAL, y0 - 0.4);
      for (const f of s) { if (f.len < 5) continue; const n = Math.max(1, Math.round(f.len / 3.6)), k = f.len / n; m.panel('stone', f, 0.3, f.len - 0.3, H(y - 1.5), H(y - 0.5), 0.02, DARK); for (let j = 0; j < n; j++) { m.panel('glass', f, j * k + 0.5, (j + 1) * k - 0.5, H(y - 1.4), H(y - 0.6), 0.04, '#ffffff', 0.9, PANE.dark); m.slab('stone', f, j * k - 0.12, j * k + 0.12, H(y0), H(y), 0, 0.1, COPPER); } }
    }); return w;
  };
  /** A cut corner: three tall panes over each other, and a small gable. */
  const corner = (f: Wall): void => { const L = f.len; m.slab('stone', f, 0, 0.5, H(-5), H(14.2), 0, 0.35, RIB); m.slab('stone', f, L - 0.5, L, H(-5), H(14.2), 0, 0.35, RIB); m.panel('stone', f, 0.5, L - 0.5, H(0.2), H(12.9), 0.05, DARK); for (let j = 0; j < 3; j++) m.panel('glass', f, 0.65, L - 0.65, H(0.9 + j * 4.1), H(4.6 + j * 4.1), 0.08, '#ffffff', 0.95, PANE.one); for (let y = 13.1; y < 14.1; y += 0.25) m.slab('stone', f, 0.5, L - 0.5, H(y), H(y + 0.12), 0, 0.2, COPPER); m.shape('stone', f, [[-0.2, H(14.2)], [L + 0.2, H(14.2)], [L / 2, H(15.9)]], 0.3, BRONZE); m.rake('stone', f, [-0.3, H(14.3)], [L / 2, H(16.1)], 0.25, -0.8, 0.4, COPPER); m.rake('stone', f, [L / 2, H(16.1)], [L + 0.3, H(14.3)], 0.25, -0.8, 0.4, COPPER); };
  /** A tower with a sloping head. */
  const tower = (r: Rect, eaves: number, top: number, from: number, d = 2.4): void => { const w = m.flatted(box(...r), eaves, METAL, from); for (const f of w) court(f, Math.max(from, 21.5), eaves - 0.3); const o = box(...r), i = box(r[0] + d, r[1] + d, r[2] - d, r[3] - d); m.loft(o, H(eaves), i, H(top), COPPER); m.cap(i, H(top), '#77706a'); };

  // The corner by Bankplassen, with the main door towards the north.
  { const w = body([29.5, 24.3, 54.6, 52.1], [0, 1, 1, 0], [0, 0, 3.1, 0]); front(w[1], [2, 3]); corner(w[2]); front(w[3]); court(w[4], 0, 14); court(w[0], 0, 14); }
  tower([29.6, 28, 40, 37.8], 26.5, 29.3, 21, 1.6);
  // Along Kongens gate, with a wing at each end.
  { const n = body([30, -57, 54.3, -29], [1, 1, 0, 0], [0, 1.5, 0, 0]), e = body([-13.3, -57, 30, -42.5], [1, 0, 0, 0]), s = body([-38.2, -57, -13.3, -29], [1, 0, 0, 1], [2.9, 0, 0, 0]); front(n[0]); front(n[2]); court(n[3], 0, 14); court(n[4], 0, 14); front(e[0]); court(e[2], 0, 14); corner(s[0]); front(s[1]); front(s[4]); }
  tower([-23.5, -43, -13.6, -31], 27.5, 30, 21, 2); tower([30.2, -43, 39.6, -31], 27.5, 30, 21, 2);
  // Along the street to the south, and the corner by Kirkegata.
  { const s = body([-35.4, -29.1, -24, -7.9], [0, 0, 0, 0.4], [0, 0, 0, 0], 22), t = body([-35.3, 3.5, -24, 27.3], [0, 0, 0, 0.4], [0, 0, 0, 0], 22), k = body([-38.1, 27.3, -12.4, 52.1], [0, 0, 1, 1], [0, 0, 0, 3], 0); m.flatted(box(-32.9, 27.3, -12.4, 39.5), 21.4, METAL, 18.5); m.flatted(box(-25.5, 39.5, -12.4, 46.9), 21.4, METAL, 18.5); for (const f of [s, t]) { front(f[3]); court(f[1], 0, 14); } court(k[1], 0, 14); front(k[2]); corner(k[3]); front(k[4]); }
  { const w = m.flatted(box(-35.2, -7.9, -24.1, 3.5), 23.4, STONE); m.loft(box(-35.2, -7.9, -24.1, 3.5), H(23.4), box(-31, -4, -28.3, -0.4), H(27), COPPER); m.cap(box(-31, -4, -28.3, -0.4), H(27), '#77706a'); front(m.flatted(box(-38.1, -7.9, -35.2, 3.5), 15, STONE)[3], [1]); court(w[1], 0, 21); court(w[3], 15, 23); }
  m.flatted(box(-24.1, -7.9, -13.3, 3.5), 21.2, METAL); tower([-24, 27.5, -13.6, 38], 27.5, 30.3, 21, 2);
  // The inner blocks round the two courts, the towers beside the hall, and its roof of glass.
  { const Y = 29; const a = m.flatted(box(-13.3, -29.2, -2.3, -7.9), Y, STONE), b = m.flatted(box(18.7, -29.2, 29.9, -7.9), Y, STONE), c = m.flatted(box(-2.3, -29.2, 18.7, -18.5), Y - 0.05, STONE), d = m.flatted(box(-3.1, -32.1, 18.9, -29.2), 24, METAL); court(d[0], 0, 23.8); court(c[2], 0, Y); court(a[1], 0, Y); court(b[3], 0, Y); court(a[3], 0, Y); court(b[1], 0, Y); court(a[0], 0, Y); court(b[0], 0, Y); court(c[0], 24, Y); }
  { const Y = 29; const a = m.flatted(box(-13.3, 3.4, -2.4, 26), Y, STONE), b = m.flatted(box(18.5, 3.5, 29.6, 26), Y, STONE), c = m.flatted(box(-2.4, 13.7, 18.5, 26), Y - 0.05, STONE); for (const w of [m.flatted(box(-13.3, 26, 29.6, 27.4), 23, METAL)]) court(w[2], 0, 22.8); court(c[0], 0, Y); court(a[1], 0, Y); court(b[3], 0, Y); court(a[3], 0, Y); court(b[1], 0, Y); for (const w of [a, b, c]) court(w[2], 23, Y); }
  tower([-13.3, -7.9, -2.4, 3.5], 30, 33.2, 0); tower([18.7, -7.9, 29.6, 3.5], 30, 33.2, 0); m.flatted(box(29.6, -7.9, 32.8, 3.5), 23.5, METAL);
  { const w = m.pitched([-2.4, -7.9, 18.7, 3.5], 14, 16.4, 'u', { wall: BRONZE, roof: '#9fb9bd', metal: true, edge: DARK, over: 0.1 }); court(w[0], 0, 14); court(w[2], 0, 14); }
  for (const r of [box(-2.3, -18.5, 18.7, -7.9), box(-2.4, 3.5, 18.5, 13.7)]) m.cap(r, H(0.3), '#5d7746');
  // Three dark figures on the pavement to the south.
  for (const v of [30, 37, 44]) { const u = -41.4, y = -0.9; m.loft(box(u - 0.45, v - 0.45, u + 0.45, v + 0.45), H(y - 0.6), box(u - 0.28, v - 0.28, u + 0.28, v + 0.28), H(y + 0.75), '#2b2a2a'); m.lathe('stone', [u, v], ([[0.16, 0.75], [0.2, 1.4], [0.26, 1.7], [0.2, 2], [0.29, 2.25], [0.1, 2.45], [0.13, 2.6], [0.1, 2.8], [0, 2.85]] as const).map(([r, h]): [number, number] => [r, H(y + h)]), '#2b2a2a', 7); m.block([u - 0.45, v - 0.45, u + 0.45, v + 0.45], H(y - 0.6), H(y + 2.8)); }
  return m;
}
