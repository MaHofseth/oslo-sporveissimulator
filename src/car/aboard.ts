/**
 * The inside of the tram for somebody on foot. They have a place in the tram itself, which goes with it wherever it goes:
 * `x` metres to the right of its middle and `back` metres behind its nose, as if it always stood on straight track. So walls
 * and seats never move, and only the way from there out into the world bends with the sections. No graphics here.
 */
import { between, frames, lay, opens, SEAT_BACK, SEAT_DEPTH, SEAT_HALF, SL18, type DoorPlan, type Frame, type Plan } from '../vehicle/plan';
import { awayFromLeaf } from '../vehicle/gate';
import type { Pose } from '../sim/types';

/** Half as wide as somebody is in here, where everybody is careful. Wide enough to keep the eyes out of the walls. */
export const SLIM = 0.2;
const WALL = 0.125, GANGWAY = 0.9, NECK = 0.47; // metres: how thick the walls are, from the middle to those in the bellows, and how far the narrow part goes into a section
/** This far from the middle the tram ends and the street or the platform begins. Trams push people out to 1.61. From a platform one steps in from up to `STEP` over the threshold, and from low ground one climbs up to it by `CLIMB`. */
const OUT = 1.66, IN = 1.63, STEP = 0.8, CLIMB = 1.6;
/** Doors this far open let people through. They take three seconds for all of it. */
const AJAR = 0.7, DOOR_TIME = 3, SQUEEZE = 1.6;
const PAST = 0.5; // metres past the middle before the other cab is the nearest, so that it is not one and then the other for whoever stands there
const ASIDE = 0.32, WIDER = 0.46; // how far one steps aside by oneself to get round a corner, and where rows of three stand out into the aisle

interface Box { x0: number; x1: number; b0: number; b1: number }
const box = (x: number, b: number, wide: number, long: number): Box => ({ x0: x - wide / 2 - SLIM, x1: x + wide / 2 + SLIM, b0: b - long / 2 - SLIM, b1: b + long / 2 + SLIM });
/** Everything to walk round, already as much bigger as a person is wide, so that people are only points. */
const boxes = ({ seats, sections, blocks, poles }: Plan): Box[] => [
  ...seats.map(({ section, x, z, facing, tip }) => tip ? box(x, sections[section].centre + z, SEAT_HALF * 2, SEAT_HALF * 2) /* as if it were down: somebody may sit there */ : box(x, sections[section].centre + z + (facing * (SEAT_DEPTH / 2 - SEAT_BACK)) / 2, SEAT_HALF * 2, SEAT_DEPTH / 2 + SEAT_BACK)),
  ...blocks.map(({ x, d, wide, long }) => box(x, d, wide, long)),
  ...poles.map(({ x, d }) => box(x, d, 0.04, 0.04)),
];

export interface Door { /** Place among the plan's doors. */ index: number; /** 1 right, -1 left. */ side: 1 | -1; /** Metres from whoever asked. */ away: number }
/** Between the open leaves of a door, with a little to spare so that nobody brushes the poles beside it. Where they fold up in the opening, that is reckoned from them. */
const within = (d: DoorPlan, back: number) => { const [a, b] = between(d), spare = (d.fold ? 0.03 : 0.07) + SLIM; return back > a + spare && back < b - spare; };
/** How far along the tram it is to there for somebody right in front of the opening. */
const beside = (d: DoorPlan, back: number): number | undefined => { const [a, b] = between(d), spare = (d.fold ? 0.03 : 0.07) + SLIM + 0.005; return back > a && back < b ? Math.max(a + spare, Math.min(b - spare, back)) - back : undefined; };
const middle = (d: DoorPlan) => { const [a, b] = between(d); return (a + b) / 2; };
interface Somebody { x: number; y: number; z: number; yaw: number }

export class Aboard {
  /** In the tram, or still in one of its doorways. */
  inside = false;
  x = 0; back = 0;
  /** The side on which the doors open, and how far they are, 0 to 1. */
  side: 1 | -1 = 1;
  gap = 0;
  /** How far the door to the cab is open, 0 to 1. Its leaf then stands out in the saloon, and one walks round it. */
  leaf = 0;
  private readonly lies: Frame[];
  private readonly spot = { x: 0, y: 0, z: 0, yaw: 0 };
  private readonly boxes: readonly Box[];
  private readonly narrow: (readonly [number, number])[];
  /** How far to the side one gets between the walls. */
  private readonly inner: number;

  constructor(readonly plan: Plan = SL18) {
    this.lies = frames(plan); this.boxes = boxes(plan); this.inner = plan.half - WALL - SLIM;
    this.narrow = plan.sections.slice(1).map((s, i) => [plan.sections[i].to - NECK, s.from + NECK]);
  }

  /** Can one stand here? */
  free(x: number, back: number): boolean { return this.clear(x, back) && this.toLeaf(x, back) >= SLIM; }
  /** Can one step there from where one is? Always away from the leaf, so that nobody is caught behind it. */
  private onto(x: number, back: number): boolean { return this.through(x, back) && this.clear(x, back) && this.toLeaf(x, back) >= Math.min(SLIM, this.toLeaf(this.x, this.back) - 1e-6); }
  /** In or out of the cab only by its doorway, however long the step. */
  private through(x: number, back: number): boolean { const { booth } = this.plan; return !booth || booth.holds(x, back) === booth.holds(this.x, this.back) || booth.fits((x + this.x) / 2, (back + this.back) / 2); }
  /** On the driver's side of the door to the cab, where there is room to stand there. */
  get inCab(): boolean { return this.inside && !!this.plan.booth?.holds(this.x, this.back); }
  private toLeaf(x: number, back: number): number { return this.leaf > 0 || this.plan.booth ? awayFromLeaf(this.plan.gate, this.leaf, x, back) : Infinity; }
  /** Would the door to the cab, once it is open, cut somebody here off from the way to the seat, and so from the rest of the saloon? */
  cornered(): boolean {
    const { x, back, leaf, plan: { up: [ux, ud], gate } } = this, step = 0.04, seen = new Set<string>(), todo: [number, number][] = [[0, 0]], far = gate?.clear[1];
    if (far === undefined || back > far + 0.6 || this.inCab) return false;
    this.leaf = 1;
    let way = false;
    while (!way && todo.length) {
      const [i, j] = todo.pop()!, px = x + i * step, pb = back + j * step, key = `${i} ${j}`;
      if (pb > far + 0.6 || seen.has(key) || !this.free(px, pb) || Math.abs(px) > this.inner) continue;
      seen.add(key); way = Math.hypot(px - ux, pb - ud) < step;
      todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
    this.leaf = leaf;
    return !way;
  }
  /** The same but for the door to the cab. */
  private clear(x: number, back: number): boolean {
    if (back < this.plan.first || back > this.plan.last) return false;
    const off = Math.abs(x), { booth } = this.plan;
    if (booth) { // the cab is another room until its door stands open
      const cab = booth.holds(x, back);
      if (cab !== booth.holds(this.x, this.back) && this.leaf < 0.5) return false;
      if (booth.fits(x, back)) return true;
      if (cab) return false;
    }
    if (off > this.inner) return this.gap >= AJAR && x * this.side > 0 && !!this.doorway(back);
    if (off > GANGWAY - SLIM && this.narrow.some(([a, b]) => back > a && back < b)) return false;
    for (const o of this.boxes) if (x > o.x0 && x < o.x1 && back > o.b0 && back < o.b1) return false;
    return true;
  }
  private doorway(back: number) { return this.plan.doors.find((d) => within(d, back) && opens(d, this.side)); }

  /** Where that is in the world, on the floor, and which way is ahead there. Between sections it is a mix of the two. */
  at(x: number, back: number, to: { x: number; y: number; z: number; yaw: number } = { x: 0, y: 0, z: 0, yaw: 0 }, h = this.plan.floor(x, back)) {
    const { sections } = this.plan, last = sections.length - 1;
    let i = 0;
    while (i < last && back > sections[i + 1].from) i++;
    const a = this.lies[i], end = sections[i].to;
    put(a, x, back - sections[i].centre, h, to);
    if (i === last || back <= end) return to;
    const b = this.lies[i + 1], t = (back - end) / (sections[i + 1].from - end), { x: ax, y: ay, z: az } = to;
    put(b, x, back - sections[i + 1].centre, h, to);
    to.x = ax + (to.x - ax) * t; to.y = ay + (to.y - ay) * t; to.z = az + (to.z - az) * t;
    to.yaw = a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * t;
    return to;
  }
  /** How high the floor is in the world, so far from whoever is in here. */
  under(ox: number, oz: number): number { const { yaw } = this.at(this.x, this.back), c = Math.cos(yaw), s = Math.sin(yaw); return this.at(this.x + ox * c - oz * s, this.back + ox * s + oz * c).y; }
  /** How much the tram climbs there. */
  climbs(back: number): number { const { sections } = this.plan; let i = 0; while (i < sections.length - 1 && back > sections[i + 1].from) i++; return this.lies[i].pitch; }
  /** The other way round: the place in the tram of somewhere in the world beside one of its sections, and how far above the floor, which is `h` high there. */
  private from(p: { x: number; y: number; z: number }, section: number, h: number): { x: number; back: number; above: number } {
    const f = this.lies[section], ox = p.x - f.x, oz = p.z - f.z, c = Math.cos(f.yaw), s = Math.sin(f.yaw);
    const z = (ox * s + oz * c - h * Math.sin(f.pitch)) / Math.cos(f.pitch);
    return { x: ox * c - oz * s, back: z + this.plan.sections[section].centre, above: p.y - (f.y + h * Math.cos(f.pitch) - z * Math.sin(f.pitch)) };
  }

  /** Where the tram now is, and what its doors do. Whoever is inside goes along, and looks the same way as before in it. */
  ride(w: Somebody, pose: (back: number) => Pose, side: number, open: boolean, dt: number): void {
    const { x, y, z, yaw } = this.at(this.x, this.back, this.spot);
    lay(pose, this.lies, this.plan);
    this.side = side < 0 ? -1 : 1;
    this.gap += Math.max(-dt / DOOR_TIME, Math.min(dt / DOOR_TIME, Number(open) - this.gap));
    if (!this.inside) return;
    const now = this.at(this.x, this.back, this.spot);
    w.x += now.x - x; w.y += now.y - y; w.z += now.z - z; w.yaw += Math.atan2(Math.sin(now.yaw - yaw), Math.cos(now.yaw - yaw));
  }
  /** The same when there is nobody to take along yet. `gap`: how far the doors are open already. */
  stand(pose: (back: number) => Pose, side: number, gap: number): void { lay(pose, this.lies, this.plan); this.side = side < 0 ? -1 : 1; this.gap = gap; this.inside = false; }

  /** Puts somebody on the floor in here. `turn` is which way they look, seen from the front of the tram: 0 is ahead. */
  enter(w: Somebody, x: number, back: number, turn: number): void {
    this.inside = true; this.x = x; this.back = back;
    const { yaw, ...to } = this.at(x, back);
    Object.assign(w, to, { yaw: yaw + turn });
  }
  /** Up from the driver's seat, through the door behind it, or to stand inside it where there is room; or with `rear` away from the desk at the back, into the saloon. */
  rise(w: Somebody, rear = false): void { const { shunt, booth, up } = this.plan; if (rear && shunt) this.enter(w, ...shunt, 0); else this.enter(w, ...(booth?.stand ?? up), Math.PI); }
  /** Where one steps back to when the door to the cab is about to move. */
  get refuge(): readonly [x: number, back: number] { const { booth, gate, up } = this.plan; return this.inCab ? booth!.stand : gate?.clear ?? up; }
  /** Past the middle of a tram with a cab at each end, on the way to the other one. */
  get past(): boolean { const { oneWay, length } = this.plan; return this.inside && !oneWay && this.back > length / 2 + PAST; }
  /** Which desk of a tram with a small one at the back is the nearest: that one? `rear` is the one in use, for whoever is outside. */
  toRear(rear: boolean): boolean { const { shunt, length } = this.plan; return !!shunt && (this.inside ? this.back > length / 2 : rear); }
  /** From now on it is all reckoned from the other end, which is just like this one. Nobody moves, and nothing does. */
  turnAbout(): void {
    const was = this.lies.map((f) => ({ ...f }));
    this.lies.forEach((f, i) => { const o = was[was.length - 1 - i]; Object.assign(f, o, { yaw: o.yaw + Math.PI, pitch: -o.pitch }); });
    this.x = -this.x; this.back = this.plan.length - this.back; this.side = this.side < 0 ? 1 : -1;
  }
  /** Just inside a door, whether it is open or not: where the tests begin. The player walks in (`step`). */
  climb(w: Somebody, { index, side }: Door): void { const { doors, first, last } = this.plan; this.enter(w, side * 0.7, Math.max(first + 0.1, Math.min(last - 0.1, middle(doors[index]))), (side * Math.PI) / 2); }

  /** Somebody outside has moved by so much: true if that took them into an open doorway. Walking past one does not. */
  step(w: Somebody, mx: number, mz: number): boolean {
    if (this.inside || this.gap < AJAR) return false;
    for (const d of this.plan.doors) {
      if (!opens(d, this.side)) continue;
      const at = this.from(w, d.section, this.plan.floor(this.side * this.plan.half, d.d));
      if (at.above > STEP || at.above < -CLIMB || at.x * this.side > IN || at.x * this.side < 0) continue;
      const { yaw } = this.lies[d.section], inwards = (mz * Math.sin(yaw) - mx * Math.cos(yaw)) * this.side, far = Math.hypot(mx, mz);
      if (inwards < far * 0.15) continue;
      if (!within(d, at.back)) { // against the edge of the opening one steps aside, as in here
        const by = inwards > far * 0.5 ? beside(d, at.back) : undefined; if (by === undefined) continue;
        const go = Math.sign(by) * Math.min(Math.abs(by), far); w.x += Math.sin(yaw) * go; w.z += Math.cos(yaw) * go; at.back += go;
        if (!within(d, at.back)) continue;
      }
      this.inside = true; this.x = at.x; this.back = at.back;
      return true;
    }
    return false;
  }

  /** Moves somebody in here by so much in the world. `room` says whether they can stand somewhere outside. Returns how far they got. */
  walk(w: Somebody, mx: number, mz: number, room: (x: number, z: number, y: number) => boolean): number {
    const { yaw, x: wx, z: wz } = this.at(this.x, this.back, this.spot), c = Math.cos(yaw), s = Math.sin(yaw), dx = mx * c - mz * s, db = mx * s + mz * c, { x, back } = this;
    this.x += this.reach(dx, 0);
    this.back += this.reach(0, db);
    // Against the corner of a seat, a pole or a door, one steps aside.
    const lostX = dx - (this.x - x), lostB = db - (this.back - back);
    if (Math.abs(lostB) > 1e-3 && Math.abs(lostB) > Math.abs(dx) * 0.5) this.x += this.aside(lostB, (by, on) => this.onto(this.x + by, this.back + on));
    else if (Math.abs(lostX) > 1e-3 && Math.abs(lostX) > Math.abs(db) * 0.5) this.back += this.aside(lostX, (by, on) => this.onto(this.x + on, this.back + by));
    const to = this.at(this.x, this.back, this.spot);
    // On the outer side of a bend the way through the bellows is longer than it is on straight track: nobody runs there.
    const far = Math.hypot(to.x - wx, to.z - wz), most = Math.hypot(mx, mz) * 1.2;
    if (far > most) { const k = most / far, nx = x + (this.x - x) * k, nb = back + (this.back - back) * k; if (this.onto(nx, nb)) { this.x = nx; this.back = nb; this.at(nx, nb, to); } }
    if (Math.abs(this.x) >= OUT) {
      if (room(to.x, to.z, to.y)) this.inside = false; else { this.x = Math.sign(this.x) * (OUT - 0.02); this.at(this.x, this.back, to); }
    }
    w.x = to.x; w.z = to.z;
    return Math.hypot(this.x - x, this.back - back);
  }
  /** How much of a short step is free. */
  private reach(dx: number, db: number): number {
    const by = dx || db, ok = (t: number) => this.onto(this.x + dx * t, this.back + db * t);
    if (!by || ok(1)) return by;
    let t = 0;
    for (let k = 0.5; k > 0.05; k /= 2) if (ok(t + k)) t += k;
    return by * t;
  }
  /** A step sideways towards the nearest way on, as long as what was lost, or nothing if there is none close by. */
  private aside(lost: number, free: (by: number, on: number) => boolean): number {
    const on = Math.sign(lost) * 0.02;
    let left = true, right = true;
    for (let by = 0.02, far = this.plan.aisle ? WIDER : ASIDE; by <= far; by += 0.02) {
      if (right &&= free(by, 0)) if (free(by, on)) return Math.min(by, Math.abs(lost));
      if (left &&= free(-by, 0)) if (free(-by, on)) return -Math.min(by, Math.abs(lost));
    }
    return 0;
  }

  /** Doors that close on somebody push them in or out, whichever is nearer. True while they do. */
  squeeze(w: Somebody, dt: number, room: (x: number, z: number, y: number) => boolean): boolean {
    const off = Math.abs(this.x), s = Math.sign(this.x);
    if (!this.inside || off <= this.inner || this.clear(this.x, this.back)) return false;
    const out = this.at(s * OUT, this.back, this.spot), outwards = off > this.plan.half && room(out.x, out.z, out.y);
    this.x = s * (outwards ? Math.min(OUT, off + SQUEEZE * dt) : Math.max(this.inner, off - SQUEEZE * dt));
    const to = this.at(this.x, this.back, this.spot);
    w.x = to.x; w.z = to.z;
    if (outwards && Math.abs(this.x) >= OUT) this.inside = false;
    return true;
  }

  /** How high one stands: on the floor, and in a doorway on the way down to `ground` outside. */
  height(ground: (x: number, z: number, y: number) => number | undefined): number {
    const off = Math.abs(this.x), { y } = this.at(this.x, this.back, this.spot);
    if (off <= this.plan.half) return y;
    const out = this.at(Math.sign(this.x) * OUT, this.back, this.spot), low = ground(out.x, out.z, y) ?? y;
    return y + (low - y) * Math.min(1, (off - this.plan.half) / (OUT - this.plan.half));
  }

  /** The nearest door to somebody in here or out there. Inside it is on the side they are on or look to. */
  door(w: Somebody): Door {
    let best: Door = { index: 0, side: 1, away: Infinity };
    const look = this.inside ? this.x - Math.sin(this.turn(w)) * 0.5 : 0;
    const { doors, half } = this.plan;
    doors.forEach((d, index) => { for (const side of [1, -1] as const) {
      if (!opens(d, side) || (this.inside && side * look < 0 && !doors.every((o) => o.side === side))) continue;
      const p = this.at(side * half, d.d, this.spot), away = this.inside ? Math.abs(this.back - d.d) : Math.hypot(p.x - w.x, p.z - w.z);
      if (away < best.away) best = { index, side, away };
    } });
    return best;
  }
  /** Which way they look, seen from the front of the tram. */
  turn(w: { yaw: number }): number { return w.yaw - this.at(this.x, this.back, this.spot).yaw; }
  /** At the door of the cab, and not with their back to it; or in the cab, where one can stand there. */
  atCab(w: Somebody, rear = false): boolean {
    const { shunt } = this.plan;
    if (rear && shunt) return this.inside && this.back > shunt[1] - 0.9 && Math.cos(this.turn(w)) < -0.3; // at the desk at the back, looking out at that end
    if (this.plan.booth) return this.inCab;
    return this.inside && this.back < this.plan.cab + 1.3 && Math.cos(this.turn(w)) > 0.3;
  }
  /** Near enough to the seat, or to the desk at the back, to sit down there, whichever way they look: whoever has just got up has their back to it. */
  bySeat(rear = false): boolean {
    const { shunt, booth, cab } = this.plan;
    return this.inside && (rear && shunt ? this.back > shunt[1] - 0.9 : booth ? this.inCab : this.back < cab + 1.3);
  }
  /** Within `far` metres of the tram. */
  close(w: Somebody, far: number): boolean {
    const { sections, half } = this.plan;
    return this.inside || sections.some((q, i) => { const p = this.from(w, i, 0.36), long = (q.to - q.from) / 2, mid = (q.from + q.to) / 2; return Math.abs(p.above) < 3 && Math.hypot(Math.max(0, Math.abs(p.x) - half), Math.max(0, Math.abs(p.back - mid) - long)) < far; });
  }
  /** The middle line, front to back, for keeping people out: every hinge, and places along each section, as some only look at the places. */
  get spine(): { x: number; y: number; z: number }[] { const { pivots, length, floor } = this.plan, main = [1.2, ...pivots, length - 1.2]; return main.flatMap((d, i) => { const n = i ? Math.ceil((d - main[i - 1]) / 1.4) : 1; return Array.from({ length: n }, (_, k) => (i ? main[i - 1] + ((d - main[i - 1]) * (k + 1)) / n : d)); }).map((d) => { const { x, y, z } = this.at(0, d); return { x, y: y - floor(0, d), z }; }); }

  /** In the saloon or under its roof: where no rain falls. */
  covers(x: number, y: number, z: number): boolean {
    const { sections, half } = this.plan;
    for (let i = 0; i < sections.length; i++) {
      const f = this.lies[i], ox = x - f.x, oz = z - f.z, c = Math.cos(f.yaw), s = Math.sin(f.yaw), b = ox * s + oz * c + sections[i].centre;
      if (y - f.y < 3.6 && Math.abs(ox * c - oz * s) < half + 0.05 && b > sections[i].from - 0.4 && b < sections[i].to + 0.4) return true;
    }
    return false;
  }
}

/** A place on the floor of a section, `z` behind its middle, where the floor is `h` high. */
function put(f: Readonly<Frame>, x: number, z: number, h: number, to: { x: number; y: number; z: number; yaw: number }): void {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw), p = Math.cos(f.pitch), q = Math.sin(f.pitch), along = h * q + z * p;
  to.x = f.x + x * c + along * s; to.y = f.y + h * p - z * q; to.z = f.z - x * s + along * c; to.yaw = f.yaw;
}
