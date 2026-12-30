/**
 * The way back onto the rails: a tram or train that is near them drives there by itself. It looks for a way round to a place a little
 * further along the track, in bends it can take and clear of walls, and backs off first if there is none. Then its nose follows
 * that way and its cars follow the nose, until the last of them is on the rails. Where there is no way through, it hops over.
 * Too far away it gives nothing, and the tram has to be put back in one go. No graphics here.
 */
import type { Pose } from '../sim/types';
import type { Plan } from '../vehicle/plan';
import { LOOSE } from './loose';
import type { Ground } from './physics';
import { airtime, arc } from './ride';
import { isTrain, TRAIN } from './train';

export const HOMING = {
  /** How far from the rails it still drives or hops there, metres, and the most they may lie above or below. */
  near: 45, level: 5,
  /** The speed it drives at if it came slower; above `rolls` it keeps rolling once it is there, or else it stops. */
  cruise: 9, rolls: 3,
  /** How long it waits for a tram that is in its way, seconds, and how near it comes to that one, metres. */
  patience: 20, gap: 5,
  accel: 5, brake: 14, /** To a gentle stop, and before bends. */ ease: 4, /** Sideways in a bend, m/s2. */ side: 10,
};
/** Metres between two points of the way; how far ahead along the track it looks for a place to join it, and in what steps; and how far it may back off first. */
const EVERY = 0.5, REACH = 160, APART = 4, BACK = [0, 8, 16, 28];
/** How many ways it tries out, the quickest first, for each of those. */
const TRIES = 60;
/** Half the width that a wall is felt at, how deep one may lean on it, and where the fjord begins. */
const HALF = 1.25, LEAN = 0.3, SHORE = 0.25;
/** Off the rails by less than this is on them, metres, and the seconds it takes to come quite right. */
const ON = 0.1, SETTLE = 0.35;
const turned = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a)), round = (a: number): number => { const t = a % (2 * Math.PI), r = t < 0 ? t + 2 * Math.PI : t; return r > 2 * Math.PI - 1e-6 ? 0 : r; };

interface Point { x: number; y: number; z: number }
/** A place and the way it faces: `a` is 0 towards x and grows towards z. */
interface Facing { x: number; z: number; a: number }
/** A piece of the way: how it bends, 1/m, positive as `a` grows, and how long it is. */
export type Bend = readonly [bend: number, length: number];
const far = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** The nose of a tram, and which way that points. */
const heading = ([a, b]: readonly Point[]): Facing => ({ x: a.x, z: a.z, a: Math.atan2(a.z - b.z, a.x - b.x) });
const facing = (p: Pose): Facing => ({ x: p.x, z: p.z, a: Math.atan2(p.dz, p.dx) });

/** The ways from one place to another with a bend of radius `r`, a straight piece and a second bend. */
export function ways(from: Facing, to: Facing, r: number): Bend[][] {
  const out: Bend[][] = [];
  for (const p of [1, -1]) for (const q of [1, -1]) {
    const dx = to.x - q * r * Math.sin(to.a) - from.x + p * r * Math.sin(from.a), dz = to.z + q * r * Math.cos(to.a) - from.z - p * r * Math.cos(from.a), d = Math.hypot(dx, dz);
    if (p !== q && d < 2 * r) continue;
    const a = Math.atan2(dz, dx) + (p === q ? 0 : p * Math.asin((2 * r) / d)), straight = p === q ? d : Math.sqrt(d * d - 4 * r * r);
    out.push([[p / r, round(p * (a - from.a)) * r], [0, straight], [q / r, round(q * (to.a - a)) * r]]);
  }
  return out;
}

/** The way the nose goes, with the tram behind it to begin with. `u` counts the metres along it. */
class Trail {
  readonly u: number[] = [0];
  /** The nose now, where the track is joined, and from where on it is as good as on the rails. */
  nose = 0; join = Infinity; on = Infinity;
  /** The most it may go at each point. */
  readonly most: number[] = [];
  constructor(readonly p: Point[]) { for (let i = 1; i < p.length; i++) this.u.push(this.u[i - 1] + far(p[i], p[i - 1])); }
  get end(): number { return this.u[this.u.length - 1]; }
  /** The last point at or before `u`. */
  index(u: number): number { let a = 0, b = this.u.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (this.u[m] <= u) a = m; else b = m - 1; } return a; }
  at(u: number): Point { const i = this.index(u), a = this.p[i], b = this.p[i + 1], f = (u - this.u[i]) / (this.u[i + 1] - this.u[i] || 1); return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f }; }
  /** The nose, the hinges and the tail when the nose is at `u`, and how far along the way each of them is. */
  hang(u: number, joints: readonly number[]): { at: Point[]; by: number[] } {
    let k = this.index(u), a = this.at(u), ua = u;
    const at = [a], by = [u];
    for (let i = 1; i < joints.length; i++) {
      const c = at[i - 1], l = joints[i] - joints[i - 1];
      while (k > 0 && far(this.p[k], c) < l) { a = this.p[k]; ua = this.u[k]; k--; }
      const m = this.p[k], ux = m.x - a.x, uy = m.y - a.y, uz = m.z - a.z, wx = a.x - c.x, wy = a.y - c.y, wz = a.z - c.z;
      const A = ux * ux + uy * uy + uz * uz, B = wx * ux + wy * uy + wz * uz, C = wx * wx + wy * wy + wz * wz - l * l, t = A > 1e-9 ? (-B + Math.sqrt(Math.max(0, B * B - A * C))) / A : 0;
      a = { x: a.x + ux * t, y: a.y + uy * t, z: a.z + uz * t }; ua += (this.u[k] - ua) * t;
      at.push(a); by.push(ua);
    }
    return { at, by };
  }
}

/** Where it is to go: the track by its odometer, the reading its nose was given there, and the last one it may stand at. */
export interface Rails { pose(s: number): Pose; at: number; limit: number }

export class Homing {
  /** Forwards, m/s. */
  v: number;
  /** Where its nose is by the track's odometer. Before it has joined the track, as far before that place as it has to go. */
  s: number;
  /** All of it is on the rails. */
  done = false;
  /** To stop once it is there. */
  still: boolean;
  /** Its doors are not shut yet. */
  waits = false;
  /** Nothing here to run into, or to be wet in: see loose.ts. */
  readonly wet = 0;
  private now: Point[];
  private by: number[] = [];
  /** Coming to a stand and backing off first, if need be, and then the way there. */
  private legs: { trail: Trail; to: number; way: 'stop' | 'back' | 'home' }[] = [];
  /** Metres to the next tram in its way, and the seconds it has stood waiting for it. */
  private room = Infinity; private stood = 0;
  /** In the air instead. */
  private hop?: { t: number; time: number; lift: number; v: number; from: Point[]; to: Point[] };
  /** The last few centimetres, from how it lay when all of it was on the rails to exactly as it does on them. A curve bends its sections a little differently there. */
  private ends?: { t: number; s: number; time: number };

  private constructor(private readonly joints: readonly number[], private readonly rails: Rails, from: Point[], v: number) { this.now = from; this.v = v; this.s = rails.at; this.still = Math.abs(v) < HOMING.rolls; }

  /** `from` is the tram as it stands, by metres behind its nose. Nothing if the rails are too far away. */
  static plan(ground: Ground, from: (back: number) => Pose, v: number, plan: Plan, rails: Rails): Homing | undefined {
    const joints = [0, ...plan.pivots, plan.length], now = joints.map((d) => { const { x, y, z } = from(d); return { x, y, z }; });
    const there = joints.map((d) => rails.pose(rails.at - d)), off = joints.map((_, i) => Math.hypot(now[i].x - there[i].x, now[i].z - there[i].z));
    if (Math.min(...off) > HOMING.near || Math.abs(now[0].y - there[0].y) > HOMING.level) return undefined;
    const h = new Homing(joints, rails, now, v), least = isTrain(plan) ? TRAIN.radius : LOOSE.radius * 1.15;
    const straight = h.look(ground, now, v, least);
    if (straight) { h.legs = [{ trail: straight, to: straight.end, way: 'home' }]; return h; }
    // Too fast for it, or no room ahead: it comes to a stand, and tries again from there and from further back.
    const stop = v > 1 ? h.halt(ground, now, v) : undefined, at = stop ? stop.trail.hang(stop.to, joints).at : now;
    for (const back of BACK) {
      if (!back && !stop) continue;
      const first = back ? h.behind(ground, at, back) : undefined;
      if (back && !first) break; // something is behind it
      const trail = h.look(ground, first ? first.hang(first.nose - back, joints).at : at, 0, least);
      if (!trail) continue;
      h.legs = [...(stop ? [stop] : []), ...(first ? [{ trail: first, to: first.nose - back, way: 'back' as const }] : []), { trail, to: trail.end, way: 'home' }];
      if (!stop && v > 0) h.v = 0; // a wall is right ahead
      return h;
    }
    // No way through: over whatever it is.
    const away = Math.max(...off);
    h.hop = { t: 0, time: airtime(Math.min(4, 0.5 + away * 0.3)), lift: Math.min(4, 0.5 + away * 0.3), v, from: now, to: there.map(({ x, y, z }) => ({ x, y, z })) };
    h.still = true;
    return h;
  }

  /** The tram and what is straight behind it. */
  private body(ground: Ground, at: readonly Point[], room = 40): Point[] {
    const tail = at[at.length - 1], next = at[at.length - 2], l = Math.hypot(tail.x - next.x, tail.z - next.z) || 1, dx = (tail.x - next.x) / l, dz = (tail.z - next.z) / l, out = [...at].reverse();
    let y = tail.y;
    for (let d = 1; d <= room; d++) { const x = tail.x + dx * d, z = tail.z + dz * d; y += Math.max(-0.25, Math.min(0.25, (ground.height(x, z, y) ?? y) - y)); out.unshift({ x, y, z }); }
    return out;
  }
  /** Room to brake in, straight ahead or in a bend to either side. */
  private halt(ground: Ground, at: readonly Point[], v: number): { trail: Trail; to: number; way: 'stop' } | undefined {
    const { x, z, a } = heading(at), body = this.body(ground, at), long = (v * v) / (2 * HOMING.brake) + 0.2, most = HOMING.side / (v * v);
    for (const bend of [0, most / 2, -most / 2, most, -most]) {
      const p = this.bends(ground, { x, z, a }, at[0].y, [[bend, long]]);
      if (!p) continue;
      const trail = new Trail([...body, ...p]);
      trail.nose = trail.u[body.length - 1];
      return { trail, to: trail.end, way: 'stop' };
    }
    return undefined;
  }
  /** The points of some bends on the ground, or nothing if a wall, the water or an edge is in the way of the nose. */
  private bends(ground: Ground, from: Facing, y: number, bends: readonly Bend[]): Point[] | undefined {
    const p: Point[] = []; let { x, z, a } = from, far = 0, felt = -1; const lean = ground.touch(x - Math.cos(a) * 2, z - Math.sin(a) * 2, HALF, y + 0.6, y + 3.2)?.depth ?? 0;
    for (const [bend, l] of bends) for (let n = Math.ceil(l / EVERY - 1e-6), i = 0; i < n; i++) {
      const ds = l / n, mid = a + (bend * ds) / 2;
      x += Math.cos(mid) * ds; z += Math.sin(mid) * ds; a += bend * ds; far += ds;
      if (far - felt >= 1) { felt = far; const hit = ground.touch(x - Math.cos(a) * 1.1, z - Math.sin(a) * 1.1, HALF, y + 0.6, y + 3.2); if (hit && hit.depth > Math.max(LEAN, lean + 0.05 - Math.max(0, far - 6) * 0.1)) return undefined; }
      const h = ground.height(x, z, y);
      if (h === undefined || h < SHORE || Math.abs(h - y) > 0.8) return undefined;
      y = h; p.push({ x, y, z });
    }
    return p;
  }
  /** The way back, if there is room for it. */
  private behind(ground: Ground, at: readonly Point[], back: number): Trail | undefined {
    const trail = new Trail(this.body(ground, at)), tail = 40;
    trail.nose = trail.end;
    for (let i = 0; i < tail; i++) if (tail - i <= back + 1) { const { x, y, z } = trail.p[i], h = ground.height(x, z, y); if (h === undefined || h < SHORE || Math.abs(h - y) > 0.6 || (ground.touch(x, z, HALF, y + 0.6, y + 3.2)?.depth ?? 0) > LEAN) return undefined; }
    return trail;
  }

  /** The quickest way ahead to the track that is clear. */
  private look(ground: Ground, at: readonly Point[], v: number, least: number): Trail | undefined {
    const { rails, joints } = this, length = joints[joints.length - 1], from = heading(at), body = this.body(ground, at), found: { time: number; join: number; bends: Bend[]; r: number }[] = [];
    for (let d = 0; d <= REACH && rails.at + d + length + 0.5 <= rails.limit; d += APART) {
      const to = facing(this.rail(rails.at + d));
      for (const k of [1, 1.4, 2, 3.2, 5.5, 10]) for (const bends of ways(from, to, least * k)) {
        const r = least * k, most = Math.sqrt(HOMING.side * r), go = Math.max(HOMING.cruise, v), whole = bends.reduce((sum, [, l]) => sum + l, 0);
        // A whole turn on the spot is never the way, and one that is too tight for its speed costs time to brake.
        if (whole > REACH * 1.5 || bends[0][1] / r > 4.2 || bends[2][1] / r > 4.2) continue;
        found.push({ time: bends.reduce((sum, [k2, l]) => sum + l / (k2 ? Math.min(go, most) : go), 0) + Math.max(0, v - most) * 0.25, join: rails.at + d, bends, r });
      }
    }
    found.sort((p, q) => p.time - q.time);
    for (const { join, bends, r } of found.slice(0, TRIES)) { const trail = this.lay(ground, body, from, join, bends, r); if (trail && this.clear(ground, trail)) return trail; }
    return undefined;
  }

  /** The whole way: the tram, the bends, and the track from there on. Nothing if it leads into the water or over an edge. */
  private lay(ground: Ground, body: readonly Point[], from: Facing, join: number, bends: readonly Bend[], r: number): Trail | undefined {
    const { rails, joints } = this, nose = body.length - 1, from0 = body[nose].y, way = this.bends(ground, from, from0, bends);
    if (!way) return undefined;
    const p = [...body, ...way], ys = way.map((q) => q.y), n = ys.length, y = n ? ys[n - 1] : from0, first = this.rail(join);
    const most: number[] = [...body.map(() => Infinity), ...bends.flatMap(([bend, l]) => Array<number>(Math.ceil(l / EVERY - 1e-6)).fill(bend ? Math.sqrt(HOMING.side * r) : Infinity))];
    if (Math.abs(first.y - y) > 0.8) return undefined; // the track is on another level there
    // Kerbs are ramps to it, and it comes to the height of the rails by and by.
    const start = n ? from0 - ys[0] : 0, end = first.y - y;
    for (let i = 0; i < n; i++) {
      let sum = 0, many = 0; for (let k = Math.max(0, i - 2); k <= Math.min(n - 1, i + 2); k++) { sum += ys[k]; many++; }
      p[nose + 1 + i].y = sum / many + start * Math.max(0, 1 - (i * EVERY) / 3) + end * Math.max(0, 1 - ((n - 1 - i) * EVERY) / 4);
    }
    const last = Math.min(rails.limit, join + joints[joints.length - 1] + 60), joined = p.length - 1;
    for (let s = n ? join + EVERY : join; s <= last; s += EVERY) {
      const q = this.rail(s), e = this.rail(s - 3), f = this.rail(s + 3), bend = Math.abs(turned(Math.atan2(f.dz, f.dx) - Math.atan2(e.dz, e.dx))) / 6;
      p.push({ x: q.x, y: q.y, z: q.z }); most.push(bend > 1e-4 ? Math.max(4, Math.sqrt(HOMING.side / bend)) : Infinity);
    }
    if (last === rails.limit) most[most.length - 1] = 0;
    const trail = new Trail(p);
    trail.nose = trail.u[nose]; trail.join = trail.on = trail.u[joined];
    for (let i = joined; i >= 0; i--) { const t = rails.pose(join - trail.join + trail.u[i]); if (Math.hypot(t.x - p[i].x, t.z - p[i].z) > ON) break; trail.on = trail.u[i]; }
    // It brakes in time for each bend.
    for (let i = most.length - 2; i >= 0; i--) most[i] = Math.min(most[i], Math.sqrt(most[i + 1] ** 2 + 2 * HOMING.ease * (trail.u[i + 1] - trail.u[i])));
    trail.most.push(...most);
    this.joins.set(trail, join);
    return trail;
  }
  /** The track, of which the same places are asked for again and again while it looks. */
  private rail(s: number): Pose { const k = Math.round((s - this.rails.at) * 8); let p = Math.abs((s - this.rails.at) * 8 - k) < 1e-6 ? this.known.get(k) : undefined; if (!p) this.known.set(k, p = this.rails.pose(s)); return p; }
  private readonly known = new Map<number, Pose>();
  /** What the odometer reads where a way joins the track. */
  private readonly joins = new Map<Trail, number>();

  /** Whether all of the tram gets by every wall until it is on the rails. One that it leans on already may be left behind little by little. */
  private clear(ground: Ground, trail: Trail): boolean {
    const { joints } = this, felt = (x: number, y: number, z: number): number => ground.touch(x, z, HALF, y + 0.6, y + 3.2)?.depth ?? 0;
    // The nose alone first, as that is quickly told.
    let lean = LEAN;
    const deep = (u: number, only: boolean): number => {
      const { at, by } = trail.hang(u, only ? joints.slice(0, 2) : joints); let worst = 0;
      for (let i = 1; i < at.length; i++) { if (by[i] >= trail.on) continue; const a = at[i - 1], b = at[i]; for (const f of i === 1 ? [0.12, 0.5] : [0, 0.5]) worst = Math.max(worst, felt(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f)); }
      const a = at[at.length - 2], b = at[at.length - 1]; if (!only && by[by.length - 1] < trail.on) worst = Math.max(worst, felt(a.x + (b.x - a.x) * 0.88, b.y, a.z + (b.z - a.z) * 0.88));
      return worst;
    };
    const last = Math.min(trail.end, trail.on + joints[joints.length - 1]), was = deep(trail.nose, false);
    for (const only of [true, false]) for (let u = trail.nose + 1; u < last; u += 1) { lean = Math.max(LEAN, was + 0.05 - Math.max(0, u - trail.nose - 6) * 0.1); if (deep(u, only) > lean) return false; }
    return true;
  }

  /** A place on the tram by metres behind its nose, or ahead of it if negative. */
  pose(back: number): Pose {
    const e = this.ends, p = this.lies(back);
    if (!e) return p;
    const was = this.rails.pose(e.s - back), q = this.rails.pose(this.s - back), k = (1 - e.t) ** 2 * (1 + 2 * e.t);
    const a = Math.atan2(q.dz, q.dx) + turned(Math.atan2(p.dz, p.dx) - Math.atan2(was.dz, was.dx)) * k;
    return { x: q.x + (p.x - was.x) * k, y: q.y + (p.y - was.y) * k, z: q.z + (p.z - was.z) * k, dx: Math.cos(a), dz: Math.sin(a) };
  }
  /** The same by its joints. */
  private lies(back: number): Pose {
    const { now, joints: J } = this;
    let i = 0;
    while (i < J.length - 2 && back > J[i + 1]) i++;
    const f = (back - J[i]) / (J[i + 1] - J[i]), a = now[i], b = now[i + 1], dx = a.x - b.x, dz = a.z - b.z, l = Math.hypot(dx, dz) || 1;
    return { x: a.x - dx * f, y: a.y + (b.y - a.y) * f, z: a.z - dz * f, dx: dx / l, dz: dz / l };
  }

  step(dt: number): void {
    if (this.done || !dt) return;
    if (this.hop) return this.fly(dt);
    if (this.ends) return this.settle(dt);
    const { trail, to, way } = this.legs[0], backs = way === 'back', { ease, accel, brake, cruise } = HOMING, go = Math.max(cruise, this.still ? 0 : this.v);
    if (way === 'stop') { // just as far as it was found to have room for
      this.v = Math.min(this.v, Math.max(0.4, Math.sqrt(2 * brake * Math.max(0, to - trail.nose))));
      trail.nose = Math.min(to, trail.nose + this.v * dt); this.now = trail.hang(trail.nose, this.joints).at;
      if (trail.nose >= to - 0.01) { this.v = 0; this.legs.shift(); }
      return;
    }
    let goal = 0;
    if (this.waits) goal = 0;
    else if (backs) goal = -Math.max(0.4, Math.min(cruise * 0.7, Math.sqrt(2 * ease * Math.max(0, trail.nose - to))));
    else {
      const i = trail.index(trail.nose), rest = trail.on + this.joints[this.joints.length - 1] - trail.nose;
      goal = Math.min(go, trail.most[i]);
      if (this.still) goal = Math.max(0.5, Math.min(goal, Math.sqrt(2 * ease * Math.max(0, rest))));
      goal = Math.max(0.5, goal);
      if (this.room < Infinity) { goal = Math.min(goal, Math.sqrt(2 * ease * Math.max(0, this.room - HOMING.gap))); if (goal < 0.5) { goal = 0; this.stood += dt; } }
    }
    // It brakes harder than it pulls away.
    const slows = this.v * goal <= 0 || Math.abs(goal) < Math.abs(this.v), most = (slows && this.v ? brake : accel) * dt;
    this.v += Math.max(-most, Math.min(most, goal - this.v));
    trail.nose = Math.max(1, Math.min(trail.end, trail.nose + this.v * dt));
    const hung = trail.hang(trail.nose, this.joints);
    this.now = hung.at; this.by = hung.by;
    if (backs) { if (trail.nose <= to + 0.02) { this.legs.shift(); this.v = 0; } return; }
    this.s = this.joins.get(trail)! + trail.nose - trail.join;
    if (this.by[this.by.length - 1] < trail.on && trail.nose < trail.end) return;
    this.ends = this.ending();
  }
  /** A long train on a tight bend has further to go to there, as it is a little shorter as the crow flies. */
  private ending(): { t: number; s: number; time: number } { return { t: 0, s: this.s, time: SETTLE + Math.max(...this.now.map((p, i) => { const q = this.rails.pose(this.s - this.joints[i]); return Math.hypot(p.x - q.x, p.z - q.z); })) }; }
  /** Sees the other trams, by places along the middle of each. It stops before one that is in its way, as nobody steers it. */
  watch(others: readonly (readonly { x: number; y: number; z: number }[])[]): void {
    this.room = Infinity;
    const leg = this.legs[0]; if (!leg || leg.way !== 'home' || this.hop || this.ends) return;
    const { trail } = leg, reach = 12 + (this.v * this.v) / (2 * HOMING.ease), here = this.now[0], near = others.flatMap((o) => o.filter((q) => Math.hypot(q.x - here.x, q.z - here.z) < reach + 5 && Math.abs(q.y - here.y) < 4));
    if (near.length) for (let d = 1; d < reach && trail.nose + d < trail.end; d += 1) { const p = trail.at(trail.nose + d); if (near.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 2.3)) { this.room = d; return; } }
  }
  /** On the rails, and the rest of the way to exactly there. */
  private settle(dt: number): void {
    const e = this.ends!, { limit } = this.rails; e.t = Math.min(1, e.t + dt / e.time);
    if (this.still) this.v = Math.max(0, this.v - HOMING.ease * dt);
    this.s += this.v * dt;
    if (this.s >= limit) { this.s = Math.max(limit, this.s - this.v * dt); this.v = 0; }
    this.done = e.t === 1 && (!this.still || this.v === 0);
  }
  /** Through the air, in one piece: its middle goes there in an arc while its sections turn the way they will lie. */
  private fly(dt: number): void {
    const h = this.hop!, { from, to } = h, n = from.length, t = (h.t = Math.min(1, h.t + dt / h.time)), k = t * t * (3 - 2 * t), J = this.joints;
    const mean = (p: readonly Point[], c: 'x' | 'z'): number => p.reduce((sum, q) => sum + q[c], 0) / n, a = from[0], b = from[1], l = Math.hypot(a.x - b.x, a.z - b.z) || 1;
    // What speed it had carries it on at first.
    const on = t * (1 - t) ** 2 * Math.max(-8, Math.min(8, h.v)) * h.time, x: number[] = [0], z: number[] = [0];
    const yaw = (p: readonly Point[], i: number): number => Math.atan2(p[i + 1].x - p[i].x, p[i + 1].z - p[i].z), long = (p: readonly Point[], i: number): number => Math.hypot(p[i + 1].x - p[i].x, p[i + 1].z - p[i].z);
    for (let i = 0; i < n - 1; i++) { const w = yaw(from, i) + turned(yaw(to, i) - yaw(from, i)) * k, d = long(from, i) + (long(to, i) - long(from, i)) * k; x.push(x[i] + Math.sin(w) * d); z.push(z[i] + Math.cos(w) * d); }
    const mx = mean(from, 'x') * (1 - k) + mean(to, 'x') * k + (on * (a.x - b.x)) / l - x.reduce((p, q) => p + q, 0) / n, mz = mean(from, 'z') * (1 - k) + mean(to, 'z') * k + (on * (a.z - b.z)) / l - z.reduce((p, q) => p + q, 0) / n;
    this.now = J.map((_, i) => ({ x: x[i] + mx, y: from[i].y + (to[i].y - from[i].y) * k + arc(t) * h.lift, z: z[i] + mz }));
    this.v = 0;
    if (t === 1) { this.now = to; this.hop = undefined; this.ends = this.ending(); }
  }
  /** In the air, because there was no way to drive. */
  get hops(): boolean { return !!this.hop; }
  /** The tram in its way does not go away: somebody has to drive round it. */
  get stuck(): boolean { return this.stood >= HOMING.patience; }
  /** Backing off, before it goes ahead. */
  get backs(): boolean { return this.legs.some((l) => l.way === 'back'); }
}
