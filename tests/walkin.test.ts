import { describe, expect, it } from 'vitest';
import { Aboard } from '../src/car/aboard';
import { HALF_TRAM } from '../src/car/around';
import { IDLE, type Ground } from '../src/car/physics';
import { offRails } from '../src/car/train';
import { WALK, Walker } from '../src/car/walker';
import { doorFor, pushesOf } from '../src/vehicle/pushes';
import { KINDS, type TramKind } from '../src/vehicle/kinds';
import { between, opens } from '../src/vehicle/plan';
import type { Pose } from '../src/sim/types';

/** Nobody is put into a tram by a key: they walk in, so there has to be a way in wherever one may stand (main.ts). */
const EACH = Object.values(KINDS).map((k) => [k.kind, k] as const), SIDES = [1, -1] as const, go = { ahead: 1, side: 0, run: false };
const straight = (b: number): Pose => ({ x: 5, y: 2, z: b, dx: 0, dz: -1 });
const hill = (up: number) => (b: number): Pose => ({ x: 5, y: 20 - b * up, z: b, dx: 0, dz: -1 });
const all = (ground: (x: number, z: number) => number): Ground => ({ height: ground, touch: () => undefined });

/** Walks from the street or a platform straight to every door on that side, `off` from the middle of its opening (1 is its edge), as `Around.stroll` lets them, and gives those they do not get in by. */
function shut({ plan }: TramKind, ground: Ground, pose: (b: number) => Pose, side: 1 | -1, off = 0): string[] {
  const bad: string[] = [];
  plan.doors.forEach((d, i) => {
    if (!opens(d, side)) return;
    const tram = new Aboard(plan), w = new Walker(ground); w.tram = tram; tram.stand(pose, side, 1);
    const [a, b] = between(d), at = tram.at(side * 2.6, (a + b) / 2 + (off * (b - a)) / 2), turn = at.yaw + (side * Math.PI) / 2; w.place(at.x, at.y, at.z, turn);
    expect(tram.inside).toBe(false); expect(tram.bySeat() || tram.bySeat(true), 'no seat from outside').toBe(false);
    for (let t = 0; t < 3 && !(tram.inside && Math.abs(tram.x) < 0.95); t += 0.05) {
      w.step(0.05, go); if (tram.inside) continue;
      const { spine } = tram; for (let k = 1; k < spine.length; k++) { const a = spine[k - 1], b = spine[k], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; w.avoid({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l }, l / 2, HALF_TRAM + WALK.r); }
    }
    if (!tram.inside || Math.abs(tram.x) >= 0.95) bad.push(`door ${i} side ${side}: ${tram.inside ? `stuck at ${tram.x.toFixed(2)}` : 'outside'}`);
    else expect(Math.abs(w.y - tram.at(tram.x, tram.back).y), 'on the floor').toBeLessThan(0.25);
  });
  return bad;
}

describe('getting in on foot', () => {
  it.each(EACH)('%s: from the street, a platform and low ground beside the track', (kind, k) => {
    // Over the rails: a bank that falls away, ballast, the street, a kerb, and the platforms of the kind.
    for (const h of [-0.7, -0.4, -0.05, 0.1, 0.28, ...(kind === 'mx3000' ? [1] : [])]) for (const side of SIDES) expect(shut(k, all(() => 2 + h), straight, side), `${h} m`).toEqual([]);
  });
  it.each(EACH)('%s: on a hill, and where the ground falls away to one side', (_, k) => {
    for (const up of [0.08, -0.08]) for (const side of SIDES) expect(shut(k, all((_x, z) => 20 - z * up), hill(up), side)).toEqual([]);
    for (const by of [0.25, -0.25]) for (const side of SIDES) expect(shut(k, all((x) => 2 + (x - 5) * by), straight, side)).toEqual([]);
  });
  it.each(EACH)('%s: off its rails, folded up and askew on uneven ground', (_, k) => {
    for (const turn of [1, -1]) for (const wave of [0, 0.5]) {
      const ground = all((x, z) => 2 + wave * Math.sin(x / 9) * Math.cos(z / 7)), l = offRails(ground, (b) => ({ ...straight(b), y: ground.height(5, b, 2)! }), 9, 'clear', k.plan);
      for (let t = 0; t < 4; t += 1 / 30) l.step(1 / 30, { ...IDLE, gas: t < 2 ? 1 : 0, turn, handbrake: t > 2 });
      for (const side of SIDES) expect(shut(k, ground, (b) => l.pose(b), side), `${turn} ${wave}`).toEqual([]);
    }
  });
  it.each(EACH)('%s: also a little to the side of the middle of the door, but not past its edge', (_, k) => {
    for (const by of [0.8, -0.8]) for (const side of SIDES) expect(shut(k, all(() => 2), straight, side, by), `${by}`).toEqual([]);
    const { plan } = k, tram = new Aboard(plan), w = new Walker(all(() => 2)); w.tram = tram; tram.stand(straight, 1, 1);
    const wall = Array.from({ length: Math.floor(plan.length * 10) }, (_o, i) => i / 10).filter((b) => plan.doors.every((d) => b < between(d)[0] || b > between(d)[1]));
    for (const b of wall) { const at = tram.at(1.62, b); Object.assign(w, { x: at.x, y: 2, z: at.z }); tram.step(w, -0.1, 0); expect(tram.inside, `through the wall at ${b}`).toBe(false); expect([w.x, w.z]).toEqual([at.x, at.z]); }
  });
  it.each(EACH)('%s: has a button outside or a door that opens from there, on every side it has doors', (_, k) => {
    const outside = pushesOf(k).filter((p) => p.outside);
    for (const side of SIDES) if (k.plan.doors.some((d) => opens(d, side))) expect(outside.some((p) => p.side === side && doorFor(k.plan, p, side))).toBe(true);
  });
});

describe('the driver’s seat', () => {
  it.each(EACH)('%s: is within reach for whoever has just got up, at each desk, but not from the saloon', (_, { plan }) => {
    const tram = new Aboard(plan), w = new Walker(all(() => 2)); w.tram = tram; tram.stand(straight, 1, 0);
    tram.rise(w); expect(tram.bySeat()).toBe(true); expect(tram.bySeat(true)).toBe(!plan.shunt);
    if (plan.shunt) { tram.rise(w, true); expect(tram.bySeat(true)).toBe(true); expect(tram.bySeat()).toBe(false); }
    tram.enter(w, 0, plan.length / 2, 0); expect(tram.bySeat() || (!!plan.shunt && tram.bySeat(true))).toBe(false);
    if (plan.booth) { tram.enter(w, ...plan.up, 0); expect(tram.bySeat(), 'not through the door to the cab').toBe(false); }
  });
});
