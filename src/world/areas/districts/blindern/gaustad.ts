/** The institutes above the campus: Meteorologisk institutt (1940) with Tallhall (Pir II, 2011) beside it, and Harald Schjelderups hus, for the psychologists. */
import { PLAIN, type Plan } from '../../../jernbanetorget/kit';
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';
import { rows, strips } from './campus';

/** Meteorologisk institutt: brown brick, and a tower with dishes that listen to the weather satellites. */
export function weather(site: Site): House {
  const m = new House(site), B: Coat = { wall: '#cf9d8c', layer: 'brick', edge: '#5d4a42', roof: '#6c6f6c' }, PALE = '#ece8dd', SHED: Coat = { wall: '#4a4d4c', edge: '#3a3d3c', roof: '#74787a' };
  const a = m.flatted(box(-16.6, -7, 22.5, 8.2), 14.9, { ...B, over: 0.4 }), t = m.flatted(box(22.5, -9.2, 34.2, 11.9), 20, B), u = m.flatted(box(23, -1.6, 33.6, 8.6), 24.8, B, 19.8), l = m.flatted(box(-34.2, -11.9, -22.2, 0.1), 9.1, B), k = m.flatted(box(-22.4, -6, -16.5, -0.4), 7.9, B);
  for (const f of [a[0], a[2], a[3]]) { rows(m, f, 1.4, 4, 2.9, 1.5, 1.5, 2.45, PANE.room, PALE, 0.7); m.panel('stone', f, 0, f.len, m.h(12.7), m.h(14.5), 0.05, '#cfcabd', 1, PLAIN); const n = Math.round(f.len / 2.45); m.lights(f, 0.7, f.len - 0.7, n, 1.7, 12.9, 14.3, PANE.wide, undefined, 0.08); }
  for (const f of t) { rows(m, f, 4.4, 5, 3.05, 1.4, 1.5, 2.9, PANE.room, PALE); m.panel('stone', f, 0.4, f.len - 0.4, m.h(-0.4), m.h(3.4), 0.04, '#3c3632', 1, PLAIN); for (let i = 0; i <= Math.round(f.len / 2.9); i++) { const x = 0.45 + (i * (f.len - 0.9)) / Math.round(f.len / 2.9); m.slab('stone', f, x - 0.4, x + 0.4, m.h(-1), m.h(3.6), 0, 0.2, '#c9b8a4'); } }
  for (const f of u) m.lights(f, 1, f.len - 1, 3, 1.4, 21.4, 23, PANE.room, PALE); for (const f of [l[0], l[2], l[3], l[1]]) rows(m, f, 1.4, 2, 3.4, 1.4, 1.6, 2.7, PANE.room, PALE); for (const f of [k[0], k[2]]) rows(m, f, 1.4, 2, 3, 1.4, 1.5, 2.6, PANE.room, PALE);
  m.flatted(box(-12, -0.8, 22.5, 2.7), 16, SHED, 14.7); m.flatted(box(25, 1, 29, 6), 25.6, { ...SHED, wall: '#6a4335' }, 24.6);
  for (const [x, y, z] of [[31, 6, 25], [31, -6, 20.2]]) { m.post(x, y, m.h(z - 0.4), m.h(z + 1), 0.12, '#c9cdcd', 6); m.tilt(Array.from({ length: 12 }, (_, i): [number, number, number] => [x + 1.2 * Math.cos((i / 6) * Math.PI), y + 0.9 * Math.sin((i / 6) * Math.PI), z + 1.5 + 0.7 * Math.sin((i / 6) * Math.PI)]), '#eef0ef'); } return m;
}

/** Tallhall: pale brown stone that leans up into a tower at each end, with square windows strewn over it. */
export function tallhall(site: Site): House {
  const m = new House(site), W = '#a8968a', C: Coat = { wall: W, edge: '#8f7f74', roof: '#7a786f', over: 0 }, a: Plan = [[-4, 6], [-8.4, 5], [-4.2, -24.7], [9.4, -22.5], [9.5, -18.9], [5.4, -1.7], [17, 3.3], [17, 11], [12.8, 10], [8, 7]]; m.deep = 5;
  const w = m.flatted(a, 6.6, C), n = m.flatted([[-22.9, 11.2], [-16, 11.5], [-16, 16], [13, 16], [13.3, 24.7], [-22.9, 24.7]], 5.2, C); m.flatted([[-16, 11.5], [-4.5, 11.9], [-4, 6], [8, 7], [12.8, 10], [13, 16], [-16, 16]], 2.4, { ...C, roof: '#7b8a5c' });
  const p: Plan = [[17, 3.3], [22.9, 5.8], [22.9, 12.2], [17, 11]], t = m.sided(p, [8.2, 11.9, 11.9, 8.2], C); m.tilt([[17, 3.3, 8.2], [22.9, 5.8, 11.9], [22.9, 12.2, 11.9], [17, 11, 8.2]], '#8f7f74');
  // Holes no bigger than a hand make a fine grid on the stone; the windows sit at any height.
  const spots = (f: Face, top: number, seed: number): void => { for (let y = 0.6; y < top - 0.2; y += 0.6) m.panel('stone', f, 0, f.len, m.h(y), m.h(y + 0.05), 0.014, '#8b7a6f', 1, PLAIN); let x = 0.8 + (seed % 3) * 0.5, i = seed; while (x + 2.2 < f.len) { const s = [1.1, 0.8, 2, 1.3, 0.7][i % 5], y = 0.7 + ((i * 7) % 6) * 0.55; if (y + s < top - 0.4) m.lights(f, x, x + s, 1, s, y, y + s, s > 1.7 ? PANE.curtain : PANE.sky, '#2e2a27'); x += s + [1.5, 0.7, 1.9, 1.1][(i * 3) % 4]; i++; } };
  w.forEach((f, i) => { if (i !== 6) spots(f, 6.6, i * 3 + 1); }); n.forEach((f, i) => spots(f, 5.2, i * 5 + 2)); [t[0], t[1], t[2]].forEach((f, i) => spots(f, i === 1 ? 11.5 : 8, i * 4 + 3)); return m;
}

/** Harald Schjelderups hus: long wings of pale concrete with strips of blue glass, and a new wing set askew in front. */
export function schjelderup(site: Site): House {
  const m = new House(site), W = '#b8a89d', C: Coat = { wall: W, edge: '#a39488', roof: '#6f716e' }, SHED: Coat = { wall: '#8b8580', edge: '#6d6966', roof: '#74787a' }; m.deep = 9;
  const a = m.flatted(box(-64, -19.9, 18, -2.3), 14.3, C), b = m.flatted(box(-64, -24.8, -29.6, -19), 14.4, C), t = m.flatted(box(16, -20, 24, -4), 20.2, C), e = m.flatted([[24, -23.1], [25, -24.2], [42.4, -24.2], [64.1, -23.1], [64.1, -11.7], [24, -11.8]], 11.9, C);
  for (const f of [a[0], a[2], a[3], b[0], b[3], e[1], e[2], e[3], e[4]]) if (f.len > 4) strips(m, f, 0.2, f.len > 0 && e.includes(f) ? 3 : 4, 3.45, { band: W, sill: 1.7, w: 3.6 }); for (const f of [t[0], t[2]]) strips(m, f, 0.2, 5, 3.6, { band: W, sill: 1.8, w: 3.6 }); m.lights(t[1], 1, 15, 4, 2.4, 13.4, 15.2, PANE.wide); m.lights(t[3], 1, 15, 4, 2.4, 16.4, 18.2, PANE.wide);
  m.flatted(box(-60, -17.6, -32, -6), 17.4, SHED, 14.1); m.flatted(box(-32, -14, 16, -6), 17.1, SHED, 14.1);
  const d = m.flatted([[17.8, -2.3], [27.7, -5.2], [31.1, -5.1], [38.7, 13.1], [26.5, 17.6], [22.2, 6.5], [16.8, 5.5]], 15.3, C), g = m.flatted([[16.8, 5.5], [22.2, 6.5], [26.5, 17.6], [38.6, 13.1], [40.7, 18.6], [33, 21.8], [31.9, 19], [17.9, 24.8], [15.4, 18.8], [18.2, 17.7], [16, 12.2], [18.7, 11.1]], 5.3, C); m.flatted([[23.5, 4], [30.5, 1.5], [34.5, 11.5], [27, 14.5]], 16.9, SHED, 15.1);
  for (const f of [d[2], d[3], d[4]]) { m.panel('stone', f, 0, f.len, m.h(-1), m.h(3.9), 0.05, '#7f8a8e', 1, PLAIN); m.lights(f, 0.4, f.len - 0.4, Math.round(f.len / 2.6), 2.3, 0.2, 3.6, PANE.curtain); strips(m, f, 4.6, 3, 3.4, { band: W, sill: 1.6, w: 3.6 }); } for (const f of g) if (f.len > 3) m.lights(f, 0.4, f.len - 0.4, Math.round(f.len / 2.8), 2.2, 1, 3.4, PANE.wide, '#5f6567');
  const h = m.flatted([[-54, 2.5], [-51.4, 2.5], [-51.5, -2.3], [-30.7, -2.3], [-30.6, 3.7], [-20.5, 4.5], [-20.5, 19.4], [-52.5, 21.8]], 5.1, C); for (const f of h) if (f.len > 6) m.lights(f, 0.8, f.len - 0.8, Math.round(f.len / 3.2), 2.4, 1, 3.4, PANE.wide, '#5f6567'); for (let u = -48; u < -24; u += 6) m.box('stone', [u, 8, u + 3, 14], m.h(4.9), m.h(5.6), '#b4c2c8'); return m;
}
