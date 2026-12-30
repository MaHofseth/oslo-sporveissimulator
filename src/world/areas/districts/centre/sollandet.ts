/** Studenterhjemmet in Underhaugsveien, of 1875: a high house in yellow with a pointed gable in the middle, and balconies of iron towards its garden. The back is guessed. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

type Pt = [number, number];
export function sollandet(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), PALE = '#e6cda6', DEEP = '#d9b066', TRIM = '#efe0c4', LACE = '#dcc6ae', IRON = '#2b312f', C: Coat = { wall: PALE, roof: '#62676a', edge: TRIM, over: 0.12 };
  const w = m.pitched([-0.8, -9, 11.9, 8.8], 12.4, 17.5, 'v', C), g = m.pitched([-1.1, -3.4, 12.3, 3.4], 13.2, 17.7, 'u', { ...C, over: 0.18 }), mid = g[1], front = w[1];
  const pane = (f: Face, x: number, r: number, y0: number, y1: number, lace = true): void => { m.lights(f, x - 0.1, x + 0.1, 1, r, y0, y1, PANE.two, '#25403c', 0.04); if (lace) { m.slab('stone', f, x - r / 2 - 0.15, x + r / 2 + 0.15, H(y0 - 0.22), H(y0 - 0.1), 0, 0.14, TRIM); m.panel('stone', f, x - r / 2 - 0.05, x + r / 2 + 0.05, H(y0 - 0.6), H(y0 - 0.25), 0.05, LACE); } };
  /** A window or a niche with a pointed head. */
  const lancet = (f: Face, x: number, r: number, y0: number, y1: number, out: number, css: string): void => { const a = r / 2, s = y1 - r * 0.8, p: Pt[] = [[x - a, H(y0)], [x + a, H(y0)], [x + a, H(s)], [x + a * 0.8, H(s + r * 0.38)], [x + a * 0.42, H(s + r * 0.64)], [x, H(y1)], [x - a * 0.42, H(s + r * 0.64)], [x - a * 0.8, H(s + r * 0.38)], [x - a, H(s)]]; m.shape('stone', f, p, out, css); };
  /** A railing of thin bars round a balcony that stands `d` metres out. */
  const rail = (f: Face, x0: number, x1: number, y: number, d: number): void => { const p = (x: number, o: number): Pt => { const q = m.at(f, x, 0, o); return [q[0], q[2]]; }; for (const [a, b] of [[p(x0, 0), p(x0, d)], [p(x0, d), p(x1, d)], [p(x1, d), p(x1, 0)]]) { const e = House.face(a, b); for (const k of [0.08, 0.72, 0.95]) m.slab('stone', e, 0, e.len, H(y + k), H(y + k + 0.045), -0.02, 0.02, IRON); for (let x = 0; x <= e.len; x += 0.16) m.slab('stone', e, x - 0.012, x + 0.012, H(y), H(y + 0.97), -0.012, 0.012, IRON, 1, false); } };
  // The lowest floor is darker; bands go all the way round.
  for (const f of [...w, mid, g[3]]) { m.panel('stone', f, 0, f.len, H(-4), H(4.85), 0.02, DEEP); m.slab('stone', f, 0, f.len, H(4.85), H(5.1), 0, 0.12, TRIM); m.slab('stone', f, 0, f.len, H(1), H(1.12), 0, 0.08, DEEP); }
  for (const f of [w[1], w[3]]) { m.slab('stone', f, 0, f.len, H(11.55), H(12.05), 0, 0.06, LACE); m.slab('stone', f, 0, f.len, H(12.05), H(12.3), 0, 0.2, TRIM); }
  for (const f of [front, w[3]]) for (const v of [-7.15, -5.35, 5.35, 7.15]) { const x = f === front ? v + 9 : 8.8 - v; pane(f, x, 1.12, 1.95, 4); pane(f, x, 1.08, 5.75, 7.75); pane(f, x, 1.08, 9.05, 10.85); m.lights(f, x - 0.1, x + 0.1, 1, 0.9, 0.1, 0.75, PANE.dark, DEEP, 0.03); }
  for (const f of [front, w[3]]) for (const [a, b] of [[0.7, 5], [f.len - 5, f.len - 0.7]]) for (let x = a; x < b; x += 0.3) m.slab('stone', f, x, x + 0.15, H(11.15), H(11.32), 0, 0.09, TRIM);
  // The gable in the middle.
  const c = mid.len / 2; for (const [y0, y1] of [[1.95, 4], [5.75, 7.75], [9.05, 10.85]]) for (const s of [-1.75, 0, 1.75]) pane(mid, c + s, s ? 1.05 : 1.2, s ? y0 : y0 - 0.7, y1, s !== 0);
  for (const [r, y1, o, css] of [[4.9, 15.2, 0.03, TRIM], [4.6, 14.98, 0.045, PALE]] as const) lancet(mid, c, r, 11.4, y1, o, css); for (const s of [-1.7, 0, 1.7]) { lancet(mid, c + s, 1.2, 11.75, 13.6, 0.07, TRIM); lancet(mid, c + s, 0.9, 11.85, 13.42, 0.09, '#2c4a52'); m.panel('stone', mid, c + s - 0.02, c + s + 0.02, H(11.85), H(13.3), 0.1, '#1d2c30'); m.panel('stone', mid, c + s - 0.5, c + s + 0.5, H(11.45), H(11.7), 0.07, LACE); }
  for (const [r, o, css] of [[0.5, 0.07, TRIM], [0.36, 0.09, '#2c4a52']] as const) m.shape('stone', mid, Array.from({ length: 14 }, (_, i): Pt => [c + r * Math.cos((i / 7) * Math.PI), H(14.35) + r * Math.sin((i / 7) * Math.PI)]), o, css); m.sign(mid, c, 15.32, 0.22, 'Soli Deo gloria', '#7d6b52', { middle: true, out: 0.05, bold: 0.8 });
  // The veranda with its balcony on thin columns, the small balcony over it, and the steps to the garden.
  { const p = (x: number, o: number): Pt => { const q = m.at(mid, x, 0, o); return [q[0], q[2]]; }, a = p(c - 2.8, 0), b = p(c + 2.8, 1.5), R = (h: number, k: number, css: string): void => m.box('stone', [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])], H(h), H(k), css); R(-3, 1, '#b7a07a'); R(4.95, 5.15, IRON); m.block([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])], H(-3), H(1));
    for (const s of [-2.7, -0.95, 0.95, 2.7]) { const q = p(c + s, 1.42); m.post(q[0], q[1], H(1), H(4.95), 0.05, IRON, 6); } rail(mid, c - 2.75, c - 0.95, 1, 1.42); rail(mid, c + 0.95, c + 2.75, 1, 1.42); rail(mid, c - 2.75, c + 2.75, 5.15, 1.42);
    m.slab('stone', mid, c - 1.05, c + 1.05, H(8.2), H(8.35), 0, 0.95, IRON); rail(mid, c - 1, c + 1, 8.35, 0.9); for (let k = 0; k < 5; k++) m.slab('stone', mid, c - 0.9, c + 0.9, H(-1.5), H(1 - (k + 1) * 0.2), 1.5 + k * 0.3, 1.8 + k * 0.3, '#a89a84'); }
  // Gables with raised edges, and the towers of the stairs at both ends.
  for (const f of [w[0], w[2]]) { for (const [a, b] of [[[-0.1, 12.3], [f.len / 2, 17.75]], [[f.len / 2, 17.75], [f.len + 0.1, 12.3]]] as Pt[][]) m.rake('stone', f, [a[0], H(a[1])], [b[0], H(b[1])], 0.45, -0.35, 0.14, TRIM); for (const x of [0, f.len]) m.slab('stone', f, Math.max(-0.15, x - 0.55), Math.min(f.len + 0.15, x + 0.55), H(12), H(13.1), -0.4, 0.16, TRIM); for (const x of [2.2, f.len - 2.2]) for (const [y0, y1] of [[1.95, 4], [5.75, 7.75], [9.05, 10.85]]) pane(f, x, 1, y0, y1); }
  for (const [r, e, k] of [[[4.1, -10.3, 7.5, -8.9], 13.4, 16.3], [[3.4, 8.7, 7.1, 10.3], 13, 15.2]] as const) { const t = m.pitched(r, e, k, 'v', { ...C, over: 0.15 }), f = t[r[1] < 0 ? 0 : 2]; for (const y of [2.5, 6, 9.4, 12]) pane(f, f.len / 2, 1.1, y, y + 1.6); }
  for (const s of [-1.5, 1.5]) for (const y of [1.95, 5.75, 9.05]) pane(g[3], c + s, 1.05, y, y + 1.9); lancet(g[3], c, 1.1, 12, 13.9, 0.06, '#2c4a52');
  // The low wing at the back.
  const b = m.flatted([[-11.7, 2.9], [-6.3, 3], [-3.5, 5.7], [-0.8, 5.7], [-0.8, 8.8], [-12, 8.8]], 9.7, { ...C, edge: '#b9a684' }); for (const i of [0, 4, 5]) for (const y of [1.6, 4.8, 7.4]) m.lights(b[i], 0.5, b[i].len - 0.5, Math.round(b[i].len / 2.7), 1, y, y + 1.6, PANE.two, '#25403c'); for (const y of [1.6, 5.2, 8.6]) m.lights(w[3], 6, 9.5, 2, 1, y, y + 1.8, PANE.two, '#25403c');
  for (const v of [-5.9, -3.2, 2.6, 5.1]) m.chimney(v < 0 ? 5 : 6, v, 16, 18.9, '#7c766f', 0.36); return m;
}
