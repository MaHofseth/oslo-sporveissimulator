/**
 * Where an outside camera stands: as far off and at the angle the player has set, and nothing else changes that. Houses, bridges, trees and other trams give
 * way to it in the picture (shade/aside.ts). Only the ground does not: where that would be higher the camera slides over it, begun in good time as the way
 * ahead is known. No graphics: the ground is asked for. Used by round.ts for the tram, the van, bicycles and whoever is on foot.
 */
export interface Spot { x: number; y: number; z: number }
/** What it looks at, and from which way round it does so, in so many seconds. */
export interface Course extends Spot { yaw: number; /** It is in a tunnel there. */ under?: boolean }
export interface Wish { /** How far over the level the player looks from, how far off, and how much higher than on the arc itself. */ pitch: number; dist: number; up?: number; /** How many seconds ahead the way is known, and how fast it goes. */ far: number; v: number }
/** How high it has to be at least at a place. */
export type Floor = (x: number, y: number, z: number) => number;

/** From how far ahead it begins to rise for the ground, seconds, how hard it is lifted, metres a second each second, and how quickly it follows up and down. */
const SOON = 1.5, LIFT = 4, FOLLOW = 10, SINK = 3;
/** How quickly it follows the player's wheel and fingers. */
const ZOOM = 12;
/** What it follows has been put somewhere else if it has moved this far between two pictures, metres. */
const LEAP = 12;

export class Clear {
  private dist = 0; /** How much the ground lifts it now. */ private rise = 0;
  private readonly eye = { x: 0, y: 0, z: 0 }; private last?: Spot;
  constructor(private readonly floor: Floor = () => -Infinity) {}
  /** To begin anew with the next picture, as after another camera. */
  rest(): void { this.last = undefined; }

  private place(c: Course, { pitch, up = 0 }: Wish, to: Spot): Spot { const r = Math.cos(pitch) * this.dist; to.x = c.x + Math.sin(c.yaw) * r; to.y = c.y + up + Math.sin(pitch) * this.dist; to.z = c.z + Math.cos(c.yaw) * r; return to; }
  private over(c: Course, wish: Wish): number { const p = this.place(c, wish, SPOT); return this.floor(p.x, p.y, p.z) - p.y; }

  /** `at` tells what it looks at in so many seconds, now with 0. Returns where the camera is; the caller points it. */
  view(dt: number, at: (t: number) => Course, wish: Wish): Readonly<Spot> {
    const now = { ...at(0) }, { last, eye } = this, fresh = !last || Math.hypot(now.x - last.x, now.y - last.y, now.z - last.z) > LEAP; this.last = now;
    this.dist = fresh ? wish.dist : this.dist + (wish.dist - this.dist) * (1 - Math.exp(-dt * ZOOM));
    const here = Math.max(0, this.over(now, wish)); let to = here;
    if ((dt > 0 || fresh) && Math.abs(wish.v) > 0.05) for (let n = Math.max(1, Math.min(12, Math.ceil((Math.abs(wish.v) * SOON) / 1.6))), i = 1; i <= n; i++) { const t = (i / n) * Math.min(SOON, wish.far); to = Math.max(to, this.over({ ...at(t) }, wish) - LIFT * t * t); }
    this.rise = fresh ? to : Math.max(here, this.rise + (to - this.rise) * (1 - Math.exp(-dt * (to > this.rise ? FOLLOW : SINK))));
    this.place(now, wish, eye); eye.y += this.rise; return eye;
  }
}
const SPOT = { x: 0, y: 0, z: 0 };
