import { PLAIN } from '../../jernbanetorget/kit';
import type { Point } from '../../landmarks/builder';
import type { Works } from '../karljohan/kit';
import type { Height } from './kit';
import { RING } from './ring';

/** The great round sign in front of Oslo City: half a drum of upright fins on posts over the forecourt, with the name painted across them. ring.ts says where it stands. */

/** Fins in a bay between two posts; how deep one is towards the middle and how thick. */
const FINS = 12, DEEP = 0.36, THICK = 0.04, POST = 0.1, IN = RING.r - 0.55;
const WHITE = '#efece2', SHADE = '#dedbd0', RED = '#8c1a2b', STEEL = '#e6e3d9';
/** The rails that hold the fins, in metres over their feet. The white sheets behind the fins end at the upper one. */
const RAILS = [1.08, 4.76] as const, SHEET = RAILS[1];
type Run = readonly [from: number, to: number];
const all: Run = [1.5, 3.95], foot: Run = [1.5, 2], head: Run = [3.45, 3.95], mid: Run = [2.5, 3];
const arm: Run = [1.08, 1.55], brow: Run = [4.02, 4.6];
/** Each letter from its first fin on: what is red on every fin, in metres over its foot. The second O of OSLO is the full round inside the large C. */
const NAME: readonly [at: number, fins: readonly (readonly Run[])[]][] = [
  [19, [[[1.8, 3.65]], [[1.6, 3.85]], [foot, head], [foot, head], [foot, head], [foot, head], [[1.6, 3.85]], [[1.8, 3.65]]]],
  [33, [[[1.65, 2.15], [2.75, 3.65]], [[1.5, 2.05], [2.6, 3.85]], [foot, mid, head], [foot, mid, head], [foot, [2.45, 2.95], head], [[1.6, 2.85], [3.4, 3.85]], [[1.75, 2.7], [3.3, 3.7]]]],
  [45, [[all], [all], [all], [foot], [foot], [foot], [foot]]],
  [57, [[[1.6, 4.05]], [[1.3, 4.35]], [[1.15, 1.9], [3.75, 4.5]], [[1.1, 1.65], [4, 4.55]], [arm, [2.3, 3.25], brow], [arm, [2.15, 3.4], brow], [arm, [2.15, 3.4], brow], [arm, [2.15, 3.4], brow], [arm, [2.35, 3.15], brow], [arm, brow]]],
  [72, [[all], [all], [all]]],
  [79, [[head], [head], [head], [all], [all], [all], [head], [head], [head]]],
  [92, [[[2.7, 3.95]], [[2.4, 3.95]], [[2.3, 2.85]], [[2.1, 2.75]], [[1.5, 2.7]], [[1.5, 2.7]], [[2.1, 2.75]], [[2.3, 2.85]], [[2.4, 3.95]], [[2.7, 3.95]]]],
];
const turn = (deg: number): number => (deg * Math.PI) / 180;
/** A place so far from the middle, at an angle counted from the east by north, and `side` metres along the ring from there. */
const at = (a: number, r: number, y: number, side = 0): Point => [RING.x + Math.cos(a) * r - Math.sin(a) * side, y, -RING.z + Math.sin(a) * r + Math.cos(a) * side];
/** The posts, on the map. The ring reaches one bay past the first of them, over the glass house of the metro. */
export const posts = (): [x: number, z: number][] => Array.from({ length: RING.bays }, (_, i) => { const p = at(turn(RING.from + (i + 1) * RING.bay), IN, 0); return [p[0], -p[2]]; });

export function cityRing(b: Works, y: Height): void {
  const { foot: y0, high, r } = RING, y1 = y0 + high, step = turn(RING.bay / FINS), many = RING.bays * FINS, red = new Map(NAME.flatMap(([i, fins]) => fins.map((f, k) => [i + k, f] as const)));
  const quad = (p: Point, q: Point, s: Point, t: Point, css: string): void => b.quad('stone', p, q, s, t, css, PLAIN);
  for (let i = 0; i < many; i++) {
    const a = turn(RING.from) + (i + 0.5) * step, h = THICK / 2, inner = r - DEEP;
    // A fin in pieces from below: white, red where a letter crosses it, on both faces and on the edge.
    let low = 0; const cuts: [number, number, string][] = [];
    for (const [f, t] of red.get(i) ?? []) { cuts.push([low, f, WHITE], [f, t, RED]); low = t; } cuts.push([low, high, WHITE]);
    for (const [f, t, css] of cuts) {
      const l = y0 + f, u = y0 + t;
      quad(at(a, inner, l, -h), at(a, r, l, -h), at(a, r, u, -h), at(a, inner, u, -h), css); quad(at(a, r, l, h), at(a, inner, l, h), at(a, inner, u, h), at(a, r, u, h), css);
      quad(at(a, r, l, -h), at(a, r, l, h), at(a, r, u, h), at(a, r, u, -h), css); quad(at(a, inner, l, h), at(a, inner, l, -h), at(a, inner, u, -h), at(a, inner, u, h), WHITE);
    }
    quad(at(a, r, y1, -h), at(a, r, y1, h), at(a, inner, y1, h), at(a, inner, y1, -h), WHITE); quad(at(a, inner, y0, -h), at(a, inner, y0, h), at(a, r, y0, h), at(a, r, y0, -h), WHITE);
    // The sheet between this fin and the next, open where a post stands.
    if (i % FINS < FINS - 2 && i < many - 1) { const c = a + step, d = inner - 0.01; quad(at(a, d, y0), at(c, d, y0), at(c, d, y0 + SHEET), at(a, d, y0 + SHEET), SHADE); quad(at(c, d, y0), at(a, d, y0), at(a, d, y0 + SHEET), at(c, d, y0 + SHEET), SHADE); }
  }
  for (const h of RAILS) for (let i = 0; i < many; i++) {
    const a = turn(RING.from) + i * step, c = a + step, l = y0 + h - 0.06, u = l + 0.12, far = r - DEEP + 0.03, near = IN + POST - 0.03;
    quad(at(a, far, l), at(c, far, l), at(c, far, u), at(a, far, u), STEEL); quad(at(c, near, l), at(a, near, l), at(a, near, u), at(c, near, u), STEEL);
    quad(at(a, far, u), at(c, far, u), at(c, near, u), at(a, near, u), STEEL); quad(at(a, near, l), at(c, near, l), at(c, far, l), at(a, far, l), STEEL);
  }
  for (const [x, z] of posts()) b.post(x, -z, y(x, z) - 0.3, y1, POST, STEEL, 10);
}

/** What one runs into: the posts from the ground up, and over them the ring, which people and the van pass under and a tram does not. */
export function ringWalls(b: Works, ground: number): void {
  const n = RING.bays * 3, y1 = RING.foot + RING.high, strip = (a: number, c: number): void => b.prism([at(a, RING.r - DEEP - 0.05, 0), at(a, RING.r, 0), at(c, RING.r, 0), at(c, RING.r - DEEP - 0.05, 0)].map((p): [number, number] => [p[0], p[2]]), RING.foot, y1);
  for (let i = 0; i < n; i++) strip(turn(RING.from + (i * RING.bay) / 3), turn(RING.from + ((i + 1) * RING.bay) / 3));
  for (const [x, z] of posts()) b.prism([[x - POST, -z - POST], [x + POST, -z - POST], [x + POST, -z + POST], [x - POST, -z + POST]], ground - 1, y1);
}
