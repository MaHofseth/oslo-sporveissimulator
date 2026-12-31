/**
 * What is on the SL95's sides under the windows, measured in the same photographs as the front (nose.ts): the grilles, the hatches
 * with their handles, the black strip and the joints between the panels, the arches with the covers of the bogies in them, and the
 * steps under the double doors. All by metres back from the nearer end, and the same for whoever turns the tram half round.
 */
import * as THREE from 'three';
import { flat, type Mesher } from '../mesh';
import { leanAt } from './nose';
import { BOGIES, DOORS, HALF, LENGTH, SECTIONS } from './plan';

const LINE = '#2c343b', STRIP = '#1b2024', HOLE = '#14181b', MESH = '#3f474c', SLAT = '#78828a', LID = '#86b2dd', PLATE = '#6ba0d2', BOARD = '#c49a3f', EDGE = '#6b6f6c';
/** The grilles, by the middle of the window they are under: on the right in the first section and the front half of the middle one, and turned round on the left. */
const GRILLES = [[0, 3.325], [0, 4.93], [1, 13.15], [1, 14.7]] as const, GRILLE = { half: 0.305, y: [0.98, 1.105], rim: 0.05 } as const;
/** Handles of the hatches over the end bogies. */
const HANDLES = [2.83, 5.5] as const;
/** The black strip along the foot of the panels. By the last windows of the end sections it is only a joint. */
const BAND = [0.797, 0.833] as const, PLAIN = [7.4, 11.1] as const;
/** An arch: how far from the middle of the bogie its edges are, by height; and the cover in it. */
const ARCH = [[0.24, 1.42], [0.52, 1.42], [0.65, 1.32], [0.735, 1.16]] as const, COVER = { half: 1.12, y: [0.13, 0.5, 0.65], x: [1.285, 1.3, 1.13] } as const;

export function panels(paint: Mesher, i: 0 | 1, first: number): void {
  const { from, to, centre } = SECTIONS[i], start = i ? from : first, near = (d: number) => Math.min(d, LENGTH - d), out = (y: number, by = 0.004) => HALF - leanAt(y) + by;
  for (const s of [1, -1] as const) {
    const v = (d: number, y: number, by?: number) => new THREE.Vector3(s * out(y, by), y, d - centre), way = new THREE.Vector3(s, 0, 0);
    /** A patch on the side, from one distance to another at each of these heights. */
    const patch = (hex: string, rows: readonly (readonly [y: number, a: number, b: number])[], by?: number) => void paint.sheet(rows.map(([y, a, b]) => (s > 0 ? [a, b] : [b, a]).map((d) => v(d, y, by))), hex);
    const box = (hex: string, a: number, b: number, low: number, high: number, by?: number) => patch(hex, low < 1.02 && high > 1.02 ? [[low, a, b], [1.02, a, b], [high, a, b]] : [[low, a, b], [high, a, b]], by);
    /** Where the double doors on this side leave the wall. */
    const holes = DOORS.filter((o) => o.section === i && !o.single && (!o.side || o.side === s)).map((o) => [o.d - o.leaf - 0.05, o.d + o.leaf + 0.05] as const);
    const walls = holes.reduce<(readonly [number, number])[]>((all, [a, b]) => all.flatMap(([c, d]) => (a > d || b < c ? [[c, d] as const] : ([[c, a], [b, d]] as const).filter(([p, q]) => q > p + 0.02))), [[start, to - 0.03]]);
    const plain = (d: number) => !i && near(d) > PLAIN[0] && near(d) < PLAIN[1];
    for (const [a, b] of walls) if (plain((a + b) / 2)) box(LINE, a, b, 0.822, 0.832); else box(STRIP, a, b, ...BAND);

    for (const [k, mid] of GRILLES) if (k === i) for (const d of i ? [mid, LENGTH - mid] : [mid]) {
      if ((d < LENGTH / 2 ? 1 : -1) !== s) continue;
      const { half: h, y: [low, high], rim } = GRILLE;
      box(MESH, d - h, d + h, low, high); for (let n = 1; n < 6; n++) { const y = low + ((high - low) * n) / 6; box(SLAT, d - h, d + h, y - 0.004, y + 0.004, 0.007); }
      for (const [y0, y1] of [[low - rim, low - rim + 0.008], [high + rim - 0.03, high + rim - 0.022]]) box(LINE, d - h - rim, d + h + rim, y0, y1);
      for (const e of [-1, 1]) box(LINE, d + e * (h + rim) - 0.004, d + e * (h + rim) + 0.004, low - rim, high + rim - 0.022);
    }
    for (const b of BOGIES) if (b > from && b < to) {
      if (!i) for (const d of HANDLES) { box(LINE, d - 0.05, d + 0.05, 1.19, 1.2); box(LINE, d - 0.05, d - 0.042, 0.96, 1.2); box(LINE, d + 0.042, d + 0.05, 0.96, 1.2); box(HOLE, d - 0.03, d + 0.02, 0.965, 0.985); }
      // The arch is dark; the cover hangs in it, further out than the skirt, with a sloping lid, two holes and a grille at either end.
      patch(HOLE, ARCH.map(([y, h]) => [y, b - h, b + h])); const { half: h, y, x } = COVER, p = (e: number, k: number, less = 0) => new THREE.Vector3(s * x[k], y[k], b - centre + e * (h - less));
      const face = [p(-1, 0, 0.05), p(1, 0, 0.05), p(1, 1), p(-1, 1)], lid = [p(-1, 1), p(1, 1), p(1, 2, 0.12), p(-1, 2, 0.12)]; flat(paint, face, PLATE, way); flat(paint, lid, LID, new THREE.Vector3(s, 1, 0));
      for (const e of [-1, 1]) flat(paint, [p(e, 0, 0.05), p(e, 1), p(e, 2, 0.12), new THREE.Vector3(s * 1.13, y[0], b - centre + e * (h - 0.05))], PLATE, new THREE.Vector3(0, 0, e));
      const on = (d: number, q: number) => new THREE.Vector3(s * (x[0] + ((x[1] - x[0]) * (q - y[0])) / (y[1] - y[0]) + 0.004), q, d - centre), plate = (hex: string, a: number, c: number, low: number, high: number) => flat(paint, [on(a, low), on(c, low), on(c, high), on(a, high)], hex, way);
      for (const e of [-1, 1]) {
        plate(MESH, b + e * 0.96 - 0.08, b + e * 0.96 + 0.08, 0.2, 0.44); flat(paint, Array.from({ length: 8 }, (_, n) => on(b + e * 0.58 + Math.cos((n * Math.PI) / 4) * 0.045, 0.3 + Math.sin((n * Math.PI) / 4) * 0.045)), HOLE, way);
      }
      plate(LINE, b - h, b + h, 0.484, 0.49);
    }
    for (const [a, b] of holes) { // the step, out from under the door
      const v0 = (x: number, q: number, d: number) => new THREE.Vector3(s * x, q, d - centre); flat(paint, [v0(1.12, 0.325, a), v0(1.12, 0.325, b), v0(1.295, 0.325, b), v0(1.295, 0.325, a)], BOARD, new THREE.Vector3(0, 1, 0)); flat(paint, [v0(1.295, 0.27, a), v0(1.295, 0.27, b), v0(1.295, 0.325, b), v0(1.295, 0.325, a)], EDGE, way);
      for (const [d, e] of [[a, -1], [b, 1]] as const) flat(paint, [v0(1.12, 0.27, d), v0(1.295, 0.27, d), v0(1.295, 0.325, d), v0(1.12, 0.325, d)], EDGE, new THREE.Vector3(0, 0, e));
    }
  }
}
