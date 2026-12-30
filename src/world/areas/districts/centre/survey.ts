/** Norges geografiske oppmåling in St. Olavs gate, from 1879: a long pale front between two round corners, with a taller middle, and wings behind. The backs are guessed. */
import type { Site } from '../../churches/plan';
import type { Plan } from '../../../jernbanetorget/kit';
import { PLAIN } from '../../../jernbanetorget/kit';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function survey(site: Site): House {
  const m = new House(site), W = '#d9d2bd', TRIM = '#e6e0cf', FRAME = '#38352f', ROOF = '#6f7478', C: Coat = { wall: W, roof: ROOF, edge: TRIM, over: 0.45 }, H = (y: number): number => m.h(y); m.deep = 3;
  type Wall = ReturnType<House['shell']>[number];
  /** A body on four corners under a roof with its ridge from the last side to the second; `in0`, `in1`: how far the ridge ends inside them. */
  const wing = (q: Plan, eaves: number, ridge: number, in0: number, in1: number): Wall[] => {
    const w = m.shell(q, eaves, C), mid = (a: readonly number[], b: readonly number[]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], a = mid(q[3], q[0]), b = mid(q[1], q[2]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], A: [number, number, number] = [a[0] + d[0] * in0, a[1] + d[1] * in0, ridge], B: [number, number, number] = [b[0] - d[0] * in1, b[1] - d[1] * in1, ridge], o = 0.45;
    const e = q.map(([u, v], i): [number, number, number] => { const s = i === 0 || i === 3 ? -o : o, t = i < 2 ? -o : o; return [u + d[0] * s - d[1] * t, v + d[1] * s + d[0] * t, eaves + 0.08]; }); m.tilt([e[0], e[1], B, A], ROOF); m.tilt([e[1], e[2], B], ROOF); m.tilt([e[2], e[3], A, B], ROOF); m.tilt([e[3], e[0], A], ROOF);
    for (const f of w) m.slab('stone', f, -o, f.len + o, H(eaves - 0.12), H(eaves + 0.1), o - 0.1, o + 0.02, TRIM); m.prism(q, H(-3), H(eaves)); return w;
  };
  /** Bands, and two rows of windows: plain ones below and round ones above. */
  const dress = (f: Wall, x0: number, x1: number, n: number, top = 11.9, wide = 1.15): void => {
    m.panel('stone', f, 0, f.len, H(-3), H(0.9), 0.08, '#a39d92', 1, PLAIN); m.slab('stone', f, 0, f.len, H(0.9), H(1.1), 0, 0.16, TRIM); m.slab('stone', f, 0, f.len, H(5.2), H(5.7), 0, 0.16, TRIM); m.slab('stone', f, 0, f.len, H(top - 0.75), H(top - 0.1), 0, 0.24, TRIM);
    for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) / n) * (x1 - x0); m.lights(f, x - wide / 2 - 0.03, x + wide / 2 + 0.03, 1, wide, 1.9, 4.2, PANE.nine, FRAME); m.slab('stone', f, x - wide / 2 - 0.25, x + wide / 2 + 0.25, H(4.4), H(4.6), 0, 0.18, TRIM); m.arched(f, x, wide, 6.4, 9.3, PANE.nine, TRIM, 0.07); m.panel('glass', f, x - 0.45, x + 0.45, H(-0.1), H(0.6), 0.1, '#ffffff', 0.6, PANE.dark); }
  };
  const plain = (f: Wall, n: number, y: readonly number[]): void => { for (const b of y) m.lights(f, 0.6, f.len - 0.6, n, 1.1, b, b + 2.1, PANE.nine, FRAME); };
  // The front: a long wing on each side of the middle, and the wings behind the corners.
  const l = wing([[-11.3, -4.8], [-11.3, 8], [-20.4, 8], [-20.4, -4.8]], 11.9, 14.3, -3, -3), r = wing([[-10.9, -31.5], [-10.9, -16.8], [-19.8, -16.8], [-19.8, -31.5]], 11.9, 14.3, -3, -3); dress(l[2], 1.6, 12.6, 5); dress(r[2], 0.2, 11.2, 5); plain(l[0], 4, [2, 7]); plain(r[0], 3, [2, 7]);
  const a = wing([[-19, -34.6], [10.5, -34.6], [10.5, -26.4], [-19, -26.4]], 12, 14.2, 0, 4); plain(a[0], 10, [2, 6.8]); plain(a[1], 3, [2, 6.8]); plain(a[2], 8, [2, 6.8]);
  const b = wing([[-13.6, 5.6], [6.6, 19.7], [2.2, 25.9], [-18, 12.2]], 12, 14.2, 0, 3); plain(b[0], 6, [2.4, 7]); plain(b[2], 8, [2, 6.8]); const low = wing([[8.8, 16.7], [24.2, 27.2], [18.2, 35.9], [2.8, 25.4]], 7, 9.3, 0, 4); plain(low[0], 6, [3]); plain(low[1], 3, [3]); plain(low[2], 6, [3]);
  // The round corners, each with a roof like a hat.
  for (const [cu, cv, a0] of [[-20.2, 9.9, 2.2], [-19.2, -31.8, 4.08]] as const) { const n = 20, P = Array.from({ length: n }, (_, i): [number, number] => [cu + 4.1 * Math.cos((i / n) * 2 * Math.PI), cv + 4.1 * Math.sin((i / n) * 2 * Math.PI)]), w = m.shell(P, 12.3, C); m.prism(P, H(-3), H(12.3)); m.lathe('top', [cu, cv], [[4.6, H(12.25)], [0.15, H(15.3)], [0.05, H(16.4)]], ROOF, n);
    for (const f of w) { m.panel('stone', f, 0, f.len, H(-3), H(0.9), 0.06, '#a39d92', 1, PLAIN); for (const [y0, y1, o] of [[0.9, 1.1, 0.16], [5.2, 5.7, 0.16], [11.1, 11.8, 0.24], [12, 12.32, 0.5]]) m.slab('stone', f, -0.03, f.len + 0.03, H(y0), H(y1), 0, o, TRIM); }
    for (const k of [-0.95, 0, 0.95]) { const i = Math.round(((a0 + 0.95 * (a0 > 3 ? 0 : 0) + k * 1) / (2 * Math.PI)) * n) % n, f = w[i]; m.lights(f, 0.05, f.len - 0.05, 1, 0.95, 1.9, 4.2, PANE.nine, FRAME, 0.05); m.arched(f, f.len / 2, 1, 6.4, 9.3, PANE.nine, TRIM, 0.07); } }
  // The middle: a storey more, pilasters, the door with the name over it, and a railing on top of the roof.
  { const w = m.shell(box(-22, -16.9, -9.2, -4.6), 16.6, C), f = w[3], x = f.len / 2; m.block([-22, -16.9, -9.2, -4.6], H(-3), H(16.6)); m.loft(box(-22.5, -17.4, -8.7, -4.1), H(16.6), box(-17.4, -12.5, -13.8, -9), H(19.6), ROOF); m.cap(box(-17.4, -12.5, -13.8, -9), H(19.6), ROOF); for (const g of w) { m.slab('stone', g, -0.5, g.len + 0.5, H(16.3), H(16.65), 0.3, 0.52, TRIM); m.slab('stone', g, 0, g.len, H(15.4), H(16.2), 0, 0.26, TRIM); m.slab('stone', g, 0, g.len, H(10.7), H(11.1), 0, 0.2, TRIM); }
    for (const g of m.shell(box(-17.4, -12.5, -13.8, -9), 20.4, { wall: TRIM }, 19.5)) { m.slab('stone', g, 0, g.len, H(20.35), H(20.5), -0.12, 0.08, TRIM); } m.cap(box(-17.4, -12.5, -13.8, -9), H(20.4), ROOF); m.post(-15.6, -10.75, H(20.4), H(25.5), 0.05, '#e8e6e0', 5);
    m.panel('stone', f, 0, f.len, H(-3), H(0.9), 0.08, '#a39d92', 1, PLAIN); m.slab('stone', f, 0, f.len, H(5.2), H(5.8), 0, 0.55, TRIM); for (const p of [0.9, 4.05, 8.25, 11.4]) { m.slab('stone', f, p - 0.4, p + 0.4, H(5.8), H(10.7), 0, 0.2, TRIM); m.slab('stone', f, p - 0.4, p + 0.4, H(11.1), H(15.4), 0, 0.2, TRIM); } for (const p of [1.5, 10.8]) { m.slab('stone', f, p - 1.35, p + 1.35, H(-3), H(5.2), 0, 0.4, W); m.slab('stone', f, p - 0.55, p + 0.55, H(2.1), H(4.3), 0.4, 0.47, TRIM); }
    for (const p of [2.45, 6.15, 9.85]) { m.arched(f, p, 1.2, 6.4, 9.6, PANE.nine, TRIM, 0.07); m.arched(f, p, 1.15, 11.8, 14.6, PANE.nine, TRIM, 0.07); } for (const p of [3.9, 8.4]) m.arched(f, p, 0.9, 1.6, 4, PANE.dark, TRIM, 0.07); m.arched(f, x, 1.9, 0, 4.3, '#3b2a2a', TRIM, 0.12); m.slab('stone', f, x - 1.6, x + 1.6, H(4.55), H(5.15), 0, 0.42, '#2b2a28'); m.sign(f, x, 4.73, 0.2, 'NORGES GEOGRAFISKE OPMAALING', '#e9e4d6', { middle: true, out: 0.45 }); for (let i = 0; i < 4; i++) m.slab('stone', f, x - 1.5, x + 1.5, H(-3), H(-0.02 - i * 0.16), i * 0.33, (i + 1) * 0.33, '#96908a');
    for (const g of [w[0], w[2]]) m.arched(g, 2.4, 1.1, 11.8, 14.6, PANE.nine, TRIM, 0.07); }
  // The hall behind the middle.
  const h = m.pitched([-9.3, -16.4, 3.2, -4.2], 8.9, 11.4, 'u', C); plain(h[0], 5, [2.5, 6]); plain(h[2], 5, [2.5, 6]); const e = m.hipped([3.2, -17.5, 10.6, -2.8], 7.8, 9.9, C); plain(e[1], 5, [2.6]); return m;
}
