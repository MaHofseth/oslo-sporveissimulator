/**
 * Where an outside camera goes round what it follows. What stands between the two does not matter; the camera only keeps clear of what is in its own
 * place, and the distance the player has set holds: it goes round on an arc, so all it does is to look from higher up. It looks ahead along the way,
 * and is up before it comes to a house. It stays there until it has been clear for a while, so that a row of houses with gaps between them does
 * not send it up and down. No graphics: houses, land and bridges are asked for. Used by src/main.ts for the tram, the van and what is ridden.
 */
export interface Spot { x: number; y: number; z: number }
/** What it looks at, and from which way round it does so, in so many seconds. */
export interface Course extends Spot { yaw: number; /** It is in a tunnel there: what is up on the land does not count, and neither does the way from there on. */ under?: boolean }
export interface Wish { /** How far over the level the player looks from, how far off, and how much higher than on the arc itself. */ pitch: number; dist: number; up?: number; /** How many seconds ahead the way is known, and how fast it goes. */ far: number; v: number }
/** How high it has to be to be clear at a place, if it would be at `y`: that or less where nothing is. `t` is in how many seconds it comes there. */
export type Ask = (x: number, y: number, z: number, t: number) => number;

/** As high as it goes: nearly straight over what it follows. */
const TOP = 1.45;
/** For how long it has to be clear before it comes down again, seconds, and how quickly it does so. */
const HOLD = 2, DOWN = 0.9;
/** How long before it has to be up there it is, seconds. */
const EARLY = 0.3;
/** How stiff it is held to its place where something has not been seen ahead, as when the player turns it into a house. */
const SPRING = 5;
/** The camera's places along the way it looks at, at most, and how far apart, metres. */
const MOST = 34, APART = 1.6;
/** What it follows has been put somewhere else if it has moved this far between two pictures, metres. */
const LEAP = 12;

export class Clear {
  /** The angle it is at, how fast that changes, and what the player had chosen last. */
  private pitch = NaN; private v = 0; private base = 0; private below = false;
  private dist = 0; private free = 0;
  /** Where it was in the last picture, and how far that is from its place on the arc: something is in the way there, or was a moment ago. */
  private readonly eye = { x: 0, y: 0, z: 0 }; private readonly off = { x: 0, y: 0, z: 0 }; private vx = 0; private vy = 0; private vz = 0;
  private last?: Spot;
  constructor(private readonly ask: Ask) {}

  /** To begin anew with the next picture, as after another camera. */
  rest(): void { this.last = undefined; }
  /** How much higher it looks from than the player has chosen, radians. */
  get lift(): number { return this.last ? this.pitch - this.base : 0; }

  private place(c: Course, pitch: number, up: number, to: Spot): Spot { const r = Math.cos(pitch) * this.dist; to.x = c.x + Math.sin(c.yaw) * r; to.y = c.y + up + Math.sin(pitch) * this.dist; to.z = c.z + Math.cos(c.yaw) * r; return to; }
  /** The first angle from `pitch` up at which it is clear. */
  private over(c: Course, pitch: number, up: number, t: number): number {
    for (let n = 0; n < 24 && pitch < TOP; n++) {
      const p = this.place(c, pitch, up, spot), h = this.ask(p.x, p.y, p.z, t); if (h <= p.y + 1e-3) return pitch;
      const s = (h - c.y - up + 0.02) / this.dist; if (s >= Math.sin(TOP)) { pitch += 0.12; continue; } // not over it: up along it, until it is on this side of it
      pitch = Math.max(pitch + 0.006, Math.min(pitch + 0.12, Math.asin(s)));
    }
    return Math.min(pitch, TOP);
  }
  /** How far down from `pitch` it can come and be clear all the way, but not below `low`. */
  private under(c: Course, pitch: number, low: number, up: number, t: number): number {
    const step = Math.max(0.03, 1 / this.dist);
    while (pitch > low) { const next = Math.max(low, pitch - step), p = this.place(c, next, up, spot); if (this.ask(p.x, p.y, p.z, t) > p.y + 1e-3) return pitch; pitch = next; }
    return low;
  }

  /** `at` tells what it looks at in so many seconds, now with 0. Returns where the camera is; the caller points it. */
  view(dt: number, at: (t: number) => Course, wish: Wish): Readonly<Spot> {
    const now = { ...at(0) }, { eye, off, last } = this, up = wish.up ?? 0, fresh = !last || this.below !== !!now.under || Math.hypot(now.x - last.x, now.y - last.y, now.z - last.z) > LEAP;
    this.dist = fresh ? wish.dist : this.dist + (wish.dist - this.dist) * (1 - Math.exp(-dt * 12));
    if (fresh) { this.pitch = now.under ? wish.pitch : this.over(now, wish.pitch, up, 0); this.v = this.free = 0; off.x = off.y = off.z = 0; }
    else if (this.pitch - this.base < 1e-4) this.pitch = wish.pitch; // nothing is in the way: as the hand has it
    this.base = wish.pitch; this.pitch = Math.max(this.pitch, wish.pitch); this.last = now;
    this.below = !!now.under; if (this.below) { this.pitch = wish.pitch; this.v = 0; off.x = off.y = off.z = 0; return this.place(now, this.pitch, up, eye); }
    if (dt > 0) this.steer(dt, now, at, wish, up);

    this.place(now, this.pitch, up, arc);
    if (fresh) { Object.assign(eye, arc); this.vx = this.vy = this.vz = 0; return eye; }
    if (dt <= 0) { eye.x = arc.x + off.x; eye.y = arc.y + off.y; eye.z = arc.z + off.z; return eye; }
    if (this.ask(arc.x, arc.y, arc.z, 0) > arc.y + 1e-3) { // not seen ahead: its place is over it from now on, and it goes there from where it is
      const { x, y, z } = arc; this.pitch = this.over(now, this.pitch, up, 0); this.free = 0; this.place(now, this.pitch, up, arc); off.x += x - arc.x; off.y += y - arc.y; off.z += z - arc.z;
    }
    const most = Math.max(12, this.dist * 0.9);
    // Back to its place on the arc, as on a spring that does not swing.
    let x = off.x, y = off.y, z = off.z; if (Math.hypot(x, y, z) < 1e-3) x = y = z = this.vx = this.vy = this.vz = 0;
    else {
      this.vx -= (SPRING ** 2 * x + 2 * SPRING * this.vx) * dt; this.vy -= (SPRING ** 2 * y + 2 * SPRING * this.vy) * dt; this.vz -= (SPRING ** 2 * z + 2 * SPRING * this.vz) * dt;
      const k = Math.min(1, most / (Math.hypot(this.vx, this.vy, this.vz) || 1)); this.vx *= k; this.vy *= k; this.vz *= k; x += this.vx * dt; y += this.vy * dt; z += this.vz * dt;
    }
    const h = this.ask(arc.x + x, arc.y + y, arc.z + z, 0);
    if (h <= arc.y + y + most * dt) { eye.x = arc.x + x; eye.y = Math.max(arc.y + y, h); eye.z = arc.z + z; }
    else { // a wall is between it and there: it waits where it is, and rises along the wall
      const here = this.ask(eye.x, eye.y, eye.z, 0), high = Math.max(arc.y, here); this.vx = this.vz = 0; this.vy = Math.min(most, Math.max(0, this.vy) + most * 4 * dt); if (eye.y < high) eye.y = Math.min(high, eye.y + this.vy * dt); else this.vy = 0;
    }
    off.x = eye.x - arc.x; off.y = eye.y - arc.y; off.z = eye.z - arc.z;
    return eye;
  }

  /** Changes the angle, with a limited push, so that it is up in time for all that comes, and down again when nothing does. */
  private steer(dt: number, now: Course, at: (t: number) => Course, { far, v, pitch: low }: Wish, up: number): void {
    const n = Math.max(1, Math.min(MOST, Math.ceil((Math.abs(v) * far) / APART))), start = Math.max(this.pitch, low);
    let push = 0, high = start, when = 0; const way = this.way; way.length = 0;
    for (let i = 0; i <= n; i++) { const t = Math.abs(v) < 0.05 ? 0 : (i / n) * far, c = i ? { ...at(t) } : now; if (c.under) break; const need = this.over(c, start, up, t); way.push({ c, t, need }); if (need > high) { high = need; when = t; } if (Math.abs(v) < 0.05) break; }
    if (high > start + 1e-4) {
      this.free = 0;
      for (const w of way) {
        // On the way up it passes other places: those have to be clear, too.
        const k = Math.min(1, w.t / Math.max(0.1, when)), then = start + (high - start) * k * k * (3 - 2 * k), need = w.need > start ? w.need : then > start + 0.02 ? this.over(w.c, then, up, w.t) : start;
        if (need > then + 0.02 || w.need > start) { const left = Math.max(0.35, w.t - EARLY); push = Math.max(push, (6 * (Math.max(need, w.need) - this.pitch)) / left ** 2 - (4 * this.v) / left); }
      }
      if (push === 0) push = -this.v * 3;
    } else if (this.pitch > low + 1e-4) {
      let floor = low; for (let i = 0; i < way.length; i += 3) floor = Math.max(floor, this.under(way[i].c, this.pitch, floor, up, way[i].t));
      this.free = floor < this.pitch - 1e-3 ? this.free + dt : 0;
      push = this.free > HOLD ? DOWN ** 2 * (floor - this.pitch) - 2 * DOWN * this.v : -this.v * 4;
    } else { this.v = 0; return; }
    const most = Math.max(1.6, 14 / this.dist); // radians a second, each second
    this.v += Math.max(-most, Math.min(most, push)) * dt;
    this.pitch += this.v * dt;
    if (this.pitch >= TOP) { this.pitch = TOP; this.v = Math.min(0, this.v); }
    if (this.pitch <= low) { this.pitch = low; this.v = Math.max(0, this.v); }
  }
  private readonly way: { c: Course; t: number; need: number }[] = [];
}
const spot = { x: 0, y: 0, z: 0 }, arc = { x: 0, y: 0, z: 0 };
