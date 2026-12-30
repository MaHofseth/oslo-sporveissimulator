/** The Sonja Henie rink under its arch in the hillside. */
import { PLAIN } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

export function henieRink(site: Site): House {
  const m = new House(site), PALE = '#d5d7d6', SHELL = '#7d7a68', BLUE = '#3f5a6c', C: Coat = { wall: PALE, roof: SHELL, edge: '#c9cccc', over: 0.5 }; m.deep = 5;
  const v = m.vaulted([-37.6, -20, 27.6, 20], 0, 7.3, 'u', C, 4); for (let u = -34; u < 26; u += 3.1) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const at = (k: number): [number, number] => { const t = 1 - (k / 4) * 0.42; return [s * t * 20, 7.42 * (1 - t ** 4)]; }, [p, y] = at(i), [q, z] = at(i + 1); m.tilt(s < 0 ? [[u, p, y + 0.06], [u + 0.14, p, y + 0.06], [u + 0.14, q, z + 0.06], [u, q, z + 0.06]] : [[u + 0.14, p, y + 0.06], [u, p, y + 0.06], [u, q, z + 0.06], [u + 0.14, q, z + 0.06]], '#66644f'); }
  // The end under the arch is all glass; beside it stands a pale box of two storeys with the way in.
  { const f = v[1]!, x = (t: number): number => t + 20, pts: [number, number][] = [[x(-19.4), m.h(-3)], [x(-1.2), m.h(-3)]]; for (let i = 0; i <= 8; i++) { const t = -1.2 - (18.2 * i) / 8; pts.push([x(t), m.h(7.1 * (1 - Math.abs(t / 20) ** 4) - 0.2)]); } m.shape('stone', f, pts, 0.55, BLUE); for (let t = -18; t < -1; t += 2.4) m.slab('stone', f, x(t) - 0.05, x(t) + 0.05, m.h(-3), m.h(7.1 * (1 - Math.abs(t / 20) ** 4) - 0.2), 0.5, 0.68, '#20282d', 1, false); for (let y = -1; y < 6; y += 2) { const t = 20 * (1 - Math.max(0, y + 0.2) / 7.1) ** 0.25; m.slab('stone', f, x(-t + 0.4), x(-1.2), m.h(y), m.h(y + 0.1), 0.5, 0.66, '#20282d', 1, false); } }
  const hall = m.flatted(box(27.4, -10.9, 38.1, -1.3), 4.9, C), side = m.flatted(box(27.4, -1.4, 36.8, 18.1), 5, C);
  for (const [f, a, b] of [[hall[1]!, 0.5, 9], [hall[0]!, 1, 9.8]] as const) { m.panel('glass', f, a, b, m.h(-2.9), m.h(-0.2), 0.06, '#ffffff', 0.95, PANE.dark); for (let x = a; x <= b + 0.01; x += (b - a) / 6) m.slab('stone', f, x - 0.05, x + 0.05, m.h(-2.9), m.h(-0.2), 0, 0.14, '#2b3236', 1, false); m.panel('glass', f, a + 0.6, b - 0.8, m.h(1.4), m.h(2.8), 0.06, '#ffffff', 0.95, PANE.dark); for (let x = a + 0.6; x <= b - 0.7; x += (b - a - 1.4) / 5) m.slab('stone', f, x - 0.04, x + 0.04, m.h(1.4), m.h(2.8), 0, 0.12, '#2b3236', 1, false); }
  m.sign(hall[1]!, 4.7, 3.5, 0.55, 'SONJA HENIE ISHALL', '#2b2d2f', { middle: true }); m.sign(hall[1]!, 4.7, 0.35, 0.42, 'MAJORSTUEN FLERBRUKSHALL', '#2b2d2f', { middle: true }); for (const f of [...hall, ...side]) for (let x = 1.2; x < f.len; x += 1.2) m.slab('stone', f, x, x + 0.03, m.h(-2.9), m.h(4.6), 0, 0.02, '#a9adad', 1, false); m.panel('stone', v[0]!, 14, 17.4, m.h(-2.8), m.h(0), 0.1, '#e6e8e8', 1, PLAIN); return m;
}
