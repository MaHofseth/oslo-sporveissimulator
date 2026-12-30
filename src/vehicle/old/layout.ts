/** Small helpers for laying out the floor of the two older trams, and where their drivers sit. Plain numbers, no graphics. */
import type { Gate, Span } from '../gate';
import type { Seat } from '../plan';

/** The driver's eye in each: how far to the right of the middle, and back from the nose. */
export const CAB_OF = { sl79: [-0.45, 1.35], sl95: [-0.35, 1.6] } as const satisfies Record<string, readonly [number, number]>;

/** Rows of seats across one side of a section: each a distance back from the nose, and -1 for facing forward or 1 for facing back. */
export const rowsOf = (sections: readonly { centre: number }[], section: number, xs: readonly number[], rows: readonly (readonly [d: number, facing: -1 | 1])[]): Seat[] =>
  rows.flatMap(([d, facing]) => xs.map((x) => ({ section, x, z: d - sections[section].centre, facing })));

/** What is left round a door in the wall behind the driver: the leaf is so much smaller than its opening on every side, and a stop on the cab's side covers the slit. */
export const SLIT = 0.016;
/** Such a door, in an opening `x` wide and `y` high in a wall that ends at `back` towards the saloon, and at `front` where the cab's side of it does: a plain leaf hinged on the left, that turns out into the saloon until it lies along the wall. */
export const gateIn = (x: Span, y: Span, front: number, back: number, way: Gate['way'], clear: Span): Gate =>
  ({ leaf: { x: [x[0] + SLIT - 0.002, x[1] - SLIT + 0.002], y: [y[0] + 0.004, y[1] - 0.004], d: [front - 0.08, back + 0.05] }, swings: { x: x[0] + SLIT, d: back, by: -2.95 }, way, clear });
