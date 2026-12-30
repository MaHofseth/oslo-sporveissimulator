/** Storøya grendesenter at Fornebu: a school of two floors, the upper one of brown boards standing out over the yard on slanting pillars, with a sports hall behind it and a kindergarten with lime green niches in front. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

type Pt = [number, number];
const ROOF = '#6f7375', WOOD: Coat = { wall: '#8d5f45', roof: ROOF, edge: '#4a4643', over: 0.2 }, PALE: Coat = { wall: '#ddd8c6', roof: ROOF, edge: '#4a4643' }, LIME = '#b4cc3a', FRAME = '#eceae4';

export function storoyaGrendesenter(site: Site): House {
  const m = new House(site);
  /** A band of windows close together. */
  const band = (f: Face, y0: number, y1: number, a = 0.8, b = f.len - 0.8): void => { const n = Math.max(1, Math.round((b - a) / 2.7)), w = (b - a) / n; m.lights(f, a, b, n, w - 0.22, y0, y1, PANE.two, FRAME); };
  // The school: a pale ground floor set back under the long upper one.
  const G: Pt[] = [[-57.6, -7.6], [69.6, -7.6], [69.6, 13.3], [-57.6, 13.3]], g = m.shell(G, 4, PALE); band(g[0], 0.5, 3, 1, g[0].len - 1); band(g[1], 0.8, 2.9); band(g[3], 0.8, 2.9); band(g[2], 0.8, 2.9);
  const up = m.lean([-58.1, -11.2, 70, 13.4], 9, 8.1, 'v', WOOD, 3.9); m.box('stone', [-58.1, -11.2, 70, 13.4], m.h(3.75), m.h(3.95), '#d8d2bf'); for (const f of up) { m.boards(f, 4, 8, '#8d5f45', { step: 0.6 }); band(f, 5.2, 6.9); }
  for (let i = 0; i < 16; i++) { const u = -54 + i * 8; for (const s of [-1, 1]) m.tube([{ p: [u, m.h(-0.8), -10.4], r: 0.13 }, { p: [u + s * 1.7, m.h(3.8), -10.4], r: 0.13 }], i % 3 === 1 ? '#e8b92e' : '#efeee8', 6); }
  // What stands out at the back, the stair tower and the sports hall with three rows of roof lights.
  for (const p of [[[-58.2, 13.3], [-27.9, 13.3], [-27.9, 18.3], [-58.2, 18.3]], [[23.7, 13.3], [57, 13.3], [57, 18.5], [23.7, 18.5]], [[57, 13.3], [70, 13.3], [70, 18.6], [62, 18.6], [61.9, 23.3], [57, 23.2]]] as Pt[][]) m.flatted(p, 8, WOOD).forEach((f, i) => { if (i === 0 || f.len < 4) return; m.boards(f, 4, 8, '#8d5f45', { step: 0.6 }); band(f, 5.2, 6.9); band(f, 0.9, 2.9); });
  m.flatted([[-21.7, 13.3], [-9.4, 13.3], [-9.5, 21.8], [-21.7, 21.7]], 12, WOOD).forEach((f) => { m.boards(f, 0, 11.7, '#8d5f45', { step: 0.6 }); }); { const f = House.face([-9.5, 21.8], [-21.7, 21.7]); m.lights(f, 1, 4, 1, 2, 0.4, 10.8, PANE.curtain, FRAME); }
  m.flatted([[-4.3, 13.3], [20.5, 13.3], [20.5, 48.9], [-4.3, 48.9]], 5.5, PALE).forEach((f, i) => { if (i % 2) band(f, 3.4, 4.7); else if (i) band(f, 0.8, 2.8, 4, f.len - 4); }); m.flatted([[20.5, 26.1], [25.1, 26.1], [24.8, 49.4], [20.5, 49.4]], 4.3, WOOD).forEach((f, i) => { if (i < 3) m.boards(f, 0, 4, '#8d5f45', { step: 0.6 }); }); m.flatted([[-6.3, 25.6], [-4.3, 25.6], [-4.3, 41.8], [-6.3, 41.8]], 3.6, WOOD);
  for (const v of [21, 30, 39]) m.pitched([-1.5, v, 17.5, v + 2.4], 5.7, 6.7, 'u', { wall: '#c9cdcd', roof: '#a9bcc4', metal: true, edge: '#8d9496', over: 0.05 }, 5.4);
  // The kindergarten, and the low passage between.
  m.flatted([[-34.3, -33], [-20, -28.8], [-20, -7.6], [-34.3, -7.6]], 3.2, PALE).forEach((f, i) => { if (i % 2) band(f, 0.7, 2.6, 1, f.len - 4.5); });
  const K: Pt[] = [[-34.3, -32.7], [-61.3, -40.3], [-55.8, -59.8], [-53.1, -58.9], [-56.5, -47.1], [-52.5, -46.1], [-49.2, -58], [-0.3, -44.3], [-2.6, -36.1], [-6.5, -37.1], [-8.6, -29.7], [-4.6, -28.5], [-5.6, -24.6], [-20, -28.8]], k = m.flatted(K, 4.5, WOOD);
  k.forEach((f, i) => { if (i === 4 || i === 5 || i === 7 || i === 9 || i === 10) { m.panel('stone', f, 0, f.len, m.h(-0.6), m.h(3.7), 0.02, LIME); if (f.len > 3) m.lights(f, 0.6, f.len - 0.6, Math.max(1, Math.round(f.len / 3.5)), 1.9, 0.7, 2.7, PANE.two, FRAME, 0.05); } else m.boards(f, 0, 4.4, '#8d5f45', { step: 0.6 }); });
  { const f = k[6]; for (const x of [8, 25, 41]) { m.panel('stone', f, x - 2.6, x + 2.6, m.h(-0.6), m.h(3.4), 0.03, LIME); m.panel('stone', f, x - 0.6, x + 0.6, m.h(-0.1), m.h(2.3), 0.05, x === 25 ? '#b8322c' : '#e8b92e'); m.lights(f, x + 0.8, x + 2.4, 1, 1.2, 0.8, 2.3, PANE.two, FRAME, 0.05); } for (const x of [2.5, 14, 19, 31, 36, 46.5]) m.lights(f, x - 1.2, x + 1.2, 1, 2, 0.7, 2.4, PANE.two, FRAME); } band(k[0], 0.8, 2.6, 2, k[0].len - 2); band(k[1], 0.8, 2.6, 2, k[1].len - 2);
  return m;
}
