/** Nobels gate 45: a large plastered villa under a hipped roof of dark tiles, with a gable like a temple's over its door, a balcony on two pillars of granite, and a round bay at the corner. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function nobels(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), WALL = '#ead9a4', PALE = '#f1e4ba', GREEN = '#59603f', ROOF = '#484442', GRANITE = '#a68f80', IRON = '#24262a';
  const C: Coat = { wall: WALL, roof: ROOF, edge: PALE, over: 0.55, foot: '#d3c394' };
  const w = m.hipped([-9.2, -6.9, 7.3, 6.2], 8.5, 14.1, C, undefined, 6), k = m.pitched([-3.9, 0, 2.9, 6.9], 8.5, 10.9, 'v', { ...C, over: 0.4 }), f = w[2], g = k[2], c = 3.4;
  for (const q of [...w, g]) { m.slab('stone', q, -0.12, q.len + 0.12, H(7.85), H(8), 0, 0.12, PALE); m.slab('stone', q, -0.25, q.len + 0.25, H(8.25), H(8.5), 0, 0.25, PALE); }
  // The street front: two and two windows to the left of the gable, a blank wall to the right of it.
  for (const x of [2.4, 3.75]) { m.lights(f, x - 0.5, x + 0.5, 1, 0.68, 5.9, 7.65, PANE.two, GREEN); m.lights(f, x - 0.5, x + 0.5, 1, 0.68, 2.65, 4.2, PANE.two, GREEN); }
  m.slab('stone', g, 0, g.len, H(8.35), H(8.6), 0, 0.42, PALE); m.shape('stone', g, Array.from({ length: 14 }, (_, i): [number, number] => [c + 0.62 * Math.cos((i / 7) * Math.PI), H(9.25) + 0.38 * Math.sin((i / 7) * Math.PI)]), 0.06, PALE); m.shape('stone', g, Array.from({ length: 14 }, (_, i): [number, number] => [c + 0.45 * Math.cos((i / 7) * Math.PI), H(9.25) + 0.24 * Math.sin((i / 7) * Math.PI)]), 0.1, '#5c5648');
  for (const x of [1, 5.5]) m.lights(g, x - 0.5, x + 0.5, 1, 0.66, 2.65, 4.2, PANE.two, GREEN);
  // The way in, between granite, with the balcony on top.
  m.slab('stone', g, c - 1.55, c + 1.55, H(-2), H(0.95), 0, 1.5, GRANITE); for (let i = 1; i < 6; i++) m.slab('stone', g, c - 1.2, c + 1.2, H(-2), H(0.95 - i * 0.17), 1.5 + (i - 1) * 0.3, 1.5 + i * 0.3, GRANITE);
  m.panel('stone', g, c - 1.3, c + 1.3, H(0.95), H(4.9), 0.04, '#86705f'); m.panel('stone', g, c - 0.78, c + 0.78, H(0.95), H(3.3), 0.09, '#a5642c'); m.panel('stone', g, c - 0.02, c + 0.02, H(0.95), H(3.3), 0.11, '#5d3717'); m.lights(g, c - 0.8, c + 0.8, 1, 1.5, 3.45, 4.1, PANE.three, '#5b4c40', 0.07);
  for (const s of [-1, 1]) { const p = m.at(g, c + s * 1.35, 0, 1.15); m.lathe('stone', [p[0], p[2]], [[0.27, H(0.95)], [0.23, H(1.15)], [0.21, H(4.05)], [0.3, H(4.25)]], GRANITE, 12); m.slab('stone', g, c + s * 1.35 - 0.24, c + s * 1.35 + 0.24, H(0.95), H(4.3), 0, 0.3, GRANITE); }
  m.slab('stone', g, c - 1.75, c + 1.75, H(4.25), H(4.85), 0, 1.5, GRANITE); m.slab('stone', g, c - 1.9, c + 1.9, H(4.85), H(5.05), 0, 1.65, '#8d7a6d');
  m.panel('stone', g, c - 0.85, c + 0.85, H(5.05), H(7.7), 0.04, GREEN); m.lights(g, c - 0.8, c + 0.8, 1, 1.35, 5.2, 7.5, PANE.nine, GREEN, 0.06); m.slab('stone', g, c - 1.55, c + 1.55, H(7.72), H(7.8), 0, 0.75, '#5a5146');
  for (const y of [5.15, 6.1]) { m.slab('stone', g, c - 1.7, c + 1.7, H(y), H(y + 0.05), 1.48, 1.53, IRON); for (const x of [c - 1.7, c + 1.65]) m.slab('stone', g, x, x + 0.05, H(y), H(y + 0.05), 0, 1.5, IRON); }
  for (let i = 0; i <= 22; i++) { const x = c - 1.7 + (i / 22) * 3.4; m.slab('stone', g, x - 0.012, x + 0.012, H(5.05), H(6.12), 1.49, 1.52, IRON); } for (let d = 0.2; d < 1.4; d += 0.2) for (const x of [c - 1.7, c + 1.67]) m.slab('stone', g, x, x + 0.025, H(5.05), H(6.12), d, d + 0.025, IRON);
  // The bay, round enough, under a low cap of copper.
  { const p: [number, number][] = [[-9.2, -0.75], [-10.35, -1.35], [-10.95, -2.6], [-10.95, -3.8], [-10.35, -5.05], [-9.2, -5.65]], b = m.flatted([...p], 4.55, { ...C, over: 0.22, edge: GRANITE, foot: undefined }); for (const q of b.slice(0, 5)) m.lights(q, 0, q.len, 1, 0.75, 1.75, 4, PANE.two, GREEN);
    for (let i = 0; i < 5; i++) { const o = (q: [number, number], s: number, y: number): [number, number, number] => [-9.2 + (q[0] + 9.2) * s, -3.2 + (q[1] + 3.2) * s, y]; m.tilt([o(p[i], 1.08, 4.62), o(p[i + 1], 1.08, 4.62), o(p[i + 1], 0.7, 5.3), o(p[i], 0.7, 5.3)], '#4b413b'); m.tilt([o(p[i], 0.7, 5.3), o(p[i + 1], 0.7, 5.3), [-9.2, -3.2, 5.75]], '#4b413b'); } }
  // The end towards the park has a half-round window in the roof; the other end a low wing with a terrace on it.
  m.lights(w[3], 1, 12, 4, 1, 5.8, 7.6, PANE.two, GREEN); m.lights(w[3], 0.6, 4.6, 1, 1, 2.2, 4.2, PANE.two, GREEN);
  { const q = House.face([-8.95, 6.2], [-8.95, -6.9]), x = q.len / 2, arc = (r: number, h: number): [number, number][] => Array.from({ length: 11 }, (_, i) => [x + r * Math.cos((i / 10) * Math.PI), H(8.95) + h * Math.sin((i / 10) * Math.PI)]); m.shape('stone', q, arc(1.75, 1.05), 0, PALE); m.shape('stone', q, arc(1.05, 0.72), 0.04, '#46504c');
    for (let i = 0; i < 10; i++) { const a = arc(1.8, 1.1)[i], b = arc(1.8, 1.1)[i + 1], y = (n: number): number => n - site.ground, s = (n: number): number => 6.2 - n; m.tilt([[-9.1, s(a[0]), y(a[1])], [-9.1, s(b[0]), y(b[1])], [-7.3, s(b[0]), y(b[1])], [-7.3, s(a[0]), y(a[1])]], '#cfc6a8'); } }
  { const b = m.flatted(box(7.3, -5.7, 10.6, 1.7), 3.6, { ...C, over: 0.12, foot: undefined }); m.lights(b[1], 0.5, 6.9, 3, 1.1, 1.3, 3, PANE.two, GREEN); m.slab('stone', b[1], 0, 7.4, H(4.45), H(4.52), -0.1, -0.04, IRON); for (let x = 0.05; x < 7.4; x += 0.35) m.slab('stone', b[1], x, x + 0.03, H(3.6), H(4.5), -0.09, -0.05, IRON); }
  // The garden side and the east end are not in any photograph: windows as on the front.
  for (const y of [2.4, 5.9]) { m.lights(w[0], 1, 15.5, 6, 0.95, y, y + 1.75, PANE.two, GREEN); m.lights(w[1], y > 5 ? 1 : 8.6, 12.1, y > 5 ? 4 : 1, 0.9, y, y + 1.75, PANE.two, GREEN); }
  m.chimney(1.2, -1.4, 13, 15.3, '#57524c', 0.42); m.chimney(-3.1, -0.4, 13, 15.5, '#57524c', 0.3); return m;
}
