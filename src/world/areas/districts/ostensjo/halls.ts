/** The two great sports halls of the south-east under their arched roofs, and the radar on Haukåsen. */
import { PLAIN, face, type Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { ngon } from '../../stortorvet/kit';
import { House, box } from '../kit';

interface Skin { wall: string; rib: string; roof: string; foot: string; /** Where the lower part of the wall ends. */ low: number; ribs: number }
/** A hall under a roof bent over v, `h` metres high at each v, with ribs on its gables. */
function vault(m: House, [u0, v0, u1, v1]: [number, number, number, number], h: (v: number) => number, c: Skin): void {
  const n = 18, vs = Array.from({ length: n + 1 }, (_, i) => v0 + ((v1 - v0) * i) / n), O = 0.5;
  for (let i = 0; i < n; i++) m.tilt([[u0 - O, vs[i], h(vs[i])], [u1 + O, vs[i], h(vs[i])], [u1 + O, vs[i + 1], h(vs[i + 1])], [u0 - O, vs[i + 1], h(vs[i + 1])]], c.roof, i % 3 ? 0 : 14);
  for (const f of [face([u1, v0], [u1, v1]), face([u0, v1], [u0, v0])]) {
    const out = f.u === u1, at = (x: number): number => h(out ? v0 + x : v1 - x), k = 18;
    for (let i = 0; i < k; i++) { const a = (f.len * i) / k, b = (f.len * (i + 1)) / k, l = Math.min(c.low, at(a), at(b)); m.shape('stone', f, [[a, m.h(-4)], [b, m.h(-4)], [b, m.h(l)], [a, m.h(l)]], 0, c.foot); if (at(a) > l + 0.05 || at(b) > l + 0.05) m.shape('stone', f, [[a, m.h(l)], [b, m.h(l)], [b, m.h(Math.max(l + 0.01, at(b)))], [a, m.h(Math.max(l + 0.01, at(a)))]], 0, c.wall); m.rake('stone', f, [a, m.h(at(a) - 0.4)], [b, m.h(at(b) - 0.4)], 0.55, -0.1, O + 0.05, c.rib); }
    for (let i = 0; c.ribs && i <= c.ribs; i++) { const x = 0.15 + ((f.len - 0.3) * i) / c.ribs; m.slab('stone', f, x - 0.14, x + 0.14, m.h(-1), m.h(at(x)), 0, 0.3, c.rib, 1, false); }
  }
  for (const [f, y] of [[face([u0, v0], [u1, v0]), h(v0)], [face([u1, v1], [u0, v1]), h(v1)]] as const) { m.panel('stone', f, 0, f.len, m.h(-4), m.h(y), 0, c.foot, 1, PLAIN); m.slab('stone', f, 0, f.len, m.h(y - 0.35), m.h(y + 0.05), 0, 0.3, c.rib); }
  for (let i = 0; i < n; i += 3) m.block([u0, vs[i], u1, vs[i + 3]], m.h(-4), m.h(Math.min(h(vs[i]), h(vs[i + 3]))));
}

export function ekeberghallen(site: Site): House {
  const m = new House(site, false), DARK = '#34373a', BRICK = '#c08a78', LOW = { wall: BRICK, layer: 'brick', edge: DARK, roof: '#5b5e5f' } as const, GREY = { wall: '#6f7476', edge: DARK, roof: '#7c8081' }; m.deep = 6;
  vault(m, [-30.5, -38.8, 45.2, 17.6], (v) => 19 - 0.0205 * (v + 10.6) ** 2, { wall: '#c9ced0', rib: DARK, roof: '#b9bebf', foot: '#7c5a50', low: 3.4, ribs: 18 });
  // The low halls in front, of brick with a band of dark windows under the roof.
  const F: Plan = [[-36.1, 14], [45.2, 14], [45.2, -3.5], [53, -3.5], [53, 31.5], [56, 31.5], [56, 43.7], [28.9, 43.7], [28.9, 36.2], [24.9, 36.2], [24.9, 33.85], [-36.1, 33.85]], w = m.flatted(F, 4.1, LOW); for (const f of w) if (f.len > 6 && f !== w[0]) { m.panel('stone', f, 0.4, f.len - 0.4, m.h(2.2), m.h(3.7), 0.04, DARK, 1, PLAIN); m.lights(f, 0.4, f.len - 0.4, Math.round(f.len / 1.9), 1.7, 2.3, 3.6, PANE.sky, undefined, 0.06); }
  { const f = w[10], x = 12; m.panel('stone', f, x - 7, x + 7, m.h(0), m.h(3.7), 0.07, DARK, 1, PLAIN); m.lights(f, x - 6.8, x + 6.8, 8, 1.5, 0.15, 3.5, PANE.curtain, undefined, 0.1); m.slab('stone', f, x - 6, x + 6, m.h(3.55), m.h(4.5), 0, 0.5, '#f0f0ec'); m.sign(f, x, 3.72, 0.6, 'Ekeberg idrettshall', '#22262b', { middle: true, out: 0.53 }); m.slab('stone', f, x - 8, x + 8, m.h(3.7), m.h(4.1), 0, 1.6, DARK); }
  // The block of the smaller halls behind, and the rooms on both sides.
  const b = m.flatted([[-54, -39.7], [-30.4, -39.7], [-30.4, 7.9], [-40.3, 7.9], [-40.3, 13.2], [-53.8, 13.2]], 11.3, GREY); for (const f of b) { for (let x = 1.2; x < f.len; x += 1.2) m.panel('stone', f, x, x + 0.06, m.h(-1), m.h(10.9), 0.03, GREY.wall, 0.78, PLAIN); if (f.len > 20) m.lights(f, 1, f.len - 1, Math.round(f.len / 2.4), 2.1, 1.2, 2.6, PANE.sky, undefined, 0.05); }
  m.flatted(box(-45, -34, -33, -9), 13, GREY, 11); m.flatted(box(45, -28.5, 52.8, -14), 5, GREY); m.flatted(box(39.8, -43.7, 44.4, -38.6), 4, GREY); m.flatted(box(-56, -12.3, -53.8, -6.9), 4, GREY); m.lights(face([45.2, -3.5], [45.2, 14]), 1, 1.2, 1, 0.1, 5, 5.2, PANE.sky);
  return m;
}

export function manglerudhallen(site: Site): House {
  const m = new House(site, false), h = (v: number): number => 18.2 - (v < -12 ? 0.0042 : 0.0049) * (v + 12) ** 2, G = '#8c9194', DARK = '#5f6467'; m.deep = 5;
  vault(m, [-49, -36, 49, 36], h, { wall: '#dde0e1', rib: '#a9adaf', roof: '#d5d8d9', foot: G, low: 7, ribs: 0 });
  for (const f of [face([-49, 36], [-49, -36]), face([49, -36], [49, 36])]) { m.panel('stone', f, 0, f.len, m.h(-1), m.h(3), 0.03, DARK, 1, PLAIN); for (let x = 3; x < f.len; x += 3) m.panel('stone', f, x, x + 0.05, m.h(-1), m.h(7), 0.04, G, 0.75, PLAIN); m.panel('stone', f, 37, 45, m.h(0), m.h(5.4), 0.07, '#2f6a9d', 1, PLAIN); for (let i = 1; i < 6; i++) m.panel('stone', f, 37, 45, m.h(i * 0.9), m.h(i * 0.9 + 0.05), 0.08, '#2f6a9d', 0.7, PLAIN); for (const [a, b, n] of [[23, 36, 6], [46.5, 59, 6]]) { m.lights(f, a, b, n, 1.9, 1.7, 2.7, PANE.sky, '#d9dcdd', 0.06); m.lights(f, a, b, n, 1.1, 0, 1.2, PANE.dark, undefined, 0.05); } m.panel('stone', f, 64, 68, m.h(0), m.h(3.2), 0.07, '#a9adaf', 1, PLAIN); }
  for (const f of [face([-49, -36], [49, -36]), face([49, 36], [-49, 36])]) for (let x = 4; x < f.len; x += 4) m.panel('stone', f, x, x + 0.05, m.h(-1), m.h(f.v > 0 ? 6.8 : 15.6), 0.03, G, 0.75, PLAIN);
  return m;
}

/** The radar on Haukåsen: a white ball 20 m across on a shaft of concrete. */
export function haukasen(site: Site): House {
  const m = new House(site, false), CON = '#a8a296', R = 9.75, Y = 22.05, DARK = '#5a5c5b', ball: [number, number][] = []; m.deep = 5;
  const low = -0.56; for (let i = 0; i <= 14; i++) { const a = Math.asin(low) + ((Math.PI / 2 - Math.asin(low)) * i) / 14; ball.push([Math.max(0, Math.cos(a) * R), m.h(Y + Math.sin(a) * R)]); } m.lathe('stone', [0, 0], ball, '#f2f3f1', 32, undefined, undefined, true);
  // Its panels meet along the seams of a football.
  { const g = (1 + Math.sqrt(5)) / 2, ico: number[][] = []; for (const a of [-1, 1]) for (const b of [-g, g]) ico.push([0, a, b], [a, b, 0], [b, 0, a]); const near = (p: number[], q: number[], d: number): boolean => Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) - d) < 0.01, pts: number[][] = []; for (const p of ico) for (const q of ico) if (near(p, q, 2)) pts.push(p.map((c, i) => c + (q[i] - c) / 3));
    const on = (p: number[], q: number[], t: number): [number, number, number] => { const v = p.map((c, i) => c + (q[i] - c) * t), l = Math.hypot(...v); return [(v[0] / l) * (R + 0.02), m.h(Y + (v[1] / l) * (R + 0.02)), (v[2] / l) * (R + 0.02)]; };
    pts.forEach((p, i) => pts.slice(i + 1).forEach((q) => { if (!near(p, q, 2 / 3)) return; for (let k = 0; k < 3; k++) { const a = on(p, q, k / 3), b = on(p, q, (k + 1) / 3); if (Math.min(a[1], b[1]) > m.h(Y + low * R)) m.rod(a, b, 0.035, '#a4a8a8'); } })); }
  const y = Y + low * R; m.lathe('stone', [0, 0], [[4.4, m.h(y - 1.3)], [8.6, m.h(y - 0.7)], [8.75, m.h(y)], [8, m.h(y + 0.05)]], DARK, 32);
  // The room below it, eight-sided, and the shaft.
  const T = Math.PI / 8, rim = ngon(0, 0, 5.4, 8, T), foot = ngon(0, 0, 3.4, 8, T); m.shell(rim, y - 0.6, { wall: CON }, 11.8); m.loft(foot, m.h(10.6), rim, m.h(11.8), CON, false, 0.85); rim.forEach((p, i) => { const f = face(p, rim[(i + 1) % 8]); m.lights(f, 0.15, f.len - 0.15, 4, 0.86, 13, 14.7, PANE.sky, undefined, 0.05); m.slab('stone', f, 0, f.len, m.h(12.7), m.h(12.85), 0, 0.12, DARK); });
  for (const f of m.shell(box(-2.6, -2.6, 2.6, 2.6), 11, { wall: CON })) for (let k = 1; k < 8; k++) m.panel('stone', f, 0, f.len, m.h(k * 1.4), m.h(k * 1.4 + 0.04), 0.02, CON, 0.7, PLAIN); m.block([-2.6, -2.6, 2.6, 2.6], m.h(-5), m.h(11)); m.prism(ngon(0, 0, 8, 8, T), m.h(y - 1), m.h(Y + 6));
  m.panel('stone', face([-2.6, 2.6], [-2.6, -2.6]), 1.9, 3.1, m.h(0), m.h(2.2), 0.05, '#4d5a5e', 1, PLAIN); for (const d of [-0.25, 0.25]) m.rod([2.75, m.h(0.2), d], [2.75, m.h(11), d], 0.04, DARK); for (let k = 1; k < 26; k++) m.rod([2.75, m.h(k * 0.42), -0.25], [2.75, m.h(k * 0.42), 0.25], 0.025, DARK);
  m.post(0, 0, m.h(Y + R - 0.1), m.h(Y + R + 0.9), 0.05, '#8a8c8b', 5);
  return m;
}
