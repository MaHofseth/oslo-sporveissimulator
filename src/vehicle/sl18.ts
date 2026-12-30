/**
 * Geometry of the SL18 (CAF Urbos 100), Oslo's tram class 401-487.
 *
 * `D` below is the distance in metres back from the nose. The positions along the tram are measured off
 * the general arrangement drawing in the accident investigation report NSIA 2025/02 (figure 6), scaled to
 * the published length of 34.166 m. Published: width 2.65, height 3.65, floor 0.356 m, axles Bo'+0'+2'+0'+Bo'.
 * Those measurements are in plan.ts. Heights other than those, the wheelbase, the wheels and all colours are judged from photographs.
 */
import * as THREE from 'three';
import { atOnce, type Pieces } from '../breath';
import { coated } from '../shade/coat';
import { indoors } from '../shade/dark';
import { Finish, finished } from './finish';
import { panes } from './panes';
import { Mesher, at, cell, loft } from './mesh';
import { C, DOME, HEAD, REACH, ROWS, SILL, across, cabColour, skin, skinNormal } from './cab/shape';
import { cabGlass, cabShell } from './cab/model';
import { CAB_END, CEILING, DOORS, EYE, FLOOR, HALF, HALF_WHEELBASE, K, PIVOTS, POLES, SECTIONS, SL18, TOTAL } from './plan';
import { C as IN, cabPanes, CLOTH, LAMPS, saloon } from './room';
import { hang } from './display';
import { SIGN } from './signs';
import { lightRoom, type Saloon } from './roomlight';
import { dimmer, litWithin } from '../shade/cabin';
import { roomParts } from './roommap';
import { DOWN, GAP, HINGE, REST, UP, tip } from './cab/wiper';

// Its windows' black band is lacquered; what is under it and between its sections is not.
finished(Finish.Paint, C.black);

export { DOME, REACH, ROWS, across, cabColour, skin, skinNormal };
export { CAB_END, DOORS, EYE, HALF, HALF_WHEELBASE, K, PIVOTS, SECTIONS, TOTAL };

/** A textured patch lying on the cab front. */
function decal(to: Mesher, z: (d: number) => number, s: number, y0: number, y1: number, uv: readonly number[]): void {
  const grid = [0, 1, 2, 3, 4].map((a) => y0 + (a / 4) * (y1 - y0)).map((y) => Array.from({ length: 13 }, (_, j) => { const v = skin(s * (j / 6 - 1) || 1e-6, y, 0.006); v.z = z(v.z); return v; }));
  loft(grid, (i, j, normals) => {
    for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]])
      to.vertex(grid[a][b], normals[a][b], '#fff', uv[2] - (b / 12) * (uv[2] - uv[0]), uv[1] + (a / 4) * (uv[3] - uv[1]));
  });
}

const inside = (v: number, [a, b]: readonly [number, number]) => v > a && v < b;
interface Parts { paint: Mesher; glass: Mesher; lit: Mesher; signs: Mesher }
const parts = (): Parts => ({ paint: new Mesher(), glass: new Mesher(), lit: new Mesher(true), signs: new Mesher() });

/** The parallel-sided body between two distances, with its doors, windows and wheel covers. */
function hull(p: Parts, z: (d: number) => number, from: number, to: number, o: { doors: { d: number; leaf: number }[]; windows: [number, number][]; cover?: number; caps: number[] }): void {
  const holes = o.doors.map(({ d, leaf }) => [d - leaf, d + leaf]);
  const marks = new Set([from, to, ...o.windows.flat(), ...holes.flatMap(([a, b]) => [a - 0.05, a, b, b + 0.05])]);
  if (o.cover) for (const k of [-1.56, 1.56]) { marks.add(o.cover + k - 0.007); marks.add(o.cover + k + 0.007); }
  const ds = [...marks].filter((d) => d >= from && d <= to).sort((a, b) => a - b);
  const within = (d: number, spans: number[][], by = 0) => spans.some(([a, b]) => d > a - by && d < b + by);
  const colourAt = (d: number, y: number): string | 'glass' | 'hole' => {
    if (within(d, holes) && y > SILL && y < HEAD) return 'hole';
    if (within(d, o.windows) && y > 1.25 && y < 2.5) return 'glass';
    if (within(d, holes, 0.05) && y > 0.24 && y < 2.62) return C.black;
    if (o.cover && y < 0.667 && Math.abs(d - o.cover) < 1.567 && (y > 0.655 || Math.abs(d - o.cover) > 1.553)) return C.seam;
    return y < 0.4 ? C.skirt : y < 1.14 ? C.blue : y < 2.97 ? C.black : C.blue;
  };
  for (const side of [1, -1]) {
    const line = side > 0 ? ds : [...ds].reverse();
    const grid = ROWS.map(([y, w]) => line.map((d) => new THREE.Vector3(side * w * HALF, y, z(d))));
    loft(grid, (i, j, normals) => {
      const y = (ROWS[i][0] + ROWS[i + 1][0]) / 2, c = colourAt((line[j] + line[j + 1]) / 2, y);
      if (c === 'hole') return;
      cell(c === 'glass' ? p.glass : p.paint, grid, normals, i, j, c === 'glass' ? '#fff' : c);
      if (c !== 'glass' && y > FLOOR && y < CEILING) cell(p.lit, grid, normals, i, j, IN.wall, 0.03);
    });
    // Black collars closing the body towards the bellows.
    for (const d of o.caps) {
      const n = new THREE.Vector3(0, 0, d === from ? -1 : 1), v = (i: number, k: number) => new THREE.Vector3(side * ROWS[i][1] * HALF * k, 1.7 + (ROWS[i][0] - 1.7) * k, z(d));
      for (let i = 0; i < ROWS.length - 1; i++) {
        const ring = [v(i, 1), v(i, 0.86), v(i + 1, 0.86), v(i, 1), v(i + 1, 0.86), v(i + 1, 1)];
        if (side * n.z > 0) ring.reverse();
        for (const q of ring) p.paint.vertex(q, n, C.under);
      }
    }
    for (const { d, leaf } of o.doors) {
      p.paint.box(0.03, 0.03, leaf * 2 + 0.06, C.yellow, side * 1.318, 2.6, z(d));
      p.paint.box(0.09, 0.03, leaf * 2, C.yellow, side * 1.255, SILL - 0.015, z(d));
    }
    if (o.cover) p.paint.box(0.02, 0.05, 0.11, C.amber, side * 1.325, 0.93, z(o.cover));
  }
  // Roof deck between the blue edges.
  const mid = z((from + to) / 2), long = z(to) - z(from);
  p.paint.box(1.6, 0.04, long, C.under, 0, 3.23, mid);
  for (const s of [1, -1]) p.paint.box(0.02, 0.17, long, C.under, s * 0.79, 3.31, mid);
  // Underframe.
  p.paint.box(2.24, 0.16, long - 0.1, C.under, 0, 0.25, mid);
  if (o.cover) for (const a of [-HALF_WHEELBASE, HALF_WHEELBASE]) {
    for (const s of [1, -1]) {
      p.paint.add(new THREE.CylinderGeometry(0.295, 0.295, 0.11, 20), C.wheel, at(s * 0.735, 0.295, z(o.cover + a), 0, 0, Math.PI / 2));
      p.paint.add(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 20), C.wheel, at(s * 0.675, 0.295, z(o.cover + a), 0, 0, Math.PI / 2));
      p.paint.box(0.14, 0.16, 0.75, C.under, s * 0.95, 0.17, z(o.cover + a));
    }
  }
}

/** Where the headlights are, after photographs of 413: the disc, the hollow it lies in, which is wider on the side towards the middle, and the piece of the body that is cut out for them. */
const LAMP = { s: 0.8, y: 0.9, r: 0.172, hollow: { s: 0.772, r: 0.207 }, cut: { s: [0.55, 1], y: [0.667, 1.14] } } as const;
/** How far in the disc lies there. It is flatter than the body, which bends away outwards: deep towards the middle, nearly even with the body at the other edge. */
const sunk = (s: number) => THREE.MathUtils.clamp(0.02 + (LAMP.s - Math.abs(s)) * 0.09, 0.004, 0.04);
/** A flat round shape laid into the hollow of a headlight and bent with it, `out` metres off its bottom: x is to the right for somebody looking at it. */
export function laid<G extends THREE.BufferGeometry>(shape: G, s: number, out: number): G {
  const at = shape.attributes.position, normal = shape.attributes.normal;
  for (let i = 0; i < at.count; i++) {
    const a = s - at.getX(i), y = LAMP.y + at.getY(i), p = skin(a, y, out - sunk(a)), n = skinNormal(a, y);
    at.setXYZ(i, p.x, p.y, p.z * K); normal.setXYZ(i, n.x, n.y, n.z);
  }
  return shape;
}
/** The line display behind the top of the windscreen. */
const DISPLAY = { s: 0.72, y: [2.62, 2.97], w: 1.24, h: 0.25, mid: 2.83 } as const;
/** Where the columns of the front's surface are, from the middle and out to the side. */
const COLUMNS = [0.13, 0.28, 0.42, LAMP.cut.s[0], 0.72, 0.86, LAMP.cut.s[1], 1.09, 1.105, 1.25, 1.42, 1.62, 1.84, 2.05, 2.12, 2.42, 2.72, REACH.at(-1)!];
/** A point on the front as it is drawn, in flat pieces between the columns and rows, `out` metres off it. */
function facet(s: number, y: number, out: number): THREE.Vector3 {
  const i = THREE.MathUtils.clamp(COLUMNS.findIndex((h) => h > Math.abs(s)), 1, COLUMNS.length - 1), j = THREE.MathUtils.clamp(ROWS.findIndex(([h]) => h > y), 1, ROWS.length - 1), side = Math.sign(s);
  const [a, b, c, d] = [COLUMNS[i - 1], COLUMNS[i], ROWS[j - 1][0], ROWS[j][0]], u = (Math.abs(s) - a) / (b - a), v = (y - c) / (d - c);
  return skin(side * a, c, out).lerp(skin(side * b, c, out), u).lerp(skin(side * a, d, out).lerp(skin(side * b, d, out), u), v);
}
/** The body round a headlight: from the edge of what is cut out in to the rim, and from there down to the disc. */
function hollow(p: Parts, z: (d: number) => number, side: number): void {
  const { s: S, y: Y, r, hollow: h, cut } = LAMP, corners = cut.s.flatMap((s) => cut.y.map((y) => Math.atan2(y - Y, s - S)));
  const turns = [...Array.from({ length: 48 }, (_, i) => -Math.PI + (i / 48) * 2 * Math.PI), ...corners].sort((a, b) => a - b); turns.push(turns[0] + 2 * Math.PI);
  const rings = [-1, 0, 0.5, 1, 1.12, 1.3, 1.5, 1.75, 2].map((t) => turns.map((a) => {
    const c = Math.cos(a), n = Math.sin(a), far = Math.min((c > 0 ? cut.s[1] - S : S - cut.s[0]) / Math.max(1e-6, Math.abs(c)), (n > 0 ? cut.y[1] - Y : Y - cut.y[0]) / Math.max(1e-6, Math.abs(n)));
    const edge = [S + c * far, Y + n * far], rim = [h.s + c * h.r, Y + n * h.r], disc = [S + c * r, Y + n * r], under = [S + c * (far + 0.015), Y + n * (far + 0.015)], [from, to, k] = t < 0 ? [under, under, 0] : t < 1 ? [edge, rim, t] : [rim, disc, t - 1];
    const s = from[0] + (to[0] - from[0]) * k, y = from[1] + (to[1] - from[1]) * k, v = t > 0 ? skin(side * s, y, t > 1 ? -sunk(s) * (1 - (1 - k) ** 2) : 0) : facet(side * s, y, t < 0 ? -0.004 : 0); // the edge fits the flat pieces beside it, and a little goes in under them, so that there is no crack
    v.z = z(v.z); return v;
  }));
  if (side < 0) for (const ring of rings) ring.reverse(); // or it would be seen from the inside only
  loft(rings, (i, j, normals) => cell(p.paint, rings, normals, i, j, C.blue));
}
/** One headlight: a black disc, the ring of light and the lens. The same unit shows red at the rear, where the lens is dark. */
function lamp(p: Parts, z: (d: number) => number, s: number, lead: boolean): void {
  hollow(p, z, Math.sign(s));
  const on = at(0, 0, z(0)), colour = lead ? C.lamp : C.tail;
  p.paint.add(laid(new THREE.RingGeometry(0.001, LAMP.r + 0.003, 64, 4), s, 0.001), C.black, on);
  p.lit.add(laid(new THREE.RingGeometry(0.122, 0.15, 64), s, 0.004), colour, on);
  p.lit.add(laid(new THREE.RingGeometry(0.001, lead ? 0.045 : 0.08, 40, 2), s, 0.004), lead ? colour : '#2a2e31', on);
}

/** An end section. `lead` is the end showing white lights. */
function endSection(lead: boolean): Parts {
  const p = parts(), o = SECTIONS[0].centre, z = (d: number) => (d - o) * K;
  const ss = [...COLUMNS.map((s) => -s).reverse(), ...COLUMNS], rows = [...ROWS, ...DOME];
  const grid = rows.map(([y]) => ss.map((s) => { const v = skin(s, y); v.z = z(v.z); return v; }));
  loft(grid, (i, j, normals) => {
    const s = Math.abs(ss[j] + ss[j + 1]) / 2, y = (rows[i][0] + rows[i + 1][0]) / 2, c = s < DISPLAY.s && inside(y, DISPLAY.y) ? 'glass' : cabColour(s, y);
    if (inside(s, LAMP.cut.s) && inside(y, LAMP.cut.y)) return; // the headlight's own piece goes there
    cell(c === 'glass' ? p.glass : p.paint, grid, normals, i, j, c === 'glass' ? '#fff' : c);
  });
  hull(p, z, CAB_END, SECTIONS[0].to, { doors: [DOORS[0]], windows: [[3.92, 5.3], [5.42, 6.8]], cover: o, caps: [SECTIONS[0].to] });
  p.paint.slab([[z(0.75), 0.17], [z(0.75), 0.33], [z(2.4), 0.33], [z(2.4), 0.17]], 1.7, C.under);
  for (const s of [-0.8, 0.8]) lamp(p, z, s, lead);
  if (!lead) for (const s of [-0.12, 0, 0.12]) { const v = skin(s || 1e-6, 2.94, 0.01); p.lit.box(0.11, 0.035, 0.012, C.tail, v.x, v.y, z(v.z), 0.4); }
  // Cameras in place of mirrors, and side repeaters.
  for (const s of [1, -1]) {
    p.paint.add(new THREE.SphereGeometry(0.08, 12, 8).scale(0.8, 1, 1.1), C.black, at(s * 1.3, 2.99, z(2.2)));
    const v = skin(s * 2.2, 0.93); p.paint.box(0.02, 0.05, 0.11, C.amber, v.x, v.y, z(v.z), 0, s * 0.1);
  }
  // Wiper at rest: two arms from the middle, and the blade upright on the driver's left. The cab has its own that moves.
  { const on = (s: number, y: number, o: number): [number, number, number] => { const v = skin(s || 1e-6, y, o); return [v.x, v.y, z(v.z)]; }, [s, y] = tip(REST);
    const along = (n: number, r: number, at: (t: number) => [number, number, number]) => { for (let i = 0; i < n; i++) p.paint.rod(at(i / n), at((i + 1) / n), r, C.black, 5); };
    for (const side of [-GAP, GAP]) along(6, 0.013, (t) => on(side + s * t, HINGE + (y - HINGE) * t, 0.045));
    along(7, 0.009, (t) => on(s, y - DOWN + t * (UP + DOWN), 0.03));
    p.paint.rod(on(s - GAP, y, 0.045), on(s + GAP, y, 0.045), 0.02, C.black, 5); }
  // Roof equipment.
  p.paint.slab([[z(1.75), 3.25], [z(1.75), 3.42], [z(2.5), 3.6], [z(7.1), 3.6], [z(7.1), 3.25]], 1.5, C.roof);
  for (const [a, b] of [[2.55, 3.7], [3.78, 5.3], [5.38, 7.05]]) p.paint.box(1.3, 0.05, (b - a) * K, C.plate, 0, 3.625, z((a + b) / 2));
  saloon(p.lit, 0, z);
  // Displays.
  hang(p, skin, at(0, 0, z(0)).scale(new THREE.Vector3(1, 1, K)), DISPLAY);
  decal(p.signs, z, 0.4, 0.77, 1.03, SIGN.fleet); // digits 17 cm high, level with the lamps, after a photograph of 413
  decal(p.signs, z, 0.16, 0.49, 0.6, SIGN.maker);
  for (const s of [1, -1]) p.signs.face(1.02, 0.17, at(s * 1.322, 2.4, z(4.61), 0, (s * Math.PI) / 2), SIGN.side);
  return p;
}

/** One of the two sections without wheels: two wide doors a side and open floor. */
function hungSection(): Parts {
  const p = parts(), { from, to, centre: o } = SECTIONS[1], z = (d: number) => (d - o) * K;
  hull(p, z, from, to, { doors: [DOORS[1], DOORS[2]], windows: [[10.2, 12.116]], caps: [from, to] });
  for (const [a, b, h] of [[8.3, 8.8, 3.45], [9.1, 11.05, 3.46], [11.2, 13.8, 3.5]]) {
    p.paint.box(1.4, h - 3.24, (b - a) * K, C.roof, 0, (h + 3.24) / 2, z((a + b) / 2));
    p.paint.box(1.2, 0.03, (b - a) * K - 0.16, C.plate, 0, h + 0.01, z((a + b) / 2));
  }
  saloon(p.lit, 1, z);
  return p;
}

/** The short middle section, over the unpowered bogie and under the pantograph. */
function middleSection(): Parts {
  const p = parts(), { from, to, centre: o } = SECTIONS[2], z = (d: number) => (d - o) * K;
  hull(p, z, from, to, { doors: [], windows: [[15.53, 17.02], [17.146, 18.636]], cover: o, caps: [from, to] });
  saloon(p.lit, 2, z);
  for (const s of [1, -1]) p.signs.face(1.02, 0.17, at(s * 1.322, 2.4, z(16.275), 0, (s * Math.PI) / 2), SIGN.side);
  p.paint.box(1.3, 0.2, 1.1, C.roof, 0, 3.34, z(15.85));
  // What the pantograph (pantograph.ts) stands on.
  p.paint.box(1.1, 0.08, 1.2, C.roof, 0, 3.42, z(17.95));
  for (const x of [-0.45, 0.45]) for (const d of [17.5, 18.4]) p.paint.add(new THREE.CylinderGeometry(0.05, 0.06, 0.16, 8), '#7b3b2c', at(x, 3.32, z(d)));
  return p;
}

/**
 * Half a door, from the meeting edge at z = 0 outwards along z in direction `dir`, for the right-hand side.
 * Built 0.8 m wide; narrower doors are scaled.
 */
export const LEAF = 0.8;
function leaf(dir: number): { paint: Mesher; glass: Mesher } {
  const paint = new Mesher(), glass = new Mesher();
  const ys = [SILL, 0.335, 0.43, 0.66, 0.86, 1.09, 1.15, 1.5, 1.8, 2.15, 2.47, HEAD], zs = [0, 0.035, 0.1, 0.72, LEAF].map((v) => v * dir);
  if (dir < 0) zs.reverse();
  const grid = ys.map((y) => zs.map((v) => new THREE.Vector3(across(ROWS, y)[0] * HALF + 0.004, y, v)));
  loft(grid, (i, j, normals) => {
    const a = Math.abs(zs[j] + zs[j + 1]) / 2, y = (ys[i] + ys[i + 1]) / 2;
    if (a > 0.1 && a < 0.72 && y > 0.43 && y < 2.47 && (y < 1.09 || y > 1.15)) return cell(glass, grid, normals, i, j, '#fff');
    const c = a < 0.035 ? C.yellow : C.black;
    cell(paint, grid, normals, i, j, c);
    cell(paint, grid, normals, i, j, IN.door, 0.035); // blue from inside
  });
  // Edges, seen when the door stands open, and the push button.
  for (const [v, c] of [[0.002, C.yellow], [LEAF - 0.002, C.black]] as const) paint.box(0.035, HEAD - 0.44, 0.004, c, HALF - 0.016, (HEAD + 0.44) / 2, v * dir);
  if (dir > 0) paint.add(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 12), C.yellow, at(HALF + 0.01, 1.3, 0.068, 0, 0, Math.PI / 2)).add(new THREE.CircleGeometry(0.035, 12), C.yellow, at(HALF - 0.037, 1.5, 0.068, 0, -Math.PI / 2));
  return { paint, glass };
}

/** All four bellows, laid out on a straight tram from the nose back and skinned to the section on either side. */
function bellows(): THREE.BufferGeometry {
  const m = new Mesher(), joints: number[] = [], weights: number[] = [], RINGS = 17;
  const loop = [...ROWS.filter(([y]) => y !== 0.667 && y !== HEAD && y !== 0.3).map(([y, w]) => [w, y]), [0, 3.36]];
  for (let k = 0; k < 4; k++) {
    const a = SECTIONS[k].to - 0.03, b = SECTIONS[k + 1].from + 0.03;
    const skinned = (n: number, t: number) => { for (let i = 0; i < n; i++) { joints.push(k, k + 1, 0, 0); weights.push(1 - t, t, 0, 0); } };
    const point = (side: number, i: number, r: number) => {
      const fold = r % 2 ? 0.965 : 0.915;
      return new THREE.Vector3(side * loop[i][0] * HALF * fold, 1.7 + (loop[i][1] - 1.7) * (r % 2 ? 0.985 : 0.955), (a + ((b - a) * r) / (RINGS - 1)) * K);
    };
    for (const side of [1, -1]) for (let r = 0; r < RINGS - 1; r++) for (let i = 0; i < loop.length - 1; i++) {
      const q = [point(side, i, r), point(side, i + 1, r), point(side, i + 1, r + 1), point(side, i, r + 1)];
      const n = q[1].clone().sub(q[0]).cross(q[3].clone().sub(q[0])).multiplyScalar(side).normalize();
      const order = side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const v of order) {
        const ring = v > 1 ? r + 1 : r, y = loop[v === 1 || v === 2 ? i + 1 : i][1];
        m.vertex(q[v], n, ring % 2 && y > 0.3 && y < 2.65 ? C.rib : '#1c2023');
        skinned(1, ring / (RINGS - 1));
      }
    }
    // Gangway floor and ceiling.
    for (const [y, n, c] of [[FLOOR, 1, IN.floor], [2.4, -1, IN.wall]] as const) {
      const v = (x: number, t: number) => { m.vertex(new THREE.Vector3(x, y, (a + (b - a) * t) * K), new THREE.Vector3(0, n, 0), c); skinned(1, t); };
      for (const [x, t] of n > 0 ? [[-1, 0], [-1, 1], [1, 1], [-1, 0], [1, 1], [1, 0]] : [[-1, 0], [1, 1], [-1, 1], [-1, 0], [1, 0], [1, 1]]) v(x * 1.15, t);
    }
  }
  const g = m.build();
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(joints, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  return g;
}

/** How much of the sun and of the sky gets into the cab, most of it glass, on the whole. */
export const LET = [0.55, 0.85] as const;
let plain: THREE.DataTexture | undefined;
/** A plain sky for the desks to reflect: the scene has none, and glass without one is just dark. The outside works its own out (src/shade/coat.ts). */
export function plainSky(): THREE.DataTexture {
  if (plain) return plain;
  const sky = new Uint8Array(32 * 16 * 4);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 32; i++) {
    const up = j / 15, k = up > 0.5 ? 150 + 70 * Math.min(1, (1 - up) * 4) : 70 + 30 * up;
    sky.set([k * 0.95, k, k * 1.05, 255], (j * 32 + i) * 4);
  }
  const envMap = new THREE.DataTexture(sky, 32, 16);
  envMap.mapping = THREE.EquirectangularReflectionMapping;
  envMap.colorSpace = THREE.SRGBColorSpace;
  envMap.magFilter = envMap.minFilter = THREE.LinearFilter;
  envMap.needsUpdate = true;
  return (plain = envMap);
}
/** What is seen from outside but lit by the lamps on board from within: the bellows, and the door leaves, which are painted as the rest. */
export const lampLit = (light?: THREE.Color) => ({
  bellows: litWithin(coated(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), 'dull'), '(normal.y > .9 && position.y < 1.4) || normal.y < -.9', true, light),
  leaf: litWithin(coated(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.05 }), 'leaf'), 'normal.x < -.5', false, light),
});
function materials() {
  return {
    paint: coated(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.05 }), 'parts'),
    bellows: lampLit().bellows,
    /** As the paint, but one of its own, as one material for both skinned and plain meshes would be set up anew at each change. */
    arm: coated(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.05 }), 'parts'),
    trim: indoors(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), ...LET, cabGlass()),
    glass: coated(new THREE.MeshStandardMaterial({ vertexColors: true, color: '#0d1418', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.5, depthWrite: false }), 'glass'),
    lit: Object.assign(new THREE.MeshBasicMaterial({ vertexColors: true }), { color: dimmer }),
    leaf: lampLit().leaf,
  };
}

/** The saloon of a section, for the light in it. The last two are as the first two. */
export const roomOf = (i: number): Saloon => { const { from, to, centre } = SECTIONS[i], doors = DOORS.filter((d) => d.section === i); return { plan: SL18, section: i, ceiling: CEILING, wall: 1.27, lamp: (LAMPS[0] + LAMPS[1]) / 2, ...CLOTH,
  panes: doors.flatMap(({ d, leaf: w }) => [1, -1].flatMap((side) => [-1, 1].map((e) => ({ side, z: ((a, b) => [Math.min(a, b), Math.max(a, b)] as const)((d + e * w * 0.125 - centre) * K, (d + e * w * 0.9 - centre) * K), y: [0.43, 2.47] as const })))),
  poles: POLES.filter((p) => p.section === i && p.foot < 0.2).map((p) => ({ x: p.x, z: (p.d - centre) * K })), from: ((i ? from : CAB_END) - centre) * K, to: (to - centre) * K, back: (z) => z / K + centre }; };

function* build() {
  const front = endSection(true); yield;
  const rear = endSection(false); yield;
  const hung = hungSection(); yield;
  const middle = middleSection(); yield;
  // The tinted panes behind the driver go with the windows, but let no daylight in (roommap.ts), and are kept by themselves too, for whoever looks back from the seat.
  const tint = new Mesher(); cabPanes(tint, (d) => (d - SECTIONS[0].centre) * K);
  function* done(p: Parts, i: number) {
    const lit = lightRoom(p.lit, roomOf(i)).build(); yield;
    const room = roomParts(roomOf(i), p.glass.corners, p.lit.corners); yield;
    return { paint: p.paint.build(), glass: (i ? p.glass : p.glass.and(tint)).build(), lit, signs: p.signs.triangles ? p.signs.build() : undefined, ...room };
  }
  const ahead = leaf(-1), behind = leaf(1);
  /** The windows of the cab are clearer than the tinted ones of the saloon: one can see who drives. */
  const clear = <T extends { glass: THREE.BufferGeometry }>(part: T, end: number) => {
    const { position: at, color } = part.glass.attributes, rgba = new Float32Array(at.count * 4);
    for (let i = 0; i < at.count; i++) rgba.set([color.getX(i), color.getY(i), color.getZ(i), at.getZ(i) < end ? 0.5 : 1], i * 4);
    panes(part.glass).setAttribute('color', new THREE.BufferAttribute(rgba, 4));
    return part;
  }, cab = (CAB_END - SECTIONS[0].centre) * K + 0.01;
  const built = { front: clear(yield* done(front, 0), cab), rear: clear(yield* done(rear, 0), cab), hung: clear(yield* done(hung, 1), -Infinity), middle: clear(yield* done(middle, 2), -Infinity), bellows: bellows() };
  yield;
  return {
    ...built,
    // In the order of `dir`: the leaf ahead of the meeting edge, then the one behind it.
    leaves: [ahead, behind].map((l) => clear({ paint: l.paint.build(), glass: l.glass.build() }, -Infinity)),
    trim: cabShell().build(), tint: clear({ glass: tint.build() }, -Infinity).glass, material: materials(),
  };
}

type Sl18 = ReturnType<typeof build> extends Pieces<infer M> ? M : never;
let model: Sl18 | undefined;
/** Built once and shared by every tram. */
export const sl18 = (): Sl18 => (model ??= atOnce(build()));
/** The same, piece by piece, for the menu. */
export function* sl18Soon(): Pieces<Sl18> { const m = model ?? (yield* build()); return (model ??= m); }
