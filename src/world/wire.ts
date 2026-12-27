/** How high the trams' wire hangs, for whoever only needs that: the vehicles use it without bringing the whole town along (src/start.ts). */
export const WIRE = 5.6;
export interface Pose { x: number; y: number; z: number; dx: number; dz: number }
type Over = (p: Pose, rise?: number) => number;
let over: Over = () => WIRE;
/** The town says where it hangs lower (tracks.ts). Until it is there, as in the showroom, it is the same all over. */
export const hang = (how: Over): void => { over = how; };
export const wireAt: Over = (p, rise) => over(p, rise);
