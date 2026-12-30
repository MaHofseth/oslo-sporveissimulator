/** The police station at Majorstuen: two houses of red brick with corners of blue steel, joined by a low hall; and the mission church at Bjølsen, of brown logs with dragons on its gables. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function police(site: Site): House {
  const m = new House(site), BLUE = '#2f49a6', ROOF = '#8d9599', C: Coat = { wall: '#df7a5e', layer: 'brick', roof: ROOF, edge: '#6f7577', over: 0.05, foot: '#9b7467' }; m.deep = 4;
  const a = m.flatted([[-45.1, -9.3], [-14.1, -9.4], [-14.1, 8.4], [-20.9, 8.4], [-20.9, 7.4], [-45.1, 7.4]], 15.2, C), b = m.flatted([[-0.5, -9.4], [44.9, -9.4], [44.9, 7.3], [6.4, 7], [6.4, 9.3], [-0.5, 9.3]], 12.2, C), link = m.flatted(box(-14.2, -6.6, -0.4, 2.2), 6.2, C); for (const [u0, u1, y] of [[-47.1, -45, 15], [45, 47.1, 12]] as const) m.flatted(box(u0, -5.2, u1, 3.1), y, C);
  // A storey under a sloping roof of steel sheets, with windows in it.
  for (const [r, y, t] of [[[-43.8, -8, -15.4, 6.2], 15.1, 18.1], [[0.8, -8, 43.6, 5.8], 12.1, 15.1]] as const) { const o = box(r[0], r[1], r[2], r[3]), i = box(r[0] + 2.4, r[1] + 2.6, r[2] - 2.4, r[3] - 2.6); m.loft(o, m.h(y), i, m.h(t), ROOF); m.cap(i, m.h(t), '#7c8386'); const n = Math.floor((r[2] - r[0] - 6) / 4.2); for (let k = 0; k < n; k++) { const u = r[0] + 4 + k * 4.2; m.tilt([[u, r[1] + 0.45, y + 0.6], [u + 2.6, r[1] + 0.45, y + 0.6], [u + 2.6, r[1] + 2.15, y + 2.56], [u, r[1] + 2.15, y + 2.56]], '#39444d'); m.tilt([[u + 2.6, r[3] - 0.45, y + 0.6], [u, r[3] - 0.45, y + 0.6], [u, r[3] - 2.15, y + 2.56], [u + 2.6, r[3] - 2.15, y + 2.56]], '#39444d'); } }
  const rows = (f: Face, storeys: number, x0 = 3, x1 = f.len - 1.2): void => { for (let j = 0; j < storeys; j++) m.lights(f, x0, x1, Math.max(1, Math.round((x1 - x0) / 3.3)), 2.2, 1 + j * 3, 2.6 + j * 3, PANE.wide, j % 2 ? '#d9dad6' : '#c9cbc8'); }, corner = (f: Face, x0: number, x1: number, y: number): void => { m.panel('stone', f, x0, x1, m.h(0), m.h(y), 0.06, BLUE, 1, PLAIN); for (let q = 0.4; q + 2 < y; q += 3) m.panel('glass', f, x0 + 0.15, x1 - 0.15, m.h(q), m.h(q + 2.3), 0.09, '#ffffff', 0.95, PANE.dark); };
  rows(a[0]!, 5); rows(a[4]!, 5, 1.2); rows(a[2]!, 5, 0.8, a[2]!.len - 0.4); rows(b[0]!, 4); rows(b[2]!, 4, 1.2); rows(b[4]!, 4, 0.8, 6); corner(a[0]!, 0.5, 2.1, 15); corner(b[0]!, 0.5, 2.1, 12); corner(a[4]!, a[4]!.len - 2.1, a[4]!.len - 0.5, 15); corner(b[1]!, 0.5, 2, 12); corner(b[1]!, b[1]!.len - 2, b[1]!.len - 0.5, 12);
  for (const u of [-47.1, 47.1]) { const f = u < 0 ? House.face([u, 3.1], [u, -5.2]) : House.face([u, -5.2], [u, 3.1]); corner(f, 3.2, 5, u < 0 ? 14.6 : 11.6); }
  m.panel('glass', link[0]!, 0.8, link[0]!.len - 0.8, m.h(0.2), m.h(5.2), 0.05, '#ffffff', 0.95, PANE.curtain); for (let x = 0.8; x < 13; x += 2.05) m.slab('stone', link[0]!, x - 0.06, x + 0.06, m.h(0), m.h(5.2), 0, 0.14, BLUE, 1, false); m.slab('stone', link[0]!, 3, 9.6, m.h(2.9), m.h(3.15), 0, 2.2, BLUE); m.sign(b[0]!, 6.5, 3.2, 0.6, 'POLITI', '#e8ebf3'); m.post(-30, -1, m.h(18), m.h(26), 0.06, '#9aa1a4', 6);
  return m;
}

export function missionChurch(site: Site): House {
  const m = new House(site), LOG = '#64412f', PALE = '#e3dccb', TILE = '#7a5442', C: Coat = { wall: LOG, roof: TILE, edge: '#e7e3d9', over: 1.1, foot: '#8b8780' }; m.deep = 2.5;
  const w = m.pitched([-10.2, -5.9, 5.8, 6.2], 5.3, 10, 'u', C), back = m.pitched([5.7, -4.1, 11.1, 4.7], 4.6, 7.9, 'u', { ...C, over: 0.5 }), porch = m.pitched([-12.4, -1.9, -10.1, 2.1], 3, 4.9, 'u', { ...C, over: 0.45, wall: PALE }, 2.75);
  for (const f of [...w, ...back]) m.boards(f, 0.5, f === w[1] || f === w[3] ? 5.3 : 5, LOG, { lying: true, step: 0.24, k: 0.78, wide: 0.05 }); for (const f of [w[0]!, w[2]!]) for (const x of [0.15, 5.3, 10.6, f.len - 0.15]) m.slab('stone', f, x - 0.12, x + 0.12, m.h(0.4), m.h(5.2), 0, 0.14, '#573726', 1, false);
  // Tall windows to the hall, small ones in the gable round the blue door.
  for (const f of [w[0]!, w[2]!]) m.lights(f, 1.8, 14.6, 4, 1.35, 1.5, 4.3, PANE.strip, PALE); { const f = w[3]!, c = f.len / 2; for (const x of [-3.6, 3.6]) { m.lights(f, c + x - 1, c + x + 1, 1, 1.05, 1.4, 2.9, PANE.nine, PALE); m.lights(f, c + x * 0.8 - 1, c + x * 0.8 + 1, 1, 1.05, 4.5, 5.9, PANE.nine, PALE); } m.lights(f, c - 1, c + 1, 1, 0.85, 6, 7.3, PANE.nine, PALE); m.panel('stone', f, c - 0.75, c + 0.75, m.h(0.7), m.h(2.8), 0.08, '#3a6a86', 1, PLAIN); }
  for (const f of [back[0]!, back[2]!]) m.lights(f, 0.6, 4.8, 2, 0.95, 1.4, 2.9, PANE.nine, PALE); m.lights(back[1]!, 1, 7.8, 2, 1, 1.4, 2.9, PANE.nine, PALE);
  m.box('stone', [-12.4, -1.7, -10.2, 1.9], m.h(-1), m.h(0.65), '#8b8780'); for (const v of [-1.7, 1.9]) { m.post(-12.2, v, m.h(0.6), m.h(2.9), 0.1, '#573726', 6); m.box('stone', [-12.3, v - 0.04, -10.2, v + 0.04], m.h(1.4), m.h(1.52), '#573726'); } for (let i = 0; i < 3; i++) m.box('stone', [-13.6 + i * 0.4, -1.1, -12.3, 1.3], m.h(-0.6), m.h(0.2 + i * 0.16), '#8b8780'); m.sign(porch[3]!, porch[3]!.len / 2, 2.85, 0.2, 'BJØLSEN MISJONSKIRKE', '#4a3226', { middle: true });
  for (const s of [-1, 1]) { m.rake('stone', w[3]!, [w[3]!.len / 2 - s * 0.1, m.h(9.6)], [w[3]!.len / 2 + s * 0.7, m.h(11)], 0.16, 1.1, 1.2, '#e7e3d9'); m.rake('stone', porch[3]!, [porch[3]!.len / 2 - s * 0.05, m.h(4.8)], [porch[3]!.len / 2 + s * 0.45, m.h(5.7)], 0.12, 0.45, 0.53, '#e7e3d9'); } m.chimney(-4, 2.6, 6, 11.1, '#a4553f', 0.4); return m;
}
