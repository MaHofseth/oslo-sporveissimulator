/** Centralkirken in St. Olavs gate: offices over shops, behind a front of blue metal and glass that bends round the corner, with the church's name and its cross over the way in. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

type Pt = [number, number];

export function central(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), BLUE = '#3d6573', RIB = '#355863', BAR = '#cfd0cb', WOOD = '#6e4838', BAND = '#2f4d57', DARK = '#22282b', PALE = '#c3beb2', TOP = 26, FLOOR = 4.25, UP = (TOP - 0.45 - FLOOR) / 7, C: Coat = { wall: '#bdb9ae', roof: '#6d6460', edge: '#9ea3a3' };
  const P: Pt[] = [[21, 1], [21.4, 13.3], [-3.8, 13.9], [-5.4, 13.6], [-6.6, 13], [-7.8, 12.1], [-9, 10.6], [-21, -6.6], [-10.7, -13.9], [-1.4, -0.5], [1.6, 1]], w = m.flatted(P, TOP, C);
  // The front, from the house next door in one street, round the corner, to the one in the other.
  for (let i = 1; i <= 6; i++) {
    const f = w[i], L = f.len, n = Math.max(1, Math.round(L / 1.32)), d = L / n, bend = i > 1 && i < 6;
    m.panel('stone', f, 0, L, H(FLOOR), H(TOP - 0.45), 0.03, BLUE); m.slab('stone', f, 0, L, H(FLOOR - 0.12), H(FLOOR + 0.06), 0, bend ? 0.9 : 0.55, BAR); m.slab('stone', f, 0, L, H(TOP - 0.45), H(TOP + 0.05), 0, 0.2, '#9ea3a3');
    for (let k = 0; k < n; k++) for (let s = 0; s < 7; s++) {
      const x = k * d, y = FLOOR + 0.25 + s * UP + 0.95; m.panel('stone', f, x + 0.07, x + d - 0.07, H(y), H(y + 1.75), 0.05, WOOD); m.panel('glass', f, x + 0.15, x + d - 0.15, H(y + 0.08), H(y + 1.67), 0.07, '#ffffff', 0.86 + 0.05 * ((k * 3 + s * 5 + i) % 4), PANE.one);
      for (let r = 1; r < 5; r++) m.panel('stone', f, x + (r * d) / 5 - 0.02, x + (r * d) / 5 + 0.02, H(y - UP + 1.8), H(y - 0.05), 0.045, RIB);
    }
    for (let k = 0; k <= n; k++) m.slab('stone', f, Math.max(0, k * d - 0.05), Math.min(L, k * d + 0.05), H(FLOOR), H(TOP - 0.45), 0, 0.17, BAR);
    m.panel('stone', f, 0, L, H(-4), H(0.45), 0.05, '#7d7a74'); m.slab('stone', f, 0, L, H(3.3), H(FLOOR - 0.12), 0, 0.12, BAND);
    if (!bend) { const q = Math.round(L / 4.2), e = L / q; for (let k = 0; k < q; k++) { m.panel('glass', f, k * e + 0.35, (k + 1) * e - 0.35, H(0.6), H(3.2), 0.07, '#ffffff', 0.95, PANE.two); m.slab('stone', f, k * e, k * e + 0.35, H(0), H(3.3), 0, 0.1, BAR); } m.slab('stone', f, L - 0.35, L, H(0), H(3.3), 0, 0.1, BAR); }
    else { m.panel('stone', f, 0, L, H(0), H(3.3), 0.06, DARK); m.panel('glass', f, 0.12, L - 0.12, H(0.15), H(3), 0.09, '#ffffff', 0.7, PANE.two); m.slab('stone', f, L / 2 - 0.04, L / 2 + 0.04, H(0.1), H(3), 0.09, 0.14, '#5b4334'); }
  }
  for (const [u, v] of [[-4.1, 14.35], [-9.4, 10.9]]) m.post(u, v, H(-1), H(FLOOR - 0.1), 0.3, '#9b958a', 12);
  // The name on both sides of a cross with two arms.
  m.sign(w[1], w[1].len - 7.1, 4.45, 0.85, 'CENTRAL', '#f1f1ec', { out: 0.5, bold: 1.1 }); m.sign(w[6], 0.5, 4.45, 0.85, 'KIRKEN', '#f1f1ec', { out: 0.5, bold: 1.1 });
  { const f = w[4], x = f.len / 2; m.slab('stone', f, x - 0.09, x + 0.09, H(4.2), H(9), 0.75, 0.93, '#dfe0dc'); for (const [y, r] of [[8.05, 0.85], [5.75, 0.6]]) m.slab('stone', f, x - r, x + r, H(y), H(y + 0.18), 0.75, 0.93, '#dfe0dc'); }
  // The backs, in plain plaster.
  const back = (f: Face): void => { const n = Math.floor(f.len / 2.6); for (let s = 0; s < 8; s++) if (n > 0) m.lights(f, 0.4, f.len - 0.4, n, 1.3, 1.2 + s * 3.1, 2.8 + s * 3.1, PANE.two, '#e3e1da'); };
  for (const i of [8, 10]) back(w[i]); m.box('stone', [6, 5, 12, 9], H(TOP - 0.3), H(TOP + 0.9), PALE); return m;
}
