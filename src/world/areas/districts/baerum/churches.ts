/** Churches of Bærum: Haslum (from about 1190), Høvik (Henrik Nissen, 1898), Østerås (1974), Helgerud (Harald Hille, 1982) and Grinilund, built again in pale wood after a fire. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { ngon } from '../../stortorvet/kit';
import { House, type Coat, box } from '../kit';

/** Haslum kirke: white walls of the Middle Ages, brown tiles with red boards at the gables, and a red turret with a spire of green copper over the crossing. */
export function haslum(site: Site): House {
  const m = new House(site), RED = '#9c3a30', C: Coat = { wall: '#eeebe2', roof: '#7d5a48', edge: RED, over: 0.45 }, GLASS = '#39434a', RING = '#cfc8b8'; m.deep = 3;
  const nave = m.pitched([-11.6, -5.1, 7.3, 5.1], 5.9, 10.9, 'u', C), arms = m.pitched([-6, -10.3, 4.1, 10.3], 6, 11.1, 'v', C), west = m.pitched([-15.5, -4.5, -11.4, 4.5], 4.2, 8.2, 'u', C), choir = m.pitched([7.2, -4, 12.4, 4.1], 5, 8.9, 'u', C), sac = m.pitched([12.3, -2.6, 15.5, 2.6], 2.7, 5, 'u', C);
  for (const f of [arms[0], arms[2]]) { m.shape('stone', f, Array.from({ length: 10 }, (_, i): [number, number] => [f.len / 2 + 0.28 * Math.cos((i / 5) * Math.PI), m.h(8.4) + 0.28 * Math.sin((i / 5) * Math.PI)]), 0.04, GLASS); }
  m.arched(arms[0], 5, 1.5, -0.1, 2.7, RED, RING); m.arched(arms[2], 5.05, 1.2, 2, 4.4, GLASS, RING); m.arched(west[3], 4.5, 1.6, -0.1, 2.9, RED, RING);
  for (const f of [nave[0], nave[2]]) for (const x of f === nave[0] ? [2.8, 17] : [2, 16.2]) m.arched(f, x, 0.95, 2, 4.3, GLASS, RING); for (const f of [choir[0], choir[2]]) m.arched(f, 2.6, 0.9, 1.7, 3.8, GLASS, RING); for (const f of [sac[0], sac[2]]) m.arched(f, 1.6, 0.5, 1.2, 2, GLASS, RING); m.arched(arms[1], 2.6, 0.9, 2, 4.2, GLASS, RING); m.arched(arms[3], 2.6, 0.9, 2, 4.2, GLASS, RING);
  { const p = ngon(-1, 0, 1.75, 8), w = m.shell(p, 13.7, { wall: RED }, 9.4); for (const f of w) m.boards(f, 9.4, 13.7, RED, { step: 0.28 }); m.prism(p, m.h(9.4), m.h(13.7)); m.loft(ngon(-1, 0, 2.15, 8), m.h(13.6), ngon(-1, 0, 1.05, 8), m.h(15.4), '#7ba596'); m.spire(ngon(-1, 0, 1.05, 8), m.h(15.4), m.h(22.5), '#86b0a0', [-1, 0]); m.post(-1, 0, m.h(22.3), m.h(23.6), 0.04, '#c9a441', 5); }
  return m;
}

/** Høvik kirke: red brick with stepped gables on all sides, and a tower with four small spires about a tall one, above the road to Drammen. */
export function hovik(site: Site): House {
  const m = new House(site), W = '#eeb49c', C: Coat = { wall: W, layer: 'brick', roof: '#5f6663', edge: '#9c5a46', over: 0.12, foot: '#8d8983' }, DARK = '#39332f', PALE = '#c98b75'; m.deep = 3;
  const nave = m.pitched([-9.2, -8.4, 9.3, 7.4], 4.4, 16.1, 'v', C), cross = m.pitched([-9.8, -4.8, 10, 5.4], 7.6, 14, 'u', C), front = m.pitched([-6.7, -9.8, 6.8, -8.2], 8.6, 16.2, 'v', C), choir = m.pitched([-4, 7.2, 3.8, 12.1], 7.9, 12, 'v', C), low = m.lean([3.6, 5.4, 9.5, 12.1], 5.2, 4.2, 'v', { ...C, metal: true });
  m.steps(front[0], 8.6, 15.6, 5, C, 0.6); m.steps(cross[1], 7.6, 13.6, 5, C, 0.6); m.steps(cross[3], 7.6, 13.6, 5, C, 0.6); m.steps(choir[2], 7.9, 11.6, 3, C, 0.5); for (const f of [nave[0]]) m.steps(f, 4.4, 7.4, 2, C, 0.4);
  const tall = (f: Face, x: number, w: number, a: number, b: number): void => m.arched(f, x, w, a, b, DARK, PALE);
  for (const f of [cross[1], cross[3]]) { const x = f.len / 2; tall(f, x - 1.9, 1.3, 4.4, 8.4); tall(f, x + 1.9, 1.3, 4.4, 8.4); for (const d of [-2.9, -1, 1, 2.9]) tall(f, x + d, 0.7, 1.2, 2.6); m.shape('stone', f, Array.from({ length: 12 }, (_, i): [number, number] => [x + 0.75 * Math.cos((i / 6) * Math.PI), m.h(10.9) + 0.75 * Math.sin((i / 6) * Math.PI)]), 0.05, PALE); for (const d of [-0.5, 0, 0.5]) m.panel('stone', f, x + d - 0.13, x + d + 0.13, m.h(12.4), m.h(13.3), 0.05, DARK, 1, PLAIN); for (const y of [3.6, 9.4]) m.slab('stone', f, 0, f.len, m.h(y), m.h(y + 0.2), 0, 0.1, PALE); }
  { const f = front[0], x = f.len / 2; for (const d of [-2, 0, 2]) tall(f, x + d, 1.2, 6.8, d ? 10.4 : 11.8); m.slab('stone', f, 0, f.len, m.h(5.9), m.h(6.1), 0, 0.1, PALE); for (const d of [-1.6, 0, 1.6]) m.panel('stone', f, x + d - 0.3, x + d + 0.3, m.h(12.6), m.h(d ? 13.4 : 14.6), 0.05, PALE, 1, PLAIN); }
  { const w = m.pitched([-3.1, -12.1, 3.3, -9.7], 3.6, 6.2, 'v', C); m.steps(w[0], 3.6, 5.6, 2, C, 0.4); m.arched(w[0], 3.2, 1.9, -0.1, 3.2, '#5a3a28', PALE); }
  for (const f of [nave[1], nave[3]]) for (const x of f === nave[1] ? [1.8, 14.6] : [14]) tall(f, x, 1.1, 1.4, 3.8); tall(choir[2], 3.9, 1.3, 4, 8); for (const x of [1.4, 3, 4.6]) tall(low[2], x, 0.8, 1.2, 2.9); for (const x of [1.4, 3.3, 5.2]) tall(low[1], x, 0.8, 1.2, 2.9);
  // The tower, with a stair in a round turret at its foot.
  { const r = box(-7.2, 6.7, -3.2, 10.7), w = m.shell(r, 19.2, C); m.prism(r, m.h(-2), m.h(19.2)); for (const f of w) { for (const d of [-0.75, 0.75]) tall(f, 2 + d, 1, 15.2, 17.8); for (const d of [-0.45, 0.45]) tall(f, 2 + d, 0.42, 10.2, 12.4); tall(f, 2, 0.5, 5.4, 7.2); for (const y of [9.2, 14.2]) m.slab('stone', f, -0.08, f.len + 0.08, m.h(y), m.h(y + 0.22), 0, 0.12, PALE); m.slab('brick', f, -0.15, f.len + 0.15, m.h(18.6), m.h(19.3), 0, 0.2, W); }
    m.cap(r, m.h(19.2), '#5f6663'); for (const [u, v] of [[-7, 6.9], [-3.4, 6.9], [-3.4, 10.5], [-7, 10.5]]) { const q = ngon(u, v, 0.55, 8); for (const f of m.shell(q, 20.4, { wall: W, layer: 'brick' }, 17.4)) void f; m.spire(ngon(u, v, 0.62, 8), m.h(20.4), m.h(23.6), '#5f6663', [u, v]); } m.spire(ngon(-5.2, 8.7, 2, 8), m.h(19.2), m.h(31), '#5b625f', [-5.2, 8.7]); m.post(-5.2, 8.7, m.h(30.8), m.h(32.4), 0.05, '#3a3d3c', 5);
    const q = ngon(-8.5, 8.6, 1.5, 10); m.shell(q, 6.9, C); m.prism(q, m.h(-2), m.h(6.9)); m.spire(ngon(-8.5, 8.6, 1.65, 10), m.h(6.8), m.h(9.2), '#7ba596', [-8.5, 8.6]); }
  return m;
}

/** Østerås kirke: flat, of dark brown brick, about a round room for the services that shows over the roofs. */
export function osteras(site: Site): House {
  const m = new House(site), W = '#a08377', C: Coat = { wall: W, layer: 'brick', edge: '#3a3534', roof: '#5f6160' }, CONCRETE = '#a7a49c', OAK = '#a06a36'; m.deep = 3;
  const drum: [number, number][] = [[-10.7, -7.7], [-10.3, -10.6], [-9.3, -12.8], [-7.9, -14.8], [-6.2, -16.3], [-4.1, -17.6], [-1.9, -18.3], [0.5, -18.7], [2.9, -18.4], [5, -17.8], [7.1, -18.7], [9.3, -18.2], [10.9, -16.8], [11.5, -15.5], [13.4, -7.1], [12.6, -2], [10, 1.6], [6, 3.8], [1, 4.6], [-4, 3.4], [-8, 0.4], [-10.2, -4]];
  const main = m.flatted([[-17.6, -8.5], [-10.7, -7.7], [13.5, -7.1], [13.5, 2.8], [17.6, 2.8], [17.6, 14.6], [-17.5, 14.6]], 7.3, C), east = m.flatted(box(11.3, -15.5, 17.4, -7.1), 7.3, C); for (const f of m.flatted(drum, 8.4, C)) void f; m.flatted(ngon(8, -15.9, 2.4, 10), 10, C, 7.6); m.flatted(box(-17.5, 14.4, -12.1, 18.6), 4.4, { ...C, wall: '#8a7468' });
  const f = main[5], e = main[4]; // the long wall towards the yard, and the short one beside it
  m.slab('stone', f, 6, 13, m.h(3.6), m.h(7), 0, 0.14, CONCRETE); m.slab('stone', f, 11.4, 11.55, m.h(4.1), m.h(6.6), 0.1, 0.22, '#3a3534', 1, false); m.slab('stone', f, 10.8, 12.15, m.h(5.7), m.h(5.85), 0.1, 0.22, '#3a3534', 1, false); m.panel('stone', f, 7.2, 12.4, m.h(1.4), m.h(3.6), 0.02, OAK, 1, PLAIN); m.lights(f, 7.3, 12.3, 5, 0.75, 1.7, 3.4, PANE.slit, OAK, 0.05); m.lights(f, 14, 29, 5, 2.8, 1.8, 2.7, PANE.ribbon, '#4a4340'); m.lights(e, 1, 11, 4, 1.8, 2.4, 4, PANE.wide, '#4a4340');
  m.lights(main[6], 2, 21, 7, 1.8, 2.2, 3.8, PANE.wide, '#4a4340'); m.lights(east[1], 1, 7.4, 3, 1.5, 2.4, 3.9, PANE.wide, '#4a4340'); m.boards(e, -1, 7, '#6a564c', { lying: true, step: 1.5 }); return m;
}

/** Helgerud kirke: red brick that climbs to a cut corner with strips of glass, low wings under brown tiles, and a tower of its own with bells in a cage of red steel. */
export function helgerud(site: Site): House {
  const m = new House(site), W = '#eeb298', C: Coat = { wall: W, layer: 'brick', edge: '#4b3a35', roof: '#5f5a57' }, TILE: Coat = { ...C, roof: '#5e4a42', over: 0.6 }, STEEL = '#8c2f2b', DARK = '#3b302c'; m.deep = 4;
  // The room for the services: flat but for the corner, which rises as a tilted plane.
  { const p: [number, number][] = [[-4.4, 5], [15.8, 5], [16.5, 9.8], [16.6, 14.5], [17.1, 14.5], [17.1, 20.3], [11.6, 25.9], [5.9, 25.8], [-4.4, 25.6]], w = m.sided(p, [11, 11, 11, 11, 11, 15, 15, 11, 11], C); m.cap([[-4.4, 5], [15.8, 5], [16.5, 9.8], [17.1, 14.5], [5.9, 25.8], [-4.4, 25.6]], m.h(10.95), '#5f5a57'); m.tilt([[17.1, 14.5, 10.95], [17.1, 20.3, 14.9], [11.6, 25.9, 14.9], [5.9, 25.8, 10.95]], '#5f5a57');
    for (const i of [0, 1, 2, 8, 7]) m.slab('stone', w[i], 0, w[i].len, m.h(10.8), m.h(11.1), -0.2, 0.06, '#4b3a35'); m.rake('stone', w[4], [0, m.h(11.05)], [w[4].len, m.h(15.05)], 0.3, -0.2, 0.06, '#4b3a35'); m.rake('stone', w[6], [0, m.h(15.05)], [w[6].len, m.h(11.05)], 0.3, -0.2, 0.06, '#4b3a35'); m.slab('stone', w[5], 0, w[5].len, m.h(14.75), m.h(15.05), -0.2, 0.06, '#4b3a35');
    for (let i = 0; i < 5; i++) { const x = 1.7 + i * 1.12, d = Math.abs(i - 2); m.panel('stone', w[5], x, x + 0.72, m.h(2.6 + d * 1.6), m.h(14.3), 0.05, '#d8d2c4', 1, PLAIN); m.panel('glass', w[5], x + 0.09, x + 0.63, m.h(2.7 + d * 1.6), m.h(14.2), 0.07, '#ffffff', 0.9, PANE.strip); }
    m.lights(w[7], 1.4, 8.6, 4, 1.1, 1, 3.6, PANE.slit, DARK); m.lights(w[2], 0.6, 4.2, 2, 1, 6.4, 8.2, PANE.slit, DARK); }
  const hall = m.flatted(box(-17.4, 5, -4.2, 22.5), 8.1, C), front = m.lean([-22.8, -2.4, 15.6, 5.2], 3.4, 6.6, 'v', TILE), side = m.lean([-22.3, 5, -17.2, 12.8], 4.8, 5.6, 'u', TILE), east = m.lean([15.4, 0, 20.6, 9.7], 5.8, 4, 'u', TILE), wing = m.pitched([-17.4, -26.5, -7.2, -2.2], 3.4, 5.4, 'v', TILE);
  m.lights(front[0], 10.4, 36, 11, 1.5, 0.9, 2.5, PANE.room, '#6d3a30'); m.lights(wing[1], 1, 22, 7, 1.7, 0.9, 2.5, PANE.room, '#6d3a30'); m.lights(wing[3], 4, 23, 6, 1.7, 0.9, 2.5, PANE.room, '#6d3a30'); m.lights(wing[0], 1.4, 8, 2, 1.7, 0.9, 2.5, PANE.room, '#6d3a30'); m.lights(hall[2], 1, 12, 4, 1.6, 1.4, 3.2, PANE.room, DARK); m.lights(side[3], 1, 7, 3, 1.4, 0.9, 2.5, PANE.room, DARK); m.lights(east[1], 1, 9, 4, 1.2, 0.4, 2, PANE.room, DARK);
  m.flatted(box(-9.2, 22.4, -6.9, 26.5), 2.6, C);
  // The tower stands with a corner to the church.
  { const p: [number, number][] = [[19.25, -10.5], [23.3, -6.5], [19.3, -2.4], [15.2, -6.4]], at = (k: number): [number, number][] => p.map(([u, v]) => [19.26 + (u - 19.26) * k, -6.45 + (v + 6.45) * k]); const w = m.shell(p, 11.4, C); m.prism(p, m.h(-4), m.h(11.4)); m.cap(p, m.h(11.4), '#5f5a57');
    for (const f of w) { for (let i = 0; i <= 4; i++) { const x = 0.1 + (i / 4) * (f.len - 0.32); m.slab('stone', f, x, x + 0.16, m.h(11.2), m.h(17), -0.05, 0.12, STEEL); } for (const y of [11.4, 13.1, 14.5, 15.7, 16.9]) m.slab('stone', f, 0, f.len, m.h(y), m.h(y + 0.16), -0.03, 0.14, STEEL); m.panel('stone', f, 0.1, f.len - 0.1, m.h(11.5), m.h(13.1), 0.02, '#7a2a27', 0.9, PLAIN); }
    m.lathe('stone', [19.26, -6.45], [[1, m.h(14)], [0.8, m.h(14.5)], [0.55, m.h(15.2)], [0, m.h(15.3)]], '#8a7440', 10); m.box('stone', [18.9, -6.8, 19.6, -6.1], m.h(11.4), m.h(14.2), '#5b2320'); m.loft(at(1.02), m.h(17), at(1.22), m.h(17.7), STEEL); m.loft(at(1.22), m.h(17.7), at(0.05), m.h(18.3), '#6b4a42'); m.cap(at(0.05), m.h(18.3), '#6b4a42'); }
  return m;
}

/** Grinilund kirke: a tall room of pale upright boards under a roof that climbs towards one end, and a low flat house beside it. */
export function grinilund(site: Site): House {
  const m = new House(site), W = '#d2b88c', LINE = '#a98d62', C: Coat = { wall: W, roof: '#666a6c', edge: '#8a8d8d', over: 0.05 }, DARK = '#33393b'; m.deep = 3;
  const low = m.flatted(box(-17.8, -8.7, -1.4, 6.6), 4.2, { ...C, wall: '#c9ae82' }), link = m.flatted(box(-1.6, -8.7, 2.9, 6.6), 6.3, C), p = box(2.7, -7.2, 17.7, 6.6), w = m.sided(p, [6.6, 7.7, 7.7, 6.6], C);
  m.tilt([[17.7, -7.2, 7.7], [17.7, 6.6, 7.7], [2.7, 6.6, 6.6], [2.7, -7.2, 6.6]], '#666a6c', 0); m.rake('stone', w[0], [0, m.h(6.72)], [w[0].len, m.h(7.82)], 0.2, -0.2, 0.08, '#8a8d8d'); m.rake('stone', w[2], [0, m.h(7.82)], [w[2].len, m.h(6.72)], 0.2, -0.2, 0.08, '#8a8d8d'); m.slab('stone', w[1], 0, w[1].len, m.h(7.6), m.h(7.82), -0.2, 0.08, '#8a8d8d');
  const aisle = m.lean([2.8, -9.4, 17.7, -7], 4.4, 5.4, 'v', C), bay = m.lean([0.1, 6.4, 13.4, 8], 3.9, 3, 'v', C), porch = m.flatted(box(-2.7, 6.4, 0.2, 9.4), 3.1, { ...C, wall: '#5a6467' });
  for (const f of [...low, ...link, ...w, ...aisle, ...bay]) m.boards(f, -0.4, f === w[1] ? 7.5 : w.includes(f) ? 6.5 : link.includes(f) ? 6 : low.includes(f) ? 3.9 : 2.9, LINE, { step: 0.24, wide: 0.05, k: 0.9 });
  m.panel('stone', w[1], 0.4, 9.6, m.h(-0.3), m.h(0.9), 0.05, DARK, 1, PLAIN); m.lights(w[1], 0.5, 9.5, 4, 2, -0.1, 0.8, PANE.ribbon, undefined, 0.07); m.lights(w[1], 10, 13, 2, 1.2, 3, 3.4, PANE.ribbon, DARK); m.lights(bay[2], 0.5, 12.6, 6, 1.9, 0.3, 2.7, PANE.curtain, DARK); m.lights(porch[2], 0.2, 2.7, 2, 1.1, 0, 2.6, PANE.curtain, DARK); m.lights(low[2], 1, 14, 6, 1.4, 0.9, 2.6, PANE.room, DARK); m.lights(low[3], 1, 14.4, 6, 1.4, 0.9, 2.6, PANE.room, DARK); m.lights(low[0], 1, 15.4, 6, 1.4, 1, 2.6, PANE.room, DARK); m.box('stone', [-10, -6.1, -7.6, -4.4], m.h(4.1), m.h(5.1), '#8d9294'); return m;
}
