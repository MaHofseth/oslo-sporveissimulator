/**
 * How far off the outside camera goes round a tram, as a share of the distance set with the mouse wheel. It goes round the middle, so a
 * train of six cars (109 m) needs well over twice the distance of one unit of three to have both its ends in the picture.
 */
export const farther = (length: number): number => 1 + Math.max(0, length - 55) / 40;

/** The lowest angle of the outside camera round a tram or a train, some 9 degrees down at any zoom, where the ground rises by `slope` from it to the camera. */
export const lowest = (slope = 0): number => Math.asin(Math.sin(0.16) + Math.max(-0.08, Math.min(0.08, slope)));
/** The angle off the rails: higher, clear of the houses, unless the player has turned the camera down (below 0.3, where it starts). `low` is the lowest it goes. */
export const lifted = (pitch: number, low: number): number => (pitch < 0.3 ? low + ((pitch - low) * (0.55 - low)) / (0.3 - low) : Math.max(0.55, pitch));
