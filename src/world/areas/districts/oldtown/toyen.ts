/** Tøyen church in Herslebs gate, 1907: brick and yellow plaster, two towers with stepped gables and a rose window between them. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

export function toyenChurch(site: Site): House {
  const m = new House(site), BRICK = '#d2836a', PLASTER = '#e0b665', DARK = '#8d4a38', GREEN = '#2f5148', C: Coat = { wall: BRICK, layer: 'brick', roof: '#4c4a49', edge: '#7b5343', over: 0.1, foot: '#7f7a72' }; m.deep = 3;
  const nave = m.pitched([-15.9, -6.4, 15.6, 6.4], 13.2, 18.5, 'u', C); m.pitched([-16.1, -6.4, -8.2, -2.4], 19, 22.1, 'v', C); m.flatted([[2.8, -10.5], [9.7, -10.5], [9.7, -6.3], [2.8, -6.3]], 4.1, C);
  // The two towers: ridges along the street, so the steps show at their sides.
  for (const [v0, v1] of [[-10.85, -5.5], [5.2, 10.8]] as const) {
    const t = m.pitched([9.5, v0, 16.2, v1], 20.2, 23.6, 'v', C), f = t[1]!, mid = f.len / 2; m.steps(t[0]!, 20.2, 23.6, 5, C, 0.45); m.steps(t[2]!, 20.2, 23.6, 5, C, 0.45);
    for (const g of [t[0]!, t[2]!]) { for (let i = -2; i <= 2; i++) m.arched(g, g.len / 2 + i * 0.75, 0.4, 19.2, 21.6 - Math.abs(i) * 0.5, PLASTER, DARK); }
    m.panel('stone', f, 0.75, f.len - 0.75, m.h(6), m.h(17), 0.03, PLASTER, 1, PLAIN); for (const q of [f, t[3]!]) { for (let x = 0.3; x < q.len - 0.3; x += 0.55) m.slab('stone', q, x, x + 0.26, m.h(19.5), m.h(19.95), 0, 0.12, DARK, 1, false); m.slab('stone', q, 0, q.len, m.h(17.1), m.h(17.3), 0, 0.12, DARK); }
    for (let i = -1.5; i <= 1.5; i++) m.arched(f, mid + i * 0.85, 0.5, 17.5, 19.2, PANE.dark, DARK); m.arched(f, mid, 1.5, 13.4, 14.9, '#4b5a63', DARK, 0.08); m.arched(f, mid, 1.3, 7.8, 11.6, PANE.nine, DARK, 0.08); m.arched(f, mid, 1.9, 0, 4, GREEN, DARK, 0.08);
  }
  { const f = nave[1]!, mid = f.len / 2; m.shape('stone', f, [[1.4, m.h(6)], [f.len - 1.4, m.h(6)], [f.len - 1.4, m.h(13.7)], [mid, m.h(17.7)], [1.4, m.h(13.7)]], 0.04, PLASTER); m.slab('stone', f, 0.8, f.len - 0.8, m.h(5.8), m.h(6), 0, 0.14, DARK);
    m.archivolt('stone', f, mid, m.h(12.6), 1.5, 0.35, 0.12, DARK); m.shape('stone', f, Array.from({ length: 20 }, (_, i): [number, number] => [mid + 1.75 * Math.cos((i / 10) * Math.PI), m.h(12.6) + 1.75 * Math.sin((i / 10) * Math.PI)]), 0.08, DARK); m.shape('stone', f, Array.from({ length: 20 }, (_, i): [number, number] => [mid + 1.45 * Math.cos((i / 10) * Math.PI), m.h(12.6) + 1.45 * Math.sin((i / 10) * Math.PI)]), 0.11, '#3e5a63'); for (let i = 0; i < 4; i++) { const t = (i / 4) * Math.PI; m.rake('stone', f, [mid - 1.4 * Math.cos(t), m.h(12.6) - 1.4 * Math.sin(t)], [mid + 1.4 * Math.cos(t), m.h(12.6) + 1.4 * Math.sin(t)], 0.14, 0.1, 0.17, DARK); }
    for (const [x, y] of [[-1.2, 9.4], [0, 10], [1.2, 9.4]] as const) m.arched(f, mid + x, 0.95, 6.5, y, PANE.nine, DARK, 0.08); for (const x of [-2.9, 2.9]) m.arched(f, mid + x, 0.5, 6.8, 8.6, PANE.dark, DARK, 0.08); m.arched(f, mid, 1.7, 0, 3.8, GREEN, PLASTER, 0.08); for (const x of [-3, 3]) m.arched(f, mid + x, 1.2, 0.9, 3.8, PANE.nine, PLASTER, 0.08); for (let x = 1; x < f.len - 1; x += 0.6) m.slab('stone', f, x, x + 0.25, m.h(4.9), m.h(5.2), 0, 0.1, PLASTER, 1, false); }
  for (const f of [nave[0]!, nave[2]!]) for (let i = 0; i < 5; i++) { const x = f === nave[0]! ? 10 + i * 3.1 : 8.2 + i * 4; if (x < f.len - 1) m.arched(f, x, 1.3, 6.5, 11, PANE.nine, DARK); } m.chimney(-3, 4, 14, 20, BRICK, 0.4); return m;
}
