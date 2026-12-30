/**
 * The door switch of the SL79: a small lever on the desk with three positions. Up, the doors are switched off and none opens.
 * In the middle, the driver releases them and passengers open each door themselves at its button, so only the doors somebody
 * wants open, and they close by themselves once nobody uses them. Down, all doors on the platform side open. After the drivers'
 * manual, chapter 7: a door starts to close four seconds after the last passage, and the front door, once somebody has opened it
 * from outside, stays open until the driver shuts it.
 */
import { SL79, SL95 } from './drives';
import type { Drive } from './tram';

export type DoorMode = 'off' | 'asked' | 'all';
/** From the top position to the bottom one. */
export const DOOR_MODES: readonly DoorMode[] = ['off', 'asked', 'all'];
/** The SL79's doors, all on its right (vehicle/sl79/plan.ts). */
export const SL79_DOORS = 4;
/** Seconds from the release until the first at a door has pressed its button, and a door of the SL79 stays open after the last has gone through. */
export const PRESS = 1.5, LINGER = 4;

export class DoorSwitch {
  mode: DoorMode = 'asked';
  /** Seconds each door is still wanted for: while above nought it opens, or stays open. Only counts while the doors are released. */
  readonly calls: number[];
  /** The driver has opened the doors, not the passengers: those that open stay open until the driver shuts them. */
  kept = false;
  /** Nobody sits in the driver's seat: what is open stays so, and nobody is shut in or out. */
  away = false;
  /** Only what the driver has opened by itself stands open: the other doors are not released. */
  alone = false;
  /** What the driver has done with the front door by itself, open or shut, since the doors were last all shut. */
  front?: boolean;
  /** Somebody has opened the front door from outside: it stays open until the driver shuts it. */
  private stands = false;
  /** `linger` is how long a door stays open after those who are expected at a stop, and `after` after anybody else at it. */
  constructor(readonly count: number, readonly linger = LINGER, readonly after = linger) { this.calls = Array.from({ length: count }, () => 0); }

  /**
   * `people` go through the doors at a stop, spread evenly over them from a door picked by `random`, and each takes `each`
   * seconds at a door. `on` of them get on, and so press outside. Says how long the busiest door is wanted, the time the stop then takes: 0 if nobody comes.
   */
  ask(people: number, each: number, random: () => number, on = people): number {
    const usable = this.usable, n = usable.length;
    if (people <= 0 || !n) return 0;
    const base = Math.floor(people / n), from = Math.floor(random() * n) % n;
    let longest = 0;
    for (let k = 0; k < n; k++) {
      const i = usable[(from + k) % n], here = base + (k < people - base * n ? 1 : 0);
      if (!here) continue;
      this.calls[i] = Math.max(this.calls[i], PRESS + here * each + this.linger);
      if (k < on) this.pressed(i);
      longest = Math.max(longest, this.calls[i]);
    }
    return longest;
  }
  /** The doors that passengers can open themselves. */
  get usable(): readonly number[] { return this.calls.map((_, i) => i).filter((i) => (i ? !this.alone : this.front ?? !this.alone)); }
  /** Somebody stands at a door, or walks out through it: it opens, or stays open a moment longer. */
  hold(door: number, s = this.after, outside = false): void {
    if (this.mode !== 'asked' || door < 0 || door >= this.count) return;
    this.calls[door] = Math.max(this.calls[door], s); if (outside) this.pressed(door);
  }
  /** Somebody opens a door from outside. */
  protected pressed(door: number): void { if (!door) this.stands = true; }
  /** The driver shuts the front door, or sees to the doors from here on: it no longer stays open for having been opened from outside. */
  letGo(): void { this.stands = false; }
  /** The calls run out while the doors are released, and are forgotten once they close. */
  step(dt: number, released: boolean): void {
    if (!released) { this.kept = this.alone = this.stands = false; this.front = undefined; }
    for (let i = 0; i < this.count; i++) this.calls[i] = released ? Math.max((this.kept || this.away) && this.calls[i] > 0 ? Math.min(this.calls[i], this.linger) : 0, this.calls[i] - dt) : 0;
    if (this.stands) this.calls[0] = Math.max(this.calls[0], 0.5);
  }
  /** Whether a door is to be open now. */
  open(door: number, released: boolean): boolean { return released && (!door && this.front !== undefined ? this.front : !this.alone && this.wanted(door)); }
  private wanted(door: number): boolean { return this.mode === 'all' || (this.mode === 'asked' && this.calls[door] > 0); }
  /** Any door is to be open. */
  any(released: boolean): boolean { return this.calls.some((_, i) => this.open(i, released)); }
}

/** The SL95's doors as its plan numbers them (vehicle/sl95/plan.ts), on each side from the front. The drivers' names for them are 1 to 4. The first on the right is the front door; the last on the left is the front door of the other end. */
export const SL95_DOORS = { left: [1, 3, 4, 6], right: [0, 2, 3, 5] } as const;
/** Seconds a leaf of the SL95 takes to open or close. */
const LEAF_TIME = 3;
/** Seconds its doors stay open after the last one through, or after the handle has been put back in the middle. */
export const SHUTS = 4;
/**
 * The SL95 has a door handle for each side, a grey stick: up the doors are shut, in the middle they are released, and passengers
 * open the ones they want, and down all on that side open. After the drivers' manual, chapter 7: the front door stays open once
 * somebody has opened it, until the driver shuts it; the driver can also open or shut it with a button of its own, take the other
 * three on the right out of the passengers' hands and work each by itself, and force all doors of a side open. The left side is
 * locked until a safety switch is on. `mode` only says how the doors are open while they are: shut, both handles are up.
 */
export class DoorHandles extends DoorSwitch {
  /** The side in use. */
  side: 1 | -1 = 1;
  /** The safety switch for the left side is on. */
  unlocked = false;
  /** All doors of the side were forced open. */
  forced = false;
  /** Doors on the right that only the driver opens and shuts. */
  readonly manual = new Set<number>();
  /** What the driver has done with single doors since they were all shut. */
  private readonly own = new Map<number, boolean>();
  /** How far open each door is, 0 to 1. */
  private readonly ajar: number[];
  constructor() { super(7, 2, 1); this.ajar = this.calls.map(() => 0); }

  protected override pressed(): void { /* its front door stays open whoever opens it: see step */ }
  /** The doors of the side in use. */
  get here(): readonly number[] { return this.side > 0 ? SL95_DOORS.right : SL95_DOORS.left; }
  override get usable(): readonly number[] { return this.here.filter((i) => !this.manual.has(i)); }
  override open(door: number, released: boolean): boolean {
    if (!released) return false;
    const own = this.own.get(door); if (own !== undefined) return own;
    if (this.alone || !this.here.includes(door)) return false;
    if (this.forced) return door !== SL95_DOORS.left[3]; // the front door of the other end stays shut
    return !this.manual.has(door) && super.open(door, released);
  }
  /** The driver opens or shuts one door. Says whether it is open now. */
  work(door: number, released: boolean): boolean { const to = !this.open(door, released); this.own.set(door, to); if (!to) this.calls[door] = 0; return to; }
  /** Whether the driver has left a door open by hand. */
  get worked(): boolean { return [...this.own.values()].some(Boolean); }
  /** The driver has gone to the other cab while it rolls: counted from there, the doors are the other way round, and so are the sides. What is open stays open. */
  flip(): void {
    const last = this.count - 1, open = this.calls.map((_, i) => i).filter((i) => this.open(i, true)), manual = [...this.manual];
    this.side = this.side < 0 ? 1 : -1; this.calls.reverse(); this.ajar.reverse(); this.manual.clear(); this.own.clear();
    for (const i of manual) this.manual.add(last - i);
    for (const i of open) this.own.set(last - i, true);
  }
  /** A door is given back to the passengers, and shuts unless somebody wants it. */
  giveBack(door: number): void { this.manual.delete(door); this.own.delete(door); }
  override step(dt: number, released: boolean): void {
    const front = SL95_DOORS.right[0], stays = released && !this.alone && this.calls[front] > 0;
    super.step(dt, released);
    if (stays) this.calls[front] = Math.max(this.calls[front], 0.5); // the front door waits for the driver
    if (!released) { this.own.clear(); this.forced = this.alone = false; }
    for (let i = 0; i < this.count; i++) this.ajar[i] = this.open(i, released) ? Math.min(1, this.ajar[i] + dt / LEAF_TIME) : Math.max(0, this.ajar[i] - dt / LEAF_TIME);
  }
  /** Whether a door is not quite shut, as the lamps on the desk say. */
  isAjar(door: number): boolean { return this.ajar[door] > 0; }
}

/** The trams whose doors open one by one: the SL79 with a door switch, and the SL95 with its two handles. */
export const switchFor = (d: Drive): DoorSwitch | undefined => (d === SL79 ? new DoorSwitch(SL79_DOORS) : d === SL95 ? new DoorHandles() : undefined);
