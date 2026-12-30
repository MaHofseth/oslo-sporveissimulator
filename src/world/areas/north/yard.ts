import { PLAIN } from '../karljohan/kit';
import type { Point } from '../../landmarks/builder';
import { back, fence, wall, type Build } from './kit';
import { lamps } from '../../../shade/lamps';
import { SIGN } from './textures';

type Line = readonly (readonly [x: number, z: number])[];
const GREEN = '#3f5550', TEAL = '#4c7a78', CONCRETE = '#b3afa6', STEEL = '#8b9297', WOOD = '#9c9080', BENCH = '#a8743c', TAR = '#7c7c7d', BLUE = '#2f6db0';
/** The low concrete wall between the trams and the motorway, behind the platform towards Sinsen and on to the north. */
export const PARAPET: Line = [[2985.9, -2592], [2973.2, -2645.5], [2961.6, -2686], [2958.6, -2696]];
/** The brick wall further south, between the motorway and the path to the underpass. The laser has it just over two metres high. */
export const NOISE: Line = [[2989.1, -2582.4], [2991.6, -2573.5], [2997, -2556]];
/** The railing behind the platform towards Storo. */
export const RAILING: Line = [[2991.7, -2621.95], [2982.16, -2657]];
/** The platform beside the station building: its edge along the train, and its back, from north to south. */
const FRONT: Line = [[2905.7, -2668.2], [2908.1, -2661.1], [2910.4, -2653.7], [2913.3, -2642.8], [2927.7, -2579.9], [2939.1, -2530.4], [2942.4, -2516], [2958.8, -2445]];
const BEHIND: Line = [[2908.5, -2669.1], [2910.9, -2662], [2913.3, -2654.3], [2916.1, -2643.3], [2926.6, -2598.3], [2930.2, -2595.1], [2938.5, -2560.3], [2948, -2517.8], [2948.3, -2510.8], [2963.8, -2444.5]];
/** The narrow one of planks between the two tracks. */
const PLANKS: Line = [[2913.75, -2615], [2946, -2475]], WIDE = 1.95;
/** Wire hoops round the trees on the trams' platforms. */
const TREES: Line = [[2990, -2627], [2986, -2641], [2975, -2641]];
/** The bus shelters: the middle of the back wall, and a point further on along it, with the street to the right. */
const SHELTERS: readonly [Line[number], Line[number]][] = [[[3000.7, -2541.5], [3001.7, -2537.6]], [[2980.75, -2501.7], [2979.75, -2505.6]]];

const across = (p: Line, z: number): number => { let i = 1; while (i < p.length - 1 && z > p[i][1]) i++; const [a, b] = [p[i - 1], p[i]]; return a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]); };
const along = (p: Line, step: number): [x: number, z: number][] => p.slice(1).flatMap((b, i) => { const a = p[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: n + (i === p.length - 2 ? 1 : 0) }, (_, k): [number, number] => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); });

/**
 * What stands round Grefsen stasjon besides its building: the two platforms of the railway, benches, a box of sand and signs at the station, the shelter for
 * bicycles and the round brick tower; the walls and the railing by the trams, and the shelters for the buses. From OpenStreetMap, Kartverket's laser heights
 * and photographs (Wikimedia Commons, 2007 to 2016). The hedges, the setts and the asphalt are in street/grefsen.ts.
 */
export const yard: Build = function* ({ b, y, floors }) {
  const P = (x: number, h: number, z: number): Point => [x, h, -z];
  // ---------- by the trams ----------
  fence(b, y, PARAPET, 0.85, CONCRETE, '#bdb9b0'); yield;
  fence(b, y, NOISE, 2, '#b08c7c', '#6d655f', 0, 'brick'); yield;
  const posts = along(RAILING, 2);
  posts.forEach(([x, z], i) => {
    const h = y(x, z), n = posts[i + 1]; b.lathe('stone', [x, -z], [[0.035, h - 0.3], [0.035, h + 1.02], [0.06, h + 1.06], [0.045, h + 1.13], [0, h + 1.15]], GREEN, 5);
    if (n) for (const t of [0.3, 0.65, 0.98]) b.rod(P(x, h + t, z), P(n[0], y(...n) + t, n[1]), 0.022, GREEN);
  });
  yield;
  for (const [x, z] of TREES) { const h = y(x, z) + 0.25; for (let k = 0; k < 6; k++) { const u = Math.cos(k * 1.047) * 0.36, v = Math.sin(k * 1.047) * 0.36; b.rod(P(x + u, h - 0.3, z + v), P(x + u, h + 1.1, z + v), 0.018, TEAL); } for (const t of [0.5, 1.1]) b.lathe('stone', [x, -z], [[0.35, h + t], [0.39, h + t], [0.39, h + t + 0.05], [0.35, h + t + 0.05]], TEAL, 10); }
  yield;
  // ---------- the platform by the building, a slope down to the yard behind it ----------
  const rows = along(FRONT, 6).map(([x, z], i, all) => { const n = all[Math.min(i + 1, all.length - 1)], m = all[Math.max(i - 1, 0)], l = Math.hypot(n[0] - m[0], n[1] - m[1]), nx = -(n[1] - m[1]) / l, nz = (n[0] - m[0]) / l, side = Math.sign(nx); return { x, z, nx: nx * side, nz: nz * side, wide: Math.max(2.4, (across(BEHIND, z) - x) * nx * side) }; });
  const at = (r: (typeof rows)[number], o: number): [number, number] => [r.x + r.nx * o, r.z + r.nz * o];
  const high = rows.map((r) => Math.max(y(...at(r, 0)) + 0.35, y(...at(r, r.wide)) + 0.1));
  for (let i = 1; i < rows.length; i++) {
    const [r, s] = [rows[i - 1], rows[i]], [g, h] = [high[i - 1], high[i]], q = (o: number, k: 0 | 1, d = 0): Point => { const [x, z] = at(k ? s : r, o < 0 ? (k ? s : r).wide - o - 1 : o); return P(x, (k ? h : g) + d, z); };
    const strip = (m: number, n: number, css: string): void => b.quad('top', q(m, 0), q(m, 1), q(n, 1), q(n, 0), css, PLAIN);
    strip(0, 0.4, '#c4c0b7'); strip(0.4, -1, TAR);
    const [e, f] = [at(r, r.wide + 1.1), at(s, s.wide + 1.1)]; b.quad('top', q(-1, 0), q(-1, 1), P(f[0], Math.min(h, y(...f) + 0.02), f[1]), P(e[0], Math.min(g, y(...e) + 0.02), e[1]), TAR, PLAIN);
    b.quad('stone', P(r.x, y(r.x, r.z) - 0.4, r.z), P(s.x, y(s.x, s.z) - 0.4, s.z), P(s.x, h, s.z), P(r.x, g, r.z), CONCRETE, PLAIN, 0.85);
    floors.push({ y: (g + h) / 2, p: [r.x, r.z, s.x, s.z, ...at(s, s.wide), ...at(r, r.wide)] });
  }
  for (const [r, h] of [[rows[0], high[0]], [rows.at(-1)!, high.at(-1)!]] as const) { const [x, z] = at(r, r.wide), f = r === rows[0] ? wall(x, z, r.x, r.z) : wall(r.x, r.z, x, z); b.panel('stone', f, 0, f.len, y(r.x, r.z) - 0.4, h, 0, CONCRETE, 0.8, PLAIN); }
  yield;
  // ---------- the one of planks ----------
  const deck = along(PLANKS, 1.2), long = wall(...PLANKS[0], ...PLANKS[1]), [ox, oz] = [-long.dv, -long.du], top = (x: number, z: number): number => y(x, z) + 0.45, D = (p: readonly [number, number], o: number, d = 0): Point => P(p[0] + ox * o, top(p[0], p[1]) + d, p[1] + oz * o);
  for (let i = 1; i < deck.length; i++) {
    const [p, q] = [deck[i - 1], deck[i]]; b.quad('top', D(p, 0), D(q, 0), D(q, WIDE), D(p, WIDE), WOOD, PLAIN, 0.92 + ((i * 7) % 5) * 0.035);
    if (i % 4) continue; const a = deck[i - 4]; b.quad('stone', D(a, 0, -0.75), D(q, 0, -0.75), D(q, 0), D(a, 0), WOOD, PLAIN, 0.6); b.quad('stone', D(q, WIDE, -0.75), D(a, WIDE, -0.75), D(a, WIDE), D(q, WIDE), WOOD, PLAIN, 0.6);
    b.quad('top', D(a, 0.5, 0.006), D(q, 0.5, 0.006), D(q, 0.6, 0.006), D(a, 0.6, 0.006), '#d8ae2c', PLAIN);
    floors.push({ y: (top(...a) + top(...q)) / 2, p: [a[0], a[1], q[0], q[1], q[0] + ox * WIDE, q[1] + oz * WIDE, a[0] + ox * WIDE, a[1] + oz * WIDE] });
  }
  yield;
  // ---------- the station's name on both platforms ----------
  for (const [x, z] of [[2922.3, -2612], [2939.5, -2538]] as const) {
    const h = y(x, z) + 0.4, f = wall(x - 0.24, z - 1.08, x + 0.24, z + 1.08), tall = f.len / SIGN.name.wide;
    for (const s of [0.12, f.len - 0.12]) b.bar(f, s - 0.04, s + 0.04, h - 0.4, h + 2.3, -0.04, 0.04, STEEL);
    b.bar(f, 0, f.len, h + 2.3, h + 2.3 + tall, -0.04, 0.04, '#1b2c50'); b.panel('decal', f, 0, f.len, h + 2.3, h + 2.3 + tall, 0.05, '#ffffff', 1, SIGN.name.cell); b.panel('decal', back(f, 0), 0, f.len, h + 2.3, h + 2.3 + tall, 0.05, '#ffffff', 1, SIGN.name.cell);
  }
  // Lamps along the back of the long one.
  for (const z of [-2648, -2612, -2553, -2522, -2488]) {
    const x = across(BEHIND, z) - 0.35, h = y(x, z), t = h + 5.2; b.lathe('stone', [x, -z], [[0.09, h - 0.3], [0.075, h + 1], [0.05, t]], STEEL, 6);
    for (const s of [-1, 1]) { b.rod(P(x, t - 0.05, z), P(x + s * 0.9, t + 0.12, z), 0.03, STEEL); b.rod(P(x + s * 0.8, t + 0.1, z), P(x + s * 1.35, t + 0.16, z), 0.075, '#d9dcda'); }
    lamps.add(x, t, z);
  }
  // ---------- before the building ----------
  const front = wall(2935.6, -2589.2, 2939.9, -2568.6), g = y(2934, -2580), L = front.len;
  const seat = (x: number): void => { for (const s of [-0.7, 0.7]) b.bar(front, x + s - 0.04, x + s + 0.04, g - 0.2, g + 0.42, 0.75, 1.1, '#4a4a48'); for (const [y0, a, c] of [[0.42, 0.72, 0.9], [0.42, 0.95, 1.13], [0.62, 0.62, 0.68], [0.8, 0.6, 0.66]]) b.bar(front, x - 1, x + 1, g + y0, g + y0 + (y0 > 0.5 ? 0.13 : 0.05), a, c, BENCH); };
  seat(L * 0.4); seat(L * 0.735);
  { const x = L * 0.295; b.bar(front, x - 0.65, x + 0.65, g - 0.2, g + 0.62, 0.55, 1.25, '#93a65c'); b.bar(front, x - 0.7, x + 0.7, g + 0.62, g + 0.72, 0.5, 1.3, '#a3b56a'); }
  b.bar(front, L * 0.155 - 0.25, L * 0.155 + 0.25, g - 0.2, g + 1.1, 0.55, 0.95, '#9a9c98');
  for (const k of [0.11, 0.465, 0.61, 0.955]) { const [u, , v] = b.at(front, L * k, 0, 0.95); b.lathe('stone', [u, v], [[0.24, g - 0.2], [0.38, g + 0.45], [0.33, g + 0.45], [0.3, g + 0.4], [0, g + 0.42]], '#a9a59b', 8); b.lathe('stone', [u, v], [[0.2, g + 0.4], [0.27, g + 0.65], [0.16, g + 1.05], [0, g + 1.3]], '#4d6b3a', 6); }
  yield;
  // The round tower at its southern end.
  { const c = [2950.5, 2569.7] as const, t = y(c[0], -c[1]) - 0.6, e = g + 7.3; b.lathe('brick', c, [[2.4, t], [2.4, e]], '#c98f74', 16); b.lathe('stone', c, [[2.4, e], [2.52, e], [2.52, e + 0.22], [2.2, e + 0.22]], '#5c4a43', 16); b.lathe('top', c, [[2.3, e + 0.12], [0, e + 0.2]], '#5d5f5c', 16); }
  // ---------- the bicycles' shelter ----------
  { const f = wall(2934.05, -2608.4, 2935.35, -2602.8), h = Math.max(y(2935, -2606), y(2936.5, -2606)), deep = 1.8; for (const x of [0.1, f.len / 2, f.len - 0.1]) for (const o of [-0.1, -deep + 0.1]) b.bar(f, x - 0.04, x + 0.04, h - 0.6, h + (o > -1 ? 2.35 : 2.15), o - 0.04, o + 0.04, STEEL);
    const q = (x: number, o: number, t: number): Point => b.at(f, x, h + t, o); b.quad('top', q(-0.2, 0.25, 2.42), q(f.len + 0.2, 0.25, 2.42), q(f.len + 0.2, -deep - 0.1, 2.18), q(-0.2, -deep - 0.1, 2.18), '#b9c4c8', PLAIN); b.quad('stone', q(-0.2, -deep - 0.1, 2.14), q(f.len + 0.2, -deep - 0.1, 2.14), q(f.len + 0.2, 0.25, 2.38), q(-0.2, 0.25, 2.38), '#b9c4c8', PLAIN, 0.8);
    for (let k = 0; k < 6; k++) { const x = 0.5 + (k * (f.len - 1)) / 5; b.rod(q(x, -0.45, -0.2), q(x, -0.45, 0.8), 0.022, STEEL); b.rod(q(x, -1.15, -0.2), q(x, -1.15, 0.8), 0.022, STEEL); b.rod(q(x, -0.45, 0.8), q(x, -1.15, 0.8), 0.022, STEEL); } }
  yield;
  // ---------- where the buses stop ----------
  for (const [m, n] of SHELTERS) {
    const f = wall(m[0] * 1.5 - n[0] * 0.5, m[1] * 1.5 - n[1] * 0.5, n[0], n[1]), len = Math.min(4.2, f.len), h = Math.max(y(...m), y(...n)) + 0.03, deep = 1.3;
    for (const x of [0.05, len / 2, len - 0.05]) b.bar(f, x - 0.04, x + 0.04, h - 0.4, h + 2.4, -0.04, 0.04, BLUE); for (const x of [0.05, len - 0.05]) b.bar(f, x - 0.04, x + 0.04, h - 0.4, h + 2.4, deep - 0.08, deep, BLUE);
    b.bar(f, -0.05, len + 0.05, h + 2.4, h + 2.55, -0.1, deep + 0.15, BLUE); b.bar(f, 0.4, len - 0.4, h + 0.42, h + 0.48, 0.1, 0.45, BENCH); for (const x of [0.7, len - 0.7]) b.bar(f, x - 0.03, x + 0.03, h - 0.1, h + 0.42, 0.2, 0.35, STEEL);
    b.panel('decal', f, 0.09, len / 2 - 0.04, h + 0.15, h + 2.4, 0, '#ffffff', 1, SIGN.pane.cell); b.panel('decal', f, len / 2 + 0.04, len - 0.09, h + 0.15, h + 2.4, 0, '#ffffff', 1, SIGN.pane.cell);
    const p = b.at(f, len + 1.6, 0, deep), s = { ...f, u: p[0], v: p[2] }; b.bar(s, -0.03, 0.03, h - 0.4, h + 2.9, -0.03, 0.03, STEEL); const t = { ...f, u: p[0] - f.dv * 0.3, v: p[2] + f.du * 0.3, du: f.dv, dv: -f.du, len: 0.6 }; b.bar(t, 0, 0.6, h + 2.3, h + 2.9, -0.02, 0.02, BLUE); b.panel('decal', t, 0, 0.6, h + 2.3, h + 2.9, 0.03, '#ffffff', 1, SIGN.bus.cell); b.panel('decal', back(t, 0), 0, 0.6, h + 2.3, h + 2.9, 0.03, '#ffffff', 1, SIGN.bus.cell);
  }
};
