/**
 * The floor plan of the SL79 (Oslo's 101-140, Duewag and Strømmen 1982-90, in traffic until September 2025) in plain numbers.
 *
 * Published: length 22.18, width 2.50, height 3.41, floor 0.88 m up three steps, bogies 7.70 m apart with the middle one under
 * the joint, wheelbase 1.80. Doors and windows are measured off photographs, good to some 0.3 m, and where the bogies sit under
 * the body is guessed.
 *
 * Seats are after photographs of 112, 117, 128 and 139 from inside. On the left, seen forwards, single seats stand behind the cab as
 * far as the second door, and two and two everywhere else. Across from both middle doors the floor is open, with four seats that tip
 * up along the windows; behind the first of these places and before the second a board with a map hangs from a pole. A row at each
 * middle door or at the joint faces back, and all others face forward. How many rows there are is counted, where each stands to
 * some 0.2 m is judged. The number of single seats, four, is pieced together from two pictures, one from each end.
 * On the right the first is a single one by the window, with a low box in cloth before it: that is as those who rode in it tell, and no
 * photograph has been found that shows it.
 *
 * It has one cab and doors on the right only, as it turned round in loops at the end of its lines.
 */
import { CAB_OF, rowsOf } from '../old/layout';
import type { DoorPlan, Plan, Seat } from '../plan';

export const LENGTH = 22.18, HALF = 1.25, FLOOR = 0.88, CEILING = 2.98, STEP = 0.34;
export const SECTIONS = [{ from: 0, to: 10.75, centre: 7.25 }, { from: 11.45, to: LENGTH, centre: 14.95 }] as const;
export const HINGE = 11.1, BOGIES = [3.4, HINGE, 18.8];
/** The body leans in towards both ends: from its full width so far from the end, to half this. */
export const TAPER = { from: 1.85, to: 0.2, half: 1.02 };
/** How far out the side is, so many metres from the nearer end, and how much it is turned there. */
export const sideAt = (e: number): number => TAPER.half + ((HALF - TAPER.half) * (Math.min(e, TAPER.from) - TAPER.to)) / (TAPER.from - TAPER.to);
export const LEAN = Math.atan2(HALF - TAPER.half, TAPER.from - TAPER.to);

/** A door leaf folds in two (door.ts). It turns on a post this share of its width from its edge, and is so thick. */
export const POST = 0.147, PANEL = 0.035;
const fold = (width: number) => POST * width + PANEL;
export const DOORS: readonly DoorPlan[] = [
  { section: 0, d: 1.075, leaf: 0.625, side: 1, fold: fold(0.625), skew: { x: sideAt(1.075), yaw: LEAN }, via: [[0.5, 1.4], [0.28, 1.82], [0.28, 2.3]] },
  { section: 0, d: 6.75, leaf: 0.75, side: 1, fold: fold(0.75) }, { section: 1, d: 15.15, leaf: 0.75, side: 1, fold: fold(0.75) },
  { section: 1, d: 21, leaf: 0.35, side: 1, single: 1, fold: fold(0.7), skew: { x: sideAt(LENGTH - 21), yaw: -LEAN }, via: [[0.5, 21], [0.1, 20.95], [0, 20.4]] },
];
/**
 * At the back, under the rear window and behind the last bench, a black box with a small desk in it for shunting the tram back from
 * there (rear.ts): where the driver's eye is then, in front of the middle seat of that bench and looking out over it. To the right of
 * the middle as seen from the front, and back from the nose.
 */
export const SHUNT = [0, 21.17] as const;
/** The middle of the step well at a door is this far out, and the three treads go down from here. The lowest is the deepest: the doors fold in over it. */
export const TOP_STEP = 0.62, OUTER = 1.2, TREADS = [0, 0.265, 0.53, 1] as const;
const rows = (section: number, x: number, ...at: number[]) => rowsOf(SECTIONS, section, [x * 0.5, x * 0.94], at.map((d) => [d, -1]));
/** Two and two on both sides, facing back. */
const back = (section: number, d: number) => rowsOf(SECTIONS, section, [0.5, 0.94, -0.5, -0.94], [[d, 1]]);
/** Four along the left windows that tip up, `d` the middle of them. */
const tips = (section: number, d: number): Seat[] => [-1.5, -0.5, 0.5, 1.5].map((k) => ({ section, x: -0.97, z: d + k * 0.43 - SECTIONS[section].centre, facing: -1, tip: true }));
/** The boards with the map: across the left side, how far back, and on which side of it the open floor is: 1 behind it. */
export const BOARDS = [{ section: 0, d: 7.66, to: -1 }, { section: 1, d: 14.37, to: 1 }] as const;

/** The wall behind the driver: its two faces, and where it ends beside the entrance. From there to the pole by the steps it is 0.6 m, after a photograph along the car. */
export const WALL = { front: 2.11, back: 2.181, end: -0.02 } as const;
/** The low box before the first seat on the right: its middle, its size, and how high it is with its cushion. */
export const PUFF = { x: 0.92, d: 2.05, wide: 0.46, long: 0.4, high: 0.43 } as const;

export const SL79: Plan = {
  length: LENGTH, half: HALF, pivots: [HINGE], axles: [[0, 3.4], [1, 18.8]], rollsAtHinge: true,
  // Both halves lean on the bogie under the joint.
  sections: [{ ...SECTIONS[0], rests: [BOGIES[0], HINGE], hangs: [false, false] }, { ...SECTIONS[1], rests: [HINGE, BOGIES[2]], hangs: [false, false] }],
  doors: DOORS,
  seats: [
    ...rowsOf(SECTIONS, 0, [-0.94], [2.8, 3.6, 4.4, 5.2].map((d) => [d, -1] as const)), ...rowsOf(SECTIONS, 0, [0.94], [[3.1, -1]]), ...rows(0, 1, 3.9, 4.7, 5.45), ...tips(0, 6.72),
    ...back(0, 8), ...[1, -1].flatMap((x) => rows(0, x, 9.4, 10.15)),
    ...back(1, 12.05), ...[1, -1].flatMap((x) => rows(1, x, 13.35, 14.03)), ...tips(1, 15.33),
    ...rows(1, -1, 16.75, 17.55, 18.35, 19.15, 19.95), ...rows(1, 1, 17, 17.73, 18.45, 19.18, 19.9),
    ...rowsOf(SECTIONS, 1, [-0.58, 0, 0.58], [[21.59, -1]]).map((s) => ({ ...s, low: true as const })), // three seats of their own, clear of the last door's steps
  ],
  stands: [[0.42, HINGE], [-0.42, HINGE], [-0.78, 20.6], [-0.1, 20.8], [-0.7, 5.68]].map(([x, d]) => ({ x, d, yaw: d > 20.65 ? 0 : Math.sign(x) * (Math.PI / 2), hold: 0 })),
  poles: [[0.6, 5.86], [0.6, 7.64], [0.6, 14.26], [0.6, 16.04], [0.6, 20.5], [0.6, 1.82], [-0.4, 5.76], [-0.4, 7.66], [-0.4, 14.37], [-0.4, 16.3], [0.42, 20.68], [-0.42, 20.68]].map(([x, d]) => ({ section: d > HINGE ? 1 : 0, x, d })),
  blocks: [
    // The driver's place, whose desk reaches further out than its wall, and the box before the first seat.
    { x: (WALL.end - 1.2) / 2, d: 1.07, wide: WALL.end + 1.18, long: 2.15 }, { x: 0.05, d: 0.34, wide: 0.2, long: 0.68 }, { x: PUFF.x, d: PUFF.d, wide: PUFF.wide, long: PUFF.long },
    // The walls at either end of the steps, so that nobody walks over the edge.
    ...DOORS.slice(1).flatMap(({ d, leaf }) => [-1, 1].map((e) => ({ x: 0.92, d: d + e * (leaf + 0.11), wide: 0.6, long: 0.04 }))), { x: 0.92, d: 1.82, wide: 0.6, long: 0.04 },
    ...BOARDS.map(({ d }) => ({ x: -0.72, d, wide: 0.52, long: 0.12 })),
    // The two sides of the way through the joint.
    ...[1, -1].map((s) => ({ x: s * 0.95, d: HINGE, wide: 0.66, long: 1.26 })),
  ],
  first: 0.7, last: 21.45, up: [0, 2.65], cab: 2.15, eye: CAB_OF.sl79,
  // No door to the cab: the driver gets up sideways, in front of the clear screen beside the seat (screen.ts), and walks back past the first door.
  out: [[CAB_OF.sl79[0] + 0.17, CAB_OF.sl79[1] - 0.15, 2.36], [WALL.end, CAB_OF.sl79[1] - 0.13, 2.49], [0.3, CAB_OF.sl79[1] + 0.12], [0.28, 2.4]], inside: 0.55, oneWay: true, shunt: SHUNT,
  floor(x, back) {
    if (x <= TOP_STEP) return FLOOR;
    for (const { d, leaf } of DOORS) if (Math.abs(back - d) < leaf + 0.09) return FLOOR + (STEP - FLOOR) * Math.min(1, (x - TOP_STEP) / (OUTER - TOP_STEP));
    return FLOOR;
  },
};
