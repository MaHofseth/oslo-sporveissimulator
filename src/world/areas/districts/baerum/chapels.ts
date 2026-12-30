/** Two houses of prayer in Bærum: Kilentunet kapell in a workshop of rough plaster and brown metal over Michelets vei, and Misjonskirken, white and plain, in Gamle Drammensvei. The sides away from the roads are guessed. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

/** Kilentunet: two gables side by side, red frames in long bands of windows, and a stair of steel on the wall. */
export function kilen(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), METAL = '#80655a', PLASTER = '#aaa69d', RED = '#c0402f', IRON = '#4d5355', C: Coat = { wall: METAL, roof: '#64524b', edge: '#453832', over: 0.3 }; m.deep = 7;
  const west = m.pitched([-8.7, -8.1, 1.32, 8.1], 6, 8.1, 'v', C), east = m.pitched([1.32, -8.1, 11.35, 8.1], 5.9, 8.1, 'v', C), tower = m.flatted(box(7.7, -1.95, 10.72, 1.95), 9.3, C), porch = m.flatted(box(-11.4, -2, -8.6, 2), 6, C);
  for (const f of [...west, ...east, ...tower, ...porch]) m.boards(f, -1, f.len < 4.2 && tower.includes(f) ? 8.9 : 5.7, METAL, { step: 0.42, wide: 0.06, k: 0.78 });
  /** A band of windows in red frames, with a red panel here and there. */
  const band = (f: Face, a: number, b: number, y0: number, y1: number): void => { m.slab('stone', f, a, b, H(y0 - 0.08), H(y1 + 0.08), 0, 0.09, '#3f3431'); const n = Math.max(1, Math.round((b - a) / 1.25)), d = (b - a) / n; for (let i = 0; i < n; i++) { const x = a + i * d; m.panel('glass', f, x + 0.09, x + d - 0.09, H(y0), H(y1), 0.11, '#ffffff', 0.92, PANE.one); m.slab('stone', f, x - 0.05, x + 0.09, H(y0), H(y1), 0, 0.14, RED); if (i % 3 === 2) m.panel('stone', f, x + 0.09, x + 0.42, H(y0), H(y1), 0.13, RED); } m.slab('stone', f, b - 0.09, b + 0.05, H(y0), H(y1), 0, 0.14, RED); };
  const plaster = (f: Face, y: number): void => m.slab('stone', f, 0, f.len, H(-7), H(y), 0, 0.08, PLASTER);
  // Towards the road.
  { const f = west[0]; plaster(f, 4.5); band(f, 0.4, 7.2, 4.75, 5.35); m.slab('stone', f, 7.3, 9.9, H(2.3), H(5.9), 0, 0.1, '#3f3431'); for (const [a, b] of [[7.4, 8.1], [9, 9.8]] as const) for (const [y0, y1] of [[2.45, 4.1], [4.2, 5.75]] as const) m.panel('glass', f, a, b, H(y0), H(y1), 0.12, '#ffffff', 0.92, PANE.one); m.slab('stone', f, 8.2, 8.9, H(2.35), H(4.5), 0, 0.13, RED); m.panel('glass', f, 8.34, 8.76, H(2.6), H(4.3), 0.14, '#ffffff', 0.9, PANE.one); m.panel('glass', f, 8.2, 8.9, H(4.6), H(5.75), 0.12, '#ffffff', 0.92, PANE.one);
    for (const x of [3.9, 6.1]) m.slab('stone', f, x - 0.5, x + 0.5, H(2.2), H(3.2), 0, 0.16, '#b4452f');
    m.slab('stone', f, 5.2, 10, H(2.12), H(2.24), 0, 1.3, IRON); for (const y of [2.7, 3.25]) m.slab('stone', f, 5.2, 10, H(y), H(y + 0.05), 1.24, 1.29, IRON); for (let x = 5.2; x < 10; x += 0.3) m.slab('stone', f, x, x + 0.03, H(2.2), H(3.28), 1.25, 1.28, IRON, 1, false); for (const x of [5.4, 7.6]) m.rake('stone', f, [x, H(0.9)], [x + 0.02, H(2.1)], 0.1, 0.05, 1.1, IRON);
    const p = m.at(f, 10.3, 0, 0.95), N = 15; m.post(p[0], p[2], H(-1.6), H(3.2), 0.07, IRON, 6); for (let i = 0; i < N; i++) { const a = -Math.PI / 2 + (i / N) * Math.PI * 1.9, r = 0.85; m.box('stone', [Math.min(p[0], p[0] + Math.cos(a) * r) - 0.12, Math.min(p[2], p[2] + Math.sin(a) * r) - 0.12, Math.max(p[0], p[0] + Math.cos(a) * r) + 0.12, Math.max(p[2], p[2] + Math.sin(a) * r) + 0.12], H(-1.4 + i * 0.25), H(-1.36 + i * 0.25), IRON); } }
  { const f = east[0]; plaster(f, 1.75); band(f, 0.5, 7, 2.1, 3.1); m.slab('stone', f, 7, 9.6, H(1.8), H(3.3), 0, 0.22, '#33302f'); m.slab('stone', f, 9.6, 9.95, H(1.8), H(3.3), 0, 0.14, RED); band(f, 0.5, 9.6, 4.6, 5.5); }
  { const f = east[1]; plaster(f, 1.6); m.slab('stone', f, 0.15, 2.7, H(1.8), H(3.2), 0, 0.22, '#33302f'); band(f, 3, 6, 2.1, 3.1); band(f, 10.6, 15.6, 2.1, 3.1); band(f, 0.5, 6, 4.5, 5.4); band(f, 10.6, 15.6, 4.5, 5.4); }
  { const f = tower[1]; for (const [y0, y1] of [[4, 5.6], [5.8, 7.2], [7.4, 8.7]] as const) band(f, 0.7, 3.2, y0, y1); m.slab('stone', f, 1.3, 2.7, H(-0.5), H(2.4), 0, 0.12, RED); }
  for (const f of [west[2], east[2]]) { plaster(f, 3); band(f, 1, 9, 4.6, 5.4); } plaster(west[3], 3.2); band(porch[3], 0.6, 3.4, 3.8, 5); return m;
}

/** Misjonskirken: a tall front with the doors behind glass, and the hall beside it with a cross and the name at its corner. */
export function mission(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), WHITE = '#ece9e2', DARK = '#4c4f52', FRAME = '#d9d9d3', C: Coat = { wall: WHITE, roof: '#66696b', edge: DARK, over: 0.22 };
  const tall = m.flatted([[0.8, -4.4], [13.6, -4.3], [13.6, 7.1], [0.8, 7]], 6.5, C), hall = m.flatted(box(-12.3, -4.2, 0.85, 4.3), 5.35, C), low = m.flatted([[-13.6, -7.1], [-8.1, -6.4], [-8, -4.1], [-12.25, -4.1], [-12.25, -2.55], [-13.6, -2.5]], 3.4, { ...C, wall: '#e4e5e0' });
  const pane = (f: Face, x: number, w: number, y0: number, y1: number): void => { m.lights(f, x - w / 2, x + w / 2, 1, w, y0, y1, PANE.two, FRAME, 0.04); m.slab('stone', f, x - w / 2, x + w / 2, H((y0 + y1) / 2 - 0.03), H((y0 + y1) / 2 + 0.03), 0, 0.07, FRAME); };
  { const f = tall[2]; for (const x of [1.9, 4.9, 7.9, 10.9]) pane(f, x, 1.1, 4.45, 5.65); pane(f, 2.6, 1, 1.9, 2.8); pane(f, 2.6, 1, -0.9, -0.2); m.slab('stone', f, 5.2, 6.1, H(-1.1), H(1.05), 0, 0.06, '#b9a888');
    m.slab('stone', f, 7.1, 12.6, H(-1), H(3.7), 0, 0.06, FRAME); for (let i = 0; i < 6; i++) { const x = 7.2 + i * 0.89; for (const [y0, y1] of [[-0.7, 1.5], [1.65, 2.55], [2.65, 3.6]] as const) m.panel('glass', f, x, x + 0.8, H(y0), H(y1), 0.09, '#ffffff', 0.92, PANE.one); } m.slab('stone', f, 7.1, 10.1, H(1.72), H(1.95), 0, 1.6, FRAME); for (const x of [7.25, 9.95]) m.slab('stone', f, x - 0.06, x + 0.06, H(-1), H(1.75), 1.42, 1.54, FRAME); }
  { const f = hall[2]; for (const x of [2.2, 5.3, 8.4]) pane(f, x, 1.3, 1.9, 3.8); m.slab('stone', f, 8.3, 9.5, H(-0.1), H(0.5), 0, 0.05, '#b9b7b0'); for (let y = 0; y < 0.45; y += 0.12) m.slab('stone', f, 8.35, 9.45, H(y), H(y + 0.04), 0, 0.08, '#8f8d87');
    m.slab('stone', f, 11.05, 11.15, H(2.5), H(4.4), 0.03, 0.1, '#7b7e80'); m.slab('stone', f, 10.75, 11.45, H(3.75), H(3.85), 0.03, 0.1, '#7b7e80'); m.sign(f, 11.2, 2.95, 0.24, 'Misjons', '#7b7e80', { out: 0.08, bold: 0.7 }); m.sign(f, 11.2, 2.6, 0.24, 'kirken', '#7b7e80', { out: 0.08, bold: 0.7 }); }
  for (let x = 1.6; x < 12; x += 3) { pane(tall[0], x, 1.1, 4.45, 5.65); pane(tall[0], x, 1.1, 1.5, 2.8); } for (const x of [2.4, 5.6, 8.8]) { pane(tall[1], x, 1.1, 4.45, 5.65); pane(tall[1], x, 1.1, 1.3, 2.6); } for (const x of [5.6, 8.6, 11.6]) pane(hall[0], x, 1.3, 1.9, 3.8);
  for (const f of low) if (f.len > 1.2) m.slab('stone', f, 0, f.len, H(2.75), H(3.4), 0, 0.12, '#575b5d'); pane(low[5], 2.4, 0.8, 1.1, 1.9); return m;
}
