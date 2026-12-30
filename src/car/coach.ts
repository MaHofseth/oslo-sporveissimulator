/**
 * The bodies of the ordinary cars, each from some twenty numbers: a skin round the car, in at the wheels, with a bonnet, a tail and a cabin of glass on
 * top, and on that skin the lamps, the gaps round the doors, the plates and the pillars. No make is meant. Local -z is forward, and y = 0 is the road.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Shapes } from '../world/traffic/models';
import { seats } from './trim';

export interface Form {
  long: number; wide: number; high: number;
  /** Where the axles are, front and rear, and how large the wheels. */ axles: readonly [number, number]; wheel: number;
  /** The shoulder from the nose to the tail: places along the car and their heights. The bonnet ends at the second, and the windows stand between that and the third. */
  line: readonly [z: number, y: number][];
  sill: number;
  /** The glass at its top: where the windscreen ends, and where the rear window begins. */ roof: readonly [number, number];
  /** The pillars between the doors and behind them. */ pillars: readonly [number, number];
  /** How much narrower the roof is on each side. */ lean: number;
  /** How square it is seen from above. */ square: number;
  /** No windows behind the front doors. */ closed?: boolean;
  /** Black round the wheels. */ rugged?: boolean;
  /** The openings in front of a combustion engine. */ grille?: boolean;
  rails?: boolean;
}

const BLACK = '#101214', TRIM = '#1a1d20', PAINT = '#ffffff', PLATE = '#f1f1ec';
/** Outside the skin, metres: what lies on it, one layer over another. */
const ON = 0.004;
type Rows = { positions: number[]; normals: number[]; index: number[] };

/** The skin of one car, and pieces of it. */
class Skin {
  readonly arch: number;
  constructor(readonly f: Form) { this.arch = f.wheel + 0.055; }
  /** The shoulder over a place along the car, bent softly from one height to the next. */
  shoulder(z: number): number {
    const { line } = this.f; let i = 1; while (i < line.length - 1 && z > line[i][0]) i++;
    const [a, ya] = line[i - 1], [b, yb] = line[i], t = Math.max(0, Math.min(1, (z - a) / (b - a))), nose = i === 1, tail = i === line.length - 1;
    return ya + (yb - ya) * (nose ? 1 - (1 - t) ** 1.8 : tail ? t ** 1.6 : t * t * (3 - 2 * t));
  }
  /** Round the car from the middle of the nose, 0, by the right-hand side to the middle of the tail, pi: where that is a share of the width, or a place along the car. */
  byX(share: number, rear = false): number { const a = Math.asin(Math.min(1, share) ** (this.f.square / 2)); return rear ? Math.PI - a : a; }
  byZ(z: number): number { const s = Math.max(-1, Math.min(1, z / (this.f.long / 2))); return Math.acos(-Math.sign(s) * Math.abs(s) ** (this.f.square / 2)); }
  zOf(a: number): number { return -Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / this.f.square) * (this.f.long / 2); }
  /** A point of the side at a height: it is fullest halfway up, and draws in at the sill and under the windows. */
  at(a: number, y: number, to = new THREE.Vector3()): THREE.Vector3 {
    const { f } = this, z = this.zOf(a), x = Math.sin(a) ** (2 / f.square) * (f.wide / 2), top = this.shoulder(z), k = (y - f.sill) / (top - f.sill), low = Math.max(0, 0.42 - k) / 0.42, high = Math.max(0, k - 0.6) / 0.4, tuck = 0.055 * low * low + 0.05 * high * high;
    return to.set(x * (1 - tuck), y, z * (1 - tuck * 0.55));
  }
  /** Which way is out there. */
  out(a: number, y: number, to = new THREE.Vector3()): THREE.Vector3 { const h = 0.004, b = Math.min(Math.PI - h, Math.max(h, a)); return to.subVectors(this.at(b, y + h, A), this.at(b, y - h, B)).cross(C.subVectors(this.at(b + h, y), this.at(b - h, y, D))).normalize(); }
  /** The lower edge of the body: over a wheel it goes up round it. */
  edge(z: number): number { const { axles, wheel, sill } = this.f; for (const a of axles) { const d = Math.abs(z - a); if (d < this.arch - 1e-6) return wheel + Math.sqrt(this.arch ** 2 - d * d); } return sill; }

  /** Both sides of the car, from the sill over the shoulder and in to under the windows. */
  sides(): Rows {
    const { f, arch } = this, zs: [number, number][] = [], add = (z: number, y = this.edge(z)) => zs.push([this.byZ(z), y]);
    for (const s of [0, 0.25, 0.45, 0.6, 0.72, 0.82, 0.9, 0.95]) for (const rear of [false, true]) zs.push([this.byX(s, rear), f.sill]);
    for (let i = 1; i < 30; i++) { const z = (i / 30 - 0.5) * f.long * 0.985; if (f.axles.every((a) => Math.abs(z - a) > arch + 0.02)) add(z); }
    for (const a of f.axles) { for (let i = 0; i <= 14; i++) add(a - Math.cos((i / 14) * Math.PI) * arch * 0.9999, f.wheel + Math.sin((i / 14) * Math.PI) * arch); add(a - arch - 1e-5, f.sill); add(a + arch + 1e-5, f.sill); }
    zs.sort((p, q) => p[0] - q[0]);
    const R = 0.055, up = 9, over = 4, p = new THREE.Vector3();
    return both(zs.length, up + over + 1, (i, j) => {
      const [a, low] = zs[i], top = this.shoulder(this.zOf(a)) - R; if (j <= up) return this.at(a, low + (top - low) * (j / up), p);
      const t = ((j - up) / over) * (Math.PI / 2); this.at(a, top, p); const inward = R * (1 - Math.cos(t)); p.x *= 1 - inward / (f.wide / 2); p.z *= 1 - inward / (f.long / 2); p.y = top + R * Math.sin(t); return p;
    });
  }
  /** Bonnet or tail: from shoulder to shoulder, a little higher in the middle. */
  lid(rear: boolean): Rows {
    const { f } = this, R = 0.055, from = rear ? this.byZ(f.line[2][0] - 0.03) : 0, to = rear ? Math.PI : this.byZ(f.line[1][0] + 0.05), n = 18, p = new THREE.Vector3();
    const ways = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return rear ? (t > 0.6 ? this.byX((1 - t) / 0.4 * 0.97, true) : from + (this.byX(0.97, true) - from) * (t / 0.6)) : t < 0.4 ? this.byX(t / 0.4 * 0.97) : this.byX(0.97) + (to - this.byX(0.97)) * ((t - 0.4) / 0.6); });
    return both(n + 1, 9, (i, j) => { const a = ways[i], t = Math.max(0, j - 1) / 7; this.at(a, this.shoulder(this.zOf(a)) - R, p); const inset = j ? R : R * 0.6; p.x *= 1 - inset / (f.wide / 2); p.z *= 1 - inset / (f.long / 2); if (!j) { p.y = this.shoulder(this.zOf(a)) - 0.01; return p; } const full = p.x / (f.wide / 2); p.y = this.shoulder(this.zOf(a)) + 0.045 * full * (1 - (1 - t) ** 2); p.x *= 1 - t; return p; });
  }
  /** A piece of the side, both left and right, between two ways round and two heights. */
  piece(a0: number, a1: number, y0: number | ((a: number) => number), y1: number | ((a: number) => number), off = ON, n = 6, m = 2): Rows {
    const p = new THREE.Vector3(), o = new THREE.Vector3(), of = (y: typeof y0, a: number) => (typeof y === 'number' ? y : y(a));
    return both(n + 1, m + 1, (i, j) => { const a = a0 + (a1 - a0) * (i / n), l = of(y0, a), y = l + (of(y1, a) - l) * (j / m); this.out(a, y, o); return this.at(a, y, p).addScaledVector(o, off); });
  }
  /** A band round a wheel. */
  ring(axle: number, wide: number, off = 0.012): Rows {
    const { arch, f } = this, p = new THREE.Vector3(), o = new THREE.Vector3(), low = Math.asin(Math.max(-1, (f.sill - f.wheel) / arch));
    return both(21, 3, (i, j) => { const t = low + (i / 20) * (Math.PI - 2 * low), r = arch - 0.004 + wide * (j / 2), a = this.byZ(axle - Math.cos(t) * r), y = f.wheel + Math.sin(t) * r; this.out(a, y, o); return this.at(a, y, p).addScaledVector(o, j === 1 ? off : j ? 0.001 : off * 0.6); });
  }

  // ---------- the cabin ----------

  /** A point of the glass: the way round as below, and 0 to 1 up it. */
  glass(a: number, v: number, to = new THREE.Vector3(), off = 0): THREE.Vector3 {
    const { f } = this, [, cowl, back] = f.line, front = cowl[0] + (f.roof[0] - cowl[0]) * v, rear = back[0] + (f.roof[1] - back[0]) * v, mid = (front + rear) / 2, half = (rear - front) / 2 + off, turnIn = v > 0.86 ? ((v - 0.86) / 0.14) ** 2 * 0.045 : 0, w = f.wide / 2 * 0.945 - 0.035 - f.lean * v - turnIn + off;
    const c = Math.cos(a), z = mid - Math.sign(c) * Math.abs(c) ** (2 / CORNERS) * half, low = this.shoulder(Math.max(cowl[0], Math.min(back[0], z))) - 0.012;
    return to.set(Math.max(0, Math.sin(a)) ** (2 / CORNERS) * w, low + (f.high - 0.045 - low) * v, z);
  }
  /** The way round where the glass passes a place along the car, halfway up. */
  past(z: number): number { const { f } = this, [, cowl, back] = f.line, front = (cowl[0] + f.roof[0]) / 2, rear = (back[0] + f.roof[1]) / 2, s = Math.max(-1, Math.min(1, (z - (front + rear) / 2) / ((rear - front) / 2))); return Math.acos(-Math.sign(s) * Math.abs(s) ** (CORNERS / 2)); }
  /** Of the glass between two ways round. */
  pane(a0: number, a1: number, v0: number, v1: number, off = 0, m = 6): Rows {
    const p = new THREE.Vector3(), ways = WAYS.filter((a) => a > a0 + 1e-3 && a < a1 - 1e-3); ways.unshift(a0); ways.push(a1);
    return both(ways.length, m + 1, (i, j) => this.glass(ways[i], v0 + (v1 - v0) * (j / m), p, off));
  }
  roofing(off = 0.004): Rows { const p = new THREE.Vector3(), { f } = this; return both(WAYS.length, 7, (i, j) => { const t = j / 6; this.glass(WAYS[i], 1, p, off); const full = p.x / (f.wide / 2); p.y += 0.045 * full * (1 - (1 - t) ** 2); p.x *= 1 - t; return p; }); }
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();
/** How square the cabin is at its corners, and the ways round it that are drawn: closer where it turns. */
const CORNERS = 7, SHARES = [0, 0.3, 0.55, 0.75, 0.87, 0.94, 0.975];
const WAYS = (() => { const front = [...SHARES.map((s) => Math.asin(s ** (CORNERS / 2))), ...[0.975, 0.94, 0.87, 0.75, 0.6, 0.4, 0.2].map((s) => Math.acos(s ** (CORNERS / 2)))].sort((a, b) => a - b); return [...front, Math.PI / 2, ...front.map((a) => Math.PI - a).reverse()]; })();

/** A sheet of so many by so many places, given for the right-hand side, and the same on the left. */
function both(n: number, m: number, at: (i: number, j: number) => THREE.Vector3): Rows {
  const positions: number[] = [], index: number[] = [];
  for (const s of [1, -1]) {
    const from = positions.length / 3; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = at(i, j); positions.push(p.x * s, p.y, p.z); }
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < m; j++) { const a = from + i * m + j, b = a + m; if (s > 0) index.push(a, a + 1, b, a + 1, b + 1, b); else index.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setIndex(index); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); g.computeVertexNormals();
  const normal = [...(g.getAttribute('normal').array as Float32Array)];
  // Where the two halves meet there must be no seam.
  const half = n * m; for (let i = 0; i < half; i++) if (Math.abs(positions[i * 3]) < 1e-4) { const y = normal[i * 3 + 1], z = normal[i * 3 + 2], l = Math.hypot(y, z) || 1; for (const k of [i, i + half]) { normal[k * 3] = 0; normal[k * 3 + 1] = y / l; normal[k * 3 + 2] = z / l; } }
  return { positions, normals: normal, index };
}
function shape(r: Rows): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setIndex(r.index); g.setAttribute('position', new THREE.Float32BufferAttribute(r.positions, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(r.normals, 3)); return g; }

/** All the shapes of one kind of car, by what they are made of. */
export interface Coachwork { paint: THREE.BufferGeometry; dull: THREE.BufferGeometry; clear: THREE.BufferGeometry; dark: THREE.BufferGeometry; lamps: THREE.BufferGeometry; stop: THREE.BufferGeometry; back: THREE.BufferGeometry; /** What stays when one sits inside: the wings and the bonnet. */ below: THREE.BufferGeometry; seats: THREE.BufferGeometry }
/** How far the driver's place, which is made for the van, is moved in this car. */
export const placed = (f: Form): { y: number; z: number } => ({ y: Math.min(0.12, f.high - 1.68), z: f.line[1][0] + 1.55 });

export function coachwork(f: Form): Coachwork {
  const s = new Skin(f), { arch } = s, w = f.wide / 2, half = f.long / 2, [nose, cowl, back] = f.line, tail = f.line.at(-1)!, [door, rear] = f.pillars, put = (to: Shapes, r: Rows, color: string) => to.add(shape(r), color, [0, 0, 0], true);
  const paint = new Shapes(), below = new Shapes(), dull = new Shapes(), clear = new Shapes(), dark = new Shapes(), lamps = new Shapes(), stop = new Shapes(), rev = new Shapes();
  for (const to of [paint, below]) { put(to, s.sides(), PAINT); put(to, s.lid(false), PAINT); }
  if (tail[0] - back[0] > 0.06) put(paint, s.lid(true), PAINT);

  // Glass, clear in front, where one sees who drives, and dark behind.
  const pillar = s.past(door), end = s.past(rear), post = [Math.asin(0.952 ** (CORNERS / 2)), Math.acos(0.955 ** (CORNERS / 2))] as const;
  put(clear, s.pane(0, pillar, 0.02, 0.92), PAINT); if (!f.closed) put(dark, s.pane(pillar, Math.PI, 0.02, 0.92), PAINT);
  put(paint, s.pane(0, Math.PI, 0.9, 1, 0.004, 3), PAINT); put(paint, s.roofing(), PAINT);
  put(paint, s.pane(post[0], post[1], 0, 0.92, 0.014), PAINT); // beside the windscreen
  if (f.closed) put(paint, s.pane(pillar, Math.PI, 0, 0.92, 0.012), PAINT); else {
    put(paint, s.pane(end, Math.PI - Math.asin(0.9 ** (CORNERS / 2)), 0, 0.92, 0.014), PAINT); // behind the doors, round to the rear window
    put(dull, s.pane(s.past(door - 0.045), s.past(door + 0.045), 0, 0.92, 0.014), BLACK);
    put(paint, s.pane(Math.PI - Math.asin(0.9 ** (CORNERS / 2)), Math.PI, 0, 0.1, 0.014, 2), PAINT);
  }
  put(dull, s.pane(post[1], f.closed ? pillar : end, 0, 0.045, 0.017, 1), BLACK); // along the foot of the windows

  // Round the bottom, and the gaps round the doors.
  const { sill } = f, lowest = (a: number) => s.edge(s.zOf(a)), line = (z: number, y0: number, y1: number) => put(dull, s.piece(s.byZ(z - 0.0045), s.byZ(z + 0.0045), y0, y1, 0.002, 1, 6), BLACK), front = cowl[0] + 0.2, high = (z: number) => s.shoulder(z) - 0.03;
  for (const [a, b] of [[0, s.byZ(f.axles[0] - arch)], [s.byZ(f.axles[0] + arch), s.byZ(f.axles[1] - arch)], [s.byZ(f.axles[1] + arch), Math.PI]]) put(dull, s.piece(a, b, lowest, (q) => lowest(q) + (f.rugged ? 0.13 : 0.075), 0.005, 16), TRIM);
  if (f.rugged) for (const a of f.axles) put(dull, s.ring(a, 0.055), TRIM);
  line(front, sill + 0.09, high(front)); line(door, sill + 0.09, high(door)); if (!f.closed) line(rear, Math.max(sill + 0.09, s.edge(rear) + 0.03, s.edge(rear + 0.05) + 0.03), high(rear));
  const under = Math.min(rear, f.axles[1] - arch - 0.02); put(dull, s.piece(s.byZ(front), s.byZ(f.closed ? door : under), sill + 0.088, sill + 0.096, 0.002, 12, 1), BLACK);
  for (const z of f.closed ? [door - 0.13] : [door - 0.13, rear - 0.16]) { const y = s.shoulder(z) - 0.13; put(dull, s.piece(s.byZ(z - 0.085), s.byZ(z + 0.085), y, y + 0.026, 0.02, 3), f.closed ? BLACK : '#2a2e32'); }

  // Its face: lamps out to the wings, the openings, and a plate with nothing on it.
  const face = nose[1], corner = s.byZ(-half + (f.closed ? 0.2 : 0.3)), brow = (a: number) => s.shoulder(s.zOf(a)) - 0.075, inner = s.byX(0.56);
  put(dull, s.piece(inner, corner, (a) => brow(a) - (f.closed ? 0.2 : 0.115), brow, 0.004, 14), '#22282d');
  put(lamps, s.piece(s.byX(0.6), s.byZ(-half + 0.24), (a) => brow(a) - 0.03, (a) => brow(a) - 0.012, 0.008, 12, 1), '#fffdf2'); put(lamps, s.piece(s.byX(0.66), s.byX(0.84), (a) => brow(a) - 0.095, (a) => brow(a) - 0.05, 0.008, 5, 1), '#f3f6ff');
  if (f.grille) { put(dull, s.piece(0, s.byX(0.5), face - 0.3, face - 0.1, 0.006, 8), BLACK); for (const y of [0.13, 0.17, 0.21, 0.25]) put(dull, s.piece(0, s.byX(0.47), face - y - 0.004, face - y + 0.004, 0.012, 8, 1), '#4a5055'); }
  put(dull, s.piece(0, s.byX(0.72), sill + 0.09, sill + 0.2, 0.006, 10), BLACK);
  const plate = 0.26 / w; put(dull, s.piece(0, s.byX(plate), 0.4, 0.51, 0.022, 4), PLATE);
  const glow = tail[1] - (f.closed ? 0.12 : 0.09), deep = f.closed ? 0.36 : 0.13, side = s.byZ(half - 0.17), into = s.byX(f.closed ? 0.78 : 0.52, true);
  put(dull, s.piece(side, into, glow - deep, glow, 0.004, 12), '#5a0c0a'); put(stop, s.piece(side + 0.01, into - 0.005, glow - deep * 0.62, glow - deep * 0.18, 0.008, 12), PAINT); put(rev, s.piece(s.byX(f.closed ? 0.9 : 0.7, true), s.byX(f.closed ? 0.8 : 0.6, true), glow - deep * 0.92, glow - deep * 0.7, 0.009, 3), PAINT);
  put(dull, s.piece(s.byX(plate, true), Math.PI, f.closed ? 0.62 : Math.max(0.5, glow - 0.32), f.closed ? 0.73 : Math.max(0.61, glow - 0.21), 0.02, 4), PLATE);
  if (f.closed) { put(dull, s.piece(s.byX(0.006, true), Math.PI, sill + 0.12, tail[1] - 0.02, 0.003, 1, 6), BLACK); dull.box(0.012, f.high - tail[1] - 0.16, 0.012, BLACK, [0, (f.high + tail[1]) / 2, back[0] - 0.02]); }
  else put(dull, s.piece(s.byX(0.5, true), Math.PI, glow - 0.36 > sill + 0.2 ? sill + 0.1 : sill + 0.08, sill + 0.17, 0.006, 6), BLACK);

  // Wheel houses, the floor, mirrors, and what is on the roof.
  for (const a of f.axles) dull.add(turnedIn(new THREE.CylinderGeometry(arch, arch, w - 0.5, 20, 1, true, 0, Math.PI)), '#08090a', [w - 0.05 - (w - 0.5) / 2, f.wheel, a]).add(turnedIn(new THREE.CylinderGeometry(arch, arch, w - 0.5, 20, 1, true, 0, Math.PI)), '#08090a', [-(w - 0.05 - (w - 0.5) / 2), f.wheel, a]);
  const pan = Math.min(sill - 0.01, 0.384 + placed(f).y); // under the floor of the driver's place
  dull.box(f.wide * 0.8, sill + 0.11 - pan, f.long - 0.8, '#0b0c0d', [0, (sill + 0.11 + pan) / 2, 0]).box(0.92, 0.5, f.long - 0.8, '#0b0c0d', [0, sill + 0.28, 0]);
  const wall = cowl[1] - 0.02; for (const to of [dull, below]) to.add(new THREE.PlaneGeometry(f.wide - 0.16, wall - 0.3), '#0d0e10', [0, (wall + 0.3) / 2, cowl[0] + 0.045]);
  if (!f.closed) dull.box(f.wide - 0.24, 0.02, rear - door + 0.6, '#0d0e10', [0, s.shoulder(rear) - 0.12, (rear + door) / 2 + 0.3]);
  const my = s.shoulder(cowl[0] + 0.34) + 0.075, mz = cowl[0] + 0.36, big = f.closed ? 0.1 : 0;
  for (const x of [1, -1]) { paint.add(new RoundedBoxGeometry(0.2, 0.125 + big, 0.1, 3, 0.045).rotateY(x * -0.12), f.closed ? TRIM : PAINT, [x * (w + 0.075), my + big / 2, mz], true); dull.add(new RoundedBoxGeometry(0.17, 0.1 + big, 0.012, 1, 0.004).rotateY(x * -0.12), '#2c3439', [x * (w + 0.078), my + big / 2, mz + 0.049], true).box(0.12, 0.022, 0.05, TRIM, [x * (w - 0.03), my - 0.05, mz]); }
  if (f.rails) for (const x of [1, -1]) dull.add(new THREE.CapsuleGeometry(0.016, f.roof[1] - f.roof[0] - 0.35, 3, 8).rotateX(Math.PI / 2), TRIM, [x * (w * 0.945 - 0.035 - f.lean - 0.11), f.high - 0.008, (f.roof[0] + f.roof[1]) / 2], true);
  const at = placed(f), inside = seats(!!f.closed).scale(Math.min(1, (f.wide - 0.12) / 1.74), 1, 1).translate(0, at.y, at.z), places = inside.getAttribute('position');
  for (let i = 0; i < places.count; i++) if (places.getZ(i) < cowl[0] + 0.5) places.setXYZ(i, places.getX(i), Math.min(places.getY(i), cowl[1] + 0.02), Math.max(places.getZ(i), cowl[0] + 0.14)); // the dashboard stays behind the glass
  return { paint: paint.build(), below: ahead(below.build(), cowl[0] + 0.12), dull: dull.build(), clear: clear.build(), dark: f.closed ? new THREE.BufferGeometry() : dark.build(), lamps: lamps.build(), stop: stop.build(), back: rev.build(), seats: inside };
}
/** What of it lies ahead of a place. */
function ahead(g: THREE.BufferGeometry, z: number): THREE.BufferGeometry {
  const at = g.getAttribute('position'), of = g.index ? [...g.index.array] : Array.from({ length: at.count }, (_, i) => i), kept: number[] = [];
  for (let i = 0; i < of.length; i += 3) if (Math.max(at.getZ(of[i]), at.getZ(of[i + 1]), at.getZ(of[i + 2])) < z) kept.push(of[i], of[i + 1], of[i + 2]);
  g.setIndex(kept); return g;
}
/** Round an axle: the upper half of it, open below. */
const turnedIn = (g: THREE.CylinderGeometry): THREE.BufferGeometry => g.rotateZ(Math.PI / 2);
