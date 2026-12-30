/** Oslo Spektrum (Lars Haukeland, 1990): the round of brick that is left while the block to the south of it is built anew; and Litteraturhuset, the old teachers' school of 1932. */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat, box } from '../kit';

export function spektrum(site: Site): House {
  const m = new House(site), W = '#cf9f8a', H = 24, C: Coat = { wall: W, layer: 'brick', edge: '#a89c92', roof: '#73757a' }; m.deep = 7;
  const p: Plan = [[-47.5, -35.5], [47.7, -35.5], [47.7, -11.5], [47.1, -3.9], [45.4, 2.7], [42.7, 9.5], [39, 15.8], [34.3, 20.9], [29, 25.7], [23, 29.6], [16.5, 32.6], [9.6, 34.6], [2.5, 35.5], [-4.6, 35.4], [-11.7, 34.2], [-18.5, 32], [-24.9, 28.8], [-30.7, 24.7], [-35.9, 19.7], [-40.3, 14], [-43.7, 7.8], [-46.2, 1.1], [-47.7, -5.9]], w = m.flatted(p, H, C);
  // Bands of pale brick lie closer and closer towards the top, with small pieces of blue tile strewn between them.
  w.forEach((f, i) => { if (i === 0) return; for (const y of [1.2, 4.6, 7.9, 11, 13.9, 16.6, 19, 21.1, 22.8]) m.panel('brick', f, 0, f.len, m.h(y), m.h(y + 0.42), 0.025, '#e6c9b8'); for (let k = 0; k < 7; k++) { const x = ((k * 37 + i * 53) % 97) / 97 * (f.len - 1.6), y = 3 + ((k * 61 + i * 29) % 89) / 89 * 18; m.panel('stone', f, x, x + 1.1, m.h(y), m.h(y + 0.16), 0.035, k % 3 ? '#6f7f9a' : '#e9e4d8', 1, PLAIN); } });
  // The flat side, laid bare when the hotel and the shops in front of it were taken down.
  { const f = w[0]; m.panel('stone', f, 0, f.len, m.h(-7), m.h(H - 0.3), 0.04, '#9a9c9c', 1, PLAIN); for (let i = 0; i < 7; i++) m.slab('stone', f, 0, f.len, m.h(0.4 + i * 3.4), m.h(0.8 + i * 3.4), 0, 0.3, '#b3b4b2'); for (let i = 0; i < 6; i++) for (let k = 0; k < 13; k++) m.panel('stone', f, k * 7.3 + 0.5, k * 7.3 + 6.7, m.h(0.9 + i * 3.4), m.h(3.7 + i * 3.4), 0.06, ['#7f8486', '#8d9192', '#767b7e', '#a5a29b'][(i * 5 + k * 3) % 4], 1, PLAIN); for (const x of [20, 66]) m.box('stone', [x - 50, -35, x - 45, -31], m.h(H - 0.3), m.h(H + 3.6), '#b9b9b4'); }
  // The great way in to the west: doors under a wall of steel plates, and stairs up to them.
  for (const i of [16, 17]) { const f = w[i]; m.panel('stone', f, 0.2, f.len - 0.1, m.h(3.2), m.h(10.6), 0.12, '#5d6468', 1, PLAIN); for (let x = 0.4; x < f.len - 0.4; x += 0.9) m.slab('stone', f, x, x + 0.08, m.h(3.2), m.h(10.6), 0, 0.2, '#7a8286', 1, false); m.lights(f, 0.3, f.len - 0.2, 4, 1.6, 0.7, 3, PANE.curtain, '#33383b', 0.13); for (let k = 0; k < 5; k++) m.slab('stone', f, 0.2, f.len - 0.1, m.h(-4), m.h(0.7 - k * 0.3), 0, 2.4 + k * 0.7, '#a39d95'); }
  // Pipes and ladders of steel up the wall beside it.
  { const f = w[18], x = f.len / 2; for (let k = -3; k <= 3; k++) { const q = m.at(f, x + k * 0.75, 0, 0.75); m.post(q[0], q[2], m.h(4 + Math.abs(k)), m.h(22.4 - (k % 2 ? 1.4 : 0)), 0.24, k % 2 ? '#a9b0b3' : '#c3c9cb', 7); } for (const y of [6, 9.5, 13, 16.5, 20]) m.slab('stone', f, x - 3, x + 3, m.h(y), m.h(y + 0.2), 0, 1.3, '#7a8286'); }
  for (const [i, x, y] of [[5, 2, 12], [9, 2, 15], [13, 2, 11], [20, 2, 14]]) { m.panel('stone', w[i], x, x + 2.8, m.h(y), m.h(y + 3), 0.06, '#474c4f', 1, PLAIN); m.panel('glass', w[i], x + 0.2, x + 2.6, m.h(y + 0.2), m.h(y + 2.8), 0.08, '#ffffff', 0.8, PANE.dark); }
  m.flatted(box(-20, -14, 24, 8), H + 0.35, { wall: '#8d9091', edge: '#7a7d7e', roof: '#7c7f82' }, H - 0.4); return m;
}

export function literature(site: Site): House {
  const m = new House(site), W = '#ece4d0', G = '#6d8468', TRIM = '#f3eddd'; m.deep = 3;
  const r = box(-20.3, -8.5, 16.9, 11.9), w = m.shell(r, 15.2, { wall: W }); m.prism(r, m.h(-3), m.h(15.2)); m.loft(box(-20.9, -9.1, 17.5, 12.5), m.h(15.1), box(-15.6, -3.9, 12.2, 7.2), m.h(19.2), '#3e4246'); m.loft(box(-15.6, -3.9, 12.2, 7.2), m.h(19.2), box(-13, 1.4, 9.6, 1.9), m.h(19.8), '#3e4246'); m.chimney(-3, 1.6, 19, 21, '#4b4b4a', 0.6);
  for (const f of w) {
    m.panel('stone', f, 0, f.len, m.h(-1), m.h(1), 0.06, '#a9a294', 1, PLAIN); for (let y = 1.7; y < 5; y += 0.62) m.panel('stone', f, 0, f.len, m.h(y), m.h(y + 0.05), 0.02, '#c9bfa8', 1, PLAIN); m.slab('stone', f, 0, f.len, m.h(5.2), m.h(5.5), 0, 0.2, TRIM); m.slab('stone', f, -0.4, f.len + 0.4, m.h(14.7), m.h(15.2), 0, 0.6, TRIM); m.slab('stone', f, 0, f.len, m.h(13.2), m.h(13.36), 0, 0.12, TRIM);
    const k = f.len > 25 ? 11 : 6; for (const [y, z] of [[2.1, 4.4], [6.4, 8.7], [10.3, 12.5]]) m.lights(f, 0.8, f.len - 0.8, k, 1.35, y, z, PANE.room, G); const d = f.len > 25 ? 8 : 4; if (f !== w[0]) for (let i = 0; i < d; i++) m.dormer(f, f.len / 2 + (i - (d - 1) / 2) * (f.len > 25 ? 3.4 : 2.7), 1.35, 15.9, 18, -1.5, 2.6, { wall: '#4a4e52', roof: '#3e4246', edge: '#33373b' }, PANE.room, '#e8e4d6');
  }
  // The front to the crossing: three glazed doors, the steps, the names and two long banners.
  { const f = w[3], x = f.len / 2; for (const d of [-3.1, 0, 3.1]) { m.panel('stone', f, x + d - 1, x + d + 1, m.h(1), m.h(4.6), 0.1, '#7a5a36', 1, PLAIN); m.panel('glass', f, x + d - 0.8, x + d + 0.8, m.h(1.1), m.h(4.4), 0.12, '#ffffff', 0.95, PANE.strip); } for (let i = 0; i < 6; i++) m.slab('stone', f, x - 4.6, x + 4.6, m.h(-1), m.h(1 - i * 0.18), 0, 2 + i * 0.36, '#9c968b'); m.sign(f, x, 5.75, 0.62, 'LITTERATURHUSET', '#59413c', { middle: true, bold: 0.6, out: 0.24 }); m.sign(f, x, 13.6, 0.62, 'OSLO LÆRERSKOLE', '#c2b89f', { middle: true, bold: 0.4, out: 0.05 }); for (const d of [-1, 1]) m.slab('stone', f, x + d * 6.6 - 0.4, x + d * 6.6 + 0.4, m.h(6.4), m.h(12.7), 0.3, 0.36, '#3c2430'); }
  m.flatted(box(-6.6, -11.9, -1, -8.3), 5.2, { wall: W }); m.flatted(box(16.4, -7.5, 20.3, -3.2), 13.6, { wall: W }); return m;
}
