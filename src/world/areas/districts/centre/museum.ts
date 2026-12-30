/** The old museum of applied art in St. Olavs gate, now a school: red brick on a foot of rough granite, arched windows in stone, and blocks at the corners that stand up over the roof. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

const STONE = '#b3aea4', ROUGH = '#98938a', LEDGE = '#bcb7ad', FRAME = '#8f8a81', FOOT = 3, EAVES = 18.9;
const C: Coat = { wall: '#a4533c', layer: 'brick', roof: '#5b5f60', edge: '#aaa59b', over: 0.35 };

/** The walls towards the streets: the stone lines all along, and `n` bays of one arched window over the other, with small ones under the eaves. */
function front(m: House, f: Face, x0: number, x1: number, n: number, small = 2, skip: readonly number[] = []): void {
  const H = (y: number): number => m.h(y), w = (x1 - x0) / n;
  m.slab('stone', f, 0, f.len, H(-5), H(FOOT), 0, 0.2, STONE); for (const y of [-1.6, 0.7]) m.slab('stone', f, 0, f.len, H(y), H(y + 0.8), 0, 0.27, ROUGH); m.slab('stone', f, 0, f.len, H(5.1), H(5.7), 0, 0.06, STONE);
  for (const [a, b, d] of [[7.9, 8.5, 0.16], [8.5, 8.75, 0.3], [13.75, 14.3, 0.1], [17.6, 18.3, 0.15], [18.3, 18.65, 0.4], [18.65, 18.95, 0.55]]) m.slab('stone', f, 0, f.len, H(a), H(b), 0, d, LEDGE);
  for (let i = 0; i < n; i++) {
    if (skip.includes(i)) continue; const x = x0 + (i + 0.5) * w; m.arched(f, x, 2, 3.5, 7.1, PANE.nine, '#8d4632', 0.08); m.slab('stone', f, x - 1.15, x + 1.15, H(3.2), H(3.5), 0, 0.18, STONE);
    m.arched(f, x, 2.1, 9.1, 13, PANE.nine, STONE, 0.1); m.slab('stone', f, x - 0.22, x + 0.22, H(12.9), H(13.75), 0, 0.22, STONE); for (const s of [-1, 1]) m.slab('stone', f, x + s * 1.28 - 0.2, x + s * 1.28 + 0.2, H(11.4), H(12), 0, 0.12, STONE);
    m.lights(f, x - small * 0.62, x + small * 0.62, small, 0.86, 14.75, 17.1, PANE.two, FRAME, 0.05); m.slab('stone', f, x - small * 0.66, x + small * 0.66, H(17.15), H(17.5), 0, 0.1, STONE);
  }
}
/** Plain walls to the yards. */
function plain(m: House, f: Face, n = Math.round(f.len / 3.4)): void { for (const y of [0.6, 4.6, 9.6, 14.3]) m.lights(f, 0.8, f.len - 0.8, n, 1.35, y, y + 2.3, PANE.nine); }

export function museum(site: Site): House {
  const m = new House(site); m.deep = 6; const H = (y: number): number => m.h(y);
  // The wings: along the two streets, to the north, and one across the yard.
  const south = m.hipped([18.3, -31.4, 37, 33], EAVES, 21.9, C), east = m.hipped([-40, 19, 37, 33], EAVES, 21.9, C), north = m.hipped([-39, -25, -23.4, 24], EAVES + 0.1, 21.4, C), across = m.hipped([-11.6, -33, 0.6, 24], EAVES, 21.6, C), west = m.hipped([0, -31.6, 20, -24.2], EAVES - 0.5, 20.6, C);
  m.flatted(box(-24, -24.8, -11, -17.5), 19.4, C); m.flatted(box(-23, 11, -13, 19.5), 19, C);
  for (const f of [south[3], east[0], north[1], across[1], across[3], west[2]]) plain(m, f); plain(m, across[0]);
  // Towards the streets. The blocks at the corners stand half a metre out.
  front(m, House.face([37, -21.6], [37, 19]), 0.5, 40.1, 9, 2, [4]); front(m, House.face([26.2, 33], [-30, 33]), 0.6, 55.6, 13); front(m, House.face([-39.2, 18.4], [-39.2, -25]), 0.8, 42.6, 10);
  const block = ([u0, v0, u1, v1]: [number, number, number, number], sides: readonly number[]): void => {
    const w = m.flatted(box(u0, v0, u1, v1), 20.1, C); m.flatted(box(u0 + 0.7, v0 + 0.7, u1 - 0.7, v1 - 0.7), 21.8, { ...C, edge: LEDGE }, 19.6);
    for (const i of sides) { const f = w[i], L = f.len; front(m, f, L / 2 - 3.2, L / 2 + 3.2, 2, 2); m.slab('stone', f, 0.7, L - 0.7, H(21.5), H(21.95), -0.75, -0.45, STONE); for (const x of [1.4, L - 1.4]) m.slab('stone', f, x - 0.7, x + 0.7, H(20), H(22.5), -1.5, -0.5, STONE); for (let x = 2.8; x < L - 2.4; x += 1.5) m.slab('stone', f, x, x + 0.7, H(21.9), H(22.3), -1.1, -0.6, STONE); }
  };
  block([26.2, 19, 38.2, 33.5], [1, 2]); block([-41.2, 18.4, -30, 33.5], [2, 3]); block([27, -30.6, 40.9, -21.6], [0, 1, 2]);
  portal(m); for (const [u, v] of [[28, -6], [28, 11], [-3, 26], [-16, 26.5], [-31, -5], [-5, -12]]) m.chimney(u, v, 20, 23.2, '#8f4a36', 0.6, 0.4);
  { const f = House.face([38.2, 19], [38.2, 33.5]), x = f.len - 1.9; m.slab('stone', f, x - 1.4, x + 1.4, H(10), H(12.4), 0, 0.3, '#23272a'); m.sign(f, x - 1.15, 11.55, 0.42, 'Edvard', '#f1f2f0', { out: 0.32 }); m.sign(f, x - 1.15, 10.95, 0.42, 'Munch', '#f1f2f0', { out: 0.32 }); m.sign(f, x - 1.15, 10.35, 0.42, 'vgs', '#f1f2f0', { out: 0.32 }); }
  return m;
}

/** The way in: a tall frame of stone with a door up some steps, a great arched window over it, and the word it was built for. */
function portal(m: House): void {
  const H = (y: number): number => m.h(y), f = House.face([37, -21.6], [37, 19]), x = 20.3; m.slab('stone', f, x - 3.6, x + 3.6, H(-5), H(17.6), 0, 0.55, STONE); for (const s of [-1, 1]) for (let y = 0; y < 7; y += 1.1) m.slab('stone', f, x + s * 2.6 - 0.75, x + s * 2.6 + 0.75, H(y), H(y + 0.7), 0.5, 0.72, y % 2.2 > 1 ? ROUGH : LEDGE);
  m.panel('stone', f, x - 1.6, x + 1.6, H(0.1), H(6.4), 0.57, '#4b3728'); m.slab('stone', f, x - 1.3, x + 1.3, H(0.1), H(3.7), 0.5, 0.62, '#7a4c2b'); m.panel('stone', f, x - 0.03, x + 0.03, H(0.1), H(3.6), 0.64, '#3a2618'); m.lights(f, x - 1.3, x + 1.3, 3, 0.76, 4.1, 6.1, PANE.dark, '#6a452b', 0.59);
  m.slab('stone', f, x - 3.9, x + 3.9, H(7.3), H(8.1), 0, 1.25, LEDGE); m.slab('stone', f, x - 3.4, x + 3.4, H(6.8), H(7.3), 0, 0.9, STONE); m.arched(f, x, 3.6, 9.2, 13.2, PANE.nine, LEDGE, 0.6); m.slab('stone', f, x - 0.4, x + 0.4, H(12.9), H(14.4), 0.5, 1, LEDGE);
  m.lights(f, x - 2, x + 2, 3, 1, 14.7, 16.4, PANE.one, STONE, 0.58); m.sign(f, x, 16.75, 0.6, 'Museum', '#6f6a60', { middle: true, out: 0.6 }); m.slab('stone', f, x - 4, x + 4, H(17.6), H(18.9), 0, 0.8, LEDGE);
  for (let i = 0; i < 6; i++) m.slab('stone', f, x - 2.5, x + 2.5, H(-3), H(0.1 - i * 0.22), 0.5, 1.1 + i * 0.36, '#a5a097'); for (const s of [-1, 1]) m.slab('stone', f, x + s * 3 - 0.45, x + s * 3 + 0.45, H(-3), H(0.5), 0.5, 2.6, ROUGH); m.block([37.5, x - 21.6 - 3.4, 39.6, x - 21.6 + 3.4], H(-3), H(0));
}
