/** Churches of Groruddalen: Grorud kirke of granite (H. Bødtker, 1902), Bredtvet kirke (Carl Corvin, 1977), Høybråten kirke (Georg Greve, 1932), and those of the new towns, Fossum and Ellingsrud (Anker and Hølaas, 1976 and 1981), Stovner and Furuset (Harald Hille, 1979 and 1980) and Romsås (Arne E. Sæther, 1995). */
import type { Point } from '../../../landmarks/builder';
import { PLAIN, face, walls, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { MARK, PANE } from '../../lmeast/textures';
import { ngon } from '../../stortorvet/kit';
import { House, box } from '../kit';

const COPPER = '#7fb09c';

export function grorud(site: Site): House {
  const m = new House(site, false), G = '#cdb894', TRIM = '#b39d7a', coat = { wall: G, layer: 'yellow', roof: '#4a4e50', edge: TRIM, over: 0.25 } as const, RED = '#7a4a3a';
  // The nave, the arms across it, and the choir with its three slanting sides.
  const n = m.pitched([-15.4, -6.5, 13.3, 7], 11, 15.2, 'u', coat), t = m.pitched([-4.6, -11.5, 8.5, 12.3], 10.4, 15, 'v', coat);
  const choir: Plan = [[13.2, -5.3], [13.5, -5.3], [16.8, -1.8], [16.8, 2.8], [13.5, 6.1], [13.2, 6.1]], c = m.shell(choir, 10, coat); m.spire(choir, m.h(10), m.h(13.4), '#4a4e50', [13.4, 0.4]); m.block([13.2, -4, 16, 4.6], m.h(-4), m.h(10)); m.lean([16.7, -1, 19.4, 2], 8.6, 7.4, 'u', coat);
  for (const i of [1, 2, 3]) m.blind('yellow', c[i], c[i].len / 2, 1.3, m.h(4.4), m.h(8), PANE.one, TRIM); for (const f of [t[0], t[2]]) { for (const [x, h] of [[-2, 7.6], [0, 8.6], [2, 7.6]]) m.blind('yellow', f, f.len / 2 + x, 1.4, m.h(3.6), m.h(h), PANE.one, TRIM); m.lights(f, 1.5, f.len - 1.5, 4, 0.9, 0.4, 1.8, PANE.slit, TRIM); m.box('yellow', [1.6, f === t[0] ? -11.6 : 11.7, 2.3, f === t[0] ? -11 : 12.3], m.h(14.8), m.h(16.6), G); }
  for (const f of [n[0], n[2]]) for (const x of [1.8, 3.4, 5]) m.blind('yellow', f, f === n[0] ? 5 + x : 19 + x, 0.9, m.h(6.6), m.h(9), PANE.one, TRIM);
  // Low rooms in the corners.
  m.lean([-10, -11.4, -4.5, -6.4], 4.6, 7.4, 'v', coat); m.lean([-12, 6.9, -4.6, 8.7], 10.6, 9.4, 'v', { ...coat, over: 0.1 }); for (const [v0, v1] of [[-11.3, -6.4], [6.9, 12.1]]) m.lights(m.flatted(box(8.4, v0, 13.35, v1), 5.2, coat)[v0 < 0 ? 0 : 2], 0.6, 4.4, 3, 0.8, 1.4, 3.2, PANE.one, TRIM); m.flatted(box(13.2, -10.1, 15.3, -6.5), 4.6, coat); m.flatted(box(13.2, 7.4, 15.1, 11.1), 4.6, coat);
  // The front, with the door under an arch, and a round stair with a cap of copper beside it.
  { const f = m.pitched([-19.4, -3.7, -15.2, 4.2], 8, 11.8, 'u', coat)[3], x = f.len / 2; m.blind('yellow', f, x, 2.7, m.h(0.3), m.h(6), PANE.oak, TRIM, 0.4); for (const s of [-1.7, 1.7]) m.post(-19.7, 0.25 + s, m.h(0.2), m.h(4.2), 0.16, '#8f7d62', 8); m.lights(n[3], 1.6, 2.9, 1, 0.8, 3, 5.4, PANE.one, TRIM); m.box('yellow', [-15.5, -0.1, -14.9, 0.6], m.h(15), m.h(17), G); }
  m.lathe('yellow', [-9.7, 8.9], [[2.1, m.h(-4)], [2.1, m.h(10.4)], [2.35, m.h(10.5)], [2.35, m.h(10.9)]], G, 8); m.lathe('top', [-9.7, 8.9], [[2.35, m.h(10.9)], [2.1, m.h(12)], [1.2, m.h(13)], [0.25, m.h(13.5)], [0.1, m.h(14.4)]], COPPER, 8); m.block([-11.2, 7.4, -8.2, 10.4], m.h(-4), m.h(10.9)); for (const a of [2.2, 1.2]) { const p = [-9.7 + 2.12 * Math.cos(a), 8.9 + 2.12 * Math.sin(a)] as const, f = face([p[0] + Math.sin(a) * 0.3, p[1] - Math.cos(a) * 0.3], [p[0] - Math.sin(a) * 0.3, p[1] + Math.cos(a) * 0.3]); m.panel('glass', f, 0, f.len, m.h(6.6), m.h(8.6), 0.04, '#ffffff', 0.9, PANE.one); }
  // The tower: a shaft, a narrower storey for the bells with two arches to each side, and a point of copper.
  const U = -12.8, V = -9.4, R = 2.85, S = box(U - R, V - R, U + R, V + R), s = m.shell(S, 17.8, coat), B = box(U - 2.45, V - 2.45, U + 2.45, V + 2.45), b = m.shell(B, 23.4, coat, 17.8); m.block([U - R, V - R, U + R, V + R], m.h(-4), m.h(18)); m.cap(S, m.h(18), TRIM);
  for (const f of s) { m.slab('stone', f, -0.35, f.len + 0.35, m.h(17.5), m.h(18), -0.3, 0.35, TRIM); m.panel('stone', f, R - 0.95, R + 0.95, m.h(13), m.h(14.9), 0.06, '#e9e6dc', 1, PLAIN); m.panel('decal', f, R - 0.8, R + 0.8, m.h(13.15), m.h(14.75), 0.09, '#ffffff', 1, MARK.dial); m.blind('yellow', f, R, 0.8, m.h(7), m.h(9), PANE.one, TRIM); } { const f = s[3]; m.blind('yellow', f, R, 1.1, m.h(0.3), m.h(2.7), PANE.oak, TRIM, 0.2); }
  for (const f of b) { for (const x of [-0.8, 0.8]) m.blind('yellow', f, 2.45 + x, 1.15, m.h(18.8), m.h(21.8), PANE.dark, RED, 0.12); m.slab('stone', f, -0.35, f.len + 0.35, m.h(23.1), m.h(23.5), -0.3, 0.35, TRIM); } m.loft(box(U - 2.8, V - 2.8, U + 2.8, V + 2.8), m.h(23.5), box(U - 1.75, V - 1.75, U + 1.75, V + 1.75), m.h(25.2), COPPER, false); m.spire(box(U - 1.75, V - 1.75, U + 1.75, V + 1.75), m.h(25.2), m.h(32.4), COPPER); m.post(U, V, m.h(32), m.h(34), 0.06, '#4b4f45', 5);
  return m;
}

/** Two roofs of a wide hall that fall away from a strip of windows near the ridge, a lower one along the side, and a tower of two slabs of brick with shutters between. */
export function twins(site: Site, o: { u: number; lobby: boolean; tower: readonly [number, number, number] }): House {
  const m = new House(site), C = { wall: '#d28b6c', layer: 'brick', roof: '#4b4a4a', metal: true, edge: '#3a3533', over: 0.25 } as const, DARK = '#2e2927', FRAME = '#41352e';
  const long = m.lean([-21.1, 4.4, 21.15, 14.6], 7.1, 3.4, 'v', C), hall = m.lean([-18.45, -5.9, o.u, 4.6], 10.5, 7.9, 'v', C), side = m.lean([-15.5, -15.2, 6.75, -5.8], 3.4, 7.8, 'v', C); m.lean([3.7, 14, 21.1, 15.2], 3.9, 3.4, 'v', C);
  // High windows over the lower roof, and a cross on the gable.
  { const f = hall[0]; m.panel('stone', f, 1, f.len - 1, m.h(8.2), m.h(10), 0.03, DARK, 1, PLAIN); m.lights(f, 1.2, f.len - 1.2, 16, 1.25, 8.35, 9.85, PANE.sky); }
  { const f = hall[1], x = f.len * 0.36; m.slab('stone', f, x - 0.12, x + 0.12, m.h(6.3), m.h(8.7), 0, 0.12, DARK); m.slab('stone', f, x - 0.75, x + 0.75, m.h(7.6), m.h(7.84), 0, 0.12, DARK); }
  // Windows in bands, a floor lower where the land falls away.
  m.lights(side[0], 1, side[0].len - 1, 9, 1.7, 0.7, 2.2, PANE.wide, FRAME); m.lights(side[0], 1, side[0].len - 1, 9, 1.7, -2, -0.4, PANE.wide, FRAME); m.lights(long[2], 18.5, 41, 10, 1.6, 0.9, 2.3, PANE.wide, FRAME); m.lights(long[2], 18.5, 41, 10, 1.6, -1.6, -0.2, PANE.wide, FRAME); m.lights(long[0], o.u + 23, 41, 6, 1.7, 3.6, 4.9, PANE.wide, FRAME); m.lights(long[0], o.u + 23, 41, 6, 1.7, 0.6, 2.2, PANE.wide, FRAME); m.lights(long[3], 1.5, 8, 3, 1.3, 1, 2.6, PANE.wide, FRAME); m.lights(long[1], 1.5, 8, 3, 1.3, 1, 2.6, PANE.wide, FRAME);
  // The doors, behind glass under a low roof.
  { const w = o.lobby ? 9.2 : o.u + 2.4, f = face([o.u, -4.1], [o.u, 4.4]); m.panel('stone', f, 0.3, f.len - 0.1, m.h(-0.6), m.h(2.9), 0.04, DARK, 1, PLAIN); m.bays(f, 0.5, f.len - 0.3, m.h(0), m.h(2.7), 1.1, PANE.front, 0.07); m.lean([o.u - 0.1, -4.1, w, 4.5], 4, 2.9, 'u', { ...C, wall: DARK, layer: 'stone' }, 2.7); for (const v of [-3.9, 0.2, 4.2]) m.post(w - 0.2, v, m.h(-3), m.h(2.9), 0.1, '#5b4636', 4); }
  // The bell tower.
  { const [U, V, top] = o.tower, D = 1.25, slab = (v0: number, v1: number): void => { m.lean([U - D, v0, U + D, v1], top + 0.2, top - 1.1, 'u', { ...C, over: 0.04 }); }; slab(V - 1.2, V - 0.72); slab(V + 0.72, V + 1.2); for (const x of [U - D + 0.12, U + D - 0.2]) { const f = x < U ? face([x, V + 0.75], [x, V - 0.75]) : face([x, V - 0.75], [x, V + 0.75]); m.panel('stone', f, 0, f.len, m.h(top * 0.52), m.h(top - (x < U ? 0.1 : 1)), 0, '#1d1b1a', 1, PLAIN); for (let y = top * 0.52; y < top - (x < U ? 0.4 : 1.3); y += 0.26) m.slab('stone', f, 0, f.len, m.h(y), m.h(y + 0.08), 0, 0.08, '#3d3937', 1, false); } m.slab('stone', face([U - D, V - 0.75], [U - D, V + 0.75]), 0, 1.5, m.h(top * 0.52 - 0.25), m.h(top * 0.52), -2 * D, 0, '#a59c8c'); }
  return m;
}
export const fossum = (site: Site): House => twins(site, { u: 7.5, lobby: false, tower: [24.3, 3.4, 9] });
export const ellingsrud = (site: Site): House => twins(site, { u: 6.8, lobby: true, tower: [22.4, -13.9, 10.4] });

/** Three halls behind each other, each a step higher than the last, with a roof that falls to one side only and a lower one along the other. */
export function stepped(site: Site, o: { depth: number; tower?: readonly [number, number] }): House {
  const m = new House(site), C = { wall: '#a87f6c', layer: 'brick', roof: '#3f3d3d', metal: true, edge: '#33302f', over: 0.12 } as const, RED = '#8e3a2c', DARK = '#29231f'; m.deep = o.depth;
  const a = m.lean([-14.9, 5.3, 2.8, 21.8], 5.2, 12.4, 'u', C), b = m.lean([-12.65, -6.7, 2.8, 5.4], 4.7, 11.2, 'u', C), c = m.lean([-10.45, -15.5, 2.8, -6.6], 3.8, 9.2, 'u', C);
  const p = m.lean([2.7, 5.4, 8.65, 20], 6.6, 4, 'u', C), q = m.lean([8.5, 5.4, 10.3, 14.6], 4.1, 3.4, 'u', C), r = m.lean([2.7, -6.7, 8.5, 5.4], 6.4, 3.6, 'u', C), s = m.lean([2.7, -15, 11.45, -6.6], 6.6, 3.9, 'u', C), w = m.lean([4, -21.7, 15.9, -14], 5.3, 4.8, 'u', C); m.lean([-15.95, 17.4, -14.8, 19.6], 4.6, 5.2, 'u', C);
  // Windows with red bars in the steps, a tall strip at the corner and a cross of three bars.
  for (const [f, y0, y1] of [[a[1], 7.4, 11.6], [b[1], 7.2, 10.5], [c[1], 6.9, 8.5]] as const) { const n = Math.floor(f.len / 3.2); m.panel('stone', f, 0.5, f.len - 1.2, m.h(y0), m.h(y1), 0.02, DARK, 1, PLAIN); m.lights(f, 0.6, f.len - 1.3, n * 2, 1.3, y0 + 0.1, y1 - 0.1, PANE.nine, RED); }
  { const f = a[2]; m.panel('stone', f, 0.5, 1.2, m.h(0.4), m.h(11.4), 0.03, DARK, 1, PLAIN); m.lights(f, 0.55, 1.15, 1, 0.5, 0.6, 11.2, PANE.strip, RED); const x = 4.6; m.slab('stone', f, x - 0.13, x + 0.13, m.h(6.4), m.h(9.4), 0, 0.12, RED); for (const [y, d] of [[8.6, 0.9], [7.9, 0.9]]) { m.slab('stone', f, x - d, x + d, m.h(y), m.h(y + 0.16), 0, 0.12, RED); } for (const d of [-0.9, 0.9]) m.slab('stone', f, x + d - 0.1, x + d + 0.1, m.h(7.5), m.h(9), 0, 0.12, RED); }
  for (const [f, n] of [[a[3], 7], [b[3], 5], [c[3], 4]] as const) m.lights(f, 1, f.len - 1, n, 1.1, 0.8, 2.6, PANE.nine, RED); m.lights(a[2], 6, 16.5, 7, 0.8, 0.8, 2, PANE.nine, RED); m.lights(w[0], 1, 11, 4, 1.2, 0.8, 2.6, PANE.nine, RED); m.lights(w[1], 1, 7, 3, 1.2, 0.8, 2.6, PANE.nine, RED); m.lights(q[1], 1, 8.4, 3, 1.1, 0.7, 2.2, PANE.nine, RED); m.lights(p[2], 1.2, 4.6, 2, 1, 0.8, 2.4, PANE.nine, RED); m.lights(s[1], 0.6, 7.6, 3, 1.1, 0.7, 2.2, PANE.nine, RED);
  if (o.depth > 5) for (const [f, n] of [[a[3], 9], [a[2], 9]] as const) m.lights(f, 1, f.len - 1, n, 0.9, -2.8, -1.4, PANE.nine, RED);
  { const f = r[1]; m.panel('stone', f, 2, 7.6, m.h(-0.3), m.h(2.5), 0.05, RED, 1, PLAIN); m.bays(f, 2.1, 7.5, m.h(0.1), m.h(2.4), 1.1, PANE.front, 0.08); m.porch(f, 1.4, 8.2, 2.95, 2.4, C.roof, DARK); }
  if (o.tower) {
    const [U, V] = o.tower, R = 1.75, P = '#2f2a28'; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.box('stone', [U + i * R - 0.13, V + j * R - 0.13, U + i * R + 0.13, V + j * R + 0.13], m.h(-2), m.h(8.6), P);
    for (const f of walls(box(U - R, V - R, U + R, V + R))) { for (const y of [0.3, 4.3]) { m.rake('stone', f, [0, m.h(y + 0.2)], [f.len, m.h(y + 3.8)], 0.2, -0.06, 0.06, P); m.rake('stone', f, [0, m.h(y + 3.8)], [f.len, m.h(y + 0.2)], 0.2, -0.06, 0.06, P); } for (const y of [0.2, 4.1, 8.3]) m.slab('stone', f, -0.1, f.len + 0.1, m.h(y), m.h(y + 0.22), -0.1, 0.1, P); }
    for (const f of walls(box(U - 1.95, V - 1.95, U + 1.95, V + 1.95))) { for (let k = 0; k <= 6; k++) { m.slab('stone', f, 0, f.len, m.h(8.6 + k * 0.7), m.h(8.72 + k * 0.7), -0.08, 0.04, RED); m.slab('stone', f, (k / 6) * (f.len - 0.12), (k / 6) * (f.len - 0.12) + 0.12, m.h(8.6), m.h(12.9), -0.08, 0.04, RED); } } m.box('stone', [U - 1.95, V - 1.95, U + 1.95, V + 1.95], m.h(8.4), m.h(8.6), P); m.cap(box(U - 1.95, V - 1.95, U + 1.95, V + 1.95), m.h(12.9), RED); m.lathe('stone', [U, V], [[0.75, m.h(9.6)], [0.6, m.h(10.2)], [0.42, m.h(10.9)], [0, m.h(11.1)]], '#6f5b34', 10); m.post(U, V, m.h(11), m.h(12.9), 0.06, P, 5); m.block([U - R, V - R, U + R, V + R], m.h(-2), m.h(12.9));
  }
  return m;
}
export const stovner = (site: Site): House => stepped(site, { depth: 7, tower: [18, 6.4] });

/** A broad gable with a great arch between two wings that slant forward, all of yellow-brown brick with blue woodwork. */
export function arched(site: Site, o: { wall: string; roof: string; paint: string; boards?: string }): House {
  const m = new House(site), C = { wall: o.wall, layer: 'brick', roof: o.roof, edge: '#35373b', over: 0.2 } as const, STONE = o.boards ? o.wall : '#cfc6b2', BLUE = o.paint;
  const n = m.pitched([-8.7, -9.4, 10.2, 9.2], 6.6, 11.5, 'u', C); m.hipped([-13.1, -4.9, -8.6, 4.7], 8.2, 10.6, { ...C, over: 0.1 }, undefined, 2);
  for (const s of [-1, 1]) { const f = s < 0 ? face([-13.05, -5], [-8.7, -9.45]) : face([-8.8, 9.2], [-13, 4.7]); m.panel('brick', f, 0, f.len, m.h(-4), m.h(7), 0, C.wall); m.quad('top', ...((s < 0 ? [[-13.05, m.h(7), -5], [-8.7, m.h(7), -9.4], [-8.7, m.h(8.8), -4.9], [-8.7, m.h(8.8), -4.9]] : [[-8.8, m.h(7), 9.2], [-13, m.h(7), 4.7], [-8.7, m.h(8.8), 4.7], [-8.7, m.h(8.8), 4.7]]) as [Point, Point, Point, Point]), C.roof, PLAIN); m.lights(f, 1.4, f.len - 1.4, 2, 0.9, 1, 3.4, PANE.one, BLUE); }
  // The wings, with a slanting wall beside the front.
  for (const s of [-1, 1]) {
    const P: Plan = s > 0 ? [[-5.6, 9.1], [10.25, 8.6], [13.2, 12], [13.2, 15.75], [-5.6, 15.6]] : [[-5.6, -15.8], [13.4, -15.8], [13.4, -12.1], [10.2, -8.8], [-5.6, -9.3]], w = m.shell(P, 6.9, C), M = 12.2 * s; m.block([-5.6, s > 0 ? 9 : -15.7, 11, s > 0 ? 15.7 : -9], m.h(-4), m.h(6.9));
    const e = (u: number, v: number, y: number): Point => [u, m.h(y), v], R: Point[] = [e(-5.8, M, 8.4), e(13.45, M, 8.4)], o = s > 0 ? 15.95 : -16, i = s > 0 ? 8.6 : -8.6; m.quad('top', ...((s > 0 ? [e(13.45, o, 6.9), e(-5.8, o, 6.9), R[0], R[1]] : [e(-5.8, o, 6.9), e(13.5, o, 6.9), R[1], R[0]]) as [Point, Point, Point, Point]), C.roof, PLAIN); m.quad('top', ...((s > 0 ? [e(-5.8, i, 7), e(10.3, i, 7), R[1], R[0]] : [e(10.3, i, 7), e(-5.8, i, 7), R[0], R[1]]) as [Point, Point, Point, Point]), C.roof, PLAIN);
    // Gables: one at the back, one at the front that turns the corner.
    const back = w[4], front = s > 0 ? w[2] : w[1], slant = s > 0 ? w[1] : w[2]; m.shape('brick', back, [[0, m.h(6.9)], [back.len, m.h(6.9)], [back.len / 2, m.h(8.4)]], 0, C.wall); m.shape('brick', front, s > 0 ? [[0, m.h(6.9)], [front.len, m.h(6.9)], [0, m.h(8.4)]] : [[0, m.h(6.9)], [front.len, m.h(6.9)], [front.len, m.h(8.4)]], 0, C.wall); m.shape('brick', slant, s > 0 ? [[0, m.h(6.9)], [slant.len, m.h(6.9)], [slant.len, m.h(8.4)]] : [[0, m.h(6.9)], [slant.len, m.h(6.9)], [0, m.h(8.4)]], 0, C.wall);
    const side = s > 0 ? w[3] : w[0]; m.lights(side, 1.2, side.len - 1.2, 5, 1.3, 3.8, 5.3, PANE.nine, BLUE); m.lights(side, 1.2, side.len - 1.2, 5, 1.3, 0.7, 2.5, PANE.nine, BLUE); m.lights(back, 0.8, back.len - 0.8, 2, 1.2, 0.8, 2.6, PANE.nine, BLUE);
  }
  { // The front, seen from the square: a tall arch in the middle, small arches and half-moons beside it.
    const f = n[1], x = f.len / 2; if (o.boards) { m.shape('stone', f, [[0, m.h(3.4)], [f.len, m.h(3.4)], [f.len, m.h(6.6)], [x, m.h(11.4)], [0, m.h(6.6)]], 0.02, o.boards); m.slab('brick', f, 0, f.len, m.h(3.3), m.h(3.5), 0, 0.08, o.wall); }
    const arch = (c: number, w: number, y0: number, y1: number, out: number, css: string): void => { const r = w / 2, pts: [number, number][] = [[c - r, m.h(y0)], [c + r, m.h(y0)]]; for (let k = 0; k <= 12; k++) pts.push([c + r * Math.cos((k / 12) * Math.PI), m.h(y1 - r + r * Math.sin((k / 12) * Math.PI))]); m.shape('stone', f, pts, out, css); };
    arch(x, 5.4, -0.3, 6.9, 0.03, STONE); arch(x, 4.5, -0.3, 6.45, 0.06, '#2c4a5c'); m.lights(f, x - 2.1, x + 2.1, 4, 0.9, 3.1, 4.1, PANE.sky, BLUE, 0.09); m.lights(f, x - 1.7, x + 1.7, 3, 0.95, 4.3, 5.4, PANE.sky, BLUE, 0.09); m.panel('stone', f, x - 2.2, x + 2.2, m.h(2.5), m.h(3), 0.1, BLUE, 1, PLAIN); m.bays(f, x - 2.1, x + 2.1, m.h(0), m.h(2.45), 1.05, PANE.front, 0.1);
    for (const s of [-1, 1]) { const c = x + s * 4.9, r = 1.25, half = (q: number, out: number, css: string): void => { const pts: [number, number][] = []; for (let k = 0; k <= 10; k++) pts.push([c + q * Math.cos((k / 10) * Math.PI), m.h(4.6) + q * Math.sin((k / 10) * Math.PI)]); m.shape('stone', f, pts, out, css); }; half(r, 0.04, BLUE); half(r - 0.14, 0.06, '#2c3f4c'); for (const d of [-0.4, 0.4]) m.slab('stone', f, c + d - 0.04, c + d + 0.04, m.h(4.6), m.h(5.55), 0, 0.1, BLUE); for (const d of [-1.15, 1.15]) { arch(c + d, 1.9, 0, 2.65, 0.04, '#5d4a3e'); arch(c + d, 1.7, 0, 2.5, 0.06, '#34505f'); m.panel('stone', f, c + d - 0.85, c + d + 0.85, m.h(0), m.h(0.8), 0.08, BLUE, 1, PLAIN); } }
    { const pts: [number, number][] = Array.from({ length: 14 }, (_, k) => [x + 0.5 * Math.cos((k / 14) * Math.PI * 2), m.h(9.4) + 0.5 * Math.sin((k / 14) * Math.PI * 2)]); m.shape('stone', f, pts, 0.05, BLUE); } m.post(12.2, -0.1, m.h(-1), m.h(8), 0.05, '#55595c', 5);
  }
  m.loft(box(-2.4, -1.4, 0.4, 1.4), m.h(11.2), box(-2.4, -1.4, 0.4, 1.4), m.h(11.8), '#8ba2ab', false); m.spire(box(-2.4, -1.4, 0.4, 1.4), m.h(11.8), m.h(13), '#a9c6d1');
  return m;
}
export const romsas = (site: Site): House => arched(site, { wall: '#c9a487', roof: '#3d3f43', paint: '#6fa6c9' });
export function romsasbells(site: Site): House {
  const m = new House(site), C = { wall: '#b8957b', layer: 'brick' } as const, GREEN = '#7b9b98', T = box(-1.4, -1.4, 1.4, 1.4);
  m.shell(T, 6.6, C); m.cap(T, m.h(6.6), GREEN); m.block([-1.4, -1.4, 1.4, 1.4], m.h(-3), m.h(9.4));
  for (const f of m.shell(box(-1.2, -1.2, 1.2, 1.2), 9.3, { wall: '#3c4746' }, 6.6)) { for (let k = 0; k < 8; k++) m.slab('stone', f, 0.3, 2.1, m.h(6.95 + k * 0.27), m.h(7.08 + k * 0.27), 0, 0.06, '#93aaa5', 1, false); for (const [a, b, c, d] of [[0, 2.4, 6.6, 6.85], [0, 2.4, 9.05, 9.3], [0, 0.26, 6.6, 9.3], [2.14, 2.4, 6.6, 9.3]]) m.slab('stone', f, a, b, m.h(c), m.h(d), 0, 0.1, GREEN); m.rake('stone', f, [0.2, m.h(7)], [2.2, m.h(9.1)], 0.22, 0, 0.09, GREEN); m.rake('stone', f, [0.2, m.h(9.1)], [2.2, m.h(7)], 0.22, 0, 0.09, GREEN); }
  m.spire(box(-1.5, -1.5, 1.5, 1.5), m.h(9.3), m.h(11.1), GREEN); m.post(0, 0, m.h(11), m.h(12.1), 0.03, '#3e4443', 5); m.lathe('stone', [0, 0], [[0, m.h(11.3)], [0.11, m.h(11.4)], [0, m.h(11.52)]], '#3e4443', 6); return m;
}

export function hoybraten(site: Site): House {
  const m = new House(site), C = { wall: '#f2f1ec', roof: '#6d6156', edge: '#4b3629', over: 0.35 } as const, FRAME = '#3a332d';
  const n = m.pitched([-12.4, -9.3, 8, 1.5], 4.7, 11.3, 'u', C), p = m.pitched([-13.85, -7.1, -12.2, -0.5], 4, 8, 'u', C), s = m.pitched([-15.3, 3.3, -5.8, 9.3], 2.5, 5.2, 'v', C); m.lean([-12, 1.4, -7.7, 3.5], 4.4, 3.8, 'v', C); const l = m.flatted(box(4.8, -2.2, 15.3, 6), 3.6, { ...C, edge: '#e9e7e0', roof: '#5c5a57' });
  m.blind('stone', p[3], p[3].len / 2, 2.3, m.h(0), m.h(4.2), PANE.oak, '#e8e4da', 0.24); m.blind('stone', s[2], s[2].len / 2, 1.4, m.h(0), m.h(2.7), PANE.oak, '#e8e4da', 0.14); m.panel('stone', n[3], 5.1, 5.7, m.h(8.6), m.h(9.5), 0.04, FRAME, 1, PLAIN);
  m.lights(n[0], 1.6, 17.5, 6, 0.9, 1.7, 3.1, PANE.nine, FRAME); m.lights(l[2], 1, 9.6, 3, 0.9, 1.2, 2.5, PANE.nine, FRAME); m.lights(l[1], 1, 7, 2, 0.9, 1.2, 2.5, PANE.nine, FRAME); m.blind('stone', n[1], 5.4, 1, m.h(3.4), m.h(6.6), PANE.one, '#e0dcd2');
  // The ridge turret, with shutters for the bell and a long point of copper.
  { const U = -3.5, V = -3.9, R = 1.25, T = box(U - R, V - R, U + R, V + R), G = '#5b7a6b'; for (const f of m.shell(T, 13.1, { wall: G }, 9)) { m.blind('stone', f, R, 0.75, m.h(11.3), m.h(12.5), PANE.dark, '#4d695c', 0.1); m.slab('stone', f, -0.4, f.len + 0.4, m.h(12.95), m.h(13.15), -0.2, 0.42, G); } m.loft(box(U - 1.65, V - 1.65, U + 1.65, V + 1.65), m.h(13.15), ngon(U, V, 0.95, 4, Math.PI / 4).map(([a, b]): [number, number] => [U + (a - U) * 1.05, V + (b - V) * 1.05]), m.h(14.4), COPPER, false); m.spire(box(U - 0.7, V - 0.7, U + 0.7, V + 0.7), m.h(14.4), m.h(23), COPPER); m.post(U, V, m.h(22.8), m.h(24.6), 0.04, '#4d4a3c', 5); }
  m.box('stone', [4.4, -4.5, 5.2, -3.4], m.h(10.6), m.h(12), '#8b7f74'); return m;
}

/** A hall of brick with a band of windows under a dark roof, and a tower of two slabs with a lattice of steel between them. */
export function bredtvet(site: Site): House {
  const m = new House(site), C = { wall: '#d48f70', layer: 'brick', edge: '#2c2a2a', roof: '#5f6162' } as const, FRAME = '#3c342f', STEEL = '#8f9596';
  const h = m.lean([3.6, -10.9, 27.2, 9.3], 10.5, 8.9, 'v', { ...C, roof: '#3a3a3b', metal: true }), l = m.flatted([[-5, 2], [3.7, 2], [3.7, 13.8], [-5, 11.3]], 3.5, C), g = m.flatted(box(-28, 9.7, -4.9, 15.1), 3.3, C), k = m.flatted([[-23.1, -0.7], [-12.2, -0.7], [-12.2, -5.7], [-6.4, -5.7], [-6.4, 9.8], [-22.5, 9.8], [-22.5, 7.9], [-23.1, 7.9]], 4.1, C), w = m.flatted(box(-6.4, -15.1, 3.8, 2.1), 6.2, C); m.flatted(box(3.6, 7.5, 11.5, 13.8), 3.6, C); m.flatted(box(21, -14.8, 27, -10.8), 4.2, C);
  { const f = h[0]; m.panel('stone', f, 0, f.len, m.h(8.9), m.h(10.3), 0.03, '#2c2a2a', 1, PLAIN); m.lights(f, 0.2, f.len - 0.2, 13, 1.45, 9, 10.1, PANE.sky); m.lights(f, 21.4, 22.6, 1, 0.9, 5.2, 7, PANE.dark, FRAME); m.panel('brick', f, 10, 20.6, m.h(-0.4), m.h(5.6), 0.12, '#cd886a'); }
  m.lights(l[2], 0.8, 8, 3, 1.5, 0.8, 2.6, PANE.wide, FRAME); m.lights(g[2], 1, 22, 9, 1.5, 0.9, 2.5, PANE.wide, FRAME); m.lights(g[0], 1, 5, 2, 1.5, 0.9, 2.5, PANE.wide, FRAME); m.lights(k[0], 1, 10, 4, 1.5, 0.9, 2.5, PANE.wide, FRAME); m.lights(k[7], 1, 7.6, 3, 1.5, 0.9, 2.5, PANE.wide, FRAME); for (const y of [0.9, 3.7]) { m.lights(w[0], 0.8, 9.4, 4, 1.5, y, y + 1.4, PANE.wide, FRAME); m.lights(w[3], 1, 9, 4, 1.5, y, y + 1.4, PANE.wide, FRAME); }
  // The tower.
  { const [u0, u1, v0, v1, T] = [28.1, 30.7, -15.4, -12.4, 17.4]; m.flatted(box(u0, v0, u0 + 0.5, v1), T, { ...C, edge: C.wall }); m.flatted(box(u1 - 0.5, v0, u1, v1), T, { ...C, edge: C.wall }); for (const f of [face([u0 + 0.5, v0 + 0.3], [u1 - 0.5, v0 + 0.3]), face([u1 - 0.5, v1 - 0.3], [u0 + 0.5, v1 - 0.3])]) { m.panel('stone', f, 0, f.len, m.h(-1), m.h(2.2), 0, '#26282a', 1, PLAIN); for (let y = 2.2; y < 16.6; y += 2) { m.rake('stone', f, [0, m.h(y + 0.1)], [f.len, m.h(y + 2)], 0.1, -0.05, 0.05, STEEL); m.rake('stone', f, [0, m.h(y + 2)], [f.len, m.h(y + 0.1)], 0.1, -0.05, 0.05, STEEL); m.slab('stone', f, 0, f.len, m.h(y), m.h(y + 0.1), -0.06, 0.06, '#33383a'); } for (const x of [0.02, 0.55, 1, 1.5]) m.slab('stone', f, x, x + 0.07, m.h(2.2), m.h(T - 0.2), -0.12, -0.05, '#26282a', 1, false); m.slab('stone', f, 0, f.len, m.h(T - 1), m.h(T - 0.1), -0.1, 0, '#26282a'); }
    m.lathe('stone', [29.4, -13.9], [[0.5, m.h(12.6)], [0.4, m.h(13.1)], [0.28, m.h(13.6)], [0, m.h(13.75)]], '#5b5136', 10); m.block([u0, v0, u1, v1], m.h(-4), m.h(T)); m.post(u0 + 0.25, -13.9, m.h(T), m.h(T + 3), 0.09, '#c9cccb', 4); m.slab('stone', face([u0 + 0.25, -14.7], [u0 + 0.25, -13.1]), 0, 1.6, m.h(T + 1.9), m.h(T + 2.1), -0.08, 0.08, '#c9cccb'); }
  return m;
}
