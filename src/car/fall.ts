/**
 * A tram or a train that has gone over an edge, off a bridge or a quay. As long as it has ground under it, loose.ts and train.ts move it; from there on it is
 * a chain of stiff boxes with weight, one for each section, held together at the hinges. So the nose tips when its wheels have nothing under them, the
 * others are pulled after it or hold it back, and it lies where it ends: on its side, on the bottom, or nose down against the edge. No graphics here.
 *
 * Positions are put right first and speeds follow from that, many short steps a picture, as that never blows up. Nothing is pushed out of the ground faster than it went in.
 */
import { Euler, Quaternion, Vector3 } from 'three';
import type { Pose } from '../sim/types';
import type { Plan } from '../vehicle/plan';
import type { Contact, Controls, Ground } from './physics';

export const FALL = {
  /** Metres: wheels with nothing under them for so far down are over an edge. Any less and it only drives down. In water it is deep enough to sink. */ drop: 1.5, deep: 1.2,
  /** How fast it must go into the railing of a bridge for that to give, m/s. */ rail: 3,
  /** Most that one section is turned to the next: aside, up or down, and round its length. Cars with couplings between them turn more. */ yaw: 0.85, pitch: 0.3, roll: 0.12, coupled: 0.45,
  /** Metres down from where it turns over in the air, and how fast, rad/s. */ high: 5, tips: 0.5,
  /** It lies still after so many seconds in any case. */ ends: 14,
  /** On the gas, its wheels that still stand up there push so hard, m/s2, up to so many m/s. */ push: 3, pushTo: 5,
};
const G = 9.81, H = 1 / 240, UPWARD = 1.25, HALF = 1.28, BELLY = 0.22, ROOF = 3.25, EVERY = 1.25; // metres over the rails: its middle by weight, its underside and its roof; how close together the places are that touch the ground
/** What it is held by along the ground: wheels that roll, the same sideways, and the rest of it. */
const ROLLS = 0.02, BRAKED = 0.4, ACROSS = 0.8, SCRAPES = 0.42;
/** Deeper than this into the ground it is beside a wall, as that of a quay, and not on top of it. */
const LIP = 0.6;
/** How fast it is lifted out of what it lies in, m/s, and how much later it hears the next blow, seconds. */
const LIFT = 0.5, QUIET = 0.22;

/** Somewhere on a section that can touch things, from its middle. */
interface Spot { at: Vector3; wheel: boolean; /** Where the ground under it was last asked for, and what it was. */ x: number; y: number; z: number; floor: number; /** The way out of a wall it is in, and a point on that. */ out?: { nx: number; nz: number; d: number } }
interface Body {
  p: Vector3; q: Quaternion; v: Vector3; w: Vector3; p0: Vector3; q0: Quaternion; v0: Vector3; w0: Vector3;
  /** One over its weight, tonnes, and over how hard it is to turn about its own axes. */ im: number; ii: Vector3;
  from: number; mid: number; half: number; spots: Spot[]; lines: Spot[][];
  /** Its wheels have left the edge. */ off: boolean; /** How much of it is under water, and how full it has run. */ under: number; full: number; heard: number; walls: { r: Vector3; nx: number; nz: number; d: number }[];
}
interface Touch { b: Body; r: Vector3; n: Vector3; pushed: number; wheel: boolean; before: number }
/** A blow against the ground or a wall: where, how hard, m/s, how many metres behind its nose, and in the water. */
export interface Blow { x: number; y: number; z: number; hard: number; back: number; what: 'ground' | 'water' }

/** Whether wheels at a place, at the height `y`, have gone over an edge, or into deep water. */
export function gone(ground: Ground, x: number, y: number, z: number): boolean {
  if (!ground.floor) return false; const h = ground.height(x, z, y), wet = ground.water?.(x, z); if (h !== undefined && y - h <= FALL.drop && (wet === undefined || y > wet - 0.4)) return false; const f = ground.floor(x, z, y + 0.3); if (f === undefined) return false;
  if (y - f > FALL.drop) return true; return wet !== undefined && y < wet - 0.4 && f < wet - FALL.deep;
}
/** Where a vehicle rolls, metres behind its nose. */
export const wheels = (plan: Plan): number[] => plan.sections.flatMap((s) => s.rests.filter((_, k) => !s.hangs[k]));

export class Fall {
  readonly bodies: Body[]; rests = false; age = 0;
  onBlow: (b: Blow) => void = () => {};
  /** Goes into a wall at so many m/s: what is left of its speed if that gives way. */
  breaks?: (at: { x: number; y: number; z: number; nx: number; nz: number }, speed: number) => number | undefined;
  private readonly joints: readonly number[]; private readonly train: boolean;
  private touches: Touch[] = []; private still = 0; private pressed = true; private gas = 0; private brake = false; private tips = 0; private most = Infinity;

  /** `at` is where it is now, by metres behind the nose, `v` how fast it goes, forwards, and `rises` how fast each place goes up. */
  constructor(private readonly ground: Ground, at: (back: number) => Pose, v: number, private readonly plan: Plan, train = false, rises?: (back: number) => number) {
    this.train = train; this.joints = [0, ...plan.pivots, plan.length]; const rolls = wheels(plan), { joints: J } = this;
    this.bodies = plan.sections.map((_, i) => {
      const from = J[i], to = J[i + 1], a = at(from + 0.01), b = at(to - 0.01), half = (to - from) / 2, mid = from + half, fwd = new Vector3(a.x - b.x, a.y - b.y, a.z - b.z).normalize(), q = new Quaternion().setFromEuler(E.set(Math.asin(fwd.y), Math.atan2(-fwd.x, -fwd.z), 0, 'YXZ'));
      const kg = 1.3 * 2 * half, box = [HALF, 1.5, half], p = new Vector3((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2).add(A.set(0, UPWARD, 0).applyQuaternion(q));
      const spot = (x: number, y: number, z: number, wheel = false): Spot => ({ at: new Vector3(x, y - UPWARD, z), wheel, x: Infinity, y: 0, z: 0, floor: p.y - UPWARD });
      const n = Math.max(2, Math.ceil((2 * half - 0.3) / EVERY)), line = (x: number, y: number): Spot[] => Array.from({ length: n + 1 }, (_, k) => spot(x, y, (half - 0.15) * ((2 * k) / n - 1)));
      const lines = [line(-HALF, BELLY), line(HALF, BELLY), line(-HALF * 0.88, ROOF), line(HALF * 0.88, ROOF)];
      const mine = rolls.filter((d) => d >= from && d <= to).flatMap((d) => [-1.05, 1.05].map((x) => spot(x, 0, d - mid, true)));
      return { p, q, v: rises ? new Vector3(fwd.x, 0, fwd.z).normalize().multiplyScalar(v).setY((rises(from) + rises(to)) / 2) : fwd.clone().multiplyScalar(v), w: rises ? new Vector3(1, 0, 0).applyQuaternion(q).multiplyScalar((rises(from) - rises(to)) / (to - from)) : new Vector3(), p0: p.clone(), q0: q.clone(), v0: new Vector3(), w0: new Vector3(), im: 1 / kg, ii: new Vector3(3 / (box[1] ** 2 + box[2] ** 2), 3 / (box[0] ** 2 + box[2] ** 2), 3 / (box[0] ** 2 + box[1] ** 2)).multiplyScalar(1 / kg), from, mid, half, spots: [...mine, ...lines.flat()], lines, off: false, under: 0, full: 0, heard: 0, walls: [] };
    });
  }

  /** Forwards, m/s, of the end that goes first. */
  get v(): number { if (this.rests) return 0; const b = this.bodies[0]; return b.v.dot(A.set(0, 0, -1).applyQuaternion(b.q)); }
  /** How fast any of it moves. */
  get fast(): number { return this.rests ? 0 : Math.max(...this.bodies.map((b) => b.v.length())); }
  /** Any of it touches the ground. */
  get touching(): boolean { return this.touches.length > 0; }
  /** How deep under the water its first section is, 0 to 1. */
  get under(): number { return this.bodies[0].under; }

  pose(back: number): Pose & { pitch: number; roll: number } {
    const { bodies: l, joints: J } = this; let i = 0; while (i < l.length - 1 && back > J[i + 1]) i++;
    const b = l[i], f = A.set(0, 0, -1).applyQuaternion(b.q), flat = Math.hypot(f.x, f.z) || 1, [dx, dz, up] = [f.x / flat, f.z / flat, f.y], p = B.set(0, -UPWARD, back - b.mid).applyQuaternion(b.q).add(b.p);
    // Round its length: how its right side stands to the level.
    const r = C.set(1, 0, 0).applyQuaternion(b.q), u = D.set(0, 1, 0).applyQuaternion(b.q);
    return { x: p.x, y: p.y, z: p.z, dx, dz, pitch: Math.asin(Math.max(-1, Math.min(1, up))), roll: Math.atan2(r.y, u.y) };
  }

  step(dt: number, c: Readonly<Controls>): void {
    const { gas } = c; if (gas > 0 && !this.pressed && this.rests && this.bodies.some((b) => !b.off)) { this.rests = false; this.still = 0; this.age = Math.min(this.age, FALL.ends - 4); }
    this.pressed = gas > 0; this.gas = gas; this.brake = c.handbrake || gas < 0; if (this.rests) return;
    this.age += dt; for (const b of this.bodies) this.look(b, dt);
    const n = Math.max(1, Math.ceil(dt / H - 1e-6)); for (let i = 0; i < n; i++) this.move(dt / n);
    // It sways a little for ever if it is let: once it hardly moves it lies.
    const moves = Math.max(...this.bodies.map((b) => b.v.length() + b.w.length() * b.half)); this.still = moves < 0.35 + Math.max(0, this.age - 4) * 0.12 && this.touches.length ? this.still + dt : 0;
    if (this.still > 0.5 || (this.age > FALL.ends && this.touches.length > 0 && moves < 1.5) || this.age > FALL.ends * 2) { this.rests = true; for (const b of this.bodies) { b.v.set(0, 0, 0); b.w.set(0, 0, 0); } }
  }

  /** What is asked once a picture: walls beside it, water, and whether its wheels still stand up there. */
  private look(b: Body, dt: number): void {
    const { ground } = this; b.heard -= dt; b.walls = [];
    const wet = ground.water?.(b.p.x, b.p.z), was = b.under;
    if (wet === undefined) b.under = 0; else {
      const tall = Math.abs(A.set(1, 0, 0).applyQuaternion(b.q).y) * HALF + Math.abs(A.set(0, 1, 0).applyQuaternion(b.q).y) * 1.6 + Math.abs(A.set(0, 0, 1).applyQuaternion(b.q).y) * b.half; b.under = Math.max(0, Math.min(1, (wet - b.p.y + tall) / (2 * tall)));
      if (!was && b.under && b.v.length() > 1) this.onBlow({ x: b.p.x, y: wet, z: b.p.z, hard: b.v.length(), back: b.mid, what: 'water' });
      b.full = Math.min(1, b.full + (dt * b.under) / 3);
    }
    if (!b.off) { const s = b.spots.filter((o) => o.wheel); b.off = s.length ? s.every((o) => { const r = A.copy(o.at).applyQuaternion(b.q).add(b.p); return r.y - o.floor > FALL.drop; }) : b.v.y < -3; }
    // From high up it also turns over on its way down, to one side or the other by where it is, and so lands on that.
    if (b.off && !this.tips) { const p = b.p, low = this.floor(p.x, p.z, p.y); this.tips = 1; if (low !== undefined && p.y - low > FALL.high && !b.under) { const by = Math.sin(p.x * 1.7 + p.z * 2.3) < 0 ? -FALL.tips : FALL.tips; for (const o of this.bodies) o.w.addScaledVector(A.set(0, 0, 1).applyQuaternion(o.q), o === b ? by * 2 : by / 2); this.most = Infinity; } }
    if (A.set(0, 1, 0).applyQuaternion(b.q).y < 0.5) return;
    for (const z of [-(b.half - 1.2), 0, b.half - 1.2]) {
      const r = new Vector3(0, -UPWARD, z).applyQuaternion(b.q), x = b.p.x + r.x, y = b.p.y + r.y, pz = b.p.z + r.z, hit: Contact | undefined = ground.touch(x, pz, HALF, y + 0.6, y + 3.2); if (!hit) continue;
      const into = -(b.v.x * hit.nx + b.v.z * hit.nz), at = { x: x - hit.nx * (HALF - hit.depth), y, z: pz - hit.nz * (HALF - hit.depth), nx: hit.nx, nz: hit.nz }, left = into > 1 ? this.breaks?.(at, into) : undefined;
      if (left !== undefined) continue; if (into > 2) this.tell(b, at.x, y + 1, at.z, into, z);
      b.walls.push({ r: new Vector3(0, 0.2, z), nx: hit.nx, nz: hit.nz, d: (x + hit.nx * hit.depth) * hit.nx + (pz + hit.nz * hit.depth) * hit.nz });
    }
  }
  private tell(b: Body, x: number, y: number, z: number, hard: number, along: number): void { if (b.heard > 0) return; b.heard = QUIET; this.onBlow({ x, y, z, hard, back: Math.max(0, Math.min(this.plan.length, b.mid + along)), what: 'ground' }); }

  private move(h: number): void {
    const { bodies } = this;
    for (const b of bodies) {
      b.p0.copy(b.p); b.q0.copy(b.q); const k = b.under; b.v.y -= G * h * (1 - k * (0.92 - 0.55 * b.full));
      if (k) { b.v.multiplyScalar(1 / (1 + h * k * (0.8 + 0.5 * b.v.length()))); b.w.multiplyScalar(1 / (1 + h * k * 2.5)); }
      if (!b.off && this.gas > 0) { const f = A.set(0, 0, -1).applyQuaternion(b.q); if (b.v.dot(f) < FALL.pushTo) b.v.addScaledVector(f, FALL.push * h); }
      b.v0.copy(b.v); b.w0.copy(b.w); b.p.addScaledVector(b.v, h); turn(b.q, A.copy(b.w).multiplyScalar(h));
    }
    this.touches = []; for (const b of bodies) this.feel(b);
    for (let i = 0; i < 2; i++) { this.hold(); for (const t of this.touches) this.rise(t, h); }
    this.hold();
    for (const b of bodies) {
      b.v.copy(b.p).sub(b.p0).divideScalar(h); const d = Q.copy(b.q).multiply(R.copy(b.q0).invert()), s = d.w < 0 ? -2 / h : 2 / h; b.w.set(d.x * s, d.y * s, d.z * s);
    }
    for (const t of this.touches) this.drag(t, h);
    // Hinges and dampers take the swing out of it, and the longer it lies about the more.
    const calm = Math.exp(-h * (this.touches.length ? 1.2 + Math.max(0, this.age - 3) * 0.8 : 0.15));
    for (let i = 1; i < bodies.length; i++) { const a = bodies[i - 1], b = bodies[i], k = 1 - Math.exp(-h * 2.5), d = A.copy(b.w).sub(a.w).multiplyScalar(k / 2); a.w.add(d); b.w.sub(d);
      const f = A.set(0, 0, 1).applyQuaternion(b.q), l = b.w.dot(f) - a.w.dot(f); a.w.addScaledVector(f, l * k); b.w.addScaledVector(f, -l * k); } // least of all it wrings
    for (const b of bodies) { const fast = b.v.length() + b.w.length() * b.half, k = fast < 1.5 ? calm : Math.exp(-h * (this.touches.length ? 1.2 : 0.15)); b.w.multiplyScalar(k); if (this.age > 5 && this.touches.length && fast < 1.5) b.v.multiplyScalar(k); const l = b.w.length(); if (l > 5) b.w.multiplyScalar(5 / l); } // not what still falls
    // Whatever it was held and pushed by, that gave it no speed.
    const [moved, high] = this.energy(); if (this.gas > 0 || bodies.some((b) => b.under)) { this.most = moved + high; return; }
    if (moved + high <= this.most) this.most = moved + high; else if (moved > 0) { const k = Math.sqrt(Math.max(0.8, (this.most - high) / moved)); for (const b of bodies) { b.v.multiplyScalar(k); b.w.multiplyScalar(k); } }
  }

  /** What is in how fast all of it moves, and in how high it is. */
  private energy(): [number, number] {
    let moved = 0, high = 0; for (const b of this.bodies) { const w = A.copy(b.w).applyQuaternion(R.copy(b.q).invert()); moved += (b.v.lengthSq() / b.im + (w.x * w.x) / b.ii.x + (w.y * w.y) / b.ii.y + (w.z * w.z) / b.ii.z) / 2; high += (G * b.p.y) / b.im; } return [moved, high];
  }
  /** The height of the ground under a spot, asked anew only when it has moved. */
  private under_(s: Spot, x: number, y: number, z: number): number {
    if (Math.abs(x - s.x) + Math.abs(z - s.z) > 0.03 || Math.abs(y - s.y) > 0.15) { s.x = x; s.y = y; s.z = z; s.out = undefined; s.floor = this.floor(x, z, y) ?? s.floor; }
    return s.floor;
  }
  private floor(x: number, z: number, y: number): number | undefined { const { ground } = this; return ground.floor ? ground.floor(x, z, y) : ground.height(x, z, y); }

  /** Finds all it touches. */
  private feel(b: Body): void {
    const world = (at: Vector3, to: Vector3): Vector3 => to.copy(at).applyQuaternion(b.q);
    const meet = (r: Vector3, n: Vector3, wheel: boolean): void => { const v = A.crossVectors(b.w0, r).add(b.v0), before = v.dot(n); this.touches.push({ b, r: r.clone(), n: n.clone(), pushed: 0, wheel, before }); if (before < -1.5) this.tell(b, b.p.x + r.x, b.p.y + r.y, b.p.z + r.z, -before, A.copy(r).applyQuaternion(R.copy(b.q).invert()).z); };
    for (const s of b.spots) {
      const r = world(s.at, B), x = b.p.x + r.x, y = b.p.y + r.y, z = b.p.z + r.z, deep = this.under_(s, x, y, z) - y; if (deep <= 0) continue;
      if (deep < LIP) { meet(r, UP, s.wheel); this.touches[this.touches.length - 1].r.copy(s.at); (this.touches[this.touches.length - 1] as Touch & { d?: number }).d = s.floor; continue; }
      const out = (s.out ??= this.wayOut(x, y, z)); meet(r, out ? N.set(out.nx, 0, out.nz) : UP, false); const t = this.touches[this.touches.length - 1] as Touch & { d?: number }; t.r.copy(s.at); t.d = out ? out.d : s.floor;
    }
    // The edge itself, where one place along it has ground under it and the next has none: it lies on that, and slides over it as it is tilted.
    for (const line of b.lines) for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], c = line[i]; if (Math.abs(a.floor - c.floor) < 0.35) continue; const up = a.floor > c.floor ? a : c, low = up === a ? c : a, high = world(up.at, C), hy = b.p.y + high.y; if (up.floor - hy > LIP || up.floor - hy < -2.5) continue;
      let t0 = 0, t1 = 1, f = up.floor; for (let k = 0; k < 5; k++) { const t = (t0 + t1) / 2, m = world(D.lerpVectors(up.at, low.at, t), B), g = this.floor(b.p.x + m.x, b.p.z + m.z, b.p.y + m.y) ?? low.floor; if (Math.abs(g - up.floor) < Math.abs(g - low.floor)) { t0 = t; f = g; } else t1 = t; }
      const at = D.lerpVectors(up.at, low.at, t0).clone(), r = world(at, B), deep = f - b.p.y - r.y; if (deep <= 0 || deep > LIP) continue;
      let n = N.set(0, 1, 0).applyQuaternion(b.q); if (n.y < 0) n.negate(); const side = A.set(1, 0, 0).applyQuaternion(b.q); if (side.y < 0) side.negate(); if (side.y > n.y) n = N.copy(side);
      const x = b.p.x + r.x, z = b.p.z + r.z;
      // Standing on end it is beside the edge, not on it.
      if (n.y < 0.35) { const out = this.wayOut(x, b.p.y + r.y - 0.4, z); if (!out) continue; meet(r, N.set(out.nx, 0, out.nz), false); const t = this.touches[this.touches.length - 1] as Touch & { d?: number }; t.r.copy(at); t.d = out.d; continue; }
      meet(r, n, false); const t = this.touches[this.touches.length - 1] as Touch & { d?: number }; t.r.copy(at); t.d = x * n.x + f * n.y + z * n.z;
    }
    for (const w of b.walls) { const r = world(w.r, B); if ((b.p.x + r.x) * w.nx + (b.p.z + r.z) * w.nz >= w.d) continue; meet(r, N.set(w.nx, 0, w.nz), false); const t = this.touches[this.touches.length - 1] as Touch & { d?: number }; t.r.copy(w.r); t.d = w.d; }
  }
  /** Out of the land behind the wall of a quay: towards where there is room beside it. */
  private wayOut(x: number, y: number, z: number): Spot['out'] {
    for (const r of [0.2, 0.45, 0.9, 1.6, 2.6]) {
      let nx = 0, nz = 0; for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6, u = Math.sin(a), w = Math.cos(a); if ((this.floor(x + u * r, z + w * r, y) ?? Infinity) < y + 0.1) { nx += u; nz += w; } }
      const l = Math.hypot(nx, nz); if (l < 0.5) continue; nx /= l; nz /= l; let a = 0, b = r * 1.3; for (let k = 0; k < 5; k++) { const m = (a + b) / 2; if ((this.floor(x + nx * m, z + nz * m, y) ?? Infinity) < y + 0.1) b = m; else a = m; }
      return { nx, nz, d: (x + nx * b) * nx + (z + nz * b) * nz };
    }
    return undefined;
  }

  /** Out of the ground again, but no faster than it went in, or it would jump. */
  private rise(t: Touch & { d?: number }, h: number): void {
    const { b, n } = t, r = B.copy(t.r).applyQuaternion(b.q), deep = t.d! - ((b.p.x + r.x) * n.x + (b.p.y + r.y) * n.y + (b.p.z + r.z) * n.z); if (deep <= 0) return;
    const l = Math.min(deep, h * (LIFT + Math.max(0, -t.before) * 1.1)) / ease(b, r, n); t.pushed += l; shove(b, r, n, l);
  }
  /** What it scrapes along holds it back, and it does not bounce. */
  private drag(t: Touch, h: number): void {
    if (!t.pushed) return; const { b, n } = t, r = B.copy(t.r).applyQuaternion(b.q), v = A.crossVectors(b.w, r).add(b.v), up = v.dot(n), most = Math.max(0, t.before) + (t.before < -3 ? -t.before * 0.08 : 0);
    if (up > most) { kick(b, r, n, (most - up) / ease(b, r, n)); v.crossVectors(b.w, r).add(b.v); }
    const load = t.pushed / h; v.addScaledVector(n, -v.dot(n));
    if (!t.wheel) { const s = v.length(); if (s < 1e-5) return; const d = D.copy(v).divideScalar(-s); kick(b, r, d, Math.min(SCRAPES * load, s / ease(b, r, d))); return; }
    const f = C.set(0, 0, -1).applyQuaternion(b.q); f.addScaledVector(n, -f.dot(n)).normalize(); const along = v.dot(f), side = D.copy(v).addScaledVector(f, -along), s = side.length();
    if (Math.abs(along) > 1e-5) { const d = N.copy(f).multiplyScalar(-Math.sign(along)); kick(b, r, d, Math.min((this.brake || b.off ? BRAKED : ROLLS) * load, Math.abs(along) / ease(b, r, d))); }
    if (s > 1e-5) { side.divideScalar(-s); kick(b, r, side, Math.min(ACROSS * load, s / ease(b, r, side))); }
  }

  /** The hinges keep the sections together, and none is bent further than it goes. */
  private hold(): void {
    const { bodies, joints: J, train } = this;
    for (let i = 1; i < bodies.length; i++) {
      const a = bodies[i - 1], b = bodies[i], d = J[i], ra = B.set(0, 1 - UPWARD, d - a.mid).applyQuaternion(a.q), rb = C.set(0, 1 - UPWARD, d - b.mid).applyQuaternion(b.q), n = N.copy(b.p).add(rb).sub(a.p).sub(ra), off = n.length();
      if (off > 1e-7) { n.divideScalar(off); const l = off / (ease(a, ra, n) + ease(b, rb, n)); shove(a, ra, n, l); shove(b, rb, n, -l); }
      const rel = E.setFromQuaternion(Q.copy(a.q).invert().multiply(b.q), 'YXZ');
      for (const [angle, most, x, y, z] of [[rel.y, FALL.yaw, 0, 1, 0], [rel.x, train ? FALL.coupled : FALL.pitch, 1, 0, 0], [rel.z, train ? FALL.coupled : FALL.roll, 0, 0, 1]] as const) {
        const over = Math.abs(angle) - most; if (over <= 0) continue; const axis = N.set(x, y, z); if (x) axis.applyAxisAngle(UP, rel.y); axis.applyQuaternion(z ? b.q : a.q); const ea = stiff(a, axis), eb = stiff(b, axis), l = (Math.min(over, 0.02) * Math.sign(angle)) / (ea + eb);
        spin(a, axis, l); spin(b, axis, -l);
      }
    }
  }
}

const UP = new Vector3(0, 1, 0), A = new Vector3(), B = new Vector3(), C = new Vector3(), D = new Vector3(), N = new Vector3(), T = new Vector3(), S = new Vector3(), Q = new Quaternion(), R = new Quaternion(), Z = new Quaternion(), E = new Euler();
/** Turns by a small angle, given as a vector. */
function turn(q: Quaternion, by: Vector3): void { Z.set(by.x / 2, by.y / 2, by.z / 2, 0).multiply(q); q.set(q.x + Z.x, q.y + Z.y, q.z + Z.z, q.w + Z.w).normalize(); }
const eased = (b: Body, t: Vector3): Vector3 => t.applyQuaternion(Z.copy(b.q).invert()).multiply(b.ii).applyQuaternion(b.q);
/** How easily a place on it is moved along `n`, how easily it is turned round an axis; and then does it: moved, or given speed. */
function ease(b: Body, r: Vector3, n: Vector3): number { T.crossVectors(r, n); S.copy(T); return b.im + eased(b, S).dot(T); }
function stiff(b: Body, axis: Vector3): number { return eased(b, S.copy(axis)).dot(axis); }
function shove(b: Body, r: Vector3, n: Vector3, l: number): void { S.crossVectors(r, n).multiplyScalar(l); eased(b, S); b.p.addScaledVector(n, l * b.im); turn(b.q, S); }
function spin(b: Body, axis: Vector3, l: number): void { eased(b, S.copy(axis).multiplyScalar(l)); turn(b.q, S); }
function kick(b: Body, r: Vector3, n: Vector3, j: number): void { S.crossVectors(r, n).multiplyScalar(j); eased(b, S); b.v.addScaledVector(n, j * b.im); b.w.add(S); }
