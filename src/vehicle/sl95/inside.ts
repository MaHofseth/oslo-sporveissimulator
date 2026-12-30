/**
 * What only somebody on board sees of the SL95's saloon: grooves, buttons, maps, notices and displays. What is there is from the
 * photographs named in plan.ts; the exact places of the smallest things are guessed. The displays are of the new kind over the
 * bellows and of the first kind over the window, both with the texts of the game.
 */
import * as THREE from 'three';
import type { Trip } from '../cab/screens';
import { at, type Mesher } from '../mesh';
import type { Fittings } from '../old/saloon';
import { canvasTexture, FONT } from '../signs';
import { ROOM } from './model';
import { BEND, BINS, CEILING, DOORS, HALF, HIGH, LENGTH, LOW, PLINTH, ROOF, SCREEN, SECTIONS, SL95, SLOPE, STEPS, aisleAt, floorAt, screensOf } from './plan';
import { ARCH, BARS, C, COVE, LAMPS } from './room';

/** Upper part: amber dots over the bellows, with the line and the next stop. Below: where the tram goes, over a window. */
class Amber {
  private readonly made = canvasTexture(512, 192);
  readonly texture = this.made.texture;
  private shown = '';
  show(line: string, to: string, trip?: Trip): void {
    const next = trip?.stops[0]?.name ?? to, key = `${line}|${to}|${next}`; if (key === this.shown) return; this.shown = key;
    const { c, texture } = this.made, text = (t: string, x: number, y: number, size: number, max: number, colour: string, align: CanvasTextAlign = 'left') => { c.font = `600 ${size}px ${FONT}`; c.fillStyle = colour; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(t, x, y, max); };
    c.fillStyle = '#0b0b0a'; c.fillRect(0, 0, 512, 192);
    text(next || 'Velkommen', 256, 34, 44, 490, '#ffb02e', 'center');
    c.fillStyle = 'rgba(11,11,10,0.55)'; for (let k = 0; k < 512; k += 4) c.fillRect(k, 0, 1, 64); for (let k = 0; k < 64; k += 4) c.fillRect(0, k, 512, 1); // the dots it is made of
    c.fillStyle = '#10151c'; c.fillRect(0, 64, 512, 128); text(to || 'Velkommen', 20, 128, 50, line ? 370 : 470, '#e8edf0'); if (line) text(line, 492, 128, 72, 90, '#e8edf0', 'right');
    texture.needsUpdate = true;
  }
}
const SIDES = [1, -1] as const, RED = '#b8352a', GREEN = '#1e8a50', WHITE = '#dfe0dc', INK = '#2b2f33';

/** The black holder with a red button on it, on a pole or the post of a window. */
const button = (m: Mesher, x: number, y: number, z: number): void => void m.box(0.05, 0.13, 0.05, C.pad, x, y, z).box(0.026, 0.04, 0.058, RED, x, y, z).box(0.058, 0.04, 0.026, RED, x, y, z);
/** Something flat on the slanting face under the ceiling: `v` down from its top, 0 to 1. */
const onCove = (s: number, v: number, z: number, out = 0.004): THREE.Matrix4 => { const [x0, y0, x1, y1] = [LAMPS[1], ROOF - 0.045, COVE.x, COVE.y], tilt = Math.atan2(x1 - x0, y0 - y1); return at(s * (x0 + (x1 - x0) * v - out), y0 + (y1 - y0) * v, z, 0, -s * (Math.PI / 2)).multiply(at(0, 0, 0, tilt)); };

function fittings(m: Mesher, screens: Mesher, i: number, z: (d: number) => number): void {
  const { from, to } = SECTIONS[i], first = i ? from : 2.52, last = i === 2 ? LENGTH - 2.52 : to, near = (d: number) => Math.min(d, LENGTH - d);
  // Fine lines along the ceiling, as its panels are full of small holes, and grooves along the aisle over the bogies.
  for (let x = -0.5; x < 0.51; x += 0.1) m.face(0.012, last - first - 0.1, at(x, ROOF - 0.004, z((first + last) / 2), Math.PI / 2), undefined, '#c9ccc8');
  const aisle = (i === 1 ? [[STEPS.middle, SLOPE[0]], [SLOPE[0], SLOPE[1]], [LENGTH - SLOPE[1], LENGTH - SLOPE[0]], [LENGTH - SLOPE[0], LENGTH - STEPS.middle]] : i ? [[LENGTH - STEPS.end, LENGTH - PLINTH.from]] : [[PLINTH.from, STEPS.end]]) as [number, number][];
  for (const [a, b] of aisle) {
    const [y0, y1] = [a, b].map((d) => (near(d) > 7 ? aisleAt(near(d) + 1e-6) : HIGH)), tilt = Math.atan2(y0 - y1, b - a), long = Math.hypot(b - a, y1 - y0), lie = (d: number, x: number, up: number) => at(x, y0 + ((y1 - y0) * (d - a)) / (b - a) + up, z(d), tilt - Math.PI / 2);
    for (let x = -0.26; x < 0.261; x += 0.04) m.face(0.014, long - 0.06, lie((a + b) / 2, x, 0.003), undefined, '#575049');
    for (let k = 1; k < Math.round((b - a) / 0.6); k++) m.face(0.56, 0.018, lie(a + ((b - a) * k) / Math.round((b - a) / 0.6), 0, 0.005), undefined, '#a5967c');
  }
  for (const s of SL95.seats) if (s.section === i) { // the seam across each cushion, and the plate at the back of each shell
    const y = SL95.floor(s.x, s.z + SECTIONS[i].centre), g = s.facing; m.box(0.4, 0.004, 0.008, '#15181a', s.x, y + 0.487, s.z + g * 0.09);
    m.box(0.34, 0.44, 0.012, '#30353a', s.x, y + 0.76, s.z - g * 0.24, -g * 0.088);
  }
  // Maps of the lines over the windows and the doors, and notices. No advertisements.
  for (const s of SIDES) for (let d = first + 0.75; d < last - 0.7; d += 1.6) {
    m.face(0.92, 0.15, onCove(s, 0.52, z(d)), undefined, WHITE);
    for (const [k, hex] of [['#2f74b8', 0], ['#c9562f', 1], ['#3a8d5b', 2]] as const) { const v = 0.34 + hex * 0.17; m.face(0.8, 0.007, onCove(s, v, z(d), 0.006), undefined, k); for (let q = 0; q < 9; q++) m.face(0.014, 0.014, onCove(s, v, z(d - 0.36 + q * 0.09), 0.008), undefined, INK); }
  }
  // Stop buttons on the poles by the aisle and the posts between the windows.
  for (const p of SL95.poles) if (p.section === i && near(p.d) > 2.5 && Math.abs(p.x) < 1) button(m, p.x + (Math.abs(p.x) === BEND ? 0 : Math.sign(p.x) * 0.012), floorAt(p.d) + 1.32, z(p.d));
  for (const [d, side] of i === 1 ? [[13.95, 1], [13.95, -1], [LENGTH - 13.95, 1], [LENGTH - 13.95, -1]] : i ? [[LENGTH - 4.1, -1], [LENGTH - 4.15, 1]] : [[4.1, 1], [4.15, -1]]) {
    m.box(0.022, 0.13, 0.05, C.pad, side * 1.225, 1.82, z(d)).box(0.026, 0.04, 0.028, RED, side * 1.222, 1.82, z(d));
    m.box(0.03, 0.05, 0.17, GREEN, side * 1.215, 2.3, z(d)).box(0.035, 0.03, 0.03, '#c5c9c9', side * 1.205, 2.3, z(d) - 0.08); // the hammer for the glass
  }
  for (const s of screensOf(i)) {
    const y = floorAt(s.d), v = (BARS[0] + BARS[1]) / 2, q = z(s.d), face = s.to > 0 ? 0 : Math.PI, x = s.side;
    for (const b of s.with === 'pad' ? [BARS[0]] : BARS) m.box(0.05, 0.045, 0.045, C.yellow, x * SCREEN.from, y + b, q);
    if (s.with === 'plate') {
      for (const w of [v + 0.062, v - 0.062]) m.add(new THREE.TorusGeometry(0.018, 0.0035, 5, 14), INK, at(x * 0.74, y + w, q + s.to * 0.016, 0, face));
      m.face(0.09, 0.09, at(x * 0.93, y + v - 0.04, q + s.to * 0.015, 0, face), undefined, WHITE).face(0.13, 0.018, at(x * 0.93, y + v + 0.06, q + s.to * 0.015, 0, face), undefined, WHITE);
      for (const [u, w, a, b] of [[0, 0, 0.045, 0.026], [0.028, 0.02, 0.008, 0.03]]) m.face(a, b, at(x * 0.93 + u, y + v - 0.035 + w, q + s.to * 0.017, 0, face), undefined, INK);
      for (const u of [-0.016, 0.016]) m.add(new THREE.CircleGeometry(0.01, 10), INK, at(x * 0.93 + u, y + v - 0.066, q + s.to * 0.017, 0, face));
      // The reader for tickets on the pole above.
      m.box(0.13, 0.21, 0.05, '#8d9396', x * (SCREEN.from + 0.03), y + 1.13, q + s.to * 0.035).box(0.1, 0.075, 0.004, '#0e1316', x * (SCREEN.from + 0.03), y + 1.18, q + s.to * 0.062);
    }
    if (s.with !== 'rails' && near(s.d) > 7 && near(s.d) < 11) for (let k = 0; k < 9; k++) m.face(0.26, 0.012, at(x * 0.67, y + 0.07 + k * 0.03, q + s.to * 0.0965, 0, face), undefined, '#555b5e');
  }
  for (const b of BINS) if (i !== 1) { const t = i ? -1 : 1, d = i ? LENGTH - b.d : b.d; m.box(0.19, 0.12, 0.02, '#8f9598', t * b.x, LOW + 0.33, z(d) - t * (b.r - 0.004)).box(0.13, 0.03, 0.024, C.dark, t * b.x, LOW + 0.35, z(d) - t * (b.r - 0.004)); }
  for (const { d, leaf, side, section, single } of DOORS) if (section === i && !single) for (const s of side ? [side] : SIDES) { // the button by each door, and a lamp that says it closes
    const post = d + (d > LENGTH / 2 ? 1 : -1) * (leaf + 0.2);
    m.box(0.03, 0.13, 0.08, C.pad, s * 1.225, LOW + 1.15, z(post)).add(new THREE.CylinderGeometry(0.027, 0.027, 0.02, 16), GREEN, at(s * 1.205, LOW + 1.16, z(post), 0, 0, Math.PI / 2)).box(0.03, 0.035, 0.07, RED, s * 1.05, 2.53, z(d));
  }
  // The folds of the bellows seen in their arch, and the display over it.
  const face = (a: readonly number[], w: number, h: number, zed: number, x: number, y: number, way: number, ry = 0) => screens.face(w, h, at(x, y, zed, 0, (way > 0 ? 0 : Math.PI) + ry), [a[0], a[1], a[2], a[3]]);
  for (const [d, way] of [...(i < 2 ? [[to - 0.036, -1]] : []), ...(i ? [[from + 0.036, 1]] : [])]) {
    m.box(0.98, 0.15, 0.03, C.dark, 0, ARCH.top + 0.17, z(d) + way * 0.012); face([0, 2 / 3, 1, 1], 0.94, 0.118, z(d) + way * 0.0285, 0, ARCH.top + 0.17, way);
    for (const s of SIDES) for (const k of [1, 2, 3]) m.box(0.012, 1.66, 0.012, C.fold, s * (ARCH.half + 0.01 + k * 0.018), LOW + 0.9, z(d) + way * 0.004);
  }
  // A blue case with a display under the edge of the ceiling, over the window opposite the second door, seen from the doors.
  if (i !== 1) { const t = i ? -1 : 1, d = i ? LENGTH - 8.95 : 8.95; m.box(0.52, 0.17, 0.08, C.blue, t * -0.95, 2.49, z(d)); face([0, 0, 1, 2 / 3], 0.46, 0.115, z(d) - t * 0.042, t * -0.95, 2.49, -t); }
  // On the wall of the cab: a notice, and the fire extinguisher in its corner.
  if (i !== 1) { const t = i ? -1 : 1, d = i ? LENGTH - 2.5 : 2.5; m.box(0.24, 0.32, 0.008, WHITE, t * -0.8, 1.95, z(d) + t * 0.008); for (let k = 0; k < 6; k++) m.box(0.18 - (k % 3) * 0.03, 0.008, 0.01, k ? '#7d8386' : INK, t * -0.8, 2.06 - k * 0.036, z(d) + t * 0.009);
    m.add(new THREE.CylinderGeometry(0.055, 0.055, 0.36, 14), RED, at(t * -1.15, HIGH + 0.3, z(d) + t * 0.08)).add(new THREE.CylinderGeometry(0.02, 0.03, 0.07, 10), C.pad, at(t * -1.15, HIGH + 0.51, z(d) + t * 0.08)); }
}

export const SL95_INSIDE: Fittings = {
  plan: SL95, ceiling: CEILING, wall: HALF - 0.05, room: ROOM, screens: [], own: fittings, display: () => new Amber(),
  colours: { cloth: C.cloth, thread: C.cloth, aisle: C.aisle, mat: C.aisle, button: RED, rail: C.yellow, strap: C.pad, notice: '#2c5fae' },
};
