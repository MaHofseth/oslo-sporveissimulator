/** The church of Bredtveit prison and the tower beside it, built as a school in the 1920s: buff plaster under tiles, and a hood of copper with a slim lantern. Seen in photographs from a distance only; the windows to the south are guessed. */
import type { Face } from '../../../landmarks/builder';
import { walls } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { ngon } from '../../stortorvet/kit';
import { House, box, type Coat } from '../kit';

const BUFF = '#c4ae95', TILE = '#7b4a3f', WHITE = '#ece8dd', FOOT = '#9b9186';

/** The nave, and the low house at its north side. */
export function prisonChurch(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), C: Coat = { wall: BUFF, roof: TILE, edge: '#8d7c69', over: 0.35, foot: FOOT }, w = m.pitched([-12.3, -9.6, 13, 3.25], 6.5, 12.4, 'u', C), low = m.pitched([8.9, 3.2, 13.1, 9.6], 3.6, 5.3, 'v', C);
  const pane = (f: Face, x: number, wide: number, y0: number, y1: number): void => { m.lights(f, x - wide / 2, x + wide / 2, 1, wide, y0, y1, PANE.nine, WHITE, 0.04); m.slab('stone', f, x - wide / 2 - 0.15, x + wide / 2 + 0.15, H(y0 - 0.2), H(y0 - 0.08), 0, 0.12, '#a9967f'); };
  for (let i = 0; i < 5; i++) { pane(w[2], 5.6 + i * 3.3, 1.2, 2.2, 4.8); pane(w[2], 5.6 + i * 3.3, 0.8, 5.2, 5.9); } for (let i = 0; i < 7; i++) pane(w[0], 2.4 + i * 3.4, 1.2, 2.2, 4.8);
  { const f = w[1], c = f.len / 2; for (const d of [-3, 0, 3]) m.arched(f, c + d, 1.2, 2.4, d ? 5.4 : 6.6, PANE.nine, '#a9967f'); m.arched(f, c, 0.9, 8.4, 9.8, PANE.one, '#a9967f'); }
  for (const x of [1.6, 4.8]) pane(low[1], x, 0.9, 1.3, 2.7); m.slab('stone', low[2], 1.4, 2.6, H(-0.2), H(2.1), 0, 0.08, '#5d4636'); m.chimney(11.6, -3.2, 11.8, 14.4, '#a5917a', 0.55, 0.7); return m;
}

/** The tower: windows one over another, green hatches before the bells, and a hood that bends out over the walls. */
export function prisonTower(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), COPPER = '#83b39d', DEEP = '#6fa08a', P = box(-3.95, -3.9, 3.95, 3.9), w = m.shell(P, 20.4, { wall: BUFF, foot: FOOT }); m.prism(P, H(-4), H(20.4)); m.block([-3.95, -3.9, 3.95, 3.9], H(-4), H(20.4));
  for (const f of w) { const c = f.len / 2; m.slab('stone', f, c - 1, c + 1, H(17.4), H(19.3), 0, 0.07, DEEP); m.panel('stone', f, c - 0.03, c + 0.03, H(17.4), H(19.3), 0.08, '#5a8572'); for (const [y0, y1] of [[13, 14.6], [9, 10.6], [5, 6.6]] as const) m.lights(f, c - 0.6, c + 0.6, 1, 1, y0, y1, PANE.nine, WHITE, 0.04); m.slab('stone', f, -0.1, f.len + 0.1, H(20.05), H(20.4), 0, 0.25, '#a9967f'); }
  m.arched(w[0], 3.9, 1.7, -0.1, 3.2, '#59412f', '#9b8a75'); m.arched(w[1], 3.9, 1.7, -0.1, 3.2, '#59412f', '#9b8a75');
  const sq = (r: number): [number, number][] => ngon(0, 0, r * Math.SQRT2, 4, Math.PI / 4) as [number, number][], hood = [[4.55, 20.3], [4.05, 20.55], [3.7, 20.95], [3.2, 21.6], [2.5, 22.3], [1.7, 23.1], [1.15, 24.1]] as const; for (let i = 0; i + 1 < hood.length; i++) m.loft(sq(hood[i][0]), H(hood[i][1]), sq(hood[i + 1][0]), H(hood[i + 1][1]), i % 2 ? COPPER : '#8abaa4', false);
  m.loft(sq(4.55), H(20.1), sq(4.55), H(20.3), DEEP, false); const lamp = ngon(0, 0, 1.05, 8, Math.PI / 8); m.loft(lamp, H(24.1), lamp, H(27.2), COPPER, false); for (const f of walls(lamp)) m.panel('stone', f, 0.18, f.len - 0.18, H(24.7), H(26.8), 0.02, '#3f5c50'); m.loft(ngon(0, 0, 1.4, 8, Math.PI / 8), H(27.2), ngon(0, 0, 1.4, 8, Math.PI / 8), H(27.4), DEEP, false); m.cap(ngon(0, 0, 1.4, 8, Math.PI / 8), H(27.4), DEEP);
  m.lathe('stone', [0, 0], [[1, H(27.4)], [1.25, H(28)], [1.1, H(28.6)], [0.6, H(29.1)], [0.12, H(29.7)], [0.05, H(31.2)]], COPPER, 10, undefined, undefined, true); m.egg([0, H(30.4), 0], [0.16, 0.16, 0.16], '#c9b160', 0, 6); m.slab('stone', House.face([-0.35, 0], [0.35, 0]), 0, 0.7, H(31), H(31.25), -0.02, 0.02, '#b3a25e'); return m;
}
