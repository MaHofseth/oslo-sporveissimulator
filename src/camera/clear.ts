/**
 * Where an outside camera goes round what it follows. The angle is the player's: nothing holds it up or pushes it back, so a drag down always goes
 * down. What stands between the two does not matter, nor what the camera merely comes near. Where it would be inside a house it comes closer
 * instead, no more than it takes to be on this side of it. It looks ahead along the way and begins in good time, so that this is slow and no house
 * gets in between first, and it goes out again only where it can stay for a while, so that a row of houses with gaps between them does not send it
 * in and out. Over the ground it slides. No graphics: houses, land and bridges are asked for. Used by src/main.ts for the tram, the van and what is ridden.
 */
export interface Spot { x: number; y: number; z: number }
/** What it looks at, and from which way round it does so, in so many seconds. */
export interface Course extends Spot { yaw: number; /** It is in a tunnel there: what is up on the land does not count, and neither does the way from there on. */ under?: boolean; /** It is in a hall there, as in a depot: the hall itself does not count, but the camera comes in under its roof. */ hall?: boolean }
export interface Wish { /** How far over the level the player looks from, how far off, and how much higher than on the arc itself. */ pitch: number; dist: number; up?: number; /** How near it comes at most: where what it follows goes itself, there is no house. */ near?: number; /** How many seconds ahead the way is known, and how fast it goes. */ far: number; v: number }
/** How high it has to be to be clear of houses and the like at a place, if it would be at `y`: that or less where nothing is. `t` is in how many seconds it comes there. */
export type Ask = (x: number, y: number, z: number, t: number) => number;
/** The same for what it slides over: the ground, and what is low. */
export type Floor = (x: number, y: number, z: number) => number;

/** How near it comes if nothing else is said, and how near it is in a hall, metres. */
const NEAR = 2.4, HALL = 14;
/** It goes out only to where it can stay for so long, seconds; where less of the way is known, it has been clear for the rest of HOLD first; and how quickly it does so, while it drives and while it stands. */
const STAY = 5, HOLD = 3.5, PAUSE = 0.25, OUT = 0.9, FREE = 3;
/** How quickly it is taken to come in, as a share of its distance a second. */
const PACE = 0.5;
/** How far before a house it stays, metres. */
const SPARE = 0.3;
/** How long before it has to be in there it is, seconds. */
const EARLY = 0.3;
/** How long it takes to come to rest once it is nearly as far in as it has to be, seconds: twice what that costs it, which has to be less than EARLY. */
const REST = 0.5, /** and slower than this it stands, a share a second. */ SLOW = 1e-3;
/** How quickly it may begin to come in: by so much of its distance a second, each second. */
const PUSH = 1.6;
/** From how far ahead it begins to rise for the ground, seconds, how hard it is lifted, metres a second each second, and how quickly it follows up and down. */
const SOON = 1.5, LIFT = 4, FOLLOW = 10, SINK = 3;
/** The angle has been changed by hand, and not by a hill, if it is by more than this between two pictures. */
const HAND = 0.003;
/** How stiff it is held to its place where something has not been seen ahead, as when the player turns it into a house. */
const SPRING = 7;
/** The camera's places along the way it looks at, at most, and how far apart, metres; and how much closer together than that they are just ahead, so that nothing narrow is missed there. */
const MOST = 60, APART = 2.4, CLOSE = 0.35;
/** What it follows has been put somewhere else if it has moved this far between two pictures, metres. */
const LEAP = 12;

export class Clear {
  /** How far in it is, as the logarithm of the share of the distance it gives up, so that it looks equally fast near and far; and how fast that changes; and the most it can be. */
  private in = 0; private v = 0; private deep = 0;
  private pitch = 0; private up = 0; private dist = 0; private near = NEAR; private free = 0; private below = false; /** How far in it still has to go for what it met unseen. */ private owed = 0;
  /** How much the ground lifts it now. */
  private rise = 0;
  /** Where it was in the last picture, and how far that is from its place on the arc: something is in the way there, or was a moment ago. */
  private readonly eye = { x: 0, y: 0, z: 0 }; private readonly off = { x: 0, y: 0, z: 0 }; private vx = 0; private vy = 0; private vz = 0;
  private last?: Spot;
  constructor(private readonly ask: Ask, private readonly floor: Floor = () => -Infinity) {}

  /** To begin anew with the next picture, as after another camera. */
  rest(): void { this.last = undefined; }
  /** The share of the chosen distance it is at now: 1 where nothing is in its place. */
  get share(): number { return this.last ? Math.exp(-this.in) : 1; }

  /** The place on the arc, `k` in. */
  private place(c: Course, k: number, to: Spot): Spot {
    const far = this.dist * Math.exp(-k), r = Math.cos(this.pitch) * far; to.x = c.x + Math.sin(c.yaw) * r; to.y = c.y + this.up + Math.sin(this.pitch) * far; to.z = c.z + Math.cos(c.yaw) * r; return to;
  }
  /** Whether it would be in something there. */
  private hit(c: Course, k: number, t: number): boolean { if (c.hall) return k < Math.log(this.dist / HALL) - 1e-3; const p = this.place(c, k, spot); p.y = Math.max(p.y, this.floor(p.x, p.y, p.z)); return this.ask(p.x, p.y, p.z, t) > p.y + 1e-3; }
  private step(k: number): number { return Math.max(0.05, Math.min(0.3, 1.2 / (this.dist * Math.exp(-k)))); }
  /** From `k` on inwards, the first place that is clear. */
  private within(c: Course, k: number, t: number, spare = SPARE): number {
    const { deep: end } = this; if (k >= end || !this.hit(c, k, t)) return Math.min(k, end);
    let was = k; do { was = k; k = Math.min(end, k + this.step(k)); } while (k < end && this.hit(c, k, t));
    for (let n = 0; n < 4; n++) { const m = (was + k) / 2; if (this.hit(c, m, t)) was = m; else k = m; }
    if (c.hall || !spare) return k;
    const free = Math.min(end, k + spare / (this.dist * Math.exp(-k))); return this.hit(c, free, t) ? k : free;
  }
  /** How far out from `k` it can go and be clear all the way, but not beyond `low`. */
  private out(c: Course, k: number, low: number, t: number): number { while (k > low) { const next = Math.max(low, k - this.step(k)); if (this.hit(c, next, t)) return k; k = next; } return low; }

  /** `at` tells what it looks at in so many seconds, now with 0. Returns where the camera is; the caller points it. */
  view(dt: number, at: (t: number) => Course, wish: Wish): Readonly<Spot> {
    const now = { ...at(0) }, { eye, off, last } = this, fresh = !last || this.below !== !!now.under || Math.hypot(now.x - last.x, now.y - last.y, now.z - last.z) > LEAP;
    this.dist = fresh ? wish.dist : this.dist + (wish.dist - this.dist) * (1 - Math.exp(-dt * 12)); const hand = Math.abs(wish.pitch - this.pitch) > HAND; this.pitch = wish.pitch; this.up = wish.up ?? 0; this.near = wish.near ?? NEAR; this.deep = Math.max(0, Math.log(this.dist / this.near));
    this.last = now; this.below = !!now.under;
    if (this.below) { this.in = this.v = this.owed = this.rise = off.x = off.y = off.z = 0; return this.place(now, 0, eye); }
    if (fresh) { this.look(now, at, wish); this.in = this.plan(0); this.v = this.free = this.turn = this.owed = this.rise = off.x = off.y = off.z = 0; }
    this.in = Math.min(this.in, this.deep); if (dt > 0) this.steer(dt, now, at, wish);

    this.place(now, this.in, arc);
    if (fresh) { this.lift(0, at, wish); Object.assign(eye, arc); this.vx = this.vy = this.vz = 0; return eye; }
    if (dt <= 0) { // a pause: only the hand moves it
      if (this.hit(now, this.in, 0)) { this.in = this.within(now, this.in, 0); this.place(now, this.in, arc); off.x = off.y = off.z = 0; }
      this.lift(0, at, wish); eye.x = arc.x + off.x; eye.y = arc.y + off.y; eye.z = arc.z + off.z; return eye;
    }
    const was = this.in, to = hand || this.hit(now, was, 0) ? Math.max(this.within(now, was, 0), this.plan(was)) : was;
    if (!hand && !now.hall && to > was + 1e-6 && this.dist * (Math.exp(-was) - Math.exp(-to)) < 1) { // something narrow that was missed: only just out of it, and the rest of the way by and by
      this.in = this.within(now, was, 0, 0); this.owed = to; this.free = 0; this.v = Math.max(0, this.v); this.place(now, this.in, arc);
    } else if (to > was + 1e-6) { // not seen ahead, or looked at from elsewhere by hand: its place is on this side of it from now on
      const { x, y, z } = arc; this.in = to; this.free = this.v = 0; this.place(now, to, arc);
      if (Math.hypot(x - arc.x, y - arc.y, z - arc.z) < Math.max(1, this.dist * 0.03)) { /* along a wall, with the hand */ }
      else if (now.hall || this.sees(eye, arc)) { off.x += x - arc.x; off.y += y - arc.y; off.z += z - arc.z; } // it goes there from where it is
      else off.x = off.y = off.z = this.vx = this.vy = this.vz = 0; // it was behind a house: that is not gone through, nor over, which would lift the angle, so it is there at once
    }
    this.lift(dt, at, wish);
    const most = Math.max(20, this.dist * 0.9), solid = (x: number, y: number, z: number) => (now.hall ? -Infinity : this.ask(x, y, z, 0));
    // Back to its place on the arc, as on a spring that does not swing.
    let x = off.x, y = off.y, z = off.z; if (Math.hypot(x, y, z) < 1e-3) x = y = z = this.vx = this.vy = this.vz = 0;
    else {
      this.vx -= (SPRING ** 2 * x + 2 * SPRING * this.vx) * dt; this.vy -= (SPRING ** 2 * y + 2 * SPRING * this.vy) * dt; this.vz -= (SPRING ** 2 * z + 2 * SPRING * this.vz) * dt;
      const k = Math.min(1, most / (Math.hypot(this.vx, this.vy, this.vz) || 1)); this.vx *= k; this.vy *= k; this.vz *= k; x += this.vx * dt; y += this.vy * dt; z += this.vz * dt;
    }
    const ground = this.floor(arc.x + x, arc.y + y, arc.z + z), want = Math.max(arc.y + y, ground), h = solid(arc.x + x, want, arc.z + z);
    if (h <= want + most * dt) { eye.x = arc.x + x; eye.y = Math.max(want, h); eye.z = arc.z + z; if (eye.y > arc.y + y) this.vy = Math.max(0, this.vy); } // on a roof or the ground it does not gather speed downwards
    else { // a house is in the way of the spring: straight there, or if that is shut as well, it is there at once
      const far = Math.hypot(arc.x - eye.x, arc.y - eye.y, arc.z - eye.z), k = this.sees(eye, arc) ? Math.min(1, (most * dt) / (far || 1)) : 1; this.vx = this.vy = this.vz = 0;
      eye.x += (arc.x - eye.x) * k; eye.z += (arc.z - eye.z) * k; eye.y += (arc.y - eye.y) * k; eye.y = Math.max(eye.y, this.floor(eye.x, eye.y, eye.z));
    }
    off.x = eye.x - arc.x; off.y = eye.y - arc.y; off.z = eye.z - arc.z;
    return eye;
  }

  /** Lifts the place on the arc over the ground, from a little before it comes to where that is higher. */
  private lift(dt: number, at: (t: number) => Course, { far, v }: Wish): void {
    const here = Math.max(0, this.floor(arc.x, arc.y, arc.z) - arc.y); let to = here;
    if (dt > 0 && Math.abs(v) > 0.05) for (let n = Math.max(1, Math.min(12, Math.ceil((Math.abs(v) * SOON) / 1.6))), i = 1; i <= n; i++) {
      const t = (i / n) * Math.min(SOON, far), c = { ...at(t) }; if (c.under) break;
      const p = this.place(c, this.in, spot); to = Math.max(to, this.floor(p.x, p.y, p.z) - p.y - LIFT * t * t);
    }
    this.rise = dt > 0 ? Math.max(here, this.rise + (to - this.rise) * (1 - Math.exp(-dt * (to > this.rise ? FOLLOW : SINK)))) : Math.max(here, this.rise); arc.y += this.rise;
  }

  /** Whether nothing is between two places. */
  private sees(a: Spot, b: Spot): boolean {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z));
    for (let i = 0; i <= n; i++) { const k = n ? i / n : 1, x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k, h = a.y + (b.y - a.y) * k, y = Math.max(h, this.floor(x, h, z)); if (this.ask(x, y, z, 0) > y + 1e-3) return false; }
    return true;
  }
  /** Whether it is clear there all the way from `a` in to `b`. */
  private open(c: Course, a: number, b: number, t: number): boolean { for (let k = a; ; k = Math.min(b, k + this.step(k))) { if (this.hit(c, k, t)) return false; if (k >= b) return true; } }
  /**
   * How far in it has to be all along the way, if it would be `base` in: worked out from the far end back, as it takes its time to come in, and
   * has to have done so before a house slides in between, or it would be shut out behind that. Returns how far in that is now.
   */
  private plan(base: number): number {
    const { way } = this; let need = base;
    for (let i = way.length - 1; i >= 0; i--) {
      const { c, t } = way[i];
      if (need <= base) need = this.within(c, base, t);
      else { const later = Math.max(base, need - PACE * (way[i + 1].t - t)); need = this.open(c, later, need, t) ? later : this.within(c, need, t); }
      way[i].need = need;
    }
    return need;
  }
  /** What it takes to come to rest after so much more. */
  private brake(left: number): number { return -(this.v ** 2) / (2 * Math.max(left, 1e-6)); }
  /** What is known of the way. */
  private look(now: Course, at: (t: number) => Course, { far, v }: Wish): void {
    const n = Math.abs(v) < 0.05 ? 0 : Math.max(1, Math.min(MOST, Math.ceil((Math.abs(v) * far) / APART))), { way } = this; way.length = 0;
    for (let i = 0; i <= n; i++) { const u = i / (n || 1), t = u * (CLOSE + (1 - CLOSE) * u) * far, c = i ? { ...at(t) } : now; if (c.under) break; way.push({ c, t, need: 0 }); }
  }

  /** Changes how far in it is, with a limited push, so that it is there in time for all that comes, and out again when nothing does. */
  private steer(dt: number, now: Course, at: (t: number) => Course, wish: Wish): void {
    const still = Math.abs(wish.v) < 0.05, start = this.in, { way } = this; this.look(now, at, wish); this.plan(start);
    let push = 0, need = 0;
    for (const w of way) if (w.need > start + 1e-4) { const left = Math.max(0.35, w.t - EARLY); need = Math.max(need, w.need); push = Math.max(push, (6 * (w.need - start)) / left ** 2 - (4 * this.v) / left); }
    if (this.owed > start + 1e-4) { need = Math.max(need, this.owed); push = Math.max(push, (6 * (this.owed - start)) / 0.35 ** 2 - (4 * this.v) / 0.35); } else this.owed = 0;
    if (need) {
      this.free = 0; this.goal = need; if (push === 0) push = -this.v * 3; const left = need - start;
      if (this.v > 0 && left < (this.v * REST) / 2) push = Math.min(push, this.brake(left)); // to rest there, and not against it
    } else if (this.v > SLOW && this.goal > start + 1e-6) { // it is clear already, but goes on to where it was to stop
      this.free = 0; push = this.brake(this.goal - start);
    } else if (start > 1e-4) {
      this.v = Math.min(0, this.v); // it is as far in as it has to be
      if (++this.turn % 4 === 0) { // some work, so not in each picture
        let low = 0; for (const { c, t } of way) if (t <= STAY && low < start) low = Math.max(low, this.out(c, start, low, t));
        this.low = low < start - 1e-3 && this.plan(low) <= low + 1e-3 ? low : start; // not out to where it could not come back from
      }
      const low = Math.min(this.low, start), k = still ? FREE : OUT; this.free = low < start - 1e-3 ? this.free + dt : 0;
      push = this.free > (still ? PAUSE : Math.max(PAUSE, HOLD - wish.far)) ? k ** 2 * (low - start) - 2 * k * this.v : -this.v * 4;
    } else { this.in = this.v = 0; return; }
    const most = still ? PUSH * 6 : PUSH;
    this.v += Math.max(-most, Math.min(most, push)) * dt;
    this.in += this.v * dt; if (need && this.in > need) { this.in = need; this.v = Math.min(0, this.v); }
    if (this.in >= this.deep) { this.in = this.deep; this.v = Math.min(0, this.v); }
    if (this.in <= 0) { this.in = 0; this.v = Math.max(0, this.v); }
  }
  private readonly way: { c: Course; t: number; need: number }[] = []; private turn = 0; private low = 0; /** How far in it was last on its way to. */ private goal = 0;
}
const spot = { x: 0, y: 0, z: 0 }, arc = { x: 0, y: 0, z: 0 };
