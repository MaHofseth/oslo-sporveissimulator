/**
 * The buttons for passengers, in every vehicle and on it: where each one is, how large, and which door it is for. The hand, the
 * E key and a shot all find them here (`aimedAt`), so none of them needs to know what a button looks like. Whoever draws one more
 * has to put it on the list as well; tests/pushes.test.ts sees that something is drawn where the list says.
 *
 * In the plan's measure on a straight tram: `x` to the right, `y` over the rails, `d` metres back from the nose.
 */
import * as THREE from 'three';
import type { Kind, TramKind } from './kinds';
import { WIDE } from './old/body';
import { BY_FOLDS, CAB_END, FLOOR, HALF, opens, POLES, SECTIONS, type DoorPlan, type Plan } from './plan';
import { POST } from './room';
import { LEAF } from './sl18';
import * as mx from './mx3000/plan';
import * as sl79 from './sl79/plan';
import { BUTTONS, highs, R } from './sl79/buttons';
import { bent } from './sl79/room';
import * as sl95 from './sl95/plan';
import { BARS } from './sl95/room';

export interface Push {
  x: number; y: number; d: number; /** Half its size. */ r: number;
  /** Which way it faces, to the right and back. Neither for one that sticks out of its pole on several sides. */ out: readonly [x: number, d: number];
  /** Beside this door, on this side. Without, it is for whichever is nearest. */ door?: number; side?: 1 | -1;
  /** Outside on the vehicle. */ outside?: true; /** On a leaf, which takes it along as it opens. */ leaf?: true;
}
const SIDES = [1, -1] as const;
type Of = (plan: Plan, first?: boolean) => Push[];

/** One on a leaf of each door, `v` from the edge where the two meet, on the rear one for whoever looks to the right side out (`way` 1) or the other (-1). As vehicle.ts hangs the leaves. */
const onLeaves = (plan: Plan, wide: number, x: number, y: number, v: number, r: number, outside: boolean, way: 1 | -1 = 1): Push[] => plan.doors.flatMap((o, door) => SIDES.filter((s) => opens(o, s) && (!o.single || o.single === s * way)).map((side): Push => {
  const width = o.single ? o.leaf * 2 : o.leaf, from = o.single ? o.d - side * way * o.leaf : o.d;
  return { x: side * x, y, d: from + side * way * v * (width / wide), r, out: [outside ? side : -side, 0], door, side, leaf: true, ...(outside && { outside }) };
}));
/** Beside a door on the inside: `off` from its middle. */
const beside = (o: DoorPlan, door: number, side: 1 | -1, x: number, y: number, off: number, r: number): Push => ({ x: side * x, y, d: o.d + off, r, out: [-side, 0], door, side });

const sl18: Of = (plan) => [
  ...onLeaves(plan, LEAF, HALF + 0.02, 1.3, 0.068, 0.035, true), ...onLeaves(plan, LEAF, HALF - 0.037, 1.5, 0.068, 0.035, false),
  // The blue one on the post beside a door: at the end of the opening where saloon.ts puts it. By the cabs one of them is hidden in the corner behind the wall.
  ...plan.doors.flatMap((o, door) => SIDES.map((side) => {
    const back = o.section > 2, i = back ? 4 - o.section : o.section, d = back ? plan.length - o.d : o.d, s = back ? -side : side, e = s * (i ? Math.sign(SECTIONS[i].centre - d) || 1 : 1);
    return beside(o, door, side, POST - 0.042, FLOOR + 1.71, (back ? -e : e) * (o.leaf + 0.09), 0.026);
  })).filter(({ d }) => Math.min(d, plan.length - d) > CAB_END + 0.1),
  ...POLES.filter((p) => p.foot > BY_FOLDS).map((p): Push => ({ x: p.x - Math.sign(p.x) * 0.034, y: FLOOR + 1.265, d: p.d, r: 0.05, out: [0, 0] })),
];
const sl79s: Of = (plan, first) => [
  ...BUTTONS.flatMap((b) => highs(b, first).map((y): Push => ({ x: sl79.HALF + 0.022, y, d: b.d, r: R, out: [1, 0], door: b.door, side: 1, outside: true }))),
  // On the poles by the steps: the case with the lit sign over a white button, and by some of them one for prams below it.
  ...plan.poles.filter((p) => p.x >= 0.3).flatMap((p): Push[] => { const prams = (p.d > 7 && p.d < 8) || (p.d > 14 && p.d < 15) || bent(p); return [{ x: p.x, y: sl79.FLOOR + 1.24, d: p.d, r: 0.07, out: [0, 0] }, ...(prams ? [{ x: p.x, y: sl79.FLOOR + 1.0, d: p.d, r: 0.05, out: [0, 0] as const }] : [])]; }),
];
const sl95s: Of = (plan) => [
  ...onLeaves(plan, WIDE, sl95.HALF + 0.022, 1.15, 0.09, 0.035, true).map((p) => ({ ...p, x: Math.sign(p.x) * (sl95.sideAt(Math.min(p.d, plan.length - p.d)) + 0.022) })), // the first door lies in a side that leans in
  // Two large ones on the plate by the open floor for prams.
  ...[0, 1, 2].flatMap((i) => sl95.screensOf(i)).filter((s) => s.with === 'plate').flatMap((s) => SIDES.map((e): Push => ({ x: s.side * 0.74, y: sl95.floorAt(s.d) + (BARS[0] + BARS[1]) / 2 + e * 0.062, d: s.d + s.to * 0.016, r: 0.05, out: [0, s.to] }))),
  // The red ones on the poles by the aisle, and on the posts between the windows.
  ...plan.poles.filter((p) => Math.min(p.d, plan.length - p.d) > 2.5 && Math.abs(p.x) < 1).map((p): Push => ({ x: p.x + (Math.abs(p.x) === sl95.BEND ? 0 : Math.sign(p.x) * 0.012), y: sl95.floorAt(p.d) + 1.32, d: p.d, r: 0.045, out: [0, 0] })),
  ...sl95.WINDOW_POSTS.map(([d, side]): Push => ({ x: side * 1.21, y: 1.82, d, r: 0.045, out: [-side, 0] })),
  // The green one beside each double door.
  ...plan.doors.flatMap((o, door) => (o.single ? [] : SIDES.filter((s) => opens(o, s)).map((side) => beside(o, door, side, 1.195, sl95.LOW + 1.16, (o.d > plan.length / 2 ? 1 : -1) * (o.leaf + 0.2), 0.04)))),
];
const metro: Of = (plan) => [
  ...onLeaves(plan, WIDE, mx.HALF - 0.054, mx.PUSH.inside.y, mx.PUSH.inside.v, 0.03, false),
  ...onLeaves(plan, WIDE, mx.PUSH.outside.x, mx.PUSH.outside.y, mx.PUSH.outside.v, mx.PUSH.outside.r, true, -1),
];
const OF: Record<Kind, Of> = { sl18, sl79: sl79s, sl95: sl95s, mx3000: metro };
const known = new Map<TramKind, readonly Push[]>();
export const pushesOf = (of: TramKind): readonly Push[] => { let l = known.get(of); if (!l) known.set(of, l = OF[of.kind](of.plan, of.first)); return l; };

/** The door that one of them opens: its own, or else the nearest, on the side where the platform is if there is one. */
export function doorFor(plan: Plan, p: Push, platform?: 1 | -1): { index: number; side: 1 | -1; away: number } | undefined {
  const all = plan.doors.flatMap((d, index) => SIDES.filter((side) => opens(d, side) && (!platform || platform === side)).map((side) => ({ index, side, away: (index === p.door ? 0 : Math.abs(d.d - p.d)) + (side === (p.side ?? Math.sign(p.x)) ? 0 : 0.01) })));
  return all.length ? all.reduce((a, b) => (b.away < a.away ? b : a)) : undefined;
}

/** So far beside a button a finger or a shot may be, metres. */
export const LEEWAY = 0.045;
/** Something that says where a place in the tram is in the world: Aboard. */
interface Lies { at(x: number, back: number, to: { x: number; y: number; z: number; yaw: number } | undefined, h: number): { x: number; y: number; z: number; yaw: number } }
export interface Aim { push: Push; far: number; at: THREE.Vector3; /** Out of the button, or back to whoever looks at one without a face. */ out: THREE.Vector3 }
/** The button that a look or a shot from somewhere goes to, no further off than `most`. What is in the way is for the caller to find out. */
export function aimedAt(list: readonly Push[], tram: Lies, from: THREE.Vector3, dir: THREE.Vector3, most: number, only?: (p: Push) => boolean): Aim | undefined {
  let best: Aim | undefined, least = Infinity;
  for (const push of list) {
    if (only && !only(push)) continue;
    const p = tram.at(push.x, push.d, undefined, push.y), dx = p.x - from.x, dy = p.y - from.y, dz = p.z - from.z, t = dx * dir.x + dy * dir.y + dz * dir.z; if (t < 0.05 || t > most) continue;
    const off = Math.hypot(dx - dir.x * t, dy - dir.y * t, dz - dir.z * t), much = Math.max(0, off - push.r) + t * 0.01; if (off > push.r + LEEWAY || much > least) continue; // the one that is hit, and of two in a line the nearer
    const [a, b] = push.out, c = Math.cos(p.yaw), s = Math.sin(p.yaw), out = a || b ? new THREE.Vector3(a * c + b * s, 0, b * c - a * s) : new THREE.Vector3(-dir.x, 0, -dir.z).normalize();
    if (out.x * dir.x + out.y * dir.y + out.z * dir.z > -0.08) continue; // seen from behind
    least = much; best = { push, far: t, at: new THREE.Vector3(p.x, p.y, p.z), out };
  }
  return best;
}
