/**
 * Pulling oneself up over an edge, or over a low thing with one hand on it: how an edge is found, and where eyes, hands and feet are at every moment. All
 * of it is told from the edge, as metres in over it, up from it and along it, so that it may lie on something that moves. No graphics here.
 */
import { put, within, type Block, type Spot, type Tops } from './tops';

/** Edges over the feet, metres: lower ones are jumped or stepped onto, and higher ones nobody reaches; up to where one hand and a foot are enough; and how high they may be on a vehicle: the roof of a metro train is 2.69 over the platform. */
export const EDGE = { low: 0.5, high: 2.5, vault: 1.15, train: 2.74 };
/** How high over the feet hands reach without a jump, and how far ahead the edge may be. */
export const ARMS = 2.0, AHEAD = 0.95;
/** Fences are looked for at heights so far apart, metres. */
const RUNG = 0.11;
/** Whatever goes faster than this is not climbed onto, m/s. */
const SLOW = 2.5;
/** So close together no railing slips between, metres up and to the side of whoever goes in over an edge: one line through the middle may pass between its bars. */
const MESH = [0.2, 0.42, 0.65, 0.9, 1.15].flatMap((h) => [-0.18, -0.12, -0.06, 0, 0.06, 0.12, 0.18].map((k) => [h, k] as const));
const EYE = 1.65, FRONT = 0.34, WIDE = 0.2, STEP = 0.05, SAME = 0.09;
/** A hand goes on whatever is higher than this, metres, and the eyes are so far over it then, so that the arm gets there. */
const HAND = 0.7, LOW = 0.8;
/** Over something too thin to stand on: how far down one lets oneself, and how fast one goes on, m/s. */
const DOWN = 3, ON = 1.3;

export interface Edge {
  /** Its middle, right ahead, and the way in over it. */ x: number; y: number; z: number; dx: number; dz: number;
  /** Where each hand takes hold, the left one first: along it, in and up. */ grips: readonly [Grip, Grip];
  /** Where one stands afterwards: so far in, and up. Or `over` it, where there is nothing to stand on. */ stand: number; up: number; over: boolean; /** How far up a ledge in front of it is, for the feet. */ rest?: number;
  /** What it belongs to. */ on: Block;
}
interface Grip { s: number; u: number; v: number }
export interface Town { /** Room there for somebody on foot, by the walls of the town. */ free(x: number, z: number, y: number): boolean; /** The ground there. */ ground(x: number, z: number, y: number): number | undefined }

/** The edge right ahead that somebody at `w` can get up on, looking for one from `low` to `high` metres over their feet. Of several within reach it is the highest: the platform, and not the cover of the third rail in front of it. On a vehicle it may be up to `most`. */
export function findEdge(tops: Tops, w: Spot, dx: number, dz: number, low: number, high: number, town: Town, most = high): Edge | undefined {
  const at = (s: number, side = 0) => [w.x + dx * s - dz * side, w.z + dz * s + dx * side] as const, tried: number[] = []; let best: Edge | undefined;
  let before = tops.levels(...at(0), w.y + low - SAME, w.y + most + SAME);
  for (let s = STEP; s <= AHEAD; s += STEP) {
    const here = tops.levels(...at(s), w.y + low, w.y + most);
    for (const top of here) {
      if (top.y > w.y + high && !top.on.holder) continue;
      if ((best && top.y < best.y + 0.1) || before.some((b) => Math.abs(b.y - top.y) < SAME) || tried.some((y) => Math.abs(y - top.y) < 0.02)) continue; // it goes on over one's head
      tried.push(top.y); best = edgeAt(tops, w, dx, dz, s, top.y, town) ?? best;
    }
    before = here;
  }
  return best ?? thin(tops, w, dx, dz, low, high, town);
}
/** A fence or a pane, whose top is only a line: found by looking straight ahead, higher and higher. One gets over it, but not up on it. */
function thin(tops: Tops, w: Spot, dx: number, dz: number, low: number, high: number, town: Town): Edge | undefined {
  const look = (up: number, side = 0) => { const x = w.x - dz * side, z = w.z + dx * side, hit = tops.meets({ x, y: w.y + up, z }, { x: x + dx * AHEAD, y: w.y + up, z: z + dz * AHEAD }); return hit && { d: hit.t * AHEAD, on: hit.on }; };
  const top = (side: number): { up: number; d: number; on: Block } | undefined => {
    let up = low, hit = look(up, side), free = 0; if (!hit) return undefined;
    while (up < high) { const next = look(up + RUNG, side); if (!next || next.d > hit.d + 0.15) { free = up + RUNG; break; } hit = next; up += RUNG; } if (!free) return undefined;
    for (let i = 0; i < 5; i++) { const m = (up + free) / 2, there = look(m, side); if (there && there.d < hit.d + 0.15) { up = m; hit = there; } else free = m; } return { up, ...hit };
  };
  const mid = top(0), left = mid && top(-WIDE), right = left && top(WIDE); if (!mid || !left || !right || Math.abs(left.up - mid.up) > 0.12 || Math.abs(right.up - mid.up) > 0.12) return undefined;
  return build(tops, w, dx, dz, mid.d, w.y + mid.up, mid.on, [{ s: -WIDE, d: left.d }, { s: WIDE, d: right.d }], [left.up - mid.up, right.up - mid.up], town);
}
/** Where something about as high as `y` begins, along a line ahead. */
function begins(tops: Tops, x: number, z: number, dx: number, dz: number, from: number, to: number, y: number, near = 0.12): number | undefined {
  const there = (s: number) => tops.top(x + dx * s, z + dz * s, y + near, y - near) !== undefined; if (there(from)) return undefined;
  let s = from; while (s < to && !there(s)) s += STEP / 2; if (s >= to + STEP / 2 || !there(s)) return undefined;
  let a = s - STEP / 2; for (let i = 0; i < 7; i++) { const m = (a + s) / 2; if (there(m)) s = m; else a = m; } return s;
}
function edgeAt(tops: Tops, w: Spot, dx: number, dz: number, s: number, high: number, town: Town): Edge | undefined {
  const mid = begins(tops, w.x, w.z, dx, dz, Math.max(0, s - STEP * 1.5), s + STEP, high); if (mid === undefined) return undefined;
  // Along it to both sides, which also tells how it runs; as wide as the shoulders, or nearer where it is short.
  let sides: { s: number; d: number }[] | undefined;
  for (const wide of [WIDE, 0.12]) { const found = [-wide, wide].map((k) => ({ s: k, d: begins(tops, w.x - dz * k, w.z + dx * k, dx, dz, Math.max(-0.1, mid - 0.4), mid + 0.4, high) })); if (found.every((f) => f.d !== undefined)) { sides = found as { s: number; d: number }[]; break; } }
  if (!sides) return undefined;
  const top = tops.top(w.x + dx * (mid + 0.015), w.z + dz * (mid + 0.015), high + 0.12, high - 0.12); return top && build(tops, w, dx, dz, mid, top.y, top.on, sides, undefined, town);
}
/** What is known of an edge put together, if one can get up there. `high` is how much higher it is at each hand, where that has been seen. */
function build(tops: Tops, w: Spot, dx: number, dz: number, mid: number, y: number, on: Block, sides: readonly { s: number; d: number }[], high: readonly number[] | undefined, town: Town): Edge | undefined {
  const turn = Math.atan2(sides[1].d - sides[0].d, sides[1].s - sides[0].s); if (Math.abs(turn) > 1) return undefined;
  const c = Math.cos(turn), q = Math.sin(turn), ix = dx * c + dz * q, iz = dz * c - dx * q; // the way in, square to it
  const x = w.x + dx * mid, z = w.z + dz * mid;
  const v = on.speed({ x, y, z }); if (Math.hypot(v.x, v.y, v.z) > SLOW) return undefined;
  const near = (u: number, up: number, k = 0) => ({ x: x + ix * u - iz * k, y: y + up, z: z + iz * u + ix * k }), eye = { x: w.x, y: w.y + EYE, z: w.z }, start = eye.y - y, hang = hangs(start);
  // The way of the head: up in front of it, and in over it, with the chest and the shins behind.
  const a = near(-FRONT + 0.06, hang), b = near(-0.26, 0.62), clear = (stand: number, up: number) => tops.clearWay(eye, a) && tops.clearWay(a, b) && tops.clearWay({ ...a, y: Math.min(a.y, y + 0.1) }, near(-0.26, 1)) && [0.3, 0.75, 1.2].every((h) => tops.clearWay(near(-0.2, h), near(stand, up + h))) && [-WIDE, WIDE].every((k) => tops.clearWay(near(-0.2, 0.6, k), near(stand, up + 0.6, k)))
    && MESH.every(([h, k]) => tops.clearWay(near(-0.2, h, k), near(stand, up + h, k)));
  const grips = sides.map((f, i) => { const px = w.x - dz * f.s + dx * f.d - x, pz = w.z + dx * f.s + dz * f.d - z, u = px * ix + pz * iz, k = pz * ix - px * iz, t = tops.top(x + px + ix * 0.02, z + pz + iz * 0.02, y + 0.14, y - 0.14); return { s: k, u, v: high?.[i] ?? (t?.y ?? y) - y }; }) as [Grip, Grip];
  const foot = near(-0.24, 0), ledge = tops.top(foot.x, foot.z, y - 0.4, w.y + 0.1), edge = { x, y, z, dx: ix, dz: iz, grips, on, rest: ledge && ledge.y - y };
  if (!high) for (const stand of [0.42, 0.32, 0.22, 0.13]) {
    const p = near(stand, 0), t = tops.top(p.x, p.z, y + 0.32, y - 0.3); if (!t || (stand < 0.2 && !tops.top(p.x + ix * 0.08, p.z + iz * 0.08, y + 0.32, y - 0.3))) continue;
    if (tops.room(p.x, p.z, t.y) && town.free(p.x, p.z, t.y) && clear(stand, t.y - y)) return { ...edge, stand, up: t.y - y, over: false };
  }
  for (const stand of [0.55, 0.75]) {
    const p = near(stand, 0), g = town.ground(p.x, p.z, y), t = tops.top(p.x, p.z, y + 0.1), down = Math.max(g ?? -Infinity, t?.y ?? -Infinity); if (g === undefined || y - down < 0.25 || y - down > DOWN) continue;
    if (tops.room(p.x, p.z, down) && tops.room(p.x, p.z, y) && town.free(p.x, p.z, down) && clear(stand, 0)) return { ...edge, stand, up: 0.02, over: true };
  }
  return undefined;
}
/** How high the eyes are over the edge while one hangs: with straight arms, unless one stands on something. */
const hangs = (start: number) => Math.max(-0.3, Math.min(0.45, start));

type Keys = readonly (readonly [t: number, value: number])[];
/** A smooth way through all the keys that never goes past one, beginning as fast as `v0`. */
export function curve(keys: Keys, v0 = 0): (t: number) => number {
  const n = keys.length, slope = keys.slice(1).map(([t, y], i) => (y - keys[i][1]) / (t - keys[i][0])), m = keys.map((_, i) => (i === 0 || i === n - 1 ? 0 : slope[i - 1] * slope[i] <= 0 ? 0 : (2 * slope[i - 1] * slope[i]) / (slope[i - 1] + slope[i])));
  m[0] = slope[0] * v0 > 0 ? Math.sign(v0) * Math.min(Math.abs(v0), 3 * Math.abs(slope[0])) : 0;
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1]; let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++; const [a, y0] = keys[i], [b, y1] = keys[i + 1], h = b - a, k = Math.min(1, (t - a) / h), k2 = k * k, k3 = k2 * k;
    return y0 * (2 * k3 - 3 * k2 + 1) + m[i] * h * (k3 - 2 * k2 + k) + y1 * (3 * k2 - 2 * k3) + m[i + 1] * h * (k3 - k2);
  };
}

export interface Reaching extends Spot { /** How much it holds on, 0 to 1, and how much of its weight it pushes down with, 0 while it hangs. */ holds: number; pushes: number }
/** All of somebody at one moment, in the world. */
export interface Posture { eye: Spot; /** Which way the body faces, and how far it leans that way. */ yaw: number; lean: number; feet: readonly [Spot & { pitch: number }, Spot & { pitch: number }]; hands: readonly [Reaching, Reaching]; /** How far the eyes look up by themselves. */ nod: number }

export class Climb {
  t = 0;
  /** All of it, without the time one chooses to hang there. */
  readonly seconds: number;
  /** While one can hang there, and let go. */
  readonly hang?: readonly [from: number, to: number];
  /** The edge as its holder has it: the place, and the way in. */
  private readonly own = { x: 0, y: 0, z: 0 }; private readonly way = { x: 0, y: 0, z: 0 }; private on: Block; readonly now = { x: 0, y: 0, z: 0, dx: 0, dz: 0 };
  private readonly u: (t: number) => number; private readonly v: (t: number) => number; private readonly s: (t: number) => number; private readonly lean: (t: number) => number; private readonly nod: (t: number) => number;
  private readonly feet: readonly { u(t: number): number; v(t: number): number; pitch(t: number): number }[]; private readonly hands: readonly { holds(t: number): number; pushes(t: number): number }[];
  /** It takes only one hand and a foot, or a foot alone where it is so low that no hand gets down to it. */
  readonly vault: boolean;

  constructor(readonly edge: Edge, w: Spot, speed: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 }) {
    const { dx, dz, stand, up, over } = edge, ox = w.x - edge.x, oz = w.z - edge.z, u0 = ox * dx + oz * dz, s0 = oz * dx - ox * dz, f0 = w.y - edge.y, v0 = f0 + EYE, high = -f0, vu = speed.x * dx + speed.z * dz, end = up + EYE - (over ? 0.12 : 0);
    this.on = edge.on; Object.assign(this.now, { x: edge.x, y: edge.y, z: edge.z, dx, dz }); this.keep();
    this.vault = high <= EDGE.vault;
    if (this.vault) {
      const T = this.seconds = 0.5 + 0.28 * Math.max(0, high) / EDGE.vault, m = T * 0.5, hand = high > HAND;
      this.u = curve([[0, u0], [m, Math.max(u0, -0.1)], [T, stand]], vu); this.v = curve([[0, v0], ...(hand ? [[T * 0.3, LOW], [T * 0.52, LOW + 0.03]] as const : [[m, Math.max(0.86, (v0 + end) / 2 - 0.04)]] as const), [T, end]], speed.y); this.s = curve([[0, s0], [T, 0]]);
      this.lean = curve([[0, 0], [m * 0.9, 0.38], [T, 0]]); this.nod = curve([[0, 0], [m, -0.16], [T, 0]]);
      const step = Math.min(stand, 0.3);
      this.feet = [
        { u: curve([[0, u0], [T * 0.4, Math.max(u0, -0.26)], [T * 0.72, -0.12], [T, stand]]), v: curve([[0, f0], [T * 0.36, f0], [T * 0.74, up + 0.16], [T * 0.88, up + 0.1], [T, up]]), pitch: curve([[0, 0], [T * 0.42, -0.7], [T * 0.8, -0.4], [T, 0]]) },
        { u: curve([[0, u0], [T * 0.28, Math.max(u0, -0.2)], [T * 0.5, step], [T, over ? stand : step + 0.02]]), v: curve([[0, f0], [T * 0.32, up + 0.05], [T * 0.4, up + 0.12], [T * 0.52, up], [T, up]]), pitch: curve([[0, 0], [T * 0.25, -0.35], [T * 0.5, 0], [T, 0]]) },
      ];
      const holds = hand ? curve([[0, 0], [T * 0.3, 1], [T * 0.52, 1], [T * 0.8, 0]]) : () => 0, free = () => 0, pushes = () => 1; this.hands = [{ holds, pushes }, { holds: free, pushes }];
      return;
    }
    const k = 0.72 + 0.28 * Math.min(1, (high - EDGE.vault) / 1.1), T = this.seconds = 1.24 * k, at = (t: number) => t * k, h = hangs(v0), low = Math.max(h - EYE, f0, edge.rest ?? -Infinity), foot = Math.max(low + 0.04, f0);
    this.hang = [at(0.25), at(0.36)];
    this.u = curve([[0, u0], [at(0.24), -FRONT], [at(0.37), -FRONT], [at(0.68), -0.27], [at(0.95), stand * 0.45], [T, stand]], vu); this.v = curve([[0, v0], [at(0.24), h], [at(0.37), h - 0.015], [at(0.68), Math.max(0.62, h)], [at(0.95), 1.06], [T, end]], speed.y); this.s = curve([[0, s0], [at(0.24), 0]]);
    this.lean = curve([[0, 0], [at(0.36), 0], [at(0.68), 0.3], [at(0.9), 0.52], [T, 0]]); 
    const looks = 0.34 - (h + 0.3) * 1.3; this.nod = curve([[0, 0], [at(0.22), looks], [at(0.38), looks], [at(0.7), -0.35], [at(0.92), -0.25], [T, 0]]); // at the hands
    // One foot against the wall, the other up beside the edge and in over it, and then the first one after it.
    this.feet = [
      { u: curve([[0, u0], [at(0.24), -0.24], [at(0.37), -0.24], [at(0.6), -0.17], [at(0.94), -0.2], [at(1.08), -0.08], [T, stand]]), v: curve([[0, f0], [at(0.24), foot], [at(0.37), foot], [at(0.6), Math.max(foot, -0.92)], [at(0.92), -0.5], [at(1.06), up + 0.14], [at(1.16), up + 0.08], [T, up]]), pitch: curve([[0, 0], [at(0.2), -0.6], [at(0.4), 0.35], [at(0.66), 0.35], [at(0.95), -0.9], [T, 0]]) },
      { u: curve([[0, u0], [at(0.24), -0.27], [at(0.37), -0.27], [at(0.72), -0.3], [at(0.8), -0.2], [at(0.93), Math.min(stand, 0.16)], [T, stand]]), v: curve([[0, f0], [at(0.24), foot], [at(0.37), foot], [at(0.6), Math.max(foot, -0.7)], [at(0.79), up + 0.14], [at(0.86), up + 0.1], [at(0.94), up], [T, up]]), pitch: curve([[0, 0], [at(0.2), -0.6], [at(0.6), -0.4], [at(0.94), 0], [T, 0]]) },
    ];
    const pushes = curve([[0, 0], [at(0.42), 0], [at(0.66), 1], [T, 1]]); this.hands = [{ holds: curve([[0, 0], [at(0.04), 0.1], [at(0.2), 1], [at(0.96), 1], [at(1.14), 0], [T, 0]]), pushes }, { holds: curve([[0, 0], [at(0.03), 0.1], [at(0.19), 1], [at(0.9), 1], [at(1.08), 0], [T, 0]]), pushes }];
  }
  private keep(): void {
    const { lie } = this.on, { now, own, way } = this; if (!lie) return;
    within(lie, now.x, now.y, now.z, own); within(lie, now.x + now.dx, now.y, now.z + now.dz, way); way.x -= own.x; way.y -= own.y; way.z -= own.z;
  }
  /** The edge where it is now. False if what it was on is gone. */
  follow(tops: Tops): boolean {
    const on = tops.again(this.on), { now, own, way } = this; if (!on) return !this.on.holder; this.on = on; const { lie } = on; if (!lie) return true;
    put(lie, own.x + way.x, own.y + way.y, own.z + way.z, W); put(lie, own.x, own.y, own.z, now); const l = Math.hypot(W.x - now.x, W.z - now.z) || 1; now.dx = (W.x - now.x) / l; now.dz = (W.z - now.z) / l; return true;
  }
  get block(): Block { return this.on; }
  get done(): boolean { return this.t >= this.seconds; }
  get hanging(): boolean { return !!this.hang && this.t >= this.hang[0] && this.t <= this.hang[1]; }
  /** Time passes; whoever does not go `on` stays hanging. */
  step(dt: number, on: boolean): void { const { hang } = this; this.t = Math.min(this.seconds, !on && hang && this.t <= hang[1] ? Math.min(hang[1], this.t + dt) : this.t + dt); }
  /** How fast one goes on after it. */
  get goesOn(): number { return this.edge.over ? ON : 0; }

  private place(u: number, v: number, s: number): Spot { const { x, y, z, dx, dz } = this.now; return { x: x + dx * u - dz * s, y: y + v, z: z + dz * u + dx * s }; }
  pose(t = this.t): Posture {
    const { edge, now } = this, s = this.s(t);
    return {
      eye: this.place(this.u(t), this.v(t), s), yaw: Math.atan2(-now.dx, -now.dz), lean: this.lean(t), nod: this.nod(t),
      feet: this.feet.map((f, i) => ({ ...this.place(f.u(t), f.v(t), s + (i ? 0.1 : -0.1)), pitch: f.pitch(t) })) as unknown as Posture['feet'],
      hands: this.hands.map((h, i) => { const g = edge.grips[i]; return { ...this.place(g.u, g.v, g.s), holds: h.holds(t), pushes: h.pushes(t) }; }) as unknown as Posture['hands'],
    };
  }
}
const W: Spot = { x: 0, y: 0, z: 0 };
