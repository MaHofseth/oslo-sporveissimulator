/**
 * Where the great round sign in front of Oslo City stands, without graphics, as the chunk worker asks too.
 * Place and size from photographs whose cameras were found by the corners of the houses, and from the air: they agree to about half a metre, and to two degrees round the ring.
 * `from` is where it begins, counted from the east by north, `bay` from one post to the next, both in degrees; `foot` is the height of the fins' feet and `high` how long they are.
 */
export const RING = { x: 1309.5, z: 671.6, r: 12.1, from: 135.2, bay: 17.2, bays: 10, foot: 6.95, high: 5.65 } as const;
/** The laser took the sign and the glass over the doors behind it for trees. Photographs show none there. */
const BARE = [[RING.x, RING.z, 15], [1326.9, 663.2, 2]] as const;
export const treeless = (x: number, z: number): boolean => BARE.some(([a, b, r]) => Math.hypot(x - a, z - b) < r);
