/**
 * The door between a cab and the saloon, in plain numbers: where it is, how it turns, and the way round it. No graphics here: door.ts
 * draws it. All places are in the frame of the first section: x to the right of the middle, d metres back from the nose, y up from the
 * rails. How far open it is goes from 0 to 1.
 */
export type Span = readonly [from: number, to: number];
/** On the way from the seat: x, d, and how high the eyes are. */
export type Step = readonly [x: number, d: number, eye: number];
export interface Gate {
  /** The leaf, with all that sits on it: nothing else of the tram is within this. */
  leaf: { x: Span; y: Span; d: Span };
  /** How it stands when it is shut, where that is not straight across: turned by so much about the line it swings on, as `by`. `leaf` and `d` are then as if it did stand across. */ stands?: number;
  /** It turns out into the saloon about an upright line, by so much: more than 0 is to the left seen from above. */ swings: { x: number; d: number; by: number };
  /** Up from the seat, beside it with the face to the door, and in the doorway. Not where one walks through it oneself (`Plan.booth`). */ way?: readonly [rise: Step, stand: Step, through: Step];
  /** Where one stands in the saloon while it opens. */ clear: Span;
  /** Seconds from shut to open, where that is not `GATE_TIME`. */ takes?: number;
}
/** Seconds from shut to open. */
export const GATE_TIME = 0.75, takes = (g?: Gate): number => g?.takes ?? GATE_TIME;

const soft = (t: number): number => t * t * (3 - 2 * t);
/** How far round its line the leaf has turned. */
export const turned = ({ swings }: Gate, open: number): number => swings.by * soft(Math.min(1, Math.max(0, open)));

/** A place as the leaf sees it: as if it were shut. */
export function seenBy(g: Gate, open: number, x: number, d: number, way = false): Span {
  const yaw = turned(g, open) + (g.stands ?? 0), c = Math.cos(yaw), s = Math.sin(yaw), { x: hx, d: hd } = g.swings, ox = way ? x : x - hx, od = way ? d : d - hd;
  return [ox * c - od * s + (way ? 0 : hx), ox * s + od * c + (way ? 0 : hd)];
}
/** How far a place is from the leaf, seen from above: no end of it where a cab has no door (`Plan.out`). */
export function awayFromLeaf(g: Gate | undefined, open: number, x: number, d: number): number {
  if (!g) return Infinity;
  const [px, pd] = seenBy(g, open, x, d), { x: [x0, x1], d: [d0, d1] } = g.leaf;
  return Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(d0 - pd, 0, pd - d1));
}
/** Does somebody who looks this way see the leaf in the middle of the view, close by? The eyes are at x, y, d; `turn` 0 is towards the nose. */
export function looksAt(g: Gate | undefined, open: number, eye: { x: number; y: number; d: number }, turn: number, pitch: number, far = 2.4): boolean {
  if (!g) return false;
  const flat = Math.cos(pitch), [x, d] = seenBy(g, open, eye.x, eye.d), [vx, vd] = seenBy(g, open, -Math.sin(turn) * flat, -Math.cos(turn) * flat, true), { leaf } = g;
  let near = 0, end = far;
  for (const [from, way, [a, b]] of [[x, vx, leaf.x], [eye.y, Math.sin(pitch), leaf.y], [d, vd, leaf.d]] as const) {
    if (Math.abs(way) < 1e-9) { if (from < a || from > b) return false; continue; }
    const p = (a - from) / way, q = (b - from) / way;
    near = Math.max(near, Math.min(p, q)); end = Math.min(end, Math.max(p, q));
  }
  return near <= end;
}
/** Is somebody who stands there in the way of it somewhere between shut and open? */
export function inSwing(g: Gate | undefined, x: number, d: number, room = 0.22): boolean {
  for (let k = 0; k <= 24; k++) if (awayFromLeaf(g, k / 24, x, d) < room) return true;
  return false;
}
