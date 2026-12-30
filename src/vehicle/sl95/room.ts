/**
 * The SL95's saloon as all of them have it, made to be seen through the windows too; what only somebody on board gets to see is in
 * inside.ts. After photographs of the real one (see plan.ts): shapes, colours and what stands where are from those, sizes are judged
 * by eye against the width of the car and its windows. In a section's own frame: x to the right, y up from the rail, z back from its
 * middle; `z(d)` gives that for metres back from the nose.
 */
import * as THREE from 'three';
import { grainTexture } from '../../shade/cabin';
import { weave } from '../cloth';
import { at, flat, woven, type Mesher } from '../mesh';
import type { Seat } from '../plan';
import { strip } from '../room';
import { BEND, BINS, CEILING, DOORS, HIGH, LENGTH, LOW, PLINTH, ROOF, SCREEN, SECTIONS, SL95, SLOPE, STEPS, aisleAt, screensOf, type Screen } from './plan';

export const C = {
  low: '#5d6267', wall: '#d9d5c9', ceiling: '#dcdedb', seam: '#9da19f', frame: '#c6c8c4', lamp: '#ffffff', floor: '#77787a', aisle: '#746b61', edge: '#f0b81c', steel: '#a3a8ab', riser: '#5a5d60',
  cloth: '#394143', shell: '#474c51', base: '#585d62', yellow: '#f0b81c', panel: '#666b70', blue: '#2b4c8c', pad: '#1b1d1f', grille: '#c3c7c8', dark: '#23272a', fold: '#6d7276',
};
let drawn: THREE.DataTexture | undefined;
/** The cloth of the seats since their renewal, turquoise squares on nearly black, and a floor of one plain grey. */
export const CLOTH = { grain: (): THREE.DataTexture => (drawn ??= grainTexture(weave(5, 900, 0.1))), thread: new THREE.Color('#4cc0d8') };

/** A smooth way through some points, in `n` pieces. */
const smooth = (path: readonly THREE.Vector3[], n: number): THREE.Vector3[] => new THREE.CatmullRomCurve3([...path]).getPoints(n);
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), DOWN = V(0, -1, 0);
const WALL = 1.255;
/** The lamps, from and to out from the middle, and the box under the edge of the ceiling, whose underside is just over the windows. */
export const LAMPS = [0.61, 0.86] as const, COVE = { x: 0.94, y: 2.63, round: 0.975, low: 2.585 } as const;
/** The way through the bellows: half its width, its top, how round its corners are, and where the dark lower part of the wall beside it ends. */
export const ARCH = { half: 0.88, top: 2.46, r: 0.26, dark: 2.15 } as const;
/** How long a piece of the ceiling is. */
export const PIECE = 0.95;

// ---------- floor ----------

/** A strip of floor from `x0` to `x1`, its height given by the distance, cut often enough for the light on it. */
function ground(to: Mesher, z: (d: number) => number, x0: number, x1: number, d0: number, d1: number, y: (d: number) => number, hex: string): void {
  const n = Math.max(1, Math.ceil((d1 - d0) / 0.55)), cut = (k: number) => (k === n ? d1 : d0 + ((d1 - d0) * k) / n); // the end to the last bit, or it is past a step
  for (let k = 0; k < n; k++) { const [a, b] = [cut(k), cut(k + 1)]; flat(to, [V(x0, y(a), z(a)), V(x0, y(b), z(b)), V(x1, y(b), z(b)), V(x1, y(a), z(a))], hex, UP); }
}
const SIDES = [1, -1] as const;
/** An upright face across the car: the front of a step, seen from the side `way` along the car. */
const riser = (to: Mesher, x0: number, x1: number, y0: number, y1: number, zed: number, way: number, hex: string): void => flat(to, [V(x0, y0, zed), V(x1, y0, zed), V(x1, y1, zed), V(x0, y1, zed)], hex, V(0, 0, way));
/** Aisle, steps and plinths from one distance to another over a bogie. `turn` draws it turned half round, for the far half of the middle section. */
function raisedFloor(to: Mesher, z: (d: number) => number, turn: 1 | -1, from: number, last: number, metal: boolean): void {
  const { x, top } = PLINTH, q = (d: number) => turn * z(d);
  ground(to, q, -x, 0, from, last, aisleAt, C.aisle); ground(to, q, 0, x, from, last, aisleAt, C.aisle);
  for (const s of SIDES) {
    ground(to, q, s * (x + 0.04), s * 0.78, from, last, () => top, C.floor); ground(to, q, s * 0.78, s * WALL, from, last, () => top, C.floor);
    if (metal) ground(to, q, s * x, s * (x + 0.04), from, last, () => top + 0.004, C.steel);
    const n = Math.ceil((last - from) / 0.55), cut = (k: number) => (k === n ? last : from + ((last - from) * k) / n);
    for (let k = 0; k < n; k++) { const [a, b] = [cut(k), cut(k + 1)]; flat(to, [V(s * x, aisleAt(a + 1e-6), q(a)), V(s * x, aisleAt(b), q(b)), V(s * x, top, q(b)), V(s * x, top, q(a))], C.steel, V(-s, 0, 0)); }
  }
}
function floors(to: Mesher, z: (d: number) => number, i: 0 | 1): void {
  const wide = (q: (d: number) => number, a: number, b: number, y: (d: number) => number) => [-WALL, -0.42, 0.42].forEach((x, k) => ground(to, q, x, [-0.42, 0.42, WALL][k], a, b, y, C.floor)), level = (y: number) => () => y, { x, top } = PLINTH;
  if (!i) {
    // Behind the cab, over the bogie, and down a step to the doors.
    wide(z, 2.5, PLINTH.from, level(HIGH)); raisedFloor(to, z, 1, PLINTH.from, STEPS.end, true); wide(z, STEPS.end, SECTIONS[0].to, level(LOW));
    for (const s of SIDES) { riser(to, s * x, s * WALL, HIGH, top, z(PLINTH.from), -1, C.steel); riser(to, s * x, s * WALL, LOW, top, z(STEPS.end), 1, C.riser); }
    riser(to, -x, x, LOW, HIGH - 0.035, z(STEPS.end), 1, C.riser); to.box(x * 2, 0.04, 0.045, C.edge, 0, HIGH - 0.016, z(STEPS.end) - 0.018);
    return;
  }
  for (const t of SIDES) { // up a step from the bellows, over the bogie, and down a slope to the doors
    const q = (d: number) => t * z(d);
    wide(q, SECTIONS[1].from, STEPS.middle, level(LOW)); raisedFloor(to, z, t, STEPS.middle, PLINTH.last, true); wide(q, PLINTH.last, SLOPE[1], aisleAt); wide(q, SLOPE[1], LENGTH / 2, level(LOW));
    for (const s of SIDES) { riser(to, s * x, s * WALL, LOW, top, q(STEPS.middle), -t, C.riser); riser(to, s * x, s * WALL, aisleAt(PLINTH.last), top, q(PLINTH.last), t, C.riser); }
    riser(to, -x, x, LOW, HIGH - 0.035, q(STEPS.middle), -t, C.riser); to.box(x * 2, 0.04, 0.045, C.edge, 0, HIGH - 0.016, q(STEPS.middle) + t * 0.018);
  }
}

// ---------- ceiling and ends ----------

function above(to: Mesher, z0: number, z1: number): void {
  const pieces = Math.round((z1 - z0) / PIECE), long = (z1 - z0) / pieces, [a, b] = LAMPS;
  for (const s of SIDES) {
    const band = (x0: number, y0: number, x1: number, y1: number, hex: string, way = DOWN, from = z0, last = z1) => strip(to, [s * x0, y0], [s * x1, y1], from, last, hex, way);
    band(0, ROOF, 0.57, ROOF, C.ceiling); band(0.57, ROOF, 0.58, ROOF - 0.025, C.frame, V(-s, -1, 0)); band(0.58, ROOF - 0.025, a, ROOF - 0.025, C.frame);
    for (let k = 0; k < pieces; k++) { // each lamp has a lens of its own, its ends a little apart from the next
      const from = z0 + k * long; band(a, ROOF - 0.025, b, ROOF - 0.045, C.lamp, DOWN, from + 0.02, from + long - 0.02);
      for (const [e, f] of [[from, from + 0.02], [from + long - 0.02, from + long]]) flat(to, [V(s * a, ROOF - 0.025, e), V(s * b, ROOF - 0.045, e), V(s * b, ROOF - 0.045, f), V(s * a, ROOF - 0.025, f)], C.seam, DOWN);
    }
    band(b, ROOF - 0.045, COVE.x, COVE.y, C.wall, V(-s, -0.3, 0)); band(COVE.x, COVE.y, COVE.round, COVE.low, C.wall, V(-s, -1, 0)); band(COVE.round, COVE.low, WALL, COVE.low - 0.012, C.wall);
  }
  for (let k = 1; k < pieces; k++) to.face(1.14, 0.02, at(0, ROOF - 0.003, z0 + k * long, Math.PI / 2), undefined, C.seam);
}
/** The edge of the arch on one side, from the floor to the middle of the top. */
const arch = (): [number, number][] => { const { half, top, r, dark } = ARCH; return [[half, LOW], [half, 1.3], [half, dark], ...[0, 1, 2, 3, 4, 5].map((k): [number, number] => { const a = (k * Math.PI) / 10; return [half - r + Math.cos(a) * r, top - r + Math.sin(a) * r]; }), [0, top]]; };
/** The wall at the bellows, dark below and light above, with the way through. `way`: from which side along the car the saloon sees it. */
function gable(to: Mesher, zed: number, way: 1 | -1, out: number): void {
  const edge = arch();
  for (const s of SIDES) {
    for (let k = 1; k < edge.length; k++) {
      const [[x0, y0], [x1, y1]] = [edge[k - 1], edge[k]], sides = k < 4, hex = k < 3 ? C.low : C.wall;
      const out: [number, number][] = sides ? [[WALL, y0], [WALL, k === 3 ? 2.62 : y1]] : [[k === 4 ? WALL : x0, k === 4 ? 2.62 : ROOF], [x1, ROOF]];
      for (const e of [way, -way]) flat(to, [[x0, y0], out[0], ...(k === 4 ? [[0.9, 2.62], [0.9, ROOF]] as [number, number][] : []), out[1], [x1, y1]].map(([x, y]) => V(s * x, y, zed + e * 0.012)), e === way ? hex : C.low, V(0, 0, e));
      const away = V(-(y1 - y0) * s, x1 - x0, 0); flat(to, [V(s * x0, y0, zed - 0.02), V(s * x1, y1, zed - 0.02), V(s * x1, y1, zed + 0.02), V(s * x0, y0, zed + 0.02)], C.fold, away.multiplyScalar(1));
    }
    // A rail from the corner of the arch in and down to the seat, bent all the way, `out` from the wall so that it is over the seats.
    to.tube(smooth([[0.87, 2.15, 0.03], [0.72, 2.07, out * 0.85], [0.5, 1.78, out], [0.34, 1.36, out + 0.01], [0.268, 0.96, out + 0.03], [0.262, 0.72, out + 0.03]].map(([x, y, a]) => V(s * x, y, zed + way * a)), 9), 0.016, C.yellow, 7);
  }
}

// ---------- seats ----------

/** Half the width of a seat; its back from and to over the floor, how far behind the middle of the cushion its face is there, and how thick it is. */
const WIDE = 0.216, BACK = { low: 0.4, high: 1.13, at: [0.15, 0.215] as const, thick: 0.05 };
/** The frame of a seat: x across, z towards the knees; and a place on the face of its back. */
export const seatAt = (s: Seat, y: number): THREE.Matrix4 => at(s.x, y, s.z, 0, s.facing > 0 ? 0 : Math.PI);
export const onBack = (u: number, v: number, off = 0): THREE.Vector3 => V(u, v, off - BACK.at[0] - ((v - BACK.low) / (BACK.high - BACK.low)) * (BACK.at[1] - BACK.at[0]));
const SHOULDER: readonly (readonly [number, number])[] = [[WIDE, BACK.low], [WIDE, 0.68], [WIDE, 0.94], [WIDE - 0.018, 1.04], [WIDE - 0.065, 1.106], [WIDE - 0.13, BACK.high]];
/** Cloth over a dark shell: a high back with round shoulders and a cushion, on a box to the floor. */
function seat(to: Mesher, s: Seat, y: number): void {
  const M = seatAt(s, y), p = (v: THREE.Vector3) => v.applyMatrix4(M), way = (x: number, y_: number, z: number) => V(x, y_, z).transformDirection(M), ahead = way(0, 0, 1), top = SHOULDER.slice(2);
  for (const [off, hex, to_] of [[0, C.cloth, ahead], [-BACK.thick, C.shell, way(0, 0, -1)]] as const) {
    for (const k of [1, 2]) { const [[x0, a], [x1, b]] = [SHOULDER[k - 1], SHOULDER[k]]; flat(to, [p(onBack(-x0, a, off)), p(onBack(x0, a, off)), p(onBack(x1, b, off)), p(onBack(-x1, b, off))], hex, to_); }
    flat(to, [...top.map(([x, v]) => p(onBack(x, v, off))), ...[...top].reverse().map(([x, v]) => p(onBack(-x, v, off)))], hex, to_);
  }
  const round = [...SHOULDER, ...[...SHOULDER].reverse().map(([x, v]) => [-x, v] as const)];
  for (let k = 1; k < round.length; k++) { const [a, b] = [round[k - 1], round[k]]; if (Math.abs(a[1] - 0.68) < 0.01 || Math.abs(b[1] - 0.68) < 0.01) { if (Math.abs(b[1] - 0.68) < 0.01) continue; const c = round[k - 2]; edge(c, b); } else edge(a, b); }
  function edge(a: readonly [number, number], b: readonly [number, number]): void { flat(to, [p(onBack(a[0], a[1])), p(onBack(b[0], b[1])), p(onBack(b[0], b[1], -BACK.thick)), p(onBack(a[0], a[1], -BACK.thick))], C.shell, way((a[0] + b[0]) / 2, Math.max(0, (a[1] + b[1]) / 2 - 0.95), 0)); }
  const c = (x: number, v: number, z: number) => p(V(x, v, z)), h = WIDE;
  flat(to, [c(-h, 0.468, -0.17), c(h, 0.468, -0.17), c(h, 0.49, 0.14), c(-h, 0.49, 0.14)], C.cloth, UP);
  flat(to, [c(-h, 0.49, 0.14), c(h, 0.49, 0.14), c(h, 0.455, 0.2), c(-h, 0.455, 0.2)], C.cloth, way(0, 0.6, 0.8));
  flat(to, [c(-h, 0.455, 0.2), c(h, 0.455, 0.2), c(h, 0.39, 0.19), c(-h, 0.39, 0.19)], C.cloth, ahead);
  for (const e of SIDES) flat(to, [c(e * h, 0.39, -0.17), c(e * h, 0.468, -0.17), c(e * h, 0.49, 0.14), c(e * h, 0.455, 0.2), c(e * h, 0.39, 0.19)], C.cloth, way(e, 0, 0));
}
/** The box under a pair of seats, and the loop to hold on to at their corner by the aisle. */
function under(to: Mesher, s: Seat, y: number): void {
  const e = Math.sign(s.x), M = seatAt(s, y), aisle = -e * s.facing, p = (x: number, v: number, z: number) => V(x, v, z).applyMatrix4(M), way = (x: number, z: number) => V(x, 0, z).transformDirection(M), a = aisle * (WIDE - 0.02), b = -aisle * (Math.abs(1.19 - Math.abs(s.x)));
  flat(to, [p(a, 0, 0.15), p(b, 0, 0.15), p(b, 0.4, 0.17), p(a, 0.4, 0.17)], C.base, way(0, 1)); flat(to, [p(a, 0, -0.19), p(b, 0, -0.19), p(b, 0.41, -0.19), p(a, 0.41, -0.19)], C.base, way(0, -1));
  flat(to, [p(a, 0, 0.15), p(a, 0.4, 0.17), p(a, 0.41, -0.19), p(a, 0, -0.19)], C.base, way(aisle, 0));
  to.tube(smooth([[0.045, 1.11], [0.07, 1.19], [0.14, 1.225], [0.21, 1.185], [0.242, 1.08], [0.226, 0.93]].map(([u, v]) => p(aisle * u, v, -0.235)), 8), 0.014, C.yellow, 6);
}

// ---------- by the doors ----------

/** A pole that leans out to the edge of the lamps above: from `y`, or for one by a bin from where that holds it. */
export const poleAt = (x: number, y: number, z: number, bin = false): THREE.Vector3[] => {
  const s = Math.sign(x), a = Math.abs(x), path = (l: readonly (readonly [number, number])[]) => l.map(([u, v]) => V(s * u, v, z));
  return bin ? path([[0.8, y + 0.86], [a + 0.09, y + 0.87], [a + 0.02, y + 0.92], [a, y + 1.02], [a - 0.01, y + 1.45], [a, 2.3], [0.6, ROOF]]) : path([[a, y], [a, y + 1.15], [a + 0.025, 1.95], [a + 0.07, 2.4], [0.595, ROOF - 0.02]]);
};
/** How high over the floor the two rails of a screen are. */
export const BARS = [0.98, 0.68] as const;
function screen(to: Mesher, s: Screen, z: number): void {
  const { from, to: last } = SCREEN, y = SL95.floor(0, s.d), mid = (s.side * (from + last)) / 2, wide = last - from, high = s.with === 'pad' ? SCREEN.high : BARS[1] - 0.04, x = s.side;
  to.box(wide - 0.03, high - 0.05, 0.03, C.panel, mid + x * 0.015, y + 0.05 + (high - 0.05) / 2, z);
  for (const v of s.with === 'pad' ? [BARS[0]] : BARS) to.rod([x * from, y + v, z], [x * (last + 0.03), y + v, z], 0.016, C.yellow, 6);
  if (s.with === 'pad') to.rod([x * (from + 0.06), y + BARS[0], z + s.to * 0.01], [x * (last - 0.02), y + BARS[0], z + s.to * 0.01], 0.042, C.pad, 10);
  if (s.with === 'plate') {
    const v = (BARS[0] + BARS[1]) / 2, face = (u: number, w: number, r: number, hex: string, out: number) => to.add(new THREE.CircleGeometry(r, 12), hex, at(x * u, y + w, z + s.to * out, 0, s.to > 0 ? 0 : Math.PI));
    to.box(wide - 0.16, 0.25, 0.012, C.blue, mid + x * 0.05, y + v, z + s.to * 0.006); for (const w of [v + 0.062, v - 0.062]) face(0.74, w, 0.05, C.yellow, 0.014);
  }
  if (Math.abs(s.d - LENGTH / 2) > 3 && s.to * (s.d - LENGTH / 2) > 0) to.box(0.3, 0.34, 0.08, C.grille, x * 0.67, y + 0.19, z + s.to * 0.055); // the heater at its foot
}
/** The saloon of section 0 or 1. `lit` gets it all; the cab, its wall and what is by the first door are not in here. */
export function room(to: Mesher, i: 0 | 1): void {
  const { from, to: last, centre } = SECTIONS[i], z = (d: number) => d - centre; woven.add(C.cloth);
  floors(to, z, i); above(to, z(i ? from + 0.01 : 2.5), z(last - 0.01));
  if (!i) to.box(WALL * 2, ROOF - CEILING + 0.03, 0.04, C.low, 0, (ROOF + CEILING) / 2 + 0.015, z(2.47)); // over the wall of the cab, whose ceiling is lower
  gable(to, z(last - 0.022), -1, i ? 0.2 : 0.06); if (i) gable(to, z(from + 0.022), 1, 0.2);
  for (const s of SL95.seats) if (s.section === i) { const y = SL95.floor(s.x, s.z + centre); seat(to, s, y); if (Math.abs(s.x) < 0.7) under(to, s, y); }
  for (const s of screensOf(i)) screen(to, s, z(s.d));
  for (const p of SL95.poles) if (p.section === i) {
    const y = SL95.floor(0, p.d), a = Math.abs(p.x);
    if (a > 1 || p.d < 2.5) to.rod([p.x, y, z(p.d)], [p.x, p.d < 2.5 ? CEILING : COVE.low, z(p.d)], 0.017, C.yellow, 8); else to.tube(poleAt(p.x, y, z(p.d), a === BEND), 0.0175, C.yellow, 8);
  }
  if (!i) for (const { x, d, r } of BINS) for (const [a, b, hex, w] of [[0.02, 0.5, C.steel, r - 0.01], [0.5, 0.93, C.blue, r], [0.93, 0.95, C.dark, r - 0.015]] as const) to.add(new THREE.CylinderGeometry(w, w, b - a, 14, 1), hex, at(x, LOW + (a + b) / 2, z(d)));
  for (const { d, leaf, side, section, single } of DOORS) if (section === i && !single) for (const s of side ? [side] : SIDES) { // the edge of the floor, the box over the leaves and the posts beside them
    to.box(0.09, 0.02, leaf * 2, C.edge, s * 1.2, LOW + 0.002, z(d)).box(0.2, 0.07, leaf * 2 + 0.1, C.low, s * 1.15, 2.555, z(d));
    for (const e of SIDES) to.box(0.1, 2.17, 0.05, C.low, s * 1.21, LOW + 1.085, z(d + e * (leaf + 0.03)));
    strip(to, [s * 0.893, 2.74], [s * 0.937, 2.632], z(d - leaf - 0.1), z(d + leaf + 0.1), C.blue, V(-s, -0.3, 0));
  }
}
