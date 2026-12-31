/**
 * The floor plan of the SL95 (Oslo's 141-172, AnsaldoBreda 1999-2004, in traffic until April 2025) in plain numbers.
 *
 * Published: length 33.12, width 2.60, height 3.55, 64.98 t, all eight axles driven. Bogies, joints, doors and windows are
 * measured off the maker's general drawing. Floor 0.40 m at the double doors and 0.63 m over the bogies. The tram is the
 * same when turned half round, so a door on the right near one end is on the left near the other.
 *
 * What stands in the saloon is from photographs of 2000, 2009, 2016 and 2024, and distances along the car are judged from them
 * against the windows. Seats are two and two on both sides: over each bogie two that face each other and one row back to back with
 * them that looks at the doors, one more facing group in each end section by the bellows, and right behind each cab a row that looks
 * at its wall, back to back with the next (the photograph of 2016 shows a cushion of it). That is 72. The published number is 88, 8 of
 * them to fold down, but no photograph shows where the rest are. Opposite the single-sided doors there is open floor for prams.
 */
import { CAB_OF, rowsOf } from '../old/layout';
import { seenBy, type Gate } from '../gate';
import type { Block, Booth, DoorPlan, Plan, Seat, Stand } from '../plan';

/** How far out the sides are at the waist, so far back from the foremost point: the front piece of the body and the one with the first door come in towards the front, each in a plane of its own. Measured in photographs (nose.ts). */
const TAPER = [[0.32, 1.0], [1.3, 1.15], [2.42, 1.3]] as const;
export const sideAt = (d: number): number => { const [a, b, c] = TAPER, [p, q] = d < b[0] ? [a, b] : [b, c]; return Math.min(HALF, p[1] + ((d - p[0]) * (q[1] - p[1])) / (q[0] - p[0])); };
export const LENGTH = 33.12, HALF = 1.3, LOW = 0.4, HIGH = 0.63, CEILING = 2.62;
/** The ceiling of the saloon, higher than that of the cab: from a photograph, against the width of the car and the top of the windows. */
export const ROOF = 2.86;
/**
 * Round the driver, seen from above as [x, metres back]: the post at the end of the wall behind them, where the door hangs, the end of
 * the ticket counter that it shuts against, and how the counter runs on ahead; the pole at the other side of the way in from the front
 * door, and one with a reader for tickets by the wall. See cabwall.ts.
 */
export const GANGWAY = { post: -0.1, hinge: [-0.075, 2.44], counter: [0.185, 0.315, 1.9], ahead: [0.47, 1.05], high: 1.49, pole: 0.68, reader: -0.47 } as const;
/** The door to the cab: shut it stands at a slant, and it opens into the saloon until it is by the seats, clear of the knees there. */
export const GATE: Gate = {
  leaf: { x: [GANGWAY.hinge[0], GANGWAY.hinge[0] + 0.56], y: [HIGH + 0.02, 2.57], d: [GANGWAY.hinge[1] - 0.045, GANGWAY.hinge[1] + 0.045] },
  stands: 1.107, swings: { x: GANGWAY.hinge[0], d: GANGWAY.hinge[1], by: -3.05 }, clear: [0, 3.26], takes: 1.1,
};
/** The cab's floor, a step over that of the way in. Behind the seat is no room; beside it there is some, between it and the counter. */
export const STEP = 0.82;
const SEAT_EDGE = -0.1, LEDGE = 1.35, [, HINGE] = GANGWAY.hinge;
/** Seen by the shut door: along it from its hinges, and past it, more than 0 in the saloon. */
const byDoor = (x: number, d: number) => { const [a, b] = seenBy(GATE, 0, x, d); return [a - GANGWAY.hinge[0], b - HINGE] as const; };
/** The side of the counter towards the driver. */
const counterAt = (d: number): number => { const [, x, from] = GANGWAY.counter, [to, end] = GANGWAY.ahead; return x + ((to - x) * (from - d)) / (from - end); };
/** The seat and the counter are low, so one gets closer to them than to walls. */
export const BOOTH: Booth = {
  rise: [-0.2, 1.57, 2.34], stand: [0.12, 1.62],
  holds: (x, d) => d > 1.4 && d < HINGE && x < counterAt(d) && byDoor(x, d)[1] < 0,
  fits: (x, d) => {
    if (x < SEAT_EDGE + 0.06) return false;
    const [along, past] = byDoor(x, d);
    return (along > 0.2 && along < 0.49 && past > -0.12 && past < 0.36) || (d > LEDGE + 0.12 && d < 2.02 && x < (d > 1.79 ? GANGWAY.counter[0] : counterAt(d)) - 0.11);
  },
};
export const SECTIONS = [{ from: 0, to: 11.02, centre: 5.6 }, { from: 12.1, to: 21.02, centre: 16.56 }, { from: 22.1, to: LENGTH, centre: 27.52 }] as const;
export const PIVOTS = [11.56, 21.56], BOGIES = [4.12, 13.975, 19.145, 29];
const half: DoorPlan[] = [
  { section: 0, d: 1.75, leaf: 0.45, side: 1, single: 1, skew: { x: sideAt(1.75), yaw: Math.atan2(sideAt(2.2) - sideAt(1.3), 0.9) }, via: [[0.6, 2.12], [0.33, 2.44]] },
  { section: 0, d: 6.755, leaf: 0.625, side: -1 }, { section: 0, d: 8.26, leaf: 0.625, side: 1 },
];
const turned = (d: DoorPlan): DoorPlan => ({ ...d, section: 2 - d.section, d: LENGTH - d.d, side: d.side && (-d.side as 1 | -1), single: d.single && (-d.single as 1 | -1), via: d.via?.map(([x, v]) => [-x, LENGTH - v] as const) });
export const DOORS: readonly DoorPlan[] = [...half, { section: 1, d: 16.56, leaf: 0.625 }, ...half.map(turned).reverse()];

const X = [0.51, 0.97], right = X, left = X.map((x) => -x);
/** Rows alike on both sides, which face the rear (1) or the front (-1). */
const ahead = [right, left].flatMap((x) => [
  ...rowsOf(SECTIONS, 0, x, [[3.2, -1], [3.75, 1], [4.83, -1], [5.38, 1], [9.36, 1], [10.72, -1]]), ...rowsOf(SECTIONS, 1, x, [[12.62, 1], [14.04, -1], [14.6, 1]]),
]);
const back = ({ section, x, z, facing }: Seat): Seat => ({ section: 2 - section, x: -x, z: -z, facing: -facing as 1 | -1 });
/** Standing with the back to the windows opposite the doors, and in the bellows. */
const stands: Stand[] = ([[0.93, 6.35], [0.93, 6.85], [-0.93, 8.1], [-0.93, 8.6], [0.7, PIVOTS[0]], [-0.7, PIVOTS[0]]] as const).map(([x, d]) => ({ x, d, yaw: Math.sign(x) * (Math.PI / 2), hold: 0 }));

/** Low screens across the car beside the doors, with a pole at their end by the aisle. */
export interface Screen { section: number; side: 1 | -1; d: number; /** The plate with the buttons for the doors, a padded bar, or only the rails. */ with: 'plate' | 'pad' | 'rails'; /** Which way the doors are. */ to: 1 | -1 }
export const SCREENS: readonly Screen[] = [
  { section: 0, side: 1, d: 5.98, with: 'pad', to: 1 }, { section: 0, side: -1, d: 5.98, with: 'rails', to: 1 },
  { section: 0, side: 1, d: 9.03, with: 'plate', to: -1 }, { section: 0, side: -1, d: 9.03, with: 'pad', to: -1 },
  { section: 1, side: -1, d: 15.66, with: 'plate', to: 1 }, { section: 1, side: 1, d: 15.66, with: 'rails', to: 1 },
];
/** All of them, those of the rear half too. */
export const screensOf = (i: number): Screen[] => SCREENS.flatMap((s) => [s, { ...s, section: 2 - s.section, side: -s.side as 1 | -1, d: LENGTH - s.d, to: -s.to as 1 | -1 }]).filter((s) => s.section === i);
/** From where to where across the car those screens reach. */
export const SCREEN = { from: 0.48, to: 1.22, high: 0.86 };
/** Posts between the windows with a stop button on them, and over it the hammer for the glass. */
export const WINDOW_POSTS: readonly (readonly [d: number, side: 1 | -1])[] = ([[4.1, 1], [4.15, -1], [13.95, 1], [13.95, -1]] as const).flatMap(([d, side]) => [[d, side], [LENGTH - d, -side as 1 | -1]] as const);
/** Litter bins beside the doors, each with a pole that bends in to it. */
export const BINS = [{ section: 0, x: 0.88, d: 7.36, r: 0.16 }, { section: 0, x: -0.88, d: 7.66, r: 0.16 }] as const, BEND = 0.6;
/** Poles by the wall on both sides of each double door: how far out, and how far from its edge. */
export const POST = { x: 1.13, by: 0.06 };
const poles = [
  { section: 0, x: GANGWAY.pole, d: 2.45 }, ...SCREENS.map(({ section, side, d }) => ({ section, x: side * SCREEN.from, d })), ...BINS.map(({ section, x, d }) => ({ section, x: Math.sign(x) * BEND, d })),
  ...half.filter((d) => !d.single).flatMap(({ section, d, leaf, side }) => [1, -1].map((e) => ({ section, x: side! * POST.x, d: d + e * (leaf + POST.by) }))), ...[1, -1].map((s) => ({ section: 1, x: s * POST.x, d: 16.56 - 0.625 - POST.by })),
];
const span = (x0: number, x1: number, d0: number, d1: number): Block => ({ x: (x0 + x1) / 2, d: (d0 + d1) / 2, wide: x1 - x0, long: d1 - d0 });
/** The cab, in steps along its door, and the panel by the front door. */
const cab: Block[] = [span(-HALF, GANGWAY.counter[1], 0, 1.93), span(-HALF, 0.05, 1.9, 2.2), span(-HALF, GANGWAY.post, 2.1, 2.5), span(-HALF, -0.3, 2.45, 2.6), span(GANGWAY.pole, HALF, 2.45, 2.5)];
const things: Block[] = [...cab, ...SCREENS.map(({ side, d }) => ({ x: (side * (SCREEN.from + SCREEN.to)) / 2, d, wide: SCREEN.to - SCREEN.from, long: 0.06 })), ...BINS.map(({ x, d, r }) => ({ x, d, wide: r * 2, long: r * 2 }))];

/**
 * The floor. The aisle has a step down from over the end bogie to the doors, one up from the bellows to the middle, and from there it
 * slopes down to the doors, but not before it is past the motors. The seats over the bogies stand on plinths a little higher than it. What is drawn has upright steps; whoever
 * walks goes up and down them over a short stretch around each.
 */
export const STEPS = { end: 5.86, middle: 12.3 } as const, SLOPE = [14.4, 15.85] as const, PLINTH = { top: HIGH + 0.06, x: 0.29, from: 3, last: 15.2 } as const;
/** How long the stretch is to each side of a step, and how far it lies on the higher side of it: the foot of the step's front must not be under it. */
const SOFT = 0.1, OFF = 0.045, UP = STEPS.middle + OFF, DOWN = STEPS.end - OFF, t01 = (a: number, b: number, v: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
/** Everything by how far it is from the nearer end. */
const near = (d: number): number => Math.min(d, LENGTH - d);
/** Along the aisle as drawn, with its steps, just before (`by` < 0) or behind a distance. */
export const aisleAt = (d: number): number => (d <= STEPS.end ? HIGH : d < STEPS.middle ? LOW : HIGH + (LOW - HIGH) * t01(SLOPE[0], SLOPE[1], d));
/** Along the aisle as one walks. */
export const floorAt = (d: number): number => {
  const v = near(d);
  return v < 9 ? HIGH + (LOW - HIGH) * t01(DOWN - SOFT, DOWN + SOFT, v) : v < 13 ? LOW + (HIGH - LOW) * t01(UP - SOFT, UP + SOFT, v) : aisleAt(v);
};
/** How much of the plinth's height the floor has there, `x` out from the middle. */
const raised = (x: number, d: number): number => { const v = near(d); return t01(PLINTH.x - 0.05, PLINTH.x + 0.08, Math.abs(x)) * Math.max(Math.min(t01(PLINTH.from - SOFT, PLINTH.from + SOFT, v), 1 - t01(DOWN - SOFT, DOWN + SOFT, v)), Math.min(t01(UP - SOFT, UP + SOFT, v), 1 - t01(PLINTH.last - OFF - SOFT, PLINTH.last - OFF + SOFT, v))); };

export const SL95: Plan = {
  length: LENGTH, half: HALF, pivots: PIVOTS, axles: [[0, BOGIES[0]], [1, 16.56], [2, BOGIES[3]]],
  // The middle stands on its two bogies, and the ends on one each and against the middle.
  sections: [{ ...SECTIONS[0], rests: [BOGIES[0], PIVOTS[0]], hangs: [false, true] }, { ...SECTIONS[1], rests: [BOGIES[1], BOGIES[2]], hangs: [false, false] }, { ...SECTIONS[2], rests: [PIVOTS[1], BOGIES[3]], hangs: [true, false] }],
  doors: DOORS, seats: [...ahead, ...ahead.map(back)],
  stands: [...stands, ...stands.map(({ x, d, yaw, hold }) => ({ x: -x, d: LENGTH - d, yaw: -yaw, hold }))],
  poles: [...poles, ...poles.map((p) => ({ section: 2 - p.section, x: -p.x, d: LENGTH - p.d }))],
  blocks: [...things, ...things.map((b) => ({ ...b, x: -b.x, d: LENGTH - b.d }))],
  first: 1.4, last: LENGTH - 1.4, up: [0.08, 2.76], cab: 2.45, eye: CAB_OF.sl95,
  gate: GATE, booth: BOOTH, inside: 0.95, oneWay: false,
  floor: (x, d) => {
    if (d < HINGE + 0.1 && d > 1.4 && x < counterAt(d)) { const past = byDoor(x, d)[1]; if (past < 0.1) return HIGH + (STEP - HIGH) * t01(0.1, -0.1, past); }
    const y = floorAt(d); return y + (PLINTH.top - y) * raised(x, d); },
};
