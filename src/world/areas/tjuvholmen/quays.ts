import * as THREE from 'three';
import { lamps } from '../../../shade/lamps';
import { bar, length, lerp, outward, type Kit3, type Spot, type V3 } from './kit';
import { BANK, BEACH, BRIDGES, FILIPSTAD, HOLMEN, JETTIES, ODDEN, SKJAERET, bridgeY, off, onTjuvholmen, shore, shrink, within, type Bridge } from './land';

/**
 * Where Tjuvholmen meets the water: walls of concrete with a coping of granite, the beach, the bridges with their white railings, the
 * bathing jetties, lamps along the promenades, and three pieces of the sculpture park. Where lamps and sculptures stand is judged from photographs.
 */
export type Ground = (x: number, z: number) => number;
const COPING = 1.35, WHITE = '#e9ecec', RED = '#a8281f', DARK = '#2c3134';
const POOLSIDE: Spot[] = [[-243.6, 963.8], [-239.7, 985.5], [-236.2, 1001.8], [-235.6, 1001.5], [-231.3, 1021.5]];
/** Tjuvholmen allé, along its middle, on either side of its bridge. */
const ALLE: Spot[][] = [[[-273.8, 1024.6], [-264.3, 1037.8], [-268.5, 1052.1], [-312.1, 1130.4], [-342.7, 1187.2]], [[-372.9, 1229.2], [-396, 1266.8], [-406.1, 1283.3], [-429, 1321.4], [-445.8, 1352.6]]];
/** Which sides of Skjæret are beach. */
const FIRST = SKJAERET.indexOf(BEACH[0]), LAST = FIRST + BEACH.length - 1;

/** The wall and the coping along one side of the land, following the ground. `inn` are the same corners further in. */
function rim(k: Kit3, a: Spot, b: Spot, c: Spot, d: Spot, out: V3, g: Ground, wall = true): void {
  const n = Math.max(1, Math.round(length(a, b) / 4)), y = ([x, z]: Spot): number => g(x, z) + 0.05;
  for (let i = 0; i < n; i++) {
    const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), r = lerp(c, d, i / n), s = lerp(c, d, (i + 1) / n), yr = y(r), ys = y(s), yp = Math.max(y(lerp(p, r, 0.1)), yr - 0.1), yq = Math.max(y(lerp(q, s, 0.1)), ys - 0.1);
    k.from = [a[0], 2, a[1]];
    k.face('concrete', [[p[0], wall ? -1.6 : yp - 0.7, p[1]], [q[0], wall ? -1.6 : yq - 0.7, q[1]], [q[0], yq, q[1]], [p[0], yp, p[1]]], out);
    k.face('granite', [[p[0], yp, p[1]], [q[0], yq, q[1]], [s[0], ys, s[1]], [r[0], yr, r[1]]], [0, 1, 0], '#f2f0ea', { part: 'top' });
  }
}

/** Where the beach ends and the quay begins the ground is cut away further and further in: a wedge of stone that follows it. */
function wedge(k: Kit3, a: Spot, b: Spot, c: Spot, d: Spot, out: V3, g: Ground): void {
  const n = Math.max(2, Math.round(length(a, b) / 1.5)), m = 6, at = (i: number, j: number): V3 => { const [x, z] = lerp(lerp(a, b, i / n), lerp(c, d, i / n), j / m), q = lerp(lerp(a, b, i / n), lerp(c, d, i / n), Math.max(j / m, 0.02)); return [x, g(...q) + 0.05, z]; };
  k.from = [a[0], 2, a[1]];
  for (let i = 0; i < n; i++) {
    const p = at(i, 0), q = at(i + 1, 0); k.face('concrete', [[p[0], -1.6, p[2]], [q[0], -1.6, q[2]], q, p], out);
    for (let j = 0; j < m; j++) for (const t of [[at(i, j), at(i + 1, j), at(i + 1, j + 1)], [at(i, j), at(i + 1, j + 1), at(i, j + 1)]]) k.face('granite', t, [0, 1, 0], '#f2f0ea', { part: 'top' });
  }
}

/** A railing between two spots at heights that `y` gives: posts, level bars and a rail to lean on. */
function railing(k: Kit3, a: Spot, b: Spot, y: (q: Spot) => number, css: string, bars = 4): void {
  const n = Math.max(1, Math.round(length(a, b) / 2)); let p = a, yp = y(a);
  for (let i = 0; i <= n; i++) {
    const q = lerp(a, b, i / n), yq = y(q); k.rod([q[0], yq - 0.1, q[1]], [q[0], yq + 1.08, q[1]], 0.035, css, 4);
    if (i) { for (let j = 1; j <= bars; j++) k.rod([p[0], yp + 0.2 * j, p[1]], [q[0], yq + 0.2 * j, q[1]], 0.014, css, 3); k.rod([p[0], yp + 1.08, p[1]], [q[0], yq + 1.08, q[1]], 0.04, css, 4); }
    p = q; yp = yq;
  }
}

function bridge(k: Kit3, d: Bridge): void {
  const n = d.arch > 0.8 ? 16 : 6, [a0, b0, b1, a1] = d.p, y = (q: Spot): number => bridgeY(d, q[0], q[1]) + 0.05, deep = d.make === 'stone' ? 0.9 : 0.45, l = length(d.a, d.b), nx = (a0[0] - d.a[0]) / (d.wide / 2), nz = (a0[1] - d.a[1]) / (d.wide / 2);
  const css = d.make === 'red' ? RED : WHITE; k.from = [d.a[0], 0, d.a[1]];
  for (let i = 0; i < n; i++) {
    const p = lerp(a0, b0, i / n), q = lerp(a0, b0, (i + 1) / n), r = lerp(a1, b1, i / n), s = lerp(a1, b1, (i + 1) / n), yp = y(p), yq = y(q);
    k.face(d.make === 'stone' ? 'granite' : 'planks', [[p[0], yp, p[1]], [q[0], yq, q[1]], [s[0], yq, s[1]], [r[0], yp, r[1]]], [0, 1, 0], '#ffffff', { part: 'top' });
    k.face('plain', [[p[0], yp - deep, p[1]], [q[0], yq - deep, q[1]], [s[0], yq - deep, s[1]], [r[0], yp - deep, r[1]]], [0, -1, 0], '#8f918f', { k: 0.7 });
    for (const [u, v, w] of [[p, q, 1], [r, s, -1]] as const) k.face('plain', [[u[0], yp - deep, u[1]], [v[0], yq - deep, v[1]], [v[0], yq + 0.06, v[1]], [u[0], yp + 0.06, u[1]]], [nx * w, 0, nz * w], d.make === 'stone' ? '#b3b0a8' : css);
  }
  for (const [u, v, w] of [[a0, b0, -1], [a1, b1, 1]] as const) { const e = (q: Spot): Spot => [q[0] + nx * 0.12 * w, q[1] + nz * 0.12 * w]; railing(k, e(u), e(v), y, css); }
  // Legs in the water where it is long.
  if (l > 20) for (const t of [0.33, 0.67]) for (const w of [-0.32, 0.32]) { const q = lerp(d.a, d.b, t), x = q[0] + nx * d.wide * w, z = q[1] + nz * d.wide * w; k.rod([x, -2, z], [x, y(q) - deep, z], 0.32, '#8c8f8f', 10); }
}

export function lamp(k: Kit3, x: number, z: number, g: Ground, high = 5): void {
  const y = g(x, z); k.rod([x, y - 0.1, z], [x, y + high, z], 0.075, DARK, 6, 0.05); k.rod([x, y + high, z], [x, y + high + 0.1, z], 0.26, DARK, 8); k.rod([x, y + high - 0.22, z], [x, y + high, z], 0.12, '#fbf4de', 6);
  lamps.add(x, y + high - 0.2, z);
}

export function* quays(k: Kit3, g: Ground, houses: readonly (readonly Spot[])[]): Generator<void> {
  const deck = (x: number, z: number, r = 0): boolean => BRIDGES.some((b) => within(b.p, x, z) || off(b.p, x, z, true) < r), room = (x: number, z: number, r: number): boolean => onTjuvholmen(x, z) && !deck(x, z, 1.5) && Math.hypot(x + 319, z - 1262) > 7 /* not before the museum's name */ && [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => !houses.some((p) => within(p as [number, number][], x + a, z + b)));
  for (const [p, closed] of [[HOLMEN, true], [SKJAERET, true], [ODDEN, false], [FILIPSTAD, false]] as const) {
    // An open shore has its water on the right, as the outline of an islet has if it is turned that way.
    const inn = shrink(p, () => COPING, closed), sides = closed ? p.length : p.length - 1; let lit = 11;
    const inward = closed || within(p === ODDEN ? [...ODDEN, [-240, 1200], [-240, 1000]] : [...FILIPSTAD, [-296, 1000], [-400, 1000]], ...inn[2 % p.length]);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % p.length; if (p === SKJAERET && i >= FIRST && i < LAST) continue;
      const m = lerp(p[i], p[j], 0.5), n = lerp(inn[i], inn[j], 0.5), s = inward ? 1 : -1, c = inward ? inn[i] : lerp(inn[i], p[i], 2), d = inward ? inn[j] : lerp(inn[j], p[j], 2), o: V3 = closed ? outward(p, i) : [(m[0] - n[0]) * s, 0, (m[1] - n[1]) * s];
      if (p === SKJAERET && (j === FIRST || i === LAST)) { const far = shrink(p, () => BANK + 0.3); wedge(k, p[i], p[j], j === FIRST ? c : far[i], j === FIRST ? far[j] : d, o, g); continue; }
      rim(k, p[i], p[j], c, d, o, p === FILIPSTAD ? (x, z) => Math.max(2.2, g(x, z)) : g);
      if (p === FILIPSTAD) continue;
      const l = length(p[i], p[j]);
      for (let t = (22 - lit) % 22; lit + l - t >= 0 && t < l; t += 22) { const q = lerp(p[i], p[j], t / l), x = q[0] - o[0] * 2.4 / (Math.hypot(o[0], o[2]) || 1), z = q[1] - o[2] * 2.4 / (Math.hypot(o[0], o[2]) || 1); if (room(x, z, 0.8) && !(p === SKJAERET && off(BEACH, x, z) < BANK + 1)) lamp(k, x, z, g); }
      lit = (lit + l) % 22;
    }
    yield;
  }
  // A pool of the harbour's paving reaches out to its quay, by the northern red bridge: coping there too.
  for (let i = 1; i < POOLSIDE.length; i++) { const p = POOLSIDE[i - 1], q = POOLSIDE[i], far = length(p, q), a = lerp(p, q, -0.75 / far), b = lerp(p, q, 1 + 0.75 / far), l = length(a, b), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, w = (q: Spot): Spot => [q[0] - nx * 1.4, q[1] - nz * 1.4]; rim(k, a, b, w(a), w(b), [nx, 0, nz], () => 2.2 + i * 0.004, false); }
  for (const p of ALLE) for (let i = 1, t = 6, s = 1; i < p.length; i++) { const l = length(p[i - 1], p[i]); for (; t < l; t += 15, s = -s) { const q = lerp(p[i - 1], p[i], t / l), x = q[0] - ((p[i][1] - p[i - 1][1]) / l) * 4.2 * s, z = q[1] + ((p[i][0] - p[i - 1][0]) / l) * 4.2 * s; if (room(x, z, 0.8)) lamp(k, x, z, g); } t -= l; }
  // The beach goes on a little way under the water.
  const rows = [-3, -1, 0.6, 2, 4, 6.5, BANK + 0.2].map((d) => ({ d, p: BEACH.map((_, i) => shrink(SKJAERET, () => d)[FIRST + i]) }));
  k.from = [BEACH[0][0], 0, BEACH[0][1]];
  for (let r = 1; r < rows.length; r++) for (let i = 1; i < BEACH.length; i++) {
    const y = ({ d }: { d: number }, [x, z]: Spot): number => (d > BANK ? g(x, z) + 0.04 : d < 0 ? 0.05 + d * 0.25 : shore(off(BEACH, x, z), Math.max(g(x, z), 2.4)) + 0.04), a = rows[r - 1], b = rows[r], q = [a.p[i - 1], a.p[i], b.p[i], b.p[i - 1]];
    k.face('gravel', [[q[0][0], y(a, q[0]), q[0][1]], [q[1][0], y(a, q[1]), q[1][1]], [q[2][0], y(b, q[2]), q[2][1]]], [0, 1, 0], '#ffffff', { part: b.d > 1 ? 'top' : 'wall' }); k.face('gravel', [[q[0][0], y(a, q[0]), q[0][1]], [q[2][0], y(b, q[2]), q[2][1]], [q[3][0], y(b, q[3]), q[3][1]]], [0, 1, 0], '#ffffff', { part: b.d > 1 ? 'top' : 'wall' });
  }
  yield;
  for (const b of BRIDGES) { bridge(k, b); if (b.make === 'stone') for (const s of [-1, 1]) for (let t = 0.04; t < 1; t += 0.085) { const q = lerp(b.a, b.b, t), l = length(b.a, b.b), x = q[0] - ((b.b[1] - b.a[1]) / l) * s * 3.4, z = q[1] + ((b.b[0] - b.a[0]) / l) * s * 3.4, y = bridgeY(b, x, z) + 0.05; k.rod([x, y, z], [x, y + 0.72, z], 0.13, '#33383a', 8); k.rod([x, y + 0.72, z], [x, y + 0.8, z], 0.15, '#a87a45', 8); } yield; }
  for (const { p, y } of JETTIES) { k.lid('planks', p, y + 0.03); k.ring('plain', p, 0.1, y + 0.03, '#6f6458'); }
  // Boulders off the end of the beach.
  for (let i = 0; i < 46; i++) { const r = (n: number): number => { const s = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return s - Math.floor(s); }, x = -414 - r(1) * 12 + r(2) * 3, z = 1349 + r(3) * 9, s = 0.45 + r(4) * 0.6, stone = new THREE.DodecahedronGeometry(s, 0); stone.scale(1.3, 0.75, 1); stone.rotateY(r(5) * 6); stone.translate(x, 0.35 + r(6) * 0.5, z); if (!deck(x, z)) k.add(stone, ['#4d5153', '#5a5d5e', '#44484a'][i % 3]); }
  yield;
  art(k, g);
}

/** Three of the works in the park: a pair of dark stone eyes, a cut white block, and the group in yellow and turquoise by the water. */
function art(k: Kit3, g: Ground): void {
  for (const [x, z] of [[-327, 1306], [-329.6, 1307.6]] as const) { const y = g(x, z), ball = new THREE.SphereGeometry(0.85, 18, 12); ball.translate(x, y + 0.72, z); k.add(ball, '#3b3b40'); const iris = new THREE.SphereGeometry(0.26, 10, 8); iris.translate(x + 0.5, y + 1.05, z + 0.42); k.add(iris, '#17171a'); }
  { const x = -346, z = 1336, y = g(x, z), p: Spot[] = [[x - 1.1, z - 1.1], [x + 1.1, z - 1.1], [x + 1.1, z + 1.1], [x - 1.1, z + 1.1]]; k.block('plain', p, y - 0.1, y + 2.2, '#eceae4', ['plain', '#eceae4']); }
  { const x = -372, z = 1352, y = g(x, z), base: Spot[] = [[x - 3.4, z - 1], [x + 2.9, z - 1.6], [x + 3.3, z + 1], [x - 3, z + 1.6]]; k.block('concrete', base, y - 0.2, y + 0.4, '#ffffff', ['concrete', '#ffffff']);
    for (const [a, h, css] of [[-2.2, 3.4, '#e3b52c'], [-0.7, 2.6, '#35a7a3'], [0.8, 3.7, '#e3b52c'], [2.2, 2.9, '#35a7a3']] as const) { k.rod([x + a, y + 0.3, z - a * 0.1], [x + a, y + h, z - a * 0.1], 0.2, css, 8); const ring = new THREE.TorusGeometry(0.42, 0.13, 6, 14); ring.translate(x + a, y + h + 0.4, z - a * 0.1); k.add(ring, css); }
    bar(k, [x - 2.2, y + 1.1, z + 0.2], [x + 0.8, y + 1.1, z - 0.1], 0.12, 0.24, '#d9772f'); }
}
