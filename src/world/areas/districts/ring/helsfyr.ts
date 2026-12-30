/** The office house at Helsfyr by the motorway: a tall curved slab of blue-green glass with a lower skin along its outer side, and a wing towards the football ground, all with a white line at each floor. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

type Plan = [number, number][];
const FLOOR = 3.74, DARK = '#3b4044', BAND = '#e6e9e8', COAT: Coat = { wall: '#4c5a5f', roof: '#6d7274', edge: '#d9dcdb', over: 0.12 }, GLASS = ['#b9dcda', '#a3d0d0', '#c6e3e6', '#94c4c6'];

/** A body whose first `n` walls are of glass, but for those in `dark`; the others stand against its neighbours. */
function glazed(m: House, p: Plan, top: number, n: number, dark: readonly number[], foot = -3.6): void {
  const w = m.flatted(p, top, COAT); for (let i = 0; i < n; i++) {
    const f = w[i], solid = dark.includes(i), k = Math.max(1, Math.round(f.len / 2.7)), d = f.len / k; if (solid) m.panel('stone', f, 0, f.len, m.h(-4.4), m.h(top - 0.3), 0.02, DARK);
    for (let y = top - 0.4, s = 0; y > foot + 1.5; y -= FLOOR, s++) {
      const low = Math.max(foot, y - FLOOR); m.slab('stone', f, 0, f.len, m.h(y - 0.38), m.h(y), 0, 0.1, BAND); if (solid) continue;
      for (let j = 0; j < k; j++) m.panel('glass', f, j * d + 0.04, (j + 1) * d - 0.04, m.h(low), m.h(y - 0.4), 0.04, low === foot ? '#8a9a9f' : GLASS[(j * 7 + s * 5 + i * 3) % 4], 0.82 + 0.06 * ((j * 3 + s) % 4), PANE.one);
    }
  }
}

export function helsfyr(site: Site): House {
  const m = new House(site); m.deep = 5; const H = (y: number): number => m.h(y);
  // The curve along the motorway: the skin outside, the tall slab a few metres in, the slab's lower half to the south-west.
  const outer: Plan = [[-67, 24.4], [-57, 17.8], [-43.3, 8.5], [-38.3, 4.7], [-35.2, 1.6], [-32.7, -1.8], [-27.2, -10.2], [-22.6, -16.7], [-19.4, -20.5], [-13.6, -25.7], [-9, -29], [-5.4, -31.1], [-2.2, -32.9], [0.6, -30.8]], half: Plan = [[-52.8, 19.4], [-41.4, 11.9], [-36, 7.6], [-32.6, 4.1], [-27.6, -3.6]], tall: Plan = [[-27.6, -3.6], [-24.4, -8.4], [-19.8, -14.6], [-16.9, -18], [-11.5, -22.9], [-7, -26.1], [-0.9, -29.6]];
  glazed(m, [...outer, ...[...tall].reverse(), ...[...half].reverse().slice(1), [-45.8, 24.1], [-56.3, 31.2]], 29.8, 13, [3, 11, 12]); { const e = House.face([-45.8, 24.1], [-56.3, 31.2]), s = House.face([-56.3, 31.2], [-67, 24.4]); for (const f of [e, s]) for (let y = 29.4, i = 0; y > -2; y -= FLOOR, i++) { m.slab('stone', f, 0, f.len, H(y - 0.38), H(y), 0, 0.1, BAND); const k = Math.round(f.len / 2.7), d = f.len / k; for (let j = 0; j < k; j++) m.panel('glass', f, j * d + 0.04, (j + 1) * d - 0.04, H(Math.max(-3.6, y - FLOOR)), H(y - 0.4), 0.04, GLASS[(j + i * 3) % 4], 0.85 + 0.05 * (j % 3), PANE.one); } }
  glazed(m, [...half, [-19, -1], [-20.4, 6.4], [-22.6, 9.3], [-27.4, 14.5], [-33.9, 19.9], [-43.2, 25.8]], 40.6, 11, [4, 5]);
  glazed(m, [...tall, [0.6, -30.8], [6.3, -33.6], [14.2, -36.8], [25.4, -29.5], [9.7, -22.6], [2.5, -16.5], [-2.8, -9.6], [-14, -2.4], [-19, -1]], 50.6, 16, [8]);
  { const f = House.face([6.3, -33.6], [14.2, -36.8]); m.sign(f, f.len / 2, 44.6, 1, 'Helsfyr', '#eef1f1', { middle: true, out: 0.13 }); m.sign(f, f.len / 2, 43.2, 1, 'Atrium', '#eef1f1', { middle: true, out: 0.13 }); }
  // The wing, with a skin of its own on the side towards the football ground.
  const skin: Plan = [[45, -9.8], [59.7, -9.9], [67, 1.7], [32.8, 1.7], [28.7, 1.9], [21, 2.8], [15.6, 4], [11.6, 6.1], [8.9, 9.1], [7, 12.8], [6, 17.1], [4.1, 28], [1.3, 26.3]], inside: Plan = [[3, 16.4], [4.2, 11.8], [6.4, 7.2], [9.7, 3.5], [14.4, 1], [20.6, -0.3], [28.6, -1.3], [32.8, -1.5], [47.4, -1.5]];
  glazed(m, [...skin, ...inside], 22.4, 12, []); glazed(m, [[9.7, -22.6], [13.2, -10.8], [16.4, -11.4], [20.2, -12.1], [23.9, -12.5], [27.9, -12.8], [31.6, -12.9], [35.2, -12.9], [43.3, -12.8], [47.4, -5.5], ...[...inside].reverse(), [1.3, 26.3], [-0.4, 36.8], [-11.1, 30.1], [-7.7, 10.3], [-20.4, 6.4], [-19, -3], [-2, -12]], 29.7, 23, [4, 6, 8]);
  // Machines on the roofs.
  for (const [p, y0, y1] of [[[[-18, -9.5], [-2, -16], [1, -9], [-13, -3.5]], 50.6, 53.4], [[[-6, 0], [10, -6], [12, -1], [-3, 5]], 29.7, 32.6], [[[-40, 16], [-32, 10], [-29, 13], [-37, 19]], 40.6, 42.4]] as [Plan, number, number][]) m.flatted(p, y1, { wall: '#5b6266', roof: '#666c6f' }, y0);
  return m;
}
