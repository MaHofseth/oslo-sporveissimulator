/**
 * The finer things inside the SL18, for whoever walks about in it: frames, loops, door posts, screens with something on them. All
 * trams share the plain saloon in room.ts, which is made to be seen through the windows; this is only added to the one being walked
 * in. After photographs of the real one; sizes are judged by eye, and what the screens say is made up in the same manner.
 */
import * as THREE from 'three';
import { atOnce, type Pieces } from '../breath';
import type { Trip } from './cab/screens';
import { at, flat, Mesher, woven } from './mesh';
import { BY_FOLDS, CAB_END, CEILING, DOORS, FLOOR, K, PAD, PIVOTS, POLES, SECTIONS, WHEEL_BOX } from './plan';
import { canvasTexture, FONT } from './signs';
import { steady, steadySoon } from '../shade/cabin';
import { lightRoomSoon } from './roomlight';
import { across, BACK, bars, C, CAB, DISPLAY, displayAt, ends, FRIEZE, LAMPS, LEAF_AT, LEAF_DEEP, leanAt, loop, loopsOf, PANES, POST, arch, BEHIND, onBack, RAIL, rowAt, rows, SCREEN, screenAt, strip, VENT, wallScreen, WAY } from './room';
import { roomOf, sl18 } from './sl18';

const LINES = ['#6fae3d', '#d0427f', '#3b74b8', '#e08a24', '#7d5aa6', '#3f9e9b'];
const RED = '#c4302b', GREEN = '#1d8048', BLUE = '#2a63b0', GREY = C.loop;
/** The screens' one picture, w by h, and where in it each of them is: x, y, w, h. */
const W = 1024, H = 768, BARS = [0, 0, 1024, 248] as const, TALL = [0, 248, 312, 520] as const, SMALL = [320, 256, 200, 300] as const;
const part = ([x, y, w, h]: readonly number[]): [number, number, number, number] => [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H];
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** One of the sections, as seen from inside. The back half of the tram is the front half turned round. */
interface Part { lit: THREE.BufferGeometry; screens: THREE.BufferGeometry }
function* section(i: 0 | 1 | 2): Pieces<Part> {
  const m = new Mesher(true), screens = new Mesher(), { from: start, to, centre, shelf } = SECTIONS[i], z = (d: number) => (d - centre) * K;
  woven.add(C.cloth);
  const from = i ? start : CAB_END + 0.05, doors = DOORS.filter((d) => d.section === i), up = V(0, 1, 0), down = V(0, -1, 0);
  const walls: [number, number][] = []; { let a = from; for (const { d, leaf } of doors) { walls.push([a, d - leaf - 0.16]); a = d + leaf + 0.16; } walls.push([a, to]); }

  // ---------- walls and windows ----------
  for (const s of [1, -1]) {
    const inward = V(-s, 0, 0), panel = (x: number, y0: number, y1: number, a: number, b: number, hex: string) => { if (b > a) strip(m, [s * x, y0], [s * x, y1], a, b, hex, inward); };
    for (const [a, b] of walls) { panel(1.262, FLOOR, FLOOR + 0.1, z(a), z(b), GREY); panel(1.262, 1.128, 1.14, z(a), z(b), C.rubber); }
    PANES[i].forEach(([a, b], n) => {
      const [p, q] = [z(a), z(b)];
      // The map of the line, a long white strip on the cove over the window.
      const cove = (u: number, off: number) => { const t = 0.32 + 0.42 * u, y0 = CEILING - 0.05; return [s * (VENT + (FRIEZE.x - VENT) * t) - s * 0.003 * off, y0 + (FRIEZE.high - y0) * t - 0.004 * off] as const; }, tilt = V(-s * 0.2, -1, 0);
      strip(m, cove(0, 1), cove(1, 1), p + 0.1, q - 0.1, '#e9e8e2', tilt);
      const l = q - p - 0.44, stops = i === 1 ? 14 : 11;
      strip(m, cove(0.44, 2), cove(0.56, 2), p + 0.22, p + 0.22 + l, LINES[(n + (s > 0 ? 0 : 2) + i) % LINES.length], tilt);
      for (let k = 0; k < stops; k++) { const c = p + 0.22 + (l * k) / (stops - 1), r = k % 5 ? 0.011 : 0.016, [x, y] = cove(0.5, 3); flat(m, Array.from({ length: 6 }, (_, j) => V(x + Math.cos(j * Math.PI / 3) * r, y, c + Math.sin(j * Math.PI / 3) * r)), k % 5 ? '#f1f0ec' : C.rubber, down); strip(m, cove(0.68, 2), cove(0.74, 2), c - 0.03, c + 0.03, GREY, tilt); }
    });
    // Slots of the air grilles, and the seams on both sides of the lamps.
    const a0 = z(from) + 0.12, a1 = z(to) - 0.12, grille = (x: number, off: number) => V(s * x, CEILING - 0.02 - ((x - LAMPS[1]) / (VENT - LAMPS[1])) * 0.03 - off, 0);
    for (let c = a0; c < a1; c += 0.075) { const [u, v] = [grille(LAMPS[1] + 0.025, 0.002), grille(VENT - 0.025, 0.002)]; flat(m, [u.clone().setZ(c), u.clone().setZ(c + 0.03), v.clone().setZ(c + 0.03), v.clone().setZ(c)], '#4d4f50', down); }
    for (const x of [LAMPS[0], VENT]) strip(m, [s * (x - 0.006), CEILING - (x > 0.6 ? 0.052 : 0.013)], [s * (x + 0.006), CEILING - (x > 0.6 ? 0.055 : 0.014)], z(from), z(to), GREY, down);
    strip(m, [s * (FRIEZE.x - 0.003), FRIEZE.high + 0.006], [s * (FRIEZE.x - 0.003), FRIEZE.high - 0.006], z(from), z(to), GREY, inward);
    // The way through the bellows: black ribs, one behind the other and each a little narrower.
    for (const [d, e] of ends(i)) for (let k = 0; k < 5; k++) {
      const q = z(d) + e * k * 0.03, out = arch(0.09 - k * 0.015), on = arch(0.06 - k * 0.015);
      for (let j = 1; j < out.length; j++) {
        const [a, b, f, g] = [out[j - 1], out[j], on[j], on[j - 1]].map(([u, v]) => V(s * u, v, q)), back = (v: THREE.Vector3) => v.clone().setZ(q + e * 0.03);
        flat(m, [a, b, f, g], '#45474a', V(0, 0, -e)); flat(m, [f, g, back(g), back(f)], C.rubber, V(-s, j > 4 ? -2 : 0, 0));
      }
    }
  }
  for (const [d, e] of ends(i)) {
    const c = z(d), p = z(PIVOTS[e > 0 ? i : i - 1]);
    flat(m, [V(-WAY.half, FLOOR + 0.004, c - e * 0.05), V(WAY.half, FLOOR + 0.004, c - e * 0.05), V(WAY.half, FLOOR + 0.004, c), V(-WAY.half, FLOOR + 0.004, c)], C.steel, up);
    if (i === 1) { // the edge of the floor that turns with the neighbour, and two strips along it
      for (const s of [1, -1]) flat(m, [V(s * 0.24, FLOOR + 0.004, c), V(s * 0.27, FLOOR + 0.004, c), V(s * 0.27, FLOOR + 0.004, p - e * 0.94), V(s * 0.24, FLOOR + 0.004, p - e * 0.94)], C.steel, up);
      const most = Math.acos(Math.min(1, Math.abs(p - c) / 0.98)), arc = (r: number, k: number) => { const a = most * (k / 8 - 1); return V(Math.sin(a) * r, FLOOR + 0.004, p - e * Math.cos(a) * r); };
      for (let k = 0; k < 16; k++) flat(m, [arc(0.98, k), arc(0.98, k + 1), arc(0.945, k + 1), arc(0.945, k)], C.steel, up);
    }
    const h = displayAt(c, e), n = screenAt(c, e), over = (w: THREE.Matrix4, off: number) => w.clone().multiply(at(0, 0, off));
    screens.face(DISPLAY.w - 0.06, DISPLAY.h - 0.02, over(h, DISPLAY.deep / 2 + 0.004), part(BARS)); screens.face(SCREEN.w - 0.03, SCREEN.h - 0.04, over(n, SCREEN.deep / 2 + 0.004), part(TALL));
    for (const s of [1, -1]) m.rod([s * 0.24, DISPLAY.y, c - e * DISPLAY.before], [s * 0.24, CEILING, c - e * DISPLAY.before], 0.012, C.steel, 8);
    // An eye in the ceiling.
    m.add(new THREE.CylinderGeometry(0.06, 0.065, 0.025, 16), C.white, at(-e * 0.2, CEILING - 0.012, c - e * 0.75)).add(new THREE.SphereGeometry(0.042, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), C.rubber, at(-e * 0.2, CEILING - 0.024, c - e * 0.75));
    if (i === 1) for (const s of [1, -1]) { // the frame of the pad to lean on
      const w = leanAt(s, c, e), q = (x: number, y: number) => V(x, y, -0.035).applyMatrix4(w);
      m.tube([q(-0.12, -0.8), q(-0.12, 0.3)], 0.014, C.steel, 8).tube([q(0.12, -0.8), q(0.12, 0.3)], 0.014, C.steel, 8);
    }
  }
  // Joints of the ceiling panels.
  for (let c = z(from) + 1.2; c < z(to) - 0.5; c += 1.2) flat(m, [V(-LAMPS[0], CEILING - 0.002, c), V(LAMPS[0], CEILING - 0.002, c), V(LAMPS[0], CEILING - 0.002, c + 0.008), V(-LAMPS[0], CEILING - 0.002, c + 0.008)], GREY, down);

  // ---------- doors ----------
  for (const { d, leaf } of doors) for (const s of [1, -1]) {
    const w = leaf * K;
    m.box(0.07, 0.05, w * 2, C.rubber, s * 1.25, FRIEZE.low - 0.02, z(d)).box(0.1, 0.006, w * 2, C.yellow, s * 1.2, FLOOR + 0.004, z(d)).box(0.05, 0.007, w * 2, C.steel, s * 1.27, FLOOR + 0.004, z(d));
    for (const e of [-1, 1]) {
      const c = z(d) + e * (w + 0.09), x = POST;
      // A small lamp at the foot of each post, and what there is to press or pull.
      m.box(0.008, 0.045, 0.07, '#ffffff', s * (x - 0.003), FLOOR + 0.14, c);
      const hand = e * s * (i ? Math.sign(centre - d) || 1 : 1) > 0;
      if (hand) m.box(0.03, 0.17, 0.09, C.rubber, s * (x - 0.012), FLOOR + 1.68, c).add(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 14), BLUE, at(s * (x - 0.032), FLOOR + 1.71, c, 0, 0, Math.PI / 2)).add(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 10), C.steel, at(s * (x - 0.03), FLOOR + 1.64, c, 0, 0, Math.PI / 2));
      else m.box(0.035, 0.2, 0.1, RED, s * (x - 0.014), FLOOR + 1.7, c).box(0.02, 0.09, 0.03, C.white, s * (x - 0.04), FLOOR + 1.69, c).box(0.008, 0.05, 0.1, GREEN, s * (x - 0.002), FLOOR + 1.84, c);
    }
  }

  // ---------- seats, rails and what hangs on them ----------
  bars(m, i, z, true);
  for (const r of rows(i)) {
    const p = onBack(r), M = rowAt(r), { xs, x0, x1 } = across(r), ahead = V(0, 0, 1).transformDirection(M), aft = ahead.clone().negate(), q = (x: number, y: number, c: number) => V(x, y, c).applyMatrix4(M);
    for (const x of xs) { // the hollow between the cushion and the back, a seam across it, and its side
      flat(m, [p(x - 0.2, 0.478, 0.016), p(x + 0.2, 0.478, 0.016), p(x + 0.2, 0.5, 0.016), p(x - 0.2, 0.5, 0.016)], C.rubber, ahead);
      for (const e of [-1, 1]) flat(m, [q(x + e * 0.21, 0.472, -0.18), q(x + e * 0.21, 0.489, 0.17), q(x + e * 0.216, 0.45, 0.17), q(x + e * 0.216, 0.45, -0.18)], C.cloth, V(e, 0, 0));
    }
    // A joint down the back of the shells, and a rim along the top of them.
    if (xs.length > 1) for (const [off, way] of [[0.003, ahead], [-BACK.thick - 0.003, aft]] as const) { const x = (x0 + x1) / 2; flat(m, [p(x - 0.005, 0.42, off), p(x + 0.005, 0.42, off), p(x + 0.005, 0.99, off), p(x - 0.005, 0.99, off)], C.dark, way); }
    if (!r.hung) for (let k = 0; k < 5; k++) flat(m, [q(x0 + 0.08, 0.1 + k * 0.03, 0.158), q(x1 - 0.08, 0.1 + k * 0.03, 0.158), q(x1 - 0.08, 0.112 + k * 0.03, 0.158), q(x0 + 0.08, 0.112 + k * 0.03, 0.158)], C.dark, ahead); // warm air comes out here
  }
  for (const { section: on, x, d, foot } of POLES) if (on === i) {
    const c = z(d), s = Math.sign(x), a = Math.abs(x);
    if (foot > BY_FOLDS) {
      m.rod([x, FLOOR + foot - 0.05, c], [x, FLOOR + foot + 0.08, c], 0.029, C.socket, 12);
      m.rod([s * RAIL.x, RAIL.y, c - 0.045], [s * RAIL.x, RAIL.y, c + 0.045], 0.028, C.yellow, 12);
      m.add(new THREE.CylinderGeometry(0.034, 0.04, 0.05, 14).scale(1, 1, 2), C.dark, at(x - s * 0.012, FLOOR + 1.26, c, Math.PI / 2, 0, Math.PI / 2)).add(new THREE.CircleGeometry(0.014, 10), C.socket, at(x - s * 0.038, FLOOR + 1.275, c, 0, (-s * Math.PI) / 2));
    } else { // a reader of tickets
      const e = foot === BY_FOLDS ? (c > 0 ? -1 : 1) : 1, w = at(x, FLOOR + 1.12, c + e * 0.05, e * -0.15, e > 0 ? 0 : Math.PI);
      m.add(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16, 1).rotateX(Math.PI / 2).scale(1, 1.7, 1), C.rubber, w).box(0.05, 0.05, 0.05, C.rubber, x, FLOOR + 1.12, c);
      screens.face(0.07, 0.105, w.clone().multiply(at(0, 0.02, 0.027)), part(SMALL));
      if (foot === BY_FOLDS) m.rod([s * (a + 0.17), FLOOR + foot - 0.02, c], [s * (a + 0.2), FLOOR + foot - 0.02, c], 0.03, C.socket, 12);
    }
  }
  for (const [x, c] of loopsOf(i)) {
    m.rod([x, RAIL.y, c - 0.022], [x, RAIL.y, c + 0.022], 0.026, C.rubber, 10).box(0.012, 0.06, 0.03, C.rubber, x, RAIL.y - 0.045, c);
    m.tube(loop(x, c), 0.0085, GREY, 6);
  }
  if (shelf) for (const s of [1, -1]) { // a rail along the shelf over the wheels
    const x = s * (WHEEL_BOX.x - WHEEL_BOX.wide / 2 + 0.035), y = FLOOR + WHEEL_BOX.high, l = 0.62;
    m.tube([V(x, y - 0.01, -l), V(x, y + 0.07, -l), V(x, y + 0.095, 0.025 - l), V(x, y + 0.095, l - 0.025), V(x, y + 0.07, l), V(x, y - 0.01, l)], 0.014, C.yellow, 8);
  }
  if (i === 1) for (const s of [1, -1]) { // the frame of the pad for a wheelchair, and what one holds on to there
    const c = s * (PAD.z + 0.005), f = (x: number, y: number) => V(s * x, FLOOR + y, c);
    m.tube([f(1.26, 0.42), f(0.4, 0.42), f(0.35, 0.4), f(0.33, 0.35), f(0.33, 0.21), f(0.35, 0.16), f(0.4, 0.14), f(1.26, 0.14)], 0.016, C.steel, 8).tube([f(BEHIND, 0.14), f(BEHIND, 0.5)], 0.02, C.steel, 8);
    const [a, b] = [s * 0.62, s * 1.0], x = s * 1.2, y = FLOOR + 0.88;
    m.tube([V(s * 1.26, y, a), V(x, y, a + s * 0.02), V(x, y, b - s * 0.02), V(s * 1.26, y, b)], 0.015, C.yellow, 8);
    m.box(0.012, 0.2, 0.2, BLUE, s * 1.258, FLOOR + 0.6, s * 0.82).add(new THREE.TorusGeometry(0.045, 0.007, 5, 14), C.white, at(s * 1.25, FLOOR + 0.575, s * 0.815, 0, -s * Math.PI / 2)).box(0.006, 0.075, 0.014, C.white, s * 1.25, FLOOR + 0.63, s * 0.835).box(0.006, 0.014, 0.05, C.white, s * 1.25, FLOOR + 0.6, s * 0.815);
  }

  // ---------- the back of the cab ----------
  if (i === 0) {
    screens.face(0.29, 0.5, wallScreen(z).multiply(at(0, 0, 0.041)), part(TALL));
    const w = z(CAB_END + 0.05), l = z(LEAF_AT) + LEAF_DEEP / 2, [x0, x1] = CAB.door, wide = x1 - x0, mid = (x0 + x1) / 2;
    // The sill, and what is on the door itself: its hinges, a yellow strip and the handle.
    for (const y of [0.25, 1.05, 1.85]) m.rod([x0 - 0.012, FLOOR + y - 0.05, l], [x0 - 0.012, FLOOR + y + 0.05, l], 0.009, C.steel, 8);
    m.box(wide + 0.02, 0.004, 0.05, C.yellow, mid, FLOOR + 0.004, w - 0.02);
    m.box(wide - 0.06, 0.05, 0.004, C.yellow, mid, FLOOR + 0.05, l + 0.002).box(0.026, 0.2, 0.008, C.steel, x1 - 0.012, FLOOR + 1.03, l + 0.004).box(0.02, 0.3, 0.008, C.steel, x1 - 0.012, FLOOR + 1.05, l + 0.016);
    for (const y of [-0.13, 0.13]) m.box(0.016, 0.016, 0.014, C.steel, x1 - 0.012, FLOOR + 1.05 + y, l + 0.007);
    const [a, b, c, e] = CAB.glass;
    for (const x of [a, b]) m.box(0.02, e - c, 0.01, C.frame, x, (c + e) / 2, w + 0.003); for (const y of [c, e]) m.box(b - a + 0.02, 0.02, 0.01, C.frame, (a + b) / 2, y, w + 0.003);
    // The bar across, from the pole by the door to the wall beside the entrance.
    m.tube([V(-1.24, FLOOR + 1.9, z(2.5)), V(-0.2, FLOOR + 1.9, z(2.5))], 0.017, C.yellow, 8).rod([-0.2, FLOOR + 1.86, z(2.5)], [-0.2, FLOOR + 1.94, z(2.5)], 0.027, C.yellow, 12).rod([-0.2, FLOOR, z(2.5)], [-0.2, FLOOR + 0.02, z(2.5)], 0.045, C.socket, 12);
  }
  yield; yield* lightRoomSoon(m, roomOf(i));
  return { lit: yield* m.buildSoon(), screens: screens.build() };
}
const parts: Part[] = [];
/** All that a Saloon is made of, in pieces, after which one is there at once. */
export function* saloonSoon(): Pieces<Part[]> {
  const m = sl18(), rooms = [m.front, m.hung, m.middle];
  for (const i of [0, 1, 2] as const) { if (!parts[i]) { const made = yield* section(i); parts[i] ??= made; yield; } yield* steadySoon(parts[i].lit, rooms[i].room!); }
  return parts;
}

/** Which stops come next, on the screens of the older trams. */
export class Display {
  private readonly made = canvasTexture(512, 256);
  readonly texture = this.made.texture;
  private shown = '';

  show(line: string, to: string, trip?: Trip): void {
    const stops = trip?.stops.slice(0, 4).map((s) => ({ name: s.name, min: Math.max(0, Math.round((s.at + Math.max(0, trip.late) - trip.time) / 60)) })) ?? [], key = JSON.stringify([line, to, stops]);
    if (key === this.shown) return;
    this.shown = key;
    const { c, texture } = this.made, text = (t: string, x: number, y: number, size: number, max: number, colour = '#fff', weight = 500, align: CanvasTextAlign = 'left') => { c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = colour; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(t, x, y, max); };
    c.fillStyle = '#10263f'; c.fillRect(0, 0, 512, 256);
    c.fillStyle = '#1d4f86'; c.fillRect(0, 0, 512, 54);
    if (line) { c.fillStyle = '#f2f5f7'; c.beginPath(); c.roundRect(14, 9, 66, 36, 6); c.fill(); text(line, 47, 28, 30, 60, '#10263f', 700, 'center'); }
    text(to, line ? 94 : 16, 28, 28, line ? 400 : 480);
    const [next, ...rest] = stops;
    if (!next) text('Velkommen om bord', 256, 150, 40, 480, '#fff', 600, 'center');
    else { text('Neste stopp', 16, 76, 19, 200, '#9fc4e8'); text(next.name, 16, 109, 44, 480, '#fff', 700); }
    rest.forEach((s, i) => { const y = 160 + i * 35; c.fillStyle = '#63b4ea'; c.beginPath(); c.arc(26, y, 6, 0, 7); c.fill(); text(s.name, 46, y, 26, 360); text(`${s.min} min`, 496, y, 24, 100, '#9fc4e8', 500, 'right'); });
    texture.needsUpdate = true;
  }
}

/** What the SL18's screens show, all in one picture: the bars across the car, the upright ones, and the readers. */
class Screens {
  private readonly made = canvasTexture(W, H);
  readonly texture = this.made.texture;
  private shown = '';

  show(line: string, to: string, trip?: Trip): void {
    const min = (at: number) => Math.max(0, Math.round((at + Math.max(0, trip!.late) - trip!.time) / 60)), stops = trip?.stops.slice(0, 6).map((s) => ({ name: s.name, min: min(s.at) })) ?? [];
    const now = trip ? Math.floor(trip.time / 60) : -1, clock = now < 0 ? '' : `${String(Math.floor(now / 60) % 24).padStart(2, '0')}:${String(now % 60).padStart(2, '0')}`, key = JSON.stringify([line, to, stops, clock]);
    if (key === this.shown) return;
    this.shown = key;
    const { c, texture } = this.made, text = (t: string, x: number, y: number, size: number, max: number, colour = '#fff', weight = 500, align: CanvasTextAlign = 'left') => { c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = colour; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(t, x, y, max); };
    const box = (x: number, y: number, w: number, h: number, r: number, colour: string) => { c.fillStyle = colour; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
    c.fillStyle = '#0a0f14'; c.fillRect(0, 0, W, H);
    // Across the car: line, where to, the time, and the next stop.
    if (line) { box(28, 28, 128, 92, 12, '#1a78c2'); text(line, 92, 76, 72, 112, '#fff', 700, 'center'); }
    text(to || 'Velkommen om bord', line ? 182 : 28, 76, 66, 600, '#fff', 600); text(clock, 996, 76, 58, 180, '#c9d6e0', 500, 'right');
    c.fillStyle = '#28333d'; c.fillRect(28, 142, 968, 4);
    if (stops[0]) { text('Neste', 28, 196, 46, 150, '#8fb3cf'); text(stops[0].name, 182, 196, 62, 640, '#ffd24a', 600); text(`${stops[0].min} min`, 996, 196, 46, 160, '#c9d6e0', 500, 'right'); }
    // Upright: the stops ahead along their line.
    c.save(); c.translate(0, TALL[1]);
    c.fillStyle = '#eef1f3'; c.fillRect(0, 0, 312, 520); c.fillStyle = '#16324c'; c.fillRect(0, 0, 312, 74);
    if (line) { box(14, 14, 62, 46, 7, '#1a78c2'); text(line, 45, 38, 34, 54, '#fff', 700, 'center'); }
    text(to || 'Velkommen', line ? 88 : 16, 38, 30, line ? 210 : 280, '#fff', 600);
    if (stops.length) { c.fillStyle = '#1a78c2'; c.fillRect(31, 112, 8, 68 * (stops.length - 1)); }
    stops.forEach((s, i) => { const y = 112 + i * 68; c.fillStyle = '#1a78c2'; c.beginPath(); c.arc(35, y, i ? 11 : 15, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(35, y, i ? 5 : 8, 0, 7); c.fill(); text(s.name, 62, y, i ? 26 : 31, 176, '#16222c', i ? 500 : 700); text(`${s.min} min`, 300, y, 21, 60, '#4b5a66', 500, 'right'); });
    c.restore();
    // The readers: hold the ticket here.
    c.save(); c.translate(SMALL[0], SMALL[1]);
    box(0, 0, 200, 300, 0, '#123a5c'); text('Billett', 100, 46, 38, 180, '#fff', 600, 'center'); c.strokeStyle = '#fff'; c.lineWidth = 9;
    for (const r of [26, 52, 78]) { c.beginPath(); c.arc(62, 176, r, -0.7, 0.7); c.stroke(); }
    box(40, 254, 120, 18, 9, '#4fc06a');
    c.restore();
    texture.needsUpdate = true;
  }
}

export class Saloon {
  private readonly made: THREE.Mesh[] = [];
  private readonly display = new Screens();

  /** `sections` are the five of the tram to be fitted out. */
  constructor(sections: readonly THREE.Object3D[]) {
    const p = atOnce(saloonSoon()), screen = new THREE.MeshBasicMaterial({ map: this.display.texture, toneMapped: false });
    const m = sl18(), rooms = [m.front, m.hung, m.middle];
    sections.forEach((to, i) => {
      const { lit, screens } = p[i > 2 ? 4 - i : i];
      for (const [geo, mat] of [[lit, rooms[i > 2 ? 4 - i : i].room!], [screens, screen]] as const) {
        if (!geo.attributes.position.count) continue;
        const o = new THREE.Mesh(steady(geo, mat), mat);
        if (i > 2) o.rotation.y = Math.PI;
        to.add(o); this.made.push(o);
      }
    });
  }
  set visible(on: boolean) { for (const o of this.made) o.visible = on; }
  show(line: string, to: string, trip?: Trip): void { this.display.show(line, to, trip); }
}
