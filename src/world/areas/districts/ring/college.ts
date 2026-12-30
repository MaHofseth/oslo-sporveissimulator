/** The school at Diakonhjemmet: a yellow plaster house of four floors under a wide hipped roof, with a roof of its own under the top floor, a lower wing to a square tower by the way in, and newer rooms to the north. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

export function college(site: Site): House {
  const m = new House(site); m.deep = 4; const H = (y: number): number => m.h(y), OCHRE = '#dcb765', SLATE = '#4a4d50', WHITE = '#e9e7de', FRAME = '#a4a6a4', C: Coat = { wall: OCHRE, roof: SLATE, edge: WHITE, over: 0.75 }, FLAT: Coat = { wall: OCHRE, roof: '#6d6f6c', edge: WHITE, over: 0.18 };
  type F = ReturnType<typeof House.face>;
  /** A row of windows, each with a sill and a lintel. */
  const row = (f: F, a: number, b: number, n: number, w: number, y0: number, y1: number, cell = PANE.nine): void => { m.lights(f, a, b, n, w, y0, y1, cell, FRAME, 0.05); for (let i = 0; i < n; i++) { const x = a + ((b - a) * (i + 0.5)) / n; m.slab('stone', f, x - w / 2 - 0.2, x + w / 2 + 0.2, H(y0 - 0.22), H(y0 - 0.09), 0, 0.12, FRAME); m.slab('stone', f, x - w / 2 - 0.15, x + w / 2 + 0.15, H(y1 + 0.09), H(y1 + 0.24), 0, 0.12, WHITE); } };
  // The great house. The top floor stands a little back over a roof that runs all round.
  const main = m.shell([[-58.4, 8], [-20, 8], [-20, 25.7], [-58.4, 25.7]], 9, C), top = m.hipped([-58, 8.4, -20.4, 25.3], 12.2, 14.6, C, 9);
  m.tilt([[-59, 7.6, 8.7], [-19.4, 7.6, 8.7], [-20.4, 8.4, 9.5], [-58, 8.4, 9.5]], SLATE); m.tilt([[-19.4, 7.6, 8.7], [-19.4, 26.3, 8.7], [-20.4, 25.3, 9.5], [-20.4, 8.4, 9.5]], SLATE); m.tilt([[-19.4, 26.3, 8.7], [-59, 26.3, 8.7], [-58, 25.3, 9.5], [-20.4, 25.3, 9.5]], SLATE); m.tilt([[-59, 26.3, 8.7], [-59, 7.6, 8.7], [-58, 8.4, 9.5], [-58, 25.3, 9.5]], SLATE);
  for (const f of main) m.slab('stone', f, -0.6, f.len + 0.6, H(8.45), H(8.7), 0, 0.6, WHITE);
  for (const [f, u, n] of [[main[2], top[2], 12], [main[3], top[3], 4], [main[1], top[1], 5], [main[0], top[0], 12]] as const) {
    if (f !== main[0]) { row(f, 0.8, f.len - 0.8, n, 1.2, 0.5, 1.6, PANE.two); row(f, 0.8, f.len - 0.8, n, 1.25, 2.9, 5.1); row(f, 0.8, f.len - 0.8, n, 1.2, 6.2, 7.8); }
    row(u, 0.8, u.len - 0.8, n, 1.2, 10, 11.2, PANE.two);
  }
  // A small house against its west side, with half a round window in the gable.
  { const w = m.pitched([-58.3, 25, -49.3, 28.2], 4.6, 6.6, 'v', { ...C, over: 0.45 }); m.lights(w[2], 1.2, 7.8, 2, 1.2, 0.6, 1.7, PANE.two, FRAME, 0.05); m.arched(w[2], w[2].len / 2, 1.9, 3.9, 4.9, PANE.two, WHITE); m.lights(w[3], 0.6, 2.6, 1, 1.3, 2.9, 4.3, PANE.nine, FRAME, 0.05); }
  // The lower wing along the road, the door between the two, and the tower at its end.
  const wing = m.flatted([[-58.3, -7.6], [-20, -7.6], [-20, 8], [-58.3, 8]], 9, FLAT); { const f = wing[3]; row(f, 4, f.len - 0.3, 5, 1.2, 2.9, 4.6); row(f, 4, f.len - 0.3, 5, 1.2, 6.2, 7.6); m.panel('stone', f, 1.1, 2.7, H(1.2), H(3.7), 0.05, '#7a4a28'); m.slab('stone', f, 0.8, 3, H(3.8), H(4), 0, 0.9, WHITE); for (let i = 0; i < 6; i++) m.slab('stone', f, 0.6, 3.2, H(-1), H(1.2 - i * 0.2), 0, 1.2 + i * 0.32, '#a09d95'); }
  m.flatted([[-55.4, -14.8], [-20, -14.8], [-20, -7.6], [-55.4, -7.6]], 8.9, FLAT); m.flatted([[-59.4, -11], [-55, -11], [-55, -7.4], [-59.4, -7.4]], 3.9, { wall: '#4b4e50', roof: '#5a5d5e', edge: '#3c3f41' }, 3.5);
  { const w = m.hipped([-55.5, -16.4, -49.4, -10.4], 12.1, 14, { ...C, over: 0.45 }); for (const f of w) for (let i = 0; i < 4; i++) { const x = 1.75 + i * 0.86; m.panel('glass', f, x - 0.2, x + 0.2, H(9.6), H(11.5), 0.04, '#dfe6e8', 0.95, PANE.one); } }
  { const w = m.flatted([[-52, -27.2], [-21.9, -27.2], [-21.9, -14.8], [-52, -14.8]], 10.2, FLAT); for (const [f, n] of [[w[3], 4], [w[0], 10], [w[1], 4]] as const) { const a = f === w[3] ? 2 : 0.5; row(f, a, f.len - 0.7, n, 1.35, 2.4, 4, PANE.two); row(f, a, f.len - 0.7, n, 1.35, 6.3, 7.6, PANE.two); } }
  m.flatted([[-40.2, -28.2], [-33.8, -28.2], [-33.8, -27], [-40.2, -27]], 7.2, FLAT);
  // The glass roof over the hall in the middle.
  { const [a, b, c, d] = [-42, -5, -30, 5], q: [number, number, number] = [-36, 0, 12.4]; for (const [p, r] of [[[a, b], [c, b]], [[c, b], [c, d]], [[c, d], [a, d]], [[a, d], [a, b]]]) m.tilt([[p[0], p[1], 9.1], [r[0], r[1], 9.1], q], '#8fb0b8'); }
  // The newer rooms to the north, and the long wing with its lower end.
  for (const [p, y] of [[[-20, -12.5, 11.1, 13.1], 6.2], [[-5, -8.6, 9, 9], 8.6], [[44.8, -7.5, 59.4, 3.4], 6.1]] as const) { const w = m.flatted([[p[0], p[1]], [p[2], p[1]], [p[2], p[3]], [p[0], p[3]]], y, FLAT, y > 8 ? 6 : undefined); if (y < 8) for (const f of w) { const n = Math.max(2, Math.round(f.len / 3)); m.lights(f, 0.4, f.len - 0.4, n, 1.9, 1.1, 2.7, PANE.two, FRAME); m.lights(f, 0.4, f.len - 0.4, n, 1.9, 4, 5.3, PANE.two, FRAME); } }
  { const w = m.pitched([11, -2.4, 45, 9.6], 7.1, 8.7, 'u', { ...C, over: 0.4 }); for (const f of [w[0], w[2]]) { row(f, 0.5, f.len - 0.5, 11, 1.3, 1.4, 2.9, PANE.two); row(f, 0.5, f.len - 0.5, 11, 1.3, 4.6, 5.9, PANE.two); } }
  return m;
}
