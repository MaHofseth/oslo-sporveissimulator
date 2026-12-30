/** Two low houses behind the university, by Grosch from about 1850, each two wings with a yard between them; and Grotten above the park of the palace, the wooden house of the poet Wergeland. Sides that no photograph shows are guessed. */
import type { Site } from '../../churches/plan';
import { PLAIN } from '../../../jernbanetorget/kit';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

/** `a` and `b`: where along v the yard between the wings begins and ends; `street`: the ends that turn to a street, with small windows high up. */
function pavilion(site: Site, long: number, a: number, b: number, ridges: readonly [number, number]): House {
  const m = new House(site), W = '#dedacf', FRAME = '#4d4a45', TRIM = '#ebe8df', H = (y: number): number => m.h(y), C: Coat = { wall: W, roof: '#434449', edge: TRIM, over: 0.45 }; m.deep = 3;
  const s = m.hipped([-11.3, -long, 11.3, a], 4.9, ridges[0], C), n = m.hipped([-11.3, b, 11.3, long], 4.9, ridges[1], C), p = m.pitched([-11.2, a, -7, b], 4.4, 5.6, 'v', { ...C, over: 0.2 }), q = m.pitched([6.4, a, 11.2, b], 4.4, 5.6, 'v', { ...C, over: 0.2 });
  for (const f of [...s, ...n]) { m.panel('stone', f, 0, f.len, H(-3), H(0.45), 0.06, '#a7a39a', 1, PLAIN); m.slab('stone', f, 0, f.len, H(4.35), H(4.7), 0, 0.16, TRIM); }
  const small = (f: (typeof s)[number], x: number): void => { m.slab('stone', f, x - 0.75, x + 0.75, H(2.15), H(3.45), 0, 0.07, TRIM); m.lights(f, x - 0.55, x + 0.55, 1, 0.95, 2.4, 3.25, PANE.room, FRAME, 0.09); };
  const tall = (f: (typeof s)[number], x: number): void => { m.slab('stone', f, x - 0.75, x + 0.75, H(0.95), H(3.6), 0, 0.07, TRIM); m.lights(f, x - 0.6, x + 0.6, 1, 1.05, 1.15, 3.4, PANE.nine, FRAME, 0.09); };
  const door = (f: (typeof s)[number], x: number, wide: number): void => { for (const k of [-1, 1]) m.slab('stone', f, x + k * (wide / 2 + 0.2) - 0.16, x + k * (wide / 2 + 0.2) + 0.16, H(-0.2), H(3.3), 0, 0.14, TRIM); m.slab('stone', f, x - wide / 2 - 0.45, x + wide / 2 + 0.45, H(3.3), H(3.65), 0, 0.2, TRIM); m.panel('stone', f, x - wide / 2, x + wide / 2, H(-0.2), H(3.3), 0.05, '#39443f', 1, PLAIN); };
  // The streets: small windows, and one door in the end.
  small(n[2], 5.2); door(n[2], 11.6, 1.5); small(n[2], 18.2); small(n[1], 4); small(s[1], 5); small(q[1], 2.2); small(q[1], (b - a) / 2); small(q[1], b - a - 2.2);
  // The garden: tall windows, a door between pilasters, and the gate to the yard.
  tall(s[3], 2.2); door(s[3], (a + long) / 2 + 0.6, 1.3); tall(s[3], a + long - 2.2); tall(n[3], 2.4); tall(n[3], long - b - 2.4); small(p[3], 1.9); m.panel('stone', p[3], (b - a) / 2, (b - a) / 2 + 2.6, H(-0.4), H(3), 0.05, '#2f3a34', 1, PLAIN); m.slab('stone', p[3], (b - a) / 2 - 0.2, (b - a) / 2 + 2.8, H(3), H(3.2), 0, 0.12, TRIM);
  for (const x of [3, 8, 14.6, 19.6]) tall(s[0], x); for (const f of [s[2], n[0]]) for (const x of [7, 11.3, 15.6]) small(f, x);
  m.chimney(-3, (b + long) / 2, ridges[1] - 1.2, ridges[1] + 0.9, '#8c857b'); m.chimney(3, (a - long) / 2, ridges[0] - 1.2, ridges[0] + 0.9, '#8c857b'); return m;
}
export const professor = (site: Site): House => pavilion(site, 15.4, -3.6, 7.3, [8.1, 7.9]);
export const gymnastics = (site: Site): House => pavilion(site, 15.9, -5, 5.3, [8.1, 8]);

export function grotten(site: Site): House {
  const m = new House(site), W = '#e6dab4', TRIM = '#f1ecd9', FRAME = '#6b4a35', H = (y: number): number => m.h(y); m.deep = 7.5;
  const w = m.pitched([-8.5, -5.5, 8.4, 6.8], 4.9, 8.5, 'u', { wall: W, roof: '#4a4c50', edge: TRIM, over: 0.8 }); for (const f of w) { m.boards(f, 0.6, 4.85, W); m.panel('stone', f, 0, f.len, H(-7.5), H(0.5), 0.06, '#77736c', 1, PLAIN); m.slab('stone', f, 0, f.len, H(0.5), H(0.66), 0, 0.1, TRIM); for (const x of [0.12, f.len - 0.12]) m.slab('stone', f, x - 0.12, x + 0.12, H(0.6), H(4.9), 0, 0.05, TRIM); }
  const pane = (f: (typeof w)[number], x: number, y0: number, y1: number, wide = 1.05): void => { m.lights(f, x - wide / 2 - 0.05, x + wide / 2 + 0.05, 1, wide, y0, y1, PANE.nine, FRAME); m.slab('stone', f, x - wide / 2 - 0.25, x + wide / 2 + 0.25, H(y1 + 0.12), H(y1 + 0.27), 0, 0.2, TRIM); };
  for (const f of [w[1], w[3]]) { for (const t of [0.22, 0.5, 0.78]) pane(f, t * f.len, 1.5, 3.5); m.slab('stone', f, 0, f.len, H(4.75), H(4.95), 0, 0.12, TRIM); pane(f, f.len / 2 - 0.9, 5.3, 6.9, 0.9); pane(f, f.len / 2 + 0.9, 5.3, 6.9, 0.9); }
  for (const t of [0.12, 0.3, 0.7, 0.88]) { pane(w[2], t * 16.9, 1.5, 3.5); pane(w[0], t * 16.9, 1.5, 3.5); } pane(w[0], 8.45, 1.5, 3.5);
  // The porch on the side of the drive, and the bay towards the slope.
  const p = m.pitched([0.1, 6.7, 3.8, 7.6], 3.2, 4.2, 'v', { wall: W, roof: '#4a4c50', edge: TRIM, over: 0.3 }); m.panel('stone', p[2], 1, 2.7, H(0.2), H(2.8), 0.04, '#5b3b2a', 1, PLAIN); for (let i = 0; i < 3; i++) m.slab('stone', p[2], 0.6 - i * 0.1, 3.1 + i * 0.1, H(-1), H(0.18 - i * 0.18), i * 0.32, (i + 1) * 0.32, '#8d8a84');
  const v = m.flatted(box(-6.7, -7.6, 7, -5.5), 0.5, { wall: '#77736c', roof: '#8a867e', edge: '#8a867e' }); for (let x = 0.2; x < v[0].len; x += 0.9) m.slab('stone', v[0], x - 0.03, x + 0.03, H(0.5), H(1.45), -0.12, -0.06, TRIM); m.slab('stone', v[0], 0, v[0].len, H(1.4), H(1.5), -0.14, -0.04, TRIM);
  m.chimney(-1.5, 0.65, 8, 9.6, '#8f6a58'); m.chimney(4, 0.65, 8, 9.5, '#8f6a58'); return m;
}
