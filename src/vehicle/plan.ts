/**
 * The floor plan of the SL18 in plain numbers, for whoever draws it, walks in it or sits in it. No graphics here.
 *
 * Two ways to say where: `d` is metres back from the nose on the drawing, times K in the game. A place in a section is
 * x to the right and z to the rear of that section's centre, in metres of the game, with y up from the rail head.
 */
import { TRAM } from '../sim/tram';
import type { Pose } from '../sim/types';
import type { Gate, Step } from './gate';

const REAL_LENGTH = 34.166;
export const TOTAL = REAL_LENGTH;
/** Stretches the drawing to the simulated length. */
export const K = TRAM.length / REAL_LENGTH;
export const HALF = 2.65 / 2;
export const FLOOR = 0.356, CEILING = 2.55;
/** Height of the rail head above the track position. */
export const RAIL = 0.07;

/** Sections front to back. The second and fourth have no wheels: they hang between their neighbours. `shelf`: over the wheels there is a shelf by the windows, where the middle section has seats. */
export const SECTIONS = [
  { from: 0, to: 7.23, centre: 5.27, bogie: true, shelf: true },
  { from: 7.96, to: 14.356, centre: 11.158, bogie: false, shelf: false },
  { from: 15.085, to: 19.081, centre: 17.083, bogie: true, shelf: false },
  { from: 19.81, to: 26.206, centre: 23.008, bogie: false, shelf: false },
  { from: 26.936, to: REAL_LENGTH, centre: 28.896, bogie: true, shelf: true },
];
/** Articulation points, in the middle of each pair of bellows. */
export const PIVOTS = [7.595, 14.72, 19.446, 26.571];
export const HALF_WHEELBASE = 0.92;
/** The driver's eye. */
export const EYE = 1.6;
export const CAB_END = 2.34;

/** Doors by centre, with the width of one leaf. The same on both sides, as the tram has no fixed front. */
export const DOORS = [
  { section: 0, d: 3.11, leaf: 0.65 }, { section: 1, d: 9.245, leaf: 0.8 }, { section: 1, d: 13.071, leaf: 0.8 },
  { section: 3, d: 21.095, leaf: 0.8 }, { section: 3, d: 24.921, leaf: 0.8 }, { section: 4, d: 31.056, leaf: 0.65 },
];

/** The middle of a seat. `facing` is -1 for looking towards the front of the tram, 1 towards the rear. */
export interface Seat { section: number; x: number; z: number; facing: -1 | 1; /** One that tips up against the side of the car. Whoever sits there looks across it, whatever `facing` says. */ tip?: true; /** Its back is low, as under a window. */ low?: true }
/** The cushion's top above the floor, and half its width. */
export const CUSHION = 0.485, SEAT_HALF = 0.225;
const seat = (section: number, x: number, z: number, facing: number): Seat => ({ section, x, z, facing: facing as -1 | 1 });
/** Middles of an aisle seat and of the window seat beside it, out from the middle of the car. */
export const AISLE = 0.545, WINDOW = 1.015;
/** Over the wheels, back to back: pairs at both ends, and between them single seats beside the shelf, or in the middle section pairs too. */
const bogieSeats = (section: number) => [1, -1].flatMap((s) => [[-1.28, -1], [-0.5, 1], [0.5, -1], [1.28, 1]].flatMap(([a, f]) => (Math.abs(a) > 1 || !SECTIONS[section].shelf ? [AISLE, WINDOW] : [AISLE]).map((x) => seat(section, s * x, a * K, f))));
/** Between the doors, two rows on each side that look the same way: forwards on the right, backwards on the left. Seen from either end they are thus the same. */
const ROWS = [-0.63, 0.12];
const hungSeats = (section: number) => [1, -1].flatMap((s) => ROWS.flatMap((z) => [AISLE, WINDOW].map((x) => seat(section, s * x, s * z, -s))));
/** Every seat, 56 as published: 12, 8, 16, 8 and 12. Those over the wheels are from the drawing; it leaves out those between the doors, which are from photographs. The back half of the tram is the front half turned round. */
export const SEATS: readonly Seat[] = [bogieSeats(0), hungSeats(1), bogieSeats(2), hungSeats(3), bogieSeats(4)].flat()
  .map((s) => (s.section > 2 ? seat(s.section, -s.x, -s.z, -s.facing) : s));

// ---------- what else stands in the saloon ----------

/** How deep a cushion is, front to back, and how far behind its middle the backrest ends. */
export const SEAT_DEPTH = 0.42, SEAT_BACK = 0.27;
/** The boxes over the wheels in the end sections, a shelf on top, one on each side: where the middle is, and their size. */
export const WHEEL_BOX = { x: 1.02, wide: 0.48, high: 0.8, long: 2 };
/** The tall pads behind the last of the rows between the doors, for the back of a wheelchair: z for the one on the right, which looks backwards. */
export const PAD = { x: 0.78, z: 0.46, wide: 0.92, deep: 0.1 };
/** Poles, by distance back from the nose, and how high over the floor they start: on the backs of seats at their corner by the aisle, beside the bellows, and one by the door to the cab. The back half of the tram is the front half turned round. */
export interface Pole { section: number; x: number; d: number; foot: number }
export const ON_SEAT = 0.97, BY_FOLDS = 0.6;
const both = (section: number, d: number, x: number, foot: number): Pole[] => [x, -x].map((v) => ({ section, x: v, d, foot }));
export const POLES: readonly Pole[] = [
  { section: 0, x: -0.2, d: 2.5, foot: 0.12 }, ...both(0, 7.12, 0.8, BY_FOLDS), ...[0, 2].flatMap((s) => [-0.905, 0.905].flatMap((a) => both(s, SECTIONS[s].centre + a, 0.44, ON_SEAT))),
  ...[8.07, 14.246].flatMap((d) => both(1, d, 0.8, BY_FOLDS)), ...[1, -1].flatMap((s) => ROWS.map((z) => ({ section: 1, x: s * 0.44, d: SECTIONS[1].centre + s * (z + 0.24), foot: ON_SEAT }))),
  ...[15.195, 18.971].flatMap((d) => both(2, d, 0.8, BY_FOLDS)),
].flatMap((p) => (p.section < 2 ? [p, { ...p, section: 4 - p.section, x: -p.x, d: REAL_LENGTH - p.d }] : [p]));

// ---------- a plan for any tram ----------

/** A section: from where to where and its middle, metres back from the nose, and the two places that carry it: over the rails, or hung from the hinge to its neighbour. */
export interface Part { from: number; to: number; centre: number; rests: readonly [number, number]; hangs: readonly [boolean, boolean] }
export interface DoorPlan {
  section: number; d: number; /** Half the width of the opening. */ leaf: number;
  /** Only on this side: 1 right, -1 left. */ side?: 1 | -1;
  /** One leaf alone, that slides this way. */ single?: 1 | -1;
  /** Leaves that fold up in the opening instead of sliding off it: how much of it each one takes, from its edge. */ fold?: number;
  /** Where the side leans in towards the nose: how far out the middle of the opening is, and how it is turned. */ skew?: { x: number; yaw: number };
  /** How one gets from the door to the aisle where that is not straight in, as [x, d]. */ via?: readonly (readonly [number, number])[];
}
/** What is free between the open leaves of a door, along the tram: from where to where. */
export const between = ({ d, leaf, single, fold = 0 }: DoorPlan): readonly [from: number, to: number] => [d - leaf + (single === -1 ? 0 : fold), d + leaf - (single === 1 ? 0 : fold)];
/** Something on the floor that one walks round. */
export interface Block { x: number; d: number; wide: number; long: number }
/**
 * Room to stand in the cab itself, for the driver alone. Where a tram has it, one only gets up from the seat, and then opens the door to
 * the saloon oneself and walks out through it. Nobody else ever goes in: for the passengers it is all `blocks`.
 */
export interface Booth {
  /** On the way out of the seat, and where one then stands, with the face to the door. */ readonly rise: Step; readonly stand: readonly [x: number, d: number];
  /** Is a place on the driver's side of the door? */ holds(x: number, d: number): boolean;
  /** Is there room to stand, in the cab or in its doorway? The door itself is not looked at. */ fits(x: number, d: number): boolean;
}
/** A spot to stand on: `hold` is how high the hand reaches, as in riders/plan.ts. */
export interface Stand { x: number; d: number; yaw: number; hold: number }
/**
 * All that others need to know about the shape of a tram: where it bends, its doors, what stands in it, and where one can walk.
 * Each tram has one, so nothing outside asks which type it is. Distances are metres back from the nose, `x` to the right.
 */
export interface Plan {
  readonly length: number; /** Half its width. */ readonly half: number;
  readonly sections: readonly Part[]; readonly pivots: readonly number[];
  /** The places that roll when it is off the rails: [section, distance]. */
  readonly axles: readonly (readonly [number, number])[];
  /** There are wheels under its hinge as well. Those roll after the driven end, so the hinge is not thrown out sideways in a bend. */ readonly rollsAtHinge?: boolean;
  readonly doors: readonly DoorPlan[]; readonly seats: readonly Seat[]; readonly stands: readonly Stand[];
  readonly poles: readonly { section: number; x: number; d: number }[]; readonly blocks: readonly Block[];
  /** Where one can walk from and to, where one stands after getting up from the driver's seat, and the back of the cab. */
  readonly first: number; readonly last: number; readonly up: readonly [x: number, d: number]; readonly cab: number;
  /** The door between those two, in the wall behind the driver. */
  readonly gate?: Gate;
  /** Where there is none and the driver's place is open at the side, the way out of it: up from the seat, through the gap, and two places to walk by on the floor. */
  readonly out?: readonly [rise: Step, gap: Step, beside: readonly [x: number, d: number], past: readonly [x: number, d: number]];
  /** Room to stand on the driver's side of that door. */
  readonly booth?: Booth;
  /** The driver: how far back, and to the right of the middle. */
  readonly eye: readonly [x: number, d: number];
  /** How far in those wait who are about to get off. */
  readonly inside: number;
  /** A cab at one end only: to go back, the whole tram is turned round. */
  readonly oneWay: boolean;
  /** Where one stands at the small desk at the other end of such a tram, to shunt it back from there: as `eye`, seen from the front. */
  readonly shunt?: readonly [x: number, d: number];
  /** Where units are coupled, cab to cab, with no way through: metres back from the nose. */
  readonly couplings?: readonly number[];
  /** Where the middle of the aisle is, if not always in the middle of the car: beside rows with more seats on one side. */
  aisle?(back: number): number;
  /** Height of the floor over the rails. */
  floor(x: number, back: number): number;
}
/** Can one get in and out there on this side? */
export const opens = (d: DoorPlan, side: number): boolean => !d.side || d.side * side > 0;
/** Which of its coupled units a place `back` from the nose is in: 0 but on a train of more than one. */
export const unitOf = (plan: Plan, back: number): number => plan.couplings?.filter((c) => c < back).length ?? 0;
/** Whether section i ends at a coupling, cab to cab with the next. */
export const coupledAfter = (plan: Plan, i: number): boolean => i < plan.sections.length - 1 && !!plan.couplings?.some((c) => c > plan.sections[i].to && c < plan.sections[i + 1].from);

const BULKHEAD = 0.38; // from the back of the cab to the nearest place to stand: on a hill the wall leans over
/** Standing: under the rails inside the doors, clear of the way in, against the pads in the corners by the bellows, against the cab wall, and where a wheelchair would be. */
const bay = (x: number, d: number): Stand[] => [d, SECTIONS[1].centre * 2 - d].flatMap((v, i) => { const s = i ? -1 : 1, yaw = i ? 0 : Math.PI; return [{ x: s * x, d: v, yaw, hold: 0 }, { x: -s * x, d: TOTAL - v, yaw: i ? Math.PI : 0, hold: 0 }]; });
const stand = (x: number, d: number, yaw: number, hold: number): Stand[] => [false, true].flatMap((back) => [1, -1].map((s) => ({ x: s * x, d: back ? TOTAL - d : d, yaw: Math.abs(yaw) < 3 ? s * yaw : back ? 0 : Math.PI, hold })));
/** Against the wall of the cab: beside its door, which swings out, and in the corner past it. */
const byCab: readonly Stand[] = [-0.62, 0.98].flatMap((x) => [{ x, d: 2.62, yaw: Math.PI, hold: 0 }, { x: -x, d: TOTAL - 2.62, yaw: 0, hold: 0 }]);
export const SL18: Plan = {
  length: TOTAL, half: HALF, pivots: PIVOTS, axles: [[0, 5.27], [2, 17.083], [4, 28.896]],
  sections: SECTIONS.map(({ from, to, centre, bogie }, i) => ({ from, to, centre, rests: bogie ? [centre - HALF_WHEELBASE, centre + HALF_WHEELBASE] : [PIVOTS[i - 1], PIVOTS[i]], hangs: [!bogie, !bogie] })),
  doors: DOORS, seats: SEATS, poles: POLES,
  stands: [...[8.75, 9.74, 12.576, 13.566].flatMap((d) => stand(0.42, d, -Math.PI / 2, 1)), ...[8.27, 14.046].flatMap((d) => stand(0.76, d, Math.PI / 2, 0)), ...byCab, ...[0.6, 1.02].flatMap((x) => bay(x, 11.83))],
  blocks: [
    ...SECTIONS.filter((s) => s.shelf).flatMap((s) => [1, -1].map((side) => ({ x: side * WHEEL_BOX.x, d: s.centre, wide: WHEEL_BOX.wide, long: WHEEL_BOX.long }))),
    ...SECTIONS.filter((s) => !s.bogie).flatMap((s) => [1, -1].map((side) => ({ x: side * PAD.x, d: s.centre + side * PAD.z, wide: PAD.wide, long: PAD.deep }))),
  ],
  first: CAB_END + BULKHEAD, last: TOTAL - CAB_END - BULKHEAD, up: [0.41, 2.95], cab: CAB_END, eye: [0, EYE], inside: 1, oneWay: false,
  // All of glass, with its hinges next to the middle: open, it stands straight out into the saloon. From the cab it is a step down.
  gate: { leaf: { x: [0.13, 0.77], y: [FLOOR + 0.015, 2.385], d: [CAB_END + 0.06, CAB_END + 0.13] }, swings: { x: 0.148, d: 2.434, by: -Math.PI / 2 }, way: [[0.13, 1.52, 2.34], [0.47, 1.72, 2.4], [0.45, 2.42, 2.12]], clear: [0.28, 3.2] },
  floor: () => FLOOR,
};

// ---------- how the sections lie ----------

/** A section in the world: its middle at rail height, its heading as everywhere here, and how much it climbs. Turned round x first, then y. */
export interface Frame { x: number; y: number; z: number; yaw: number; pitch: number; /** Only of what has fallen over. */ roll?: number }
export const frames = (plan: Plan = SL18): Frame[] => plan.sections.map(() => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }));

/** Lays the sections on the track, given by metres behind the nose: those that rest on their own wheels first, and then the others, between or against them. */
export function lay(pose: (back: number) => Pose, to: Frame[], { sections, pivots }: Plan = SL18): void {
  for (const hung of [false, true]) sections.forEach(({ rests: [a, b], hangs, centre }, i) => {
    if ((hangs[0] || hangs[1]) !== hung) return;
    const t = (centre - a) / (b - a);
    hold(pose, to, sections, pivots, a, hangs[0] ? i - 1 : -1, i - 1, A); hold(pose, to, sections, pivots, b, hangs[1] ? i + 1 : -1, i, B);
    span(to[i], A.x, A.y, A.z, B.x, B.y, B.z, t);
  });
}
/** The same for one that has gone over an edge (car/fall.ts), where each section lies as it fell. */
export function strewn(pose: (back: number) => Pose, to: Frame[], { sections }: Plan = SL18): void {
  sections.forEach(({ centre }, i) => { const f = to[i], { x, y, z, dx, dz, pitch = 0, roll = 0 } = pose(centre), up = RAIL * Math.cos(roll), over = -RAIL * Math.sin(roll), lie = Math.atan2(-dx, -dz), back = up * Math.sin(pitch); f.x = x + over * Math.cos(lie) + back * Math.sin(lie); f.y = y + up * Math.cos(pitch); f.z = z - over * Math.sin(lie) + back * Math.cos(lie); f.yaw = lie; f.pitch = pitch; f.roll = roll; });
}
interface Point { x: number; y: number; z: number }
const A: Point = { x: 0, y: 0, z: 0 }, B: Point = { x: 0, y: 0, z: 0 };
/** Where one end of a section is held: at a hinge on its neighbour, or over the rails. */
function hold(pose: (back: number) => Pose, to: Frame[], sections: readonly Part[], pivots: readonly number[], d: number, on: number, pivot: number, out: Point): void {
  if (on < 0) { const p = pose(d); out.x = p.x; out.y = p.y + RAIL; out.z = p.z; return; }
  const f = to[on], z = pivots[pivot] - sections[on].centre, flat = Math.cos(f.pitch) * z;
  out.x = f.x + Math.sin(f.yaw) * flat; out.y = f.y - Math.sin(f.pitch) * z; out.z = f.z + Math.cos(f.yaw) * flat;
}
/** A section along the line from a to b, its middle so much of the way. */
function span(f: Frame, ax: number, ay: number, az: number, bx: number, by: number, bz: number, t: number): void {
  const dx = ax - bx, dz = az - bz;
  f.x = ax - dx * t; f.y = ay + (by - ay) * t; f.z = az - dz * t;
  f.yaw = Math.atan2(-dx, -dz); f.pitch = Math.atan2(ay - by, Math.hypot(dx, dz));
}
