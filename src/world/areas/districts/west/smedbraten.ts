/** Villa Smedbråten at Skøyen: a long villa in rose plaster under a low dark roof, with shutters, a bay of pale stone towards the garden, and an arcade along the garden's east side. */
import type { Face } from '../../../landmarks/builder';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

const ROSE = '#b98f7e', DARK = '#3d3a38', PALE = '#cbc8bd', SHUT = '#5a4238', C: Coat = { wall: ROSE, roof: '#4b4c4d', metal: true, edge: DARK, over: 0.7 }, FLAT: Coat = { wall: ROSE, roof: '#6d6b67', edge: DARK };

export function villaSmedbraten(site: Site): House {
  const m = new House(site);
  /** A window upstairs between its shutters, and a tall one under it in a frame of stone. */
  const pair = (f: Face, x: number): void => { m.lights(f, x - 0.75, x + 0.75, 1, 1.4, 5.6, 7.2, PANE.two, DARK); for (const s of [-1, 1]) m.slab('stone', f, x + s * 1.25 - 0.42, x + s * 1.25 + 0.42, m.h(5.5), m.h(7.3), 0, 0.07, SHUT); m.panel('stone', f, x - 0.95, x + 0.95, m.h(0.7), m.h(3.55), 0.02, PALE); m.lights(f, x - 0.75, x + 0.75, 1, 1.4, 0.9, 3.35, PANE.two, DARK, 0.05); };
  const w = m.hipped([-16.3, -8.5, 17.7, 4.3], 9.2, 10.7, C); for (const x of [2.8, 6.2, 9.4, 18.2, 21.6, 25, 28.2]) pair(w[0], x); for (const x of [11, 14.2, 17.5, 27, 31]) pair(w[2], x); pair(w[3], 3); pair(w[1], 9.6); pair(w[1], 5);
  // The wing at the drive, and the way in.
  const wing = m.hipped([9, 0, 16.7, 9.7], 9, 9.9, C); for (const x of [2, 5.7]) pair(wing[2], x); pair(wing[3], 3);
  const door = m.flatted([[-7.2, 4.2], [-1.7, 4.2], [-1.7, 7.7], [-7.2, 7.7]], 4.6, { ...FLAT, wall: PALE }); m.lights(door[2], 1.6, 3.9, 1, 2, 0.1, 3, PANE.oak, DARK);
  // The bay of stone, all glass, with a balcony on it before tall doors.
  const bay = m.flatted([[-5.8, -9.7], [0, -9.7], [0, -8.4], [-5.8, -8.4]], 4.2, { wall: PALE, roof: '#8a8882', edge: PALE }); m.lights(bay[0], 0.5, 5.3, 4, 1.1, 0.2, 3.4, PANE.two, '#ecebe6');
  for (let x = -5.7; x < 0; x += 0.38) m.post(x, -9.6, m.h(4.3), m.h(5.3), 0.025, '#26282a', 4); m.box('stone', [-5.8, -9.66, 0, -9.54], m.h(5.25), m.h(5.32), '#26282a'); m.panel('stone', w[0], 10.6, 16.2, m.h(4.3), m.h(7.5), 0.02, PALE); m.lights(w[0], 10.8, 16, 3, 1.45, 4.5, 7.2, PANE.two, DARK, 0.05);
  m.flatted([[-17.7, -7.6], [-16.3, -7.6], [-16.3, -3], [-17.7, -3]], 5, FLAT);
  // The arcade, with five arches to the garden and five to the wood.
  const a = m.flatted([[12.9, -20.8], [17.7, -20.8], [17.7, -8.5], [12.9, -8.5]], 5, FLAT); for (const f of [a[1], a[3]]) for (let i = 0; i < 5; i++) m.arched(f, 1.35 + i * 2.35, 1.75, 0.1, 3.9, '#2c2b29', PALE); m.arched(a[0], 2.4, 2.4, 0.1, 4, '#2c2b29', PALE);
  // Chimneys and the light over the stairs.
  m.box('stone', [-3.4, -3.6, 1.2, -1], m.h(10), m.h(11.4), DARK); for (const [u, v] of [[-7.5, -1.2], [5.5, -4.4], [13, -1]]) m.chimney(u, v, 10, 11.4, '#4a4644', 0.7, 0.45);
  return m;
}
