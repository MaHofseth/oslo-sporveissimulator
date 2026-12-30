/** Handelshøyskolen BI in Nydalen (Niels Torp, 2005): floors of glass on tall columns of concrete, with boxes of wood under them, round streets with glass roofs; and the chapel of Grefsen. */
import { PLAIN, face, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { ngon } from '../../stortorvet/kit';
import { House, box, type Coat } from '../kit';

export function bi(site: Site): House {
  const m = new House(site, false), CON = '#b3b0a9', STEEL = '#59626a', WOOD = '#c0703c', G = '#7f929c', ROOF = '#90989b'; m.deep = 6;
  // What stands back under the upper floors: glass down to the ground.
  const core = box(-62, -52, 58.5, 51), low = m.shell(core, 16.4, { wall: G }); m.prism(core, m.h(-5), m.h(16.4)); for (const f of low) { for (let k = 0; k < 4; k++) m.lights(f, 0.3, f.len - 0.3, Math.round(f.len / 3), 2.85, 0.2 + k * 4, 3.9 + k * 4, PANE.curtain, undefined, 0.04); for (let k = 0; k < 5; k++) m.slab('stone', f, 0, f.len, m.h(k * 4), m.h(k * 4 + 0.2), 0, 0.12, STEEL); }
  const up = box(-68, -57.2, 64, 51.4), U = m.shell(up, 24, { wall: STEEL }, 16.2); m.prism(up, m.h(16.2), m.h(24)); m.cap([...up].reverse(), m.h(16.2), '#b9b6ae', 0.8, 'stone'); m.cap(up, m.h(23.9), ROOF);
  for (const f of U) {
    for (const [y0, y1] of [[16.6, 19.9], [20.3, 23.6]]) m.lights(f, 0.3, f.len - 0.3, Math.round(f.len / 2.4), 2.25, y0, y1, PANE.curtain, undefined, 0.05); m.slab('stone', f, -1.4, f.len + 1.4, m.h(24), m.h(24.25), -3, 1.5, '#a9b0b3'); for (let x = 1; x < f.len; x += 2.4) m.slab('stone', f, x, x + 0.08, m.h(23.7), m.h(24), 0, 1.3, STEEL, 1, false);
    const n = Math.round(f.len / 9), step = (f.len - 2) / n; for (let i = 0; i <= n; i++) { const p = m.at(f, 1 + i * step, 0, -0.9); m.post(p[0], p[2], m.h(-5), m.h(16.2), 0.55, CON, 12); }
    // Every third bay has a tower of concrete with balconies, and between them hang the boxes of wood.
    for (let i = 0; i < n; i++) { const x = 1 + i * step; if (i % 4 === 2) { m.crate('stone', f, x + 1.6, x + 5, m.h(-5), m.h(24), -4.6, 0.35, CON); for (let y = 1; y < 23; y += 1.6) m.slab('stone', f, x + 1.6, x + 5, m.h(y), m.h(y + 0.05), 0.35, 0.37, CON, 0.75, false); } else if (i % 4 !== 1 || f === U[0]) { const y0 = 4.4, y1 = 13.6; m.crate('stone', f, x + 0.9, x + step - 0.9, m.h(y0), m.h(y1), -5, -1.7, WOOD); for (let y = y0 + 0.35; y < y1; y += 0.35) m.panel('stone', f, x + 0.9, x + step - 0.9, m.h(y), m.h(y + 0.05), -1.68, WOOD, 0.72, PLAIN); for (let k = 0; k < 3; k++) m.lights(f, x + 1.4, x + step - 1.4, 3, (step - 2.8) / 3 - 0.1, y0 + 1.2 + k * 3, y0 + 2.3 + k * 3, PANE.sky, STEEL, -1.64); } }
  }
  // The canopy over the way in, stair towers, and the streets of glass between the blocks.
  m.flatted(box(-66.8, 51, 62.4, 57.4), 16.8, { wall: '#c5c8c9', edge: '#a9b0b3', roof: '#c9ced0' }, 16.2); for (let u = -64; u < 62; u += 10.5) m.post(u, 56.4, m.h(-5), m.h(16.2), 0.35, CON, 10); for (const b of [box(60, 22.2, 68.1, 26.8), box(60, -39, 67.9, -34.5)]) for (const f of m.flatted(b, 23.8, { wall: CON, edge: STEEL, roof: ROOF })) if (f.len > 4) m.lights(f, 0.6, f.len - 0.6, 2, 1.2, 2, 22, PANE.strip);
  const glass = (b: Plan, y: number): void => { for (const f of m.flatted(b, y, { wall: G, edge: STEEL, roof: '#9db1ba' }, 23.8)) m.lights(f, 0.2, f.len - 0.2, Math.max(1, Math.round(f.len / 2)), 1.85, 24.1, y - 0.4, PANE.sky, undefined, 0.05); }; glass(box(-6.4, 27, 1.4, 50.5), 26); glass(box(-6.4, -56, 1.4, -27), 26); glass(box(-60, -7, -25, 5.6), 26.2); glass(box(22, -7, 59, 5.6), 26.2); glass(box(-27, -26, 20, -11), 29.7); glass(box(-24, -11.2, 18, 11.4), 29.4); glass(box(-20.5, 11.2, -6.2, 27), 31); for (let i = -4; i <= 4; i++) m.slab('stone', face([-24, i * 2.4], [18, i * 2.4]), 0, 42, m.h(29.4), m.h(29.6), -0.05, 0.05, STEEL, 1, false);
  for (const [f, x] of [[U[3], 30], [U[0], 100]] as const) { m.panel('stone', f, x, x + 3, m.h(20.6), m.h(23.2), 0.12, '#2c3f86', 1, PLAIN); m.sign(f, x + 1.5, 21, 1.8, 'BI', '#f2f4f8', { middle: true, out: 0.16, bold: 0.8 }); }
  return m;
}

/** The chapel at Grefsen gravlund: white, with stepped gables, a round choir and a slim turret over the door. */
export function grefsenkapell(site: Site): House {
  const m = new House(site), W = '#eeece4', C: Coat = { wall: W, roof: '#8b8d8a', edge: W, over: 0.08, foot: '#a7a39a' }, OAK = '#b0702f', CU = '#6f8f88';
  const n = m.pitched([-5, -4.8, 6.1, 4.8], 7.9, 10.2, 'u', C), a = m.pitched([-4.4, 4.6, 2.95, 10], 5, 6.9, 'v', C), b = m.pitched([-4.4, -10, 2.95, -4.6], 5, 6.9, 'v', C), e = m.pitched([6, -2.9, 7.8, 2.8], 6, 8.7, 'u', C); m.flatted(box(-7.2, -9.7, -4.3, -4.2), 3.2, C);
  { const P = ngon(-5, 0, 2.85, 12, Math.PI / 12), w = m.shell(P, 5.6, C); m.spire(ngon(-5, 0, 3, 12, Math.PI / 12), m.h(5.6), m.h(8.4), '#8b8d8a'); m.prism(P, m.h(-4), m.h(5.6)); w.forEach((f, i) => { if (i === 4 || i === 6 || i === 5) m.blind('stone', f, f.len / 2, 0.6, m.h(2.4), m.h(4.4), PANE.one, W, 0.1); }); }
  // Little piers at the corners, and a frieze of small arches under every edge.
  for (const f of [...n, ...a, ...b, ...e]) { const top = f.len < 6 && (f === e[1] || f === e[0]) ? 5.9 : n.includes(f) ? 7.8 : 4.9; m.slab('stone', f, 0, f.len, m.h(top - 0.25), m.h(top), 0, 0.16, W); for (let x = 0.3; x < f.len - 0.3; x += 0.62) m.slab('stone', f, x, x + 0.3, m.h(top - 0.65), m.h(top - 0.25), 0, 0.12, W, 0.92, false); }
  for (const [r, y0, y1] of [[[-5, -4.8, 6.1, 4.8], 7.4, 8.7], [[-4.4, 4.6, 2.95, 10], 4.6, 5.6], [[-4.4, -10, 2.95, -4.6], 4.6, 5.6]] as const) for (const [u, v] of box(r[0], r[1], r[2], r[3])) { m.box('stone', [u - 0.34, v - 0.34, u + 0.34, v + 0.34], m.h(y0), m.h(y1), W); m.spire(box(u - 0.4, v - 0.4, u + 0.4, v + 0.4), m.h(y1), m.h(y1 + 0.45), '#8b8d8a'); }
  for (const f of [a[2], b[0]]) { const x = f.len / 2; m.blind('stone', f, x, 1.9, m.h(0.1), m.h(3.6), PANE.oak, OAK, 0.05); m.archivolt('stone', f, x, m.h(2.65), 1.25, 0.28, 0.14, W); } { const f = e[1], x = f.len / 2; m.blind('stone', f, x, 1.6, m.h(0.1), m.h(3.4), PANE.oak, W, 0.25); m.lights(f, x - 0.5, x + 0.5, 1, 0.9, 5, 6.2, PANE.rose, W); }
  for (const f of [n[0], n[2]]) for (const x of f === n[0] ? [9, 10.4] : [0.9, 2.2]) m.blind('stone', f, x, 0.8, m.h(3), m.h(6), PANE.one, W, 0.12); { const f = face([-7.2, -9.7], [-4.4, -9.7]); m.panel('stone', f, 0.7, 1.9, m.h(0.1), m.h(2.3), 0.05, OAK, 1, PLAIN); }
  { const [U, V, r] = [5.2, 0, 0.95], at = (q: number): Plan => box(U - q, V - q, U + q, V + q), w = m.shell(at(r), 11.6, { wall: W }, 8.4); for (const f of w) { m.blind('stone', f, r, 0.8, m.h(9.9), m.h(11.3), PANE.dark, W, 0.12); m.slab('stone', f, -0.12, f.len + 0.12, m.h(11.5), m.h(11.75), -0.2, 0.2, W); } m.loft(at(0.75), m.h(11.75), at(0.55), m.h(12.2), W, false); m.spire(at(0.62), m.h(12.2), m.h(14.7), CU); m.post(U, V, m.h(14.5), m.h(15.4), 0.04, '#4d5654', 5); m.chimney(0.4, 0, 9.8, 11, W, 0.4); }
  return m;
}
