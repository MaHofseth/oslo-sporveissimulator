/**
 * People whom a vehicle or a bang sends flying. As in a cartoon: they turn over in the air with arms and legs swinging, bounce, slide,
 * lie there for a moment, get up, dust themselves off, and run away or shake a fist. Nobody is hurt. Children are never thrown: they
 * jump aside. No graphics here but the matrix of each: fallen.ts draws them.
 */
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { Walls } from '../car/walls';
import type { Person } from './fallen';
import { sideOf } from './traffic/tumble';

/** What they fall on and against. Heights are asked for from a height `y`, as there may be a bridge above. */
export interface Town {
  ground(x: number, z: number, y: number): number | undefined;
  walls: Pick<Walls, 'meet' | 'touch'>;
  /** The first thing that is drawn below a place, for roofs. It takes long, so it is asked seldom. */ below?(x: number, y: number, z: number, most: number): number | undefined;
  /** The top of a car below a place. */ car?(x: number, y: number, z: number): number | undefined;
}
/** Something that drives, by the middle line of its body, front first, with half its width and its height. */
export interface Hull { readonly body: readonly Readonly<{ x: number; y: number; z: number }>[]; readonly dx: number; readonly dz: number; readonly v: number; readonly half: number; readonly high: number }

export const MOST = { all: 28, flying: 14 } as const;
const G = 9.81, STEP = 1 / 60, FAST = 26, HIGH = 8.5; // the most they are thrown, m/s, so that they stay in the neighbourhood
const THICK = 0.12, HALF = 0.86; // of somebody lying, and from the middle to head and feet
const BOUNCE = 0.34, KEEPS = 0.68, GRIP = 6;
const RISE = 0.9, DUST = 1.5, FIST = 3.2, RUN = 7, STAYS = 14; // seconds
export const SLOWEST = 0.8; // m/s: whoever is touched by something slower only stands there

export type Doing = 'air' | 'slide' | 'lie' | 'rise' | 'dust' | 'fist' | 'run' | 'stand';
export interface Flying extends Person {
  doing: Doing; /** Seconds of that, in all, and since the last blow. */ t: number; age: number; since: number;
  /** Where the middle of the body is, and how it moves and turns. */ p: Vector3; v: Vector3; q: Quaternion; w: Vector3;
  child: boolean; angry: boolean; rests: number; phase: number; /** Where the blow came from. */ from: { x: number; z: number };
  /** On top of a house, and where that was looked at. */ roof?: number; asked?: { x: number; z: number }; floor: number;
}

/** How somebody is thrown by a blow: `vx, vz` is how fast what hits them goes, `nx, nz` the way out of it, `random` from 0 to 1. */
export function throwBy(s: { nx: number; nz: number; vx: number; vz: number }, random: () => number, to = new Vector3()): Vector3 {
  const speed = Math.hypot(s.vx, s.vz) || 1e-6, fx = s.vx / speed, fz = s.vz / speed, into = s.nx * fx + s.nz * fz, side = s.nx * -fz + s.nz * fx || (random() < 0.5 ? 1e-3 : -1e-3);
  // The front takes them along, a little faster than it goes itself, and off to one side; the side of it only pushes them away.
  const on = into > 0.35 ? speed * 1.05 + 0.6 : speed * 0.35, out = Math.sign(side) * (into > 0.35 ? 0.5 + speed * (0.06 + 0.16 * random()) : 1.2 + speed * 0.28), k = Math.min(1, FAST / Math.hypot(on, out));
  return to.set((fx * on - fz * out) * k, Math.min(HIGH, 0.5 + speed * (0.2 + 0.05 * random())), (fz * on + fx * out) * k);
}

export class Flung {
  readonly list: Flying[] = [];
  /** Somebody meets something, this hard, m/s. The first time is the blow itself. */
  onThud: (at: Vector3, hard: number, first: boolean) => void = () => {};
  constructor(private readonly random: () => number = Math.random) {}
  get moving(): number { let n = 0; for (const f of this.list) if (f.doing === 'air' || f.doing === 'slide') n++; return n; }

  /** Off they go, with this speed. With too many in the air already they only fall over. */
  add(who: Person, v: Vector3, from: { x: number; z: number }, child = false): Flying {
    const { list, random } = this;
    if (list.length >= MOST.all) { const old = list.findIndex((f) => f.doing !== 'air' && f.doing !== 'slide'); list.splice(Math.max(0, old), 1); }
    if (!child && this.moving >= MOST.flying) v = v.clone().multiplyScalar(Math.min(1, 2.5 / (v.length() || 1)));
    const f: Flying = {
      ...who, doing: 'air', t: 0, age: 0, since: 0, p: new Vector3(who.x, who.y + HALF * who.tall + 0.02, who.z), v: v.clone(), q: new Quaternion().setFromAxisAngle(UP, who.yaw), w: new Vector3(),
      child, angry: random() < 0.45, rests: 1.2 + random() * 1.6, phase: random() * 6, from: { x: from.x, z: from.z }, floor: who.y,
    };
    if (!child) this.spin(f, v); list.push(f); if (!child) this.onThud(f.p, v.length(), true); return f;
  }
  /** Over they go, head first the way they fly, and a bit round themselves. */
  private spin(f: Flying, v: Vector3): void {
    const { random } = this, flat = Math.hypot(v.x, v.z), turn = Math.min(11, 1.6 + flat * 0.45) * (0.75 + random() * 0.5) * (flat > 4 && random() < 0.35 ? -1 : 1);
    f.w.set((v.z / (flat || 1)) * turn, (random() - 0.5) * Math.min(6, flat * 0.6), (-v.x / (flat || 1)) * turn);
  }
  clear(): void { this.list.length = 0; }

  /** Every frame. `hulls` are all vehicles close by, also those that stand. */
  step(dt: number, town: Town, hulls: readonly Hull[], sees: (x: number, y: number, z: number) => boolean): void {
    const { list } = this;
    for (let i = list.length; i-- > 0;) {
      const f = list[i]; f.age += dt; f.since += dt; f.t += dt;
      if (f.age > STAYS && f.doing !== 'air' && f.doing !== 'slide' && !sees(f.p.x, f.p.y, f.p.z)) { list.splice(i, 1); continue; }
      for (const h of hulls) this.meets(f, h, town);
      if (f.doing === 'air' || f.doing === 'slide') for (let left = Math.min(dt, 0.1); left > 1e-6 && (f.doing === 'air' || f.doing === 'slide'); left -= STEP) this.move(f, Math.min(left, STEP), town, hulls);
      else this.recover(f, dt, town, hulls);
      f.x = f.p.x; f.y = f.p.y; f.z = f.p.z;
    }
  }

  /** Never through a vehicle: it throws them again, or they come off its side. */
  private meets(f: Flying, h: Hull, town: Town): void {
    const { p, v } = f, b = h.body[0]; if (Math.abs(b.x - p.x) > 130 || Math.abs(b.z - p.z) > 130) return;
    const s = sideOf(h, p.x, p.y, p.z); if (!s) return;
    const wide = h.half + THICK + 0.1, deep = wide - s.gap, top = level(h, p.x, p.z) + h.high; if (deep <= 0 || p.y > top - 0.35) return;
    const into = (s.vx - v.x) * s.nx + (s.vz - v.z) * s.nz;
    if (Math.abs(h.v) > SLOWEST && into > 1 && f.since > 0.45 && !f.child) {
      throwBy(s, this.random, v); this.spin(f, v); Object.assign(f, { doing: 'air', t: 0, age: Math.min(f.age, 1), since: 0, from: { x: s.x, z: s.z } }); this.onThud(p, Math.abs(h.v), true); return;
    }
    // Out at its side, as far as there is room there.
    let nx = s.nx, nz = s.nz; const ax = p.x, az = p.z; p.x += nx * deep; p.z += nz * deep; this.off(f, town);
    if (walled(town, ax, az, p.x, p.z, p.y)) { p.x = ax; p.z = az; }
    if (into > 0) { v.x += nx * into * 1.2; v.z += nz * into * 1.2; }
    if (f.doing !== 'air' && f.doing !== 'slide' && into > 0.5) this.wake(f);
  }
  private wake(f: Flying): void { f.doing = 'slide'; f.t = 0; }

  /** What they would come to lie on. */
  private under(f: Flying, town: Town, hulls: readonly Hull[]): number | undefined {
    const { p } = f, g = town.ground(p.x, p.z, p.y - THICK); let y = g; if (y === undefined) return undefined;
    if (f.roof !== undefined && f.roof > y) y = f.roof;
    const c = town.car?.(p.x, p.y + 0.3, p.z); if (c !== undefined && c > y && c < p.y + 0.3) y = c;
    for (const h of hulls) { const s = Math.abs(h.body[0].x - p.x) < 130 && Math.abs(h.body[0].z - p.z) < 130 ? sideOf(h, p.x, Math.min(p.y, h.body[0].y + 1), p.z) : undefined; if (s && s.gap < h.half) { const top = level(h, p.x, p.z) + h.high; if (p.y > top - 0.35 && top > y) y = top; } }
    return y;
  }
  /** Head, middle and feet out of any wall. */
  private off(f: Flying, { walls }: Town): boolean { let any = false; for (let n = 0; n < 4 && this.push(f, walls); n++) any = true; return any; }
  private push(f: Flying, walls: Town['walls']): boolean {
    const { p, q } = f; let any = false; A.copy(UP).applyQuaternion(q).multiplyScalar(HALF * f.tall * 0.85);
    for (const k of [0, 1, -1]) { const x = p.x + A.x * k, y = p.y + A.y * k, z = p.z + A.z * k, r = k ? 0.14 : 0.24, hit = walls.touch(x, z, r, y - 0.08, y + 0.08), [through] = k ? walls.meet(p.x, p.z, x, z, y) : [];
      // An arm's length through it already: back by as much. Otherwise only off it.
      if (through) { const far = (1 - through.t) * -(A.x * k * through.nx + A.z * k * through.nz) + r; p.x += through.nx * far; p.z += through.nz * far; any = true; }
      else if (hit && hit.depth > 1e-4) { p.x += hit.nx * hit.depth; p.z += hit.nz * hit.depth; any = true; } }
    return any;
  }

  private move(f: Flying, dt: number, town: Town, hulls: readonly Hull[]): void {
    const { p, v, w, q } = f, ax = p.x, az = p.z, air = f.doing === 'air';
    v.y -= G * dt; p.addScaledVector(v, dt);
    // Along the whole way, so that nothing is thin enough to be missed.
    const [wall] = town.walls.meet(ax, az, p.x, p.z, p.y);
    if (wall) {
      const d = v.x * wall.nx + v.z * wall.nz; p.x = ax + (p.x - ax) * wall.t + wall.nx * 0.26; p.z = az + (p.z - az) * wall.t + wall.nz * 0.26;
      if (d < 0) { v.x -= wall.nx * d * 1.35; v.z -= wall.nz * d * 1.35; if (d < -2) { this.onThud(p, -d, false); w.multiplyScalar(-0.6); } }
    }
    // Over the top of a wall there may be a roof.
    const low = f.floor + 1.2, far = f.asked ? Math.hypot(p.x - f.asked.x, p.z - f.asked.z) : 0;
    if (town.below && p.y > low && (f.roof !== undefined ? far > 1 : town.walls.meet(ax, az, p.x, p.z, low).length)) {
      const y = town.below(p.x, p.y, p.z, p.y - f.floor + 1); f.roof = y !== undefined && y > f.floor + 0.5 ? y : undefined; f.asked = { x: p.x, z: p.z };
    }
    if (this.off(f, town) && walled(town, ax, az, p.x, p.z, p.y)) { p.x = ax; p.z = az; }
    const turn = w.length(); if (turn > 1e-4) q.premultiply(R.setFromAxisAngle(A.copy(w).divideScalar(turn), turn * dt)).normalize();
    let y = this.under(f, town, hulls);
    if (y === undefined || y < SHORE) { p.x = ax; p.z = az; v.x *= -0.3; v.z *= -0.3; y = this.under(f, town, hulls); if (y === undefined) { y = f.floor; } } // not into the fjord, nor out of the world
    if (f.roof === undefined) f.floor = y;
    const reach = this.tall(f); if (p.y - reach > y + (air ? 0 : 0.12) || (air && v.y > 0.2)) { p.y = Math.max(p.y, y + reach); f.doing = 'air'; return; }
    const hard = -v.y; p.y = y + reach;
    if (f.child) { v.set(0, 0, 0); f.doing = 'stand'; f.t = 0; return; }
    if (hard > 1.7) {
      v.y = hard * BOUNCE; v.x *= KEEPS; v.z *= KEEPS; w.multiplyScalar(0.55); w.x += (this.random() - 0.5) * 3 + v.z * 0.25; w.z += (this.random() - 0.5) * 3 - v.x * 0.25; w.y += (this.random() - 0.5) * 2;
      f.doing = 'air'; this.onThud(p, hard, false); return;
    }
    // Flat on the ground, sliding to a stop.
    if (air) { f.doing = 'slide'; f.t = 0; } v.y = 0; const flat = Math.hypot(v.x, v.z), k = Math.max(0, 1 - (GRIP * dt) / Math.max(1e-4, flat)); v.x *= k; v.z *= k; w.multiplyScalar(Math.exp(-dt * 9));
    A.copy(UP).applyQuaternion(q); const lean = Math.asin(Math.max(-1, Math.min(1, A.y)));
    if (Math.abs(lean) > 0.02) {
      B.set(A.x, 0, A.z); if (B.lengthSq() < 1e-4) B.set(v.x || Math.sin(f.yaw), 0, v.z || Math.cos(f.yaw)); B.normalize(); C.crossVectors(A, B).normalize();
      q.premultiply(R.setFromAxisAngle(C, Math.min(Math.abs(lean), dt * (2 + f.t * 9)))).normalize(); p.y = y + this.tall(f); this.off(f, town);
    } else if (k === 0) { f.doing = 'lie'; f.t = 0; v.set(0, 0, 0); w.set(0, 0, 0); }
  }
  /** From the middle down to whatever of them is lowest. */
  private tall(f: Flying): number { return Math.abs(A.copy(UP).applyQuaternion(f.q).y) * (HALF * f.tall - THICK * 0.5) + THICK; }

  /** On the ground, and up again. */
  private recover(f: Flying, dt: number, town: Town, hulls: readonly Hull[]): void {
    const { p, q } = f, y = this.under(f, town, hulls); if (y === undefined) return;
    if (p.y - this.tall(f) > y + 0.6) { f.doing = 'air'; f.t = 0; return; } // what they lay on has driven off
    const next = (doing: Doing) => { f.doing = doing; f.t = 0; };
    if (f.doing === 'lie') { p.y = y + this.tall(f); if (f.t > f.rests) { A.copy(UP).applyQuaternion(q); f.yaw = f.angry ? Math.atan2(-(f.from.x - p.x), -(f.from.z - p.z)) : Math.atan2(A.x, A.z); next('rise'); } return; }
    if (f.doing === 'rise') { q.slerp(R.setFromAxisAngle(UP, f.yaw), Math.min(1, dt / Math.max(dt, RISE - f.t))); p.y = y + this.tall(f); this.off(f, town); if (f.t >= RISE) { q.setFromAxisAngle(UP, f.yaw); next('dust'); } }
    else if (f.doing === 'dust') { if (f.t > DUST) next(f.angry || f.roof !== undefined ? 'fist' : 'run'); }
    else if (f.doing === 'fist') { if (f.t > FIST) next(f.roof !== undefined ? 'stand' : 'run'); }
    else if (f.doing === 'run') {
      const speed = Math.min(3.4, f.t * 4) * Math.min(1, Math.max(0, (RUN - f.t) * 1.5)); if (f.t > RUN) return next('stand');
      if (f.t <= dt * 1.5) f.yaw = Math.atan2(-(p.x - f.from.x), -(p.z - f.from.z));
      const dx = -Math.sin(f.yaw), dz = -Math.cos(f.yaw), nx = p.x + dx * speed * dt, nz = p.z + dz * speed * dt, h = town.ground(nx, nz, y);
      if (h === undefined || h < SHORE || Math.abs(h - y) > 0.45 || walled(town, p.x, p.z, p.x + dx * 0.7, p.z + dz * 0.7, y + 0.9) || hulls.some((o) => { const s = sideOf(o, nx + dx * 0.5, y + 1, nz + dz * 0.5); return !!s && s.gap < o.half + 0.4; })) f.yaw += (f.phase > 3 ? 1 : -1) * dt * 7;
      else { p.x = nx; p.z = nz; this.off(f, town); }
      q.setFromAxisAngle(UP, f.yaw); f.phase += speed * dt * 2.9; f.floor = town.ground(p.x, p.z, y) ?? y; p.y = f.floor + this.tall(f); return;
    }
    p.y = y + this.tall(f);
  }

  /** What `iLook.y` in stops/people.ts is for them: how they hold arms and legs. */
  pose(f: Flying): number {
    switch (f.doing) {
      case 'air': return f.child ? 1 : -2 - ((f.phase + f.age * 12) % (Math.PI * 20));
      case 'slide': return -2 - ((f.phase + f.age * 5) % (Math.PI * 20));
      case 'rise': return -Math.max(0.02, 0.75 * (1 - f.t / RISE));
      case 'dust': return -Math.max(0.02, 0.34 + 0.16 * Math.sin(f.t * 14)) * Math.min(1, (DUST - f.t) * 4 + 0.05);
      case 'fist': return -200;
      case 'run': return f.phase + 0.001;
      case 'stand': return f.child && f.t < 4 ? -0.8 : 0.0001;
      default: return 0.0001;
    }
  }
  /** Where to draw them: from the feet up. */
  matrix(f: Flying, to: Matrix4): Matrix4 { const s = f.tall, w = 0.5 * s + 0.5; A.set(0, -HALF * s, 0).applyQuaternion(f.q).add(f.p); if (f.doing !== 'air' && f.doing !== 'slide' && f.doing !== 'lie') A.y -= THICK * 0.5 * Math.abs(B.copy(UP).applyQuaternion(f.q).y); return to.compose(A, f.q, B.set(w, s, w)); }
}
/** How high the rails or the road are under a vehicle, at the part of it nearest to a place. */
function level({ body }: Hull, x: number, z: number): number { let y = body[0].y, best = Infinity; for (const b of body) { const d = (b.x - x) ** 2 + (b.z - z) ** 2; if (d < best) { best = d; y = b.y; } } return y; }
const walled = ({ walls }: Town, ax: number, az: number, bx: number, bz: number, y: number): boolean => walls.meet(ax, az, bx, bz, y).length > 0;
const SHORE = 0.3; // metres over the sea
const UP = new Vector3(0, 1, 0), A = new Vector3(), B = new Vector3(), C = new Vector3(), R = new Quaternion();
