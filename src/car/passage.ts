/**
 * Up from the driver's seat, through the door behind it and into the saloon, or the other way: the course of the eyes, and of the door.
 * Where there is room to stand in the cab (`Plan.booth`) it is only up from the seat, or down into it, and the door is left alone.
 * Where the driver's place has no door (`Plan.out`) it goes through the gap beside the seat.
 * Numbers only, in the frame of the tram (`x` to the right, `d` metres back from the nose), so it holds on slopes and in bends too.
 * Both ends are exactly the view from the seat and that of somebody who stands in the saloon; main.ts puts the camera there.
 */
import { takes } from '../vehicle/gate';
import type { Booth, Plan } from '../vehicle/plan';

export interface Pose {
  x: number; d: number;
  /** How high the eyes are: so much over the rails along with the tram, and so much more straight up. */ base: number; up: number;
  /** 0 is towards the nose, more than 0 to the left. */ turn: number; pitch: number;
  /** 1 while the head leans with the tram, as in the seat, 0 while it is held upright, as on foot. */ hold: number;
  /** How far open the door is. */ door: number;
}
export type Noise = 'seat' | 'open' | 'step';
/** When the door begins to open, and how long it takes. */
interface Swing { opens: number; takes: number }
interface View { turn: number; pitch: number }
type Key = Omit<Pose, 'door'> & { t: number };

/** The driver's eyes in the seat, and how far down they look there, at the desk at the back too (vehicle.ts, main.ts). */
export const SEAT = { eye: 2.2, down: 0.1, rear: 0.3 } as const;
const EYE = 1.65, PACE = 1.35; // metres: the eyes of somebody who stands (walker.ts), and how far they get in a second
const near = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const CHANNELS = ['x', 'd', 'base', 'up', 'turn', 'pitch', 'hold'] as const;

export class Passage {
  readonly seconds: number;
  private readonly slopes: Record<(typeof CHANNELS)[number], number[]>;

  /** Without `opens` the door stays as open as it `was`. */
  constructor(private readonly keys: readonly Key[], private readonly swing: Swing | undefined, private readonly was: number, readonly noises: readonly { t: number; what: Noise }[]) {
    this.seconds = keys[keys.length - 1].t;
    // Smooth through every key, still at both ends, and never beyond what the keys say.
    this.slopes = Object.fromEntries(CHANNELS.map((c) => {
      const by = keys.slice(1).map((k, i) => (k[c] - keys[i][c]) / (k.t - keys[i].t));
      return [c, keys.map((_, i) => { const a = by[i - 1], b = by[i]; return a === undefined || b === undefined || a * b <= 0 ? 0 : (2 * a * b) / (a + b); })];
    })) as typeof this.slopes;
  }
  at(t: number): Pose {
    const { keys } = this, time = Math.min(this.seconds, Math.max(0, t)); let i = 0; while (i < keys.length - 2 && time > keys[i + 1].t) i++;
    const a = keys[i], b = keys[i + 1], h = b.t - a.t, u = (time - a.t) / h, v = 1 - u, out = { door: this.door(time) } as Pose;
    for (const c of CHANNELS) out[c] = v * v * (1 + 2 * u) * a[c] + u * u * (3 - 2 * u) * b[c] + h * u * v * (v * this.slopes[c][i] - u * this.slopes[c][i + 1]);
    return out;
  }
  private door(t: number): number {
    const { swing, was } = this;
    return swing ? Math.max(was, Math.min(1, (t - swing.opens) / swing.takes)) : was;
  }
}

const seat = (plan: Plan, { turn, pitch }: View, t: number): Key => ({ t, x: plan.eye[0], d: plan.eye[1], base: SEAT.eye, up: 0, turn, pitch, hold: 1 });
const foot = (plan: Plan, x: number, d: number, turn: number, pitch: number, t: number, eye = EYE): Key => ({ t, x, d, base: plan.floor(x, d), up: eye, turn, pitch, hold: 0 });
/** On the way: eyes so high over the rails, held `hold` as in the seat. */
const step = ([x, d, eye]: readonly [number, number, number], turn: number, pitch: number, hold: number, t: number): Key => ({ t, x, d, base: eye - EYE * (1 - hold), up: EYE * (1 - hold), turn, pitch, hold });

/** Out of the seat, to stand beside it with the face to the door, as `Aboard.rise` puts them. */
function offSeat(plan: Plan, booth: Booth, from: View, door: number): Passage {
  const round = (from.turn > 0.6 ? 1 : -1) * Math.PI, [x, d] = booth.stand;
  return new Passage([seat(plan, from, 0), step(booth.rise, from.turn + (round - from.turn) * 0.35, -0.2, 0.7, 0.65), foot(plan, x, d, round, 0, 1.55)], undefined, door, [{ t: 0.05, what: 'seat' }, { t: 0.75, what: 'step' }, { t: 1.2, what: 'step' }]);
}
/** And down into it, from a place in the cab. */
function ontoSeat(plan: Plan, booth: Booth, from: View & { x: number; d: number; eye?: number }, door: number): Passage {
  const turn = near(from.turn), [rx, rd] = booth.rise, t = Math.max(0.5, Math.hypot(rx - from.x, rd - from.d) / PACE, Math.abs(turn) / 3.6);
  return new Passage([foot(plan, from.x, from.d, turn, from.pitch, 0, from.eye), step(booth.rise, turn * 0.25, -0.25, 0.7, t), seat(plan, { turn: 0, pitch: -SEAT.down }, t + 0.6)], undefined, door, [{ t: t * 0.4, what: 'step' }, { t: t + 0.3, what: 'seat' }]);
}

/**
 * Out of a seat with no door behind it: up, sideways through the gap beside it, and back along the entrance to where `Aboard.rise` puts
 * them. The gap is on the right, so they turn that way round, whichever way they looked.
 */
function offOpenSeat(plan: Plan, out: Out, from: View, door: number): Passage {
  const [rise, gap, beside, past] = out, turn = (share: number) => from.turn + (-Math.PI - from.turn) * share, at = [0, 0.6, 1.05, 1.4, 2.15, 2.6];
  return new Passage([
    seat(plan, from, 0), step(rise, turn(0.24), -0.22, 0.75, at[1]), step(gap, turn(0.52), -0.28, 0.2, at[2]),
    foot(plan, ...beside, turn(0.74), -0.2, at[3]), foot(plan, ...past, turn(0.98), -0.06, at[4]), foot(plan, ...plan.up, -Math.PI, 0, at[5]),
  ], undefined, door, [{ t: 0.05, what: 'seat' }, ...at.slice(2).map((t) => ({ t: t - 0.05, what: 'step' as const }))]);
}
type Out = NonNullable<Plan['out']>;
/** The places on the way back to such a seat, from here on. */
const wayIn = ({ out, up }: Plan, d: number): (readonly [number, number])[] => { const [, , beside, past] = out!; return d > up[1] + 0.1 ? [up, past, beside] : d > past[1] + 0.05 ? [past, beside] : [beside]; };
/** And back into it. */
function ontoOpenSeat(plan: Plan, [rise, gap]: Out, from: View & { x: number; d: number; eye?: number }, door: number): Passage {
  const keys: Key[] = [foot(plan, from.x, from.d, near(from.turn), from.pitch, 0, from.eye)], noises: { t: number; what: Noise }[] = [];
  const walk = (to: Key, least: number) => { const was = keys[keys.length - 1], t = was.t + Math.max(least, Math.hypot(to.x - was.x, to.d - was.d) / PACE, Math.abs(to.turn - was.turn) / 3.2); for (let s = was.t + 0.25; s < t; s += 0.5) noises.push({ t: s, what: 'step' }); keys.push({ ...to, t }); };
  for (const [x, d] of wayIn(plan, from.d)) walk(foot(plan, x, d, 0, -0.12, 0), 0.3);
  // Sideways in, with the face a little to the desk's side of the way they go.
  walk(step(gap, 0.3, -0.3, 0.2, 0), 0.4); walk(step(rise, 0.15, -0.25, 0.75, 0), 0.45); walk(seat(plan, { turn: 0, pitch: -SEAT.down }, 0), 0.6);
  return new Passage(keys, undefined, door, [...noises, { t: keys[keys.length - 1].t - 0.3, what: 'seat' }]);
}
/** Where one goes first on the way to the driver's seat, and from where all of it is watched: in front of the door while that is shut. */
export function towards(plan: Plan, d: number, door: number): readonly [x: number, d: number] {
  return plan.out ? wayIn(plan, d)[0] : plan.gate && door < 1 ? plan.gate.clear : plan.up;
}

/** Out of the seat, from whichever way the driver looks, and round by the side they look to already. Ends in the saloon with the back to the cab, as `Aboard.rise` puts them. */
export function getUp(plan: Plan, from: View, door: number): Passage {
  if (plan.booth) return offSeat(plan, plan.booth, from, door);
  if (plan.out) return offOpenSeat(plan, plan.out, from, door);
  const gate = plan.gate!, [rise, stand, through] = gate.way!, side = Math.abs(from.turn) > 0.6 ? Math.sign(from.turn) : stand[0] < plan.eye[0] ? 1 : -1, round = side * Math.PI, shut = door < 1, [ux, ud] = plan.up;
  // The door begins to move as the face comes round to it. It turns away from them, so they need not wait for all of it.
  const opens = 0.95, go = shut ? opens + takes(gate) * 0.62 : 1.2, last = go + 0.62;
  return new Passage([
    seat(plan, from, 0), step(rise, from.turn + (round - from.turn) * 0.3, -0.22, 0.75, 0.55), step(stand, round * 0.94, -0.32, 0.25, go),
    step(through, round, -0.2, 0, last), foot(plan, ux, ud, round, 0, last + 0.75),
  ], shut ? { opens, takes: takes(gate) } : undefined, door, [{ t: 0.05, what: 'seat' }, ...(shut ? [{ t: opens, what: 'open' as const }] : []), { t: go + 0.1, what: 'step' }, { t: last + 0.05, what: 'step' }, { t: last + 0.55, what: 'step' }]);
}
/** Back into it, from a place in the saloon. `eye` is how high the eyes are over the floor there. */
export function sitDown(plan: Plan, from: View & { x: number; d: number; eye?: number }, door: number): Passage {
  if (plan.booth) return ontoSeat(plan, plan.booth, from, door);
  if (plan.out) return ontoOpenSeat(plan, plan.out, from, door);
  const gate = plan.gate!, [rise, stand, through] = gate.way!, { clear } = gate, long = takes(gate), shut = door < 1, keys: Key[] = [foot(plan, from.x, from.d, near(from.turn), from.pitch, 0, from.eye)], noises: { t: number; what: Noise }[] = [];
  let t = 0, x = from.x, d = from.d, opens: number | undefined;
  const walk = (to: Key, least: number) => { const far = Math.hypot(to.x - x, to.d - d); t += Math.max(least, far / PACE, Math.abs(to.turn - keys[keys.length - 1].turn) / 3.2); keys.push({ ...to, t }); x = to.x; d = to.d; for (let s = t - far / PACE + 0.2; s < t; s += 0.5) noises.push({ t: Math.max(0.05, s), what: 'step' }); };
  if (shut) { // up to it, or back out of its way, and wait a moment while it opens
    walk(foot(plan, clear[0], clear[1], 0, -0.12, 0), 0.35);
    opens = Math.max(0.05, t - 0.1); noises.push({ t: opens, what: 'open' });
    t = opens + long * 0.8; keys.push({ ...keys[keys.length - 1], t });
  } else if (d > through[1] + 0.75) walk(foot(plan, through[0], through[1] + 0.6, 0, -0.12, 0), 0.35);
  walk(step(through, 0, -0.18, 0, 0), 0.5); walk(step(stand, 0, -0.25, 0.25, 0), 0.5); walk(step(rise, 0, -0.25, 0.75, 0), 0.4); walk(seat(plan, { turn: 0, pitch: -SEAT.down }, 0), 0.6);
  noises.push({ t: t - 0.3, what: 'seat' });
  return new Passage(keys, opens === undefined ? undefined : { opens, takes: long }, door, noises.sort((a, b) => a.t - b.t));
}
/** The desk at the back has no door: one gets up and turns round (`away`), or goes to it and turns to the rear window. */
export function atRear(plan: Plan, from: View & { x: number; d: number; eye?: number }, away: boolean): Passage {
  const [x, d] = plan.shunt!, desk = (view: View, t: number): Key => ({ ...seat(plan, view, t), x, d });
  if (away) { const start = near(from.turn - Math.PI) + Math.PI; return new Passage([desk({ turn: start, pitch: from.pitch }, 0), { ...foot(plan, x, d, start * 0.62, -0.15, 0.7) }, foot(plan, x, d, 0, 0, 1.4)], undefined, 0, [{ t: 0.05, what: 'seat' }, { t: 0.6, what: 'step' }, { t: 1.1, what: 'step' }]); }
  const turn = near(from.turn), end = turn < 0 ? -Math.PI : Math.PI, t = Math.max(0.6, Math.hypot(from.x - x, from.d - d) / PACE, Math.abs(end - turn) / 3.2);
  return new Passage([foot(plan, from.x, from.d, turn, from.pitch, 0, from.eye), foot(plan, x, d, end, -0.2, t), desk({ turn: end, pitch: -SEAT.rear }, t + 0.55)], undefined, 0, [{ t: t * 0.5, what: 'step' }, { t: t + 0.3, what: 'seat' }]);
}

/** Is there room to go straight there from a place in the saloon, and is it near enough to be worth watching? */
export function canWalkTo(free: (x: number, d: number) => boolean, from: { x: number; d: number }, to: readonly [number, number], most = 4): boolean {
  const far = Math.hypot(to[0] - from.x, to[1] - from.d), n = Math.ceil(far / 0.08);
  if (far > most) return false;
  for (let i = 0; i <= n; i++) { const t = n ? i / n : 0; if (!free(from.x + (to[0] - from.x) * t, from.d + (to[1] - from.d) * t)) return false; }
  return true;
}
