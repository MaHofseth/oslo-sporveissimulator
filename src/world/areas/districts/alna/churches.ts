/** What people gather in south of the railway: Haugerud kirke (Stein Finne and Jan C. Nilsen, 1975), the mosque Baitun Nasr (2011), the halls of Furuset Forum (1998), and the churches Ellingsrud and Furuset, which have twins on the other side of the valley. */
import { PLAIN, face, walls, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { stepped } from '../grorud/churches';
import { ngon } from '../../stortorvet/kit';
import { House, box } from '../kit';

export { ellingsrud } from '../grorud/churches';
export const furuset = (site: Site): House => stepped(site, { depth: 5 });

/** A tall block of pale brick with one wall of glass in a grid, on a long low house under a broad edge of concrete. */
export function haugerud(site: Site): House {
  const m = new House(site), C = { wall: '#d9cfc2', layer: 'yellow', edge: '#cbc7bc', roof: '#6f7070' } as const, DARK = '#23272a', FRAME = '#33302c'; m.deep = 5;
  const P: Plan = [[16.4, -8.8], [17.05, -8.8], [17.05, 17.5], [-17.1, 17.5], [-17.1, 3.4], [-16.3, 3.4], [-16.3, -5.3], [-11.7, -5.3], [-11.7, -4.6], [-10.7, -4.6], [-10.7, -16.4], [8.6, -16.4], [8.7, -17.5], [15.4, -17.5], [15.4, -13.4], [16.4, -13.4]], w = m.shell(P, 2.6, C);
  // The edge of the roof stands out over a band of windows; the garden side has a floor more under it.
  for (const i of [1, 2, 3, 5]) { const f = w[i]; m.panel('stone', f, 0, f.len, m.h(1.2), m.h(2.6), 0.02, DARK, 1, PLAIN); m.lights(f, 0.4, f.len - 0.4, Math.round(f.len / 2.2), 1.9, 1.3, 2.5, PANE.wide, FRAME); } for (const f of w) m.slab('stone', f, -0.7, f.len + 0.7, m.h(2.6), m.h(3.4), -0.3, 0.75, C.edge); m.cap(P, m.h(3.3), C.roof); m.prism(P, m.h(-5), m.h(3.4));
  { const f = w[2]; m.panel('stone', f, 4, 6.6, m.h(-3), m.h(-0.6), 0.05, DARK, 1, PLAIN); m.lights(f, 8.5, 18.5, 6, 0.9, -2.8, -0.9, PANE.strip, FRAME); m.lights(f, 21, 27, 4, 0.8, -1.7, -0.8, PANE.wide, FRAME); } m.lights(w[1], 14, 20, 3, 0.9, -1.8, -0.6, PANE.wide, FRAME);
  { const f = w[5]; m.panel('stone', f, 0.6, 4.6, m.h(-0.2), m.h(2.5), 0.06, DARK, 1, PLAIN); m.bays(f, 0.8, 4.4, m.h(0), m.h(2.4), 1.1, PANE.front, 0.1); m.sign(f, 4.9, 2.78, 0.42, 'HAUGERUD KIRKE', '#2b2b2b', { out: 0.8, middle: true }); }
  const h = m.flatted(box(-10.7, -16.4, 8.65, 8.8), 11.3, C, 2);
  { const f = h[2]; m.panel('stone', f, 0.25, f.len - 0.25, m.h(3.4), m.h(10.9), 0.03, FRAME, 1, PLAIN); for (let i = 0; i < 10; i++) for (let k = 0; k < 5; k++) { const x = 0.35 + (i * (f.len - 0.7)) / 10; m.panel('glass', f, x + 0.07, x + (f.len - 0.7) / 10 - 0.07, m.h(3.5 + k * 1.47), m.h(4.83 + k * 1.47), 0.06, '#e3d9b4', 0.92 + 0.02 * ((i * 3 + k) % 4), PANE.sky); } }
  { const f = h[1]; m.panel('stone', f, 0.8, 17.6, m.h(9.5), m.h(10.8), 0.03, FRAME, 1, PLAIN); m.lights(f, 0.9, 17.5, 9, 1.65, 9.6, 10.7, PANE.sky); for (const [a, b, c, d] of [[21.4, 21.62, 8, 10.6], [20.2, 22.8, 9.2, 9.42], [20.8, 20.92, 8.4, 10.2], [22.1, 22.22, 8.4, 10.2], [20.6, 22.4, 9.75, 9.87], [20.6, 22.4, 8.75, 8.87]]) m.slab('stone', f, a, b, m.h(c), m.h(d), 0, 0.14, DARK); }
  m.flatted(box(-10.5, -15, -7.2, -9.4), 14.2, { wall: '#26282a', edge: '#1c1d1f', roof: '#303233' }, 11); { const f = h[3], x = 13; for (const d of [0, 0.5]) m.slab('stone', f, x + d, x + d + 0.05, m.h(3.6), m.h(12.4), 0.2, 0.26, '#a7aba9'); for (let y = 3.8; y < 12.3; y += 0.4) m.slab('stone', f, x, x + 0.5, m.h(y), m.h(y + 0.04), 0.21, 0.25, '#a7aba9', 1, false); }
  return m;
}

/** White walls under a wide dome, with a slender minaret by the motorway. */
export function nasr(site: Site): House {
  const m = new House(site), WHITE = '#eceeec', C = { wall: WHITE, edge: '#d5d9d8', roof: '#b9bdbc' }, FRAME = '#8f9797', DOME = '#c3cdd0'; m.deep = 5;
  const P: Plan = [[-25.6, 6.7], [-16.9, -3.6], [-18.1, -5.4], [-13.5, -10.6], [-11.6, -9.9], [-0.9, -22.3], [5.9, -22.4], [6.2, 21], [-17.8, 21]], w = m.flatted(P, 12, C);
  for (const i of [0, 2, 4, 8]) { const f = w[i], n = Math.max(1, Math.round(f.len / 2.4)); m.lights(f, 0.8, f.len - 0.8, n, 0.6, 6.8, 10.4, PANE.slit, FRAME); m.lights(f, 0.8, f.len - 0.8, n, 0.9, 1.4, 3.8, PANE.slit, FRAME); m.slab('stone', f, 0, f.len, m.h(5.2), m.h(5.4), 0, 0.06, '#cfd4d3'); } { const f = w[6]; for (let k = 0; k < 9; k++) { const x = 3.4 + k * 4.5, top = (r: number, y1: number): [number, number][] => { const p: [number, number][] = [[x - r, m.h(1)], [x + r, m.h(1)]]; for (let i = 0; i <= 8; i++) p.push([x + r * Math.cos((i / 8) * Math.PI), m.h(y1) + r * Math.sin((i / 8) * Math.PI) * 1.25]); return p; }; m.shape('stone', f, top(1.3, 7), 0.03, '#d2d8d7'); m.shape('stone', f, top(1.05, 6.8), 0.05, '#566a74'); m.slab('stone', f, x - 0.05, x + 0.05, m.h(1), m.h(8), 0, 0.09, '#d2d8d7', 1, false); m.slab('stone', f, x - 1.05, x + 1.05, m.h(4.4), m.h(4.5), 0, 0.09, '#d2d8d7', 1, false); } }
  // The dome on its drum.
  { const O: [number, number] = [-6.2, 0], r = 5.3; m.lathe('stone', O, [[r, m.h(11.8)], [r, m.h(13.8)], [r + 0.25, m.h(13.9)], [r + 0.25, m.h(14.2)]], WHITE, 24); for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, c: [number, number] = [O[0] + (r + 0.02) * Math.cos(a), O[1] + (r + 0.02) * Math.sin(a)], f = face([c[0] + 0.45 * Math.sin(a), c[1] - 0.45 * Math.cos(a)], [c[0] - 0.45 * Math.sin(a), c[1] + 0.45 * Math.cos(a)]); m.panel('glass', f, 0, 0.9, m.h(12.3), m.h(13.4), 0.04, '#ffffff', 0.9, PANE.sky); } m.lathe('top', O, Array.from({ length: 9 }, (_, i): [number, number] => [r * Math.cos((i / 8) * Math.PI * 0.5), m.h(14.2) + 4 * Math.sin((i / 8) * Math.PI * 0.5)]), DOME, 24, undefined, undefined, true); m.post(...O, m.h(18), m.h(19.8), 0.06, '#c9a94f', 6); m.lathe('stone', O, [[0, m.h(18.4)], [0.22, m.h(18.65)], [0, m.h(18.9)]], '#c9a94f', 8); }
  // The minaret.
  { const O: [number, number] = [-19.3, 20.4], oct = (r: number): Plan => ngon(...O, r, 8, Math.PI / 8); m.shell(oct(1.35), 17.4, C); m.prism(oct(1.35), m.h(-4), m.h(17.4)); m.loft(oct(1.35), m.h(17.2), oct(1.95), m.h(18), WHITE, false); m.cap(oct(1.95), m.h(18), WHITE); for (const f of walls(oct(1.9))) m.slab('stone', f, 0, f.len, m.h(18), m.h(18.9), -0.1, 0, '#dfe3e2'); m.shell(oct(0.9), 21.4, C, 18); m.lathe('top', O, [[1.05, m.h(21.4)], [1, m.h(22.2)], [0.55, m.h(23)], [0, m.h(23.9)]], DOME, 12, undefined, undefined, true); m.post(...O, m.h(23.7), m.h(25), 0.05, '#c9a94f', 5); }
  // The hall for sports beside it, round-backed in the middle, and the yard behind walls.
  const h = m.flatted(box(-17.8, 20.9, 6.6, 30.5), 5.4, C); m.flatted(box(6.4, 21.8, 25.6, 30.5), 5.4, C); m.lean([-9, 20.9, 7.6, 30.4], 7.2, 10.4, 'u', { ...C, roof: '#a9aeae', metal: true }, 5); m.lights(h[3], 1, 8.6, 3, 1.8, 1, 3.4, PANE.wide, FRAME); { const f = face([25.6, 30.5], [-17.8, 30.5]); m.lights(f, 1, f.len - 1, 16, 1.6, 1, 3.2, PANE.wide, FRAME); }
  m.flatted([[5.8, -30.5], [25, -30.5], [25, -17.9], [22.3, -17.9], [22.3, -4.8], [24.1, -3.1], [24, 1.6], [22.4, 3.4], [22.3, 16.6], [25.3, 16.7], [25.5, 21.9], [6.2, 21.9]], 0.6, { ...C, roof: '#c9b9a9' });
  return m;
}

/** An ice hall with a skylight along the ridge, a lower hall leaning on it, and football under a flat roof beside them. */
export function forum(site: Site): House {
  const m = new House(site), PALE = '#ddd6c6', GREY = '#84898a', C = { wall: GREY, edge: '#5e6364', roof: '#c4c8c8', metal: true, over: 0.6 }, FRAME = '#4c5052'; m.deep = 5;
  const a = m.lean([-49, 12, 17.5, 23.7], 13.6, 12.6, 'v', C), b = m.lean([-49, -28.1, 17.5, 12.1], 7.5, 13.4, 'v', C), c = m.flatted(box(17.4, -26.4, 49, 18.7), 6.4, { wall: PALE, edge: '#b9b3a4', roof: '#a9adad' }), d = m.flatted(box(-38.5, 23.6, 30.8, 28.1), 4.4, { wall: PALE, edge: '#b9b3a4', roof: '#a9adad' }); m.flatted(box(17.4, 18.6, 30.8, 23.7), 5, { wall: PALE, edge: '#b9b3a4', roof: '#a9adad' });
  for (const f of [a[3], b[3], b[0]]) { m.panel('stone', f, 0, f.len, m.h(-5), m.h(4.4), 0.06, PALE, 1, PLAIN); m.panel('stone', f, 0.4, f.len - 0.4, m.h(4.7), m.h(6.2), 0.05, '#3a4247', 1, PLAIN); m.lights(f, 0.5, f.len - 0.5, Math.round(f.len / 2.5), 2.3, 4.8, 6.1, PANE.sky); } for (let u = -44; u < 14; u += 4) m.box('stone', [u, 9.6, u + 1.8, 11.4], m.h(12.9), m.h(13.7), '#dce6e8');
  m.lights(d[2], 8, 40, 9, 2.2, 0.8, 2.6, PANE.wide, FRAME); { const f = c[2]; m.panel('stone', f, 1, 17, m.h(-0.6), m.h(3.4), 0.05, '#363c3f', 1, PLAIN); m.bays(f, 1.2, 16.8, m.h(-0.4), m.h(3.2), 1.4, PANE.front, 0.09); m.porch(f, 0.4, 17.4, 4, 3, '#8f9798', '#8f9798', 0.2); } for (const f of [c[0], c[1]]) for (let x = 4; x < f.len - 2; x += 7) m.lights(f, x - 0.4, x + 0.4, 1, 0.5, 2, 4.8, PANE.slit, FRAME);
  return m;
}
