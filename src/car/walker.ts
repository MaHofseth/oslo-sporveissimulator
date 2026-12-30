/** Somebody on foot: the fagleder out of the van, or the driver out of the tram. No graphics here; the ground answers the same questions as for the van. */
import type { Aboard } from './aboard';
import type { Platform } from '../world/stops/layout';
import { KERBS, type CityGround } from './ground';
import type { Contact, Ground } from './physics';
import { ARMS, Climb, EDGE, findEdge, type Town } from './climb';
import { put, within, type Block, type Top, type Tops } from './tops';
import { deep } from '../world/areas/undergrounds/plans';

export const WALK = { speed: 2, run: 5.4, r: 0.28, eye: 1.65 };
/** Whoever jumps out of something fast is thrown along at no more than so many m/s, and slows down by this much of it a second until they are back on their feet. */
const THROWN = 12, STUMBLE = 3;
const KNEE = 0.4, STEP = 0.6, CELL = 10, SHORE = 0.25; // metres: lower things are stepped over, kerbs are climbed, and the fjord begins, but for the stations underground
export interface Steps { /** -1 back, 1 ahead. */ ahead: number; /** -1 left, 1 right. */ side: number; run: boolean; /** The key to jump is held: in the air one takes hold of what there is. */ hold?: boolean }
/** Metres a jump lifts the feet: from a stand, at a run, and in a tram, where one minds one's head. */
export const LEAP = { stand: 0.5, run: 0.58, aboard: 0.28 };
/** m/s². How much of the way one steers towards in the air is taken up in a second, as an exponent. */
const G = 9.81, STEER = 1.2;
/** Seconds: a key pressed so long before the ground still counts, and so does one so long after an edge. */
const EARLY = 0.13, LATE = 0.1;
/** Metres of head room somebody needs. Falls are looked at in steps no longer than DROP, or a bridge could be missed. */
const HEAD = 1.8, DROP = 0.25;
/** m/s: whoever lands harder than this, from some three metres, needs SHAKEN seconds before they run or jump again. */
export const HARD = 7.7;
const SHAKEN = 0.9;
/** m/s: no blow from a bridge over a roof they ride on is taken to be harder. */
const SWEPT = 7;
/** Seconds in the air before one may take hold of an edge, and after letting go; how often one looks for one; and falling faster than this, m/s, nobody holds on. */
const SOON = 0.08, LETS = 0.5, LOOKS = 0.045, FAST = 7;
/** Metres: tops this much higher than the street count, and so far up one steps on them. */
const OVER = 0.12, RISE = 0.35;
/** How quickly the knees spring back, 1/s, and how far they give at the most, metres. */
const SPRING = 14, KNEES = 0.6;

/** A room one can walk into: the height of its floor at a place, or nothing outside it. */
export type Floor = (x: number, z: number) => number | undefined;
interface Slab { x: number; z: number; tx: number; tz: number; nx: number; nz: number; l: number; e: number; w: number; y0: number; y1: number }

/** As for the van, but platforms are there to stand on, and some houses can be entered. */
export class Footing implements Ground {
  private readonly slabs = new Map<string, Slab[]>();

  constructor(private readonly city: Pick<CityGround, 'height' | 'walls'>, platforms: readonly (Pick<Platform, 'runs'> & Partial<Pick<Platform, 'items'>>)[], private readonly floors: readonly Floor[] = []) {
    const add = (s: Slab, ...at: (readonly [number, number])[]): void => { for (const k of new Set(at.map(([x, z]) => cell(x, z)))) { const list = this.slabs.get(k); if (list) list.push(s); else this.slabs.set(k, [s]); } };
    // The floors of waiting houses come first, as they lie on the platforms.
    for (const { items = [] } of platforms) for (const i of items) if (i.floor) {
      const [e, q0, w, q1] = i.floor, { tx, tz, nx, nz, y } = i, at = (r: number, q: number) => [i.x + nx * r + tx * q, i.z + nz * r + tz * q] as const, [x, z] = at(0, q0);
      add({ x, z, tx, tz, nx, nz, l: q1 - q0, e, w, y0: y, y1: y }, at(e, q0), at(e, q1), at(w, q0), at(w, q1));
    }
    for (const { runs } of platforms) for (const run of runs) for (let i = 1; i < run.length; i++) {
      const a = run[i - 1], b = run[i], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
      const s: Slab = { x: a.x, z: a.z, tx: dx / l, tz: dz / l, nx: a.nx, nz: a.nz, l, e: Math.min(a.e, b.e), w: Math.max(a.w, b.w), y0: a.y + a.h, y1: b.y + b.h };
      add(s, ...[a.e, a.w, b.w].flatMap((r) => [a, b].map((p) => [p.x + p.nx * r, p.z + p.nz * r] as const)));
    }
  }

  height(x: number, z: number, y: number): number | undefined {
    for (const f of this.floors) { const h = f(x, z); if (h !== undefined && Math.abs(h - y) < STEP) return h; }
    for (const s of this.slabs.get(cell(x, z)) ?? []) {
      const ox = x - s.x, oz = z - s.z, t = (ox * s.tx + oz * s.tz) / s.l, r = ox * s.nx + oz * s.nz, h = s.y0 + (s.y1 - s.y0) * t;
      if (t >= -0.02 && t <= 1.02 && r >= s.e && r <= s.w && Math.abs(h - y) < STEP) return h;
    }
    return this.city.height(x, z, y);
  }
  touch(x: number, z: number, r: number, low: number, high: number): Contact | undefined { return this.city.walls.touch(x, z, r, low, high, KERBS); }
}
const cell = (x: number, z: number) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;

export class Walker {
  x = 0; y = 0; z = 0;
  /** As for everything else here: atan2(-dx, -dz). */
  yaw = 0; pitch = 0;
  /** Distance walked, for the bobbing of the eyes and the sound of the steps. */
  walked = 0;
  private vx = 0; private vz = 0; private vy = 0;
  /** Seconds in the air, and 0 with a foot on the ground. */
  air = 0;
  /** How far the knees give after a landing, metres. */
  dip = 0; private giving = 0;
  /** Seconds the last wish to jump still counts, and until one is steady again after a hard landing. */
  private asked = 0; private shaken = 0;
  /** This time in the air began with a jump; as fast as one steers there; and the ground last seen below. */
  private leapt = false; private reach = 0; private low?: number;
  /** Where they last stood with room round them. */
  private readonly good = { x: 0, y: 0, z: 0 };
  /** They come down, this hard, m/s. */
  onLand?: (hard: number) => void;
  /** They have taken hold of something, or are up. */
  onGrip?: (up: boolean) => void;
  /** What is drawn round them, to climb on and to stand on. Without it there is only the ground. */
  tops?: Tops;
  /** On the way up over an edge. */
  climbing?: Climb;
  /** What they stand on, if it is not the ground, and where on it. */
  private perch?: { on: Block; x: number; y: number; z: number; yaw: number }; private seat?: Top;
  /** How fast what they jumped from went, and until when they do not take hold again. */
  private readonly wind = { x: 0, z: 0 }; private lets = 0; private looks = 0;
  /** Metres free over somewhere, up to `most`, for whoever is about to jump there and has no `tops`. */
  over?: (x: number, y: number, z: number, most: number) => number;
  /** The tram they can walk into. While they are in it, it and not the city says where there is room. */
  tram?: Aboard;

  constructor(private readonly ground: Ground) {}

  get dx(): number { return -Math.sin(this.yaw); }
  get dz(): number { return -Math.cos(this.yaw); }
  get speed(): number { return Math.hypot(this.vx, this.vz); }
  /** The way their legs take them, in the world; in a tram, over its floor. */
  get pace(): { x: number; z: number } { return { x: this.vx, z: this.vz }; }
  /** How far below the feet the ground is, for whoever is in the air. */
  get height(): number { return this.air && this.low !== undefined ? this.y - this.low : 0; }
  /** How fast they rise, m/s, or fall. */
  get rising(): number { return this.vy; }
  /** How high it is under a foot there, near themselves. */
  under(x: number, z: number): number | undefined {
    const { tram, tops } = this; if (tram?.inside) return tram.under(x - this.x, z - this.z);
    const h = this.ground.height(x, z, this.y); if (!tops || !(this.perch || this.air)) return h;
    if (this.air) tops.near(this); const t = tops.top(x, z, this.y + RISE)?.y; return t !== undefined && (h === undefined || t > h) ? t : h;
  }
  /** On top of something. */
  get perched(): boolean { return !!this.perch; }

  place(x: number, y: number, z: number, yaw: number): void {
    Object.assign(this, { x, y, z, yaw, pitch: 0, vx: 0, vz: 0, vy: 0, air: 0, dip: 0, giving: 0, asked: 0, shaken: 0, low: undefined, perch: undefined, seat: undefined, climbing: undefined, lets: 0 }); this.tops?.clear();
    this.y = this.ground.height(x, z, y) ?? y; Object.assign(this.good, { x, y: this.y, z });
  }
  /** Out of something that moves at (vx, vz): they stumble on the way it went. */
  thrown(vx: number, vz: number): void { const k = Math.min(1, THROWN / Math.max(1e-3, Math.hypot(vx, vz))); this.vx = vx * k; this.vz = vz * k; }
  /** Room to stand here, for somebody coming from height y? */
  free(x: number, z: number, y: number): boolean {
    const h = this.ground.height(x, z, y);
    return h !== undefined && (h > SHORE || deep(x, z)) && !this.ground.touch(x, z, WALK.r, h + KNEE, h + 1.8);
  }

  private readonly room = (x: number, z: number, y: number) => this.free(x, z, y);
  private readonly below = (x: number, z: number, y: number) => this.ground.height(x, z, y);

  /** The wish to jump, by a key that is pressed: holding it down does not repeat it. */
  jump(): void { this.asked = EARLY; }
  private leap(): void {
    const aboard = !!this.tram?.inside, wish = aboard ? LEAP.aboard : LEAP.stand + (LEAP.run - LEAP.stand) * Math.min(1, this.speed / WALK.run), up = aboard ? wish : Math.max(0.02, Math.min(wish, this.clear(wish)));
    this.asked = 0; this.off(Math.sqrt(2 * G * up)); this.leapt = true;
  }
  /** Metres free over their head, up to `most`. */
  private clear(most: number): number {
    const { x, y, z, tops } = this; if (!tops) return this.over?.(x, y + HEAD, z, most) ?? most;
    tops.near(this); const low = y + HEAD - 0.1, hit = tops.meets({ x, y: low, z }, { x, y: low + most + 0.1, z }); return hit ? hit.t * (most + 0.1) - 0.1 : most;
  }
  /** No longer on the ground, on the way up or down at so many m/s. */
  private off(vy: number, from = this.perch?.on): void {
    const { wind } = this, v = from?.speed(this); this.vy = vy + (v?.y ?? 0); this.air = 1e-6; this.leapt = false; this.reach = Math.max(WALK.speed, this.speed); this.perch = undefined;
    wind.x = v?.x ?? 0; wind.z = v?.z ?? 0; this.vx += wind.x; this.vz += wind.z;
  }
  /** What is under their feet: in a tram its floor. */
  private floor(): number | undefined {
    this.seat = undefined; if (this.tram?.inside) return this.tram.height(this.below);
    const h = this.ground.height(this.x, this.z, this.y), { tops } = this; if (!tops || !(this.air || this.perch)) return h;
    tops.near(this); const t = tops.top(this.x, this.z, this.y + (this.air ? 0.05 : RISE)); if (!t || (h !== undefined && t.y < h + OVER)) return h;
    this.seat = t; return t.y;
  }
  /** Goes along with what they stand on. */
  private carry(): void {
    const { perch: p, tops } = this; if (!p || !tops) return; const on = tops.again(p.on); if (!on) { this.perch = undefined; return; } p.on = on; if (!on.lie) return;
    put(on.lie, p.x, p.y, p.z, SPOT); if (this.swept(SPOT)) { const { x, z } = on.speed(this); if (!this.held) this.onLand?.(Math.min(SWEPT, Math.hypot(x, z))); this.held = true; this.stay(on); return; } this.held = false; // it slides on under them
    this.x = SPOT.x; this.y = SPOT.y; this.z = SPOT.z; this.yaw += Math.atan2(Math.sin(on.lie.yaw - p.yaw), Math.cos(on.lie.yaw - p.yaw)); p.yaw = on.lie.yaw;
  }
  /** Something of the town is in the way of whoever rides along on a roof: a bridge, or the mouth of a tunnel. */
  private swept(to: { x: number; y: number; z: number }): boolean {
    const { x, y, z } = this, dx = to.x - x, dz = to.z - z, l = Math.hypot(dx, dz); if (l < 1e-4) return false; const k = (l + SIDE) / l;
    return [KNEE + 0.05, 1.1, 1.55].some((up) => this.tops!.meets({ x, y: y + up, z }, { x: x + dx * k, y: to.y + up, z: z + dz * k }, true, true));
  }
  private held = false;
  /** What they stand on or hang from counts its parts anew, as a tram does whose ends are changed: they are where they were, and it is looked for again. */
  afresh(): void { if (this.climbing) this.release(); if (this.perch) this.off(0); this.tops?.clear(); }
  private stay(on: Block | undefined): void { if (!on) { this.perch = undefined; return; } within(on.lie ?? HERE, this.x, this.y, this.z, SPOT); this.perch = { on, x: SPOT.x, y: SPOT.y, z: SPOT.z, yaw: on.lie?.yaw ?? 0 }; }

  private readonly town: Town = {
    free: (x, z, y) => !this.ground.touch(x, z, WALK.r, y + KNEE, y + HEAD),
    ground: (x, z, y) => { const h = this.ground.height(x, z, y); return h !== undefined && (h > SHORE || deep(x, z)) ? h : undefined; },
  };
  /** Takes hold of an edge right ahead, if there is one. */
  private grip(low: number, high: number, most = high): boolean {
    const { tops, dx, dz } = this; if (!tops || this.tram?.inside || this.lets) return false; tops.near(this);
    const e = findEdge(tops, this, dx, dz, low, high, this.town, most); if (!e) return false;
    const up = e.y - this.y, rises = this.air ? Math.max(0, this.vy) ** 2 / (2 * G) : LEAP.run; if ((this.air ? this.vy > 0 : this.speed > 3) && up < rises + (e.over ? KNEE - 0.05 : -0.02)) return false; // the jump itself gets there
    const v = e.on.speed(e); this.climbing = new Climb(e, this, { x: this.vx - v.x, y: this.vy - v.y, z: this.vz - v.z }); this.vx = this.vy = this.vz = this.air = this.asked = 0; this.perch = undefined; this.onGrip?.(false); return true;
  }
  /** On the way up: where the edge goes, they go. */
  private haul(dt: number, c: Readonly<Steps>): void {
    const k = this.climbing!, tops = this.tops!; tops.near(this); if (!k.follow(tops)) return this.release();
    const { now } = k; if (k.hang && k.t <= k.hang[1] && (c.ahead < 0 || this.dx * now.dx + this.dz * now.dz < -0.2)) return this.release();
    const facing = Math.atan2(-now.dx, -now.dz); k.step(dt, c.ahead > 0 || !!c.hold); const { eye } = k.pose(); this.x = eye.x; this.y = eye.y - WALK.eye; this.z = eye.z;
    if (this.turned !== undefined) this.yaw += Math.atan2(Math.sin(facing - this.turned), Math.cos(facing - this.turned)); this.turned = facing;
    if (k.hang && k.t < k.hang[0]) this.yaw += Math.atan2(Math.sin(facing - this.yaw), Math.cos(facing - this.yaw)) * (1 - Math.exp(-dt * 12)); // square to it while the hands go up, so that one sees both
    if (!k.done) return;
    this.climbing = this.turned = undefined; const on = k.goesOn; this.asked = 0;
    if (on) { this.vx = now.dx * on; this.vz = now.dz * on; this.off(0, k.block); this.lets = LETS; } else this.stay(k.block);
    this.onGrip?.(true);
  }
  private turned?: number;
  /** Lets go of it again. */
  private release(): void { const k = this.climbing!; this.climbing = this.turned = undefined; this.lets = LETS; this.vx = -k.now.dx * 0.4; this.vz = -k.now.dz * 0.4; this.off(0, k.block); }

  step(dt: number, c: Readonly<Steps>): void {
    // Solved exactly, so that the pictures a second make no difference.
    const f = Math.exp(-SPRING * dt), by = this.giving + SPRING * this.dip; this.dip = Math.min(KNEES, (this.dip + by * dt) * f); this.giving = (this.giving - SPRING * by * dt) * f;
    this.lets = Math.max(0, this.lets - dt); if (this.tops) { this.tops.step(dt); if (this.air || this.perch || this.climbing) this.carry(); }
    if (this.climbing) return this.haul(dt, c);
    if (this.asked && !this.shaken && (!this.air || (!this.leapt && this.air < LATE))) { if (c.ahead > 0 && this.grip(EDGE.low, EDGE.high, EDGE.train)) return this.haul(dt, c); this.leap(); }
    this.asked = Math.max(0, this.asked - dt); this.shaken = Math.max(0, this.shaken - dt);
    if (this.tram?.inside) this.tram.squeeze(this, dt, this.room);
    if (this.air) return this.fly(dt, c);
    const { dx, dz } = this, l = Math.max(1, Math.hypot(c.ahead, c.side)), v = (this.shaken ? WALK.speed * 0.4 : c.run ? WALK.run : WALK.speed) / l;
    const wx = (dx * c.ahead - dz * c.side) * v, wz = (dz * c.ahead + dx * c.side) * v, k = Math.min(1, dt * (this.speed > WALK.run * 1.05 ? STUMBLE : 12));
    this.vx += (wx - this.vx) * k; this.vz += (wz - this.vz) * k;
    if (!c.ahead && !c.side && this.speed < 0.05) this.vx = this.vz = 0;
    const n = Math.max(1, Math.ceil((this.speed * dt) / 0.1)); // short steps, or a thin wall could be jumped over
    for (let i = 0; i < n; i++) this.move((this.vx * dt) / n, (this.vz * dt) / n);
    const h = this.floor(); if (this.seat || this.perch) this.stay(this.seat?.on);
    if (h === undefined) return;
    if (h < this.y - STEP && !this.tram?.inside) { this.off(0); this.low = h; } // over an edge
    else { this.y += (h - this.y) * Math.min(1, dt * 14); if (this.perch) this.stay(this.perch.on); }
  }

  /** In the air: a throw, with a little steering. */
  private fly(dt: number, c: Readonly<Steps>): void {
    const n = Math.max(1, Math.ceil((this.speed * dt) / 0.1), Math.ceil(((Math.abs(this.vy) + G * dt) * dt) / DROP)), t = dt / n, { dx, dz } = this, l = Math.hypot(c.ahead, c.side), v = l ? this.reach / l : 0;
    const wx = (dx * c.ahead - dz * c.side) * v + this.wind.x, wz = (dz * c.ahead + dx * c.side) * v + this.wind.z, f = Math.exp(-STEER * t), g = (1 - f) / STEER;
    if (this.tops && this.air > SOON && c.ahead >= 0 && (c.hold || (c.ahead > 0 && this.leapt)) && this.vy > -FAST && (this.looks -= dt) <= 0) { this.looks = LOOKS; if (this.grip(RISE, ARMS)) return this.haul(dt, c); }
    for (let i = 0; i < n; i++) {
      if (l) { this.move(wx * t + (this.vx - wx) * g, wz * t + (this.vz - wz) * g); this.vx = wx + (this.vx - wx) * f; this.vz = wz + (this.vz - wz) * f; } else this.move(this.vx * t, this.vz * t);
      const h = this.low = this.floor() ?? this.low; if (h === undefined) { this.vy = 0; return; } // nothing has been loaded here
      this.y += this.vy * t - (G * t * t) / 2; this.vy -= G * t; this.air += t;
      if (this.y > h) continue;
      if (this.vy > 0) { this.y = h; continue; } // up a slope
      return this.land(h);
    }
  }
  private land(h: number): void {
    const on = this.seat?.on, v = on?.speed(this), hard = -this.vy + (v?.y ?? 0); this.vy = this.air = 0; if (v) { this.vx -= v.x; this.vz -= v.z; } if (h - this.y < 0.05 || hard > 4) this.y = h; // else up onto a kerb, as when walking
    if (hard > HARD) this.shaken = SHAKEN;
    if (hard > 1) this.giving += hard * 0.85 * (1 + (hard / 9) ** 2);
    if (!this.tram?.inside && this.stuck(this.x, this.z)) { const { x, y, z } = this.good; this.x = x; this.z = z; this.y = y; this.vx = this.vz = 0; } // down between two walls, with room for nobody
    this.stay(on); this.onLand?.(hard);
  }
  /** In a wall that one does not get out of by stepping aside. */
  private stuck(x: number, z: number): boolean {
    let hit: Contact | undefined;
    for (let i = 0; i < 8 && (hit = this.ground.touch(x, z, WALK.r, this.y + KNEE, this.y + HEAD)); i++) { x += hit.nx * (hit.depth + 1e-3); z += hit.nz * (hit.depth + 1e-3); }
    return !!hit;
  }

  /** Against the side of something that is drawn, on the way from there: up on things, and in the air, that counts too. */
  private bumps(x: number, z: number): boolean {
    const dx = this.x - x, dz = this.z - z, l = Math.hypot(dx, dz); if (l < 1e-6) return false; const k = (l + SIDE) / l;
    return [KNEE + 0.05, 1.1].some((up) => !this.tops!.clearWay({ x, y: this.y + up, z }, { x: x + dx * k, y: this.y + up, z: z + dz * k }));
  }
  /** Keeps clear of something long, like the van: `half` metres each way from its middle, with `room` around that. True when in its way. */
  avoid(o: { x: number; z: number; dx: number; dz: number }, half: number, room: number): boolean {
    const ox = this.x - o.x, oz = this.z - o.z, t = Math.max(-half, Math.min(half, ox * o.dx + oz * o.dz)), px = ox - o.dx * t, pz = oz - o.dz * t, d = Math.hypot(px, pz);
    if (d >= room) return false;
    if (d < 1e-3) this.shove(-o.dz * room, o.dx * room); else this.shove((px / d) * (room - d), (pz / d) * (room - d));
    return true;
  }
  /** Pushes out of something that does not give way. */
  shove(x: number, z: number): void { this.move(x, z); }

  private move(mx: number, mz: number): void {
    if (!mx && !mz && !this.air) return;
    if (this.tram?.inside) { const far = this.tram.walk(this, mx, mz, this.room); if (!this.air) this.walked += far; return; }
    const { x, z } = this;
    this.x += mx; this.z += mz;
    let hit: Contact | undefined;
    for (let i = 0; i < 5 && (hit = this.ground.touch(this.x, this.z, WALK.r, this.y + KNEE, this.y + 1.8)); i++) { this.x += hit.nx * (hit.depth + 1e-3); this.z += hit.nz * (hit.depth + 1e-3); }
    const up = this.air || this.perch;
    if (up && this.tops && !hit && this.bumps(x, z)) { const nx = this.x, nz = this.z; this.z = z; if (this.bumps(x, z)) { this.x = x; this.z = nz; if (this.bumps(x, z)) hit = NONE; else this.x = x; } else this.x = nx; } // along it, if not on
    const h = up ? this.floor() : this.ground.height(this.x, this.z, this.y);
    // Wedged in a corner, thrown to the far side of a wall, at the shore, or where the city has not been loaded.
    if (hit || h === undefined || (h < SHORE && !deep(this.x, this.z)) || Math.hypot(this.x - x, this.z - z) > Math.hypot(mx, mz) + WALK.r) { this.x = x; this.z = z; return; }
    if (!this.air) { this.walked += Math.hypot(this.x - x, this.z - z); if (h >= this.y - STEP && !this.perch?.on.holder) { this.good.x = this.x; this.good.y = h; this.good.z = this.z; } }
    this.tram?.step(this, mx, mz);
  }
}
const SPOT = { x: 0, y: 0, z: 0 }, HERE = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, NONE: Contact = { nx: 0, nz: 0, depth: 0 };
/** From the middle of somebody to what they bump into, metres. */
const SIDE = 0.15;
