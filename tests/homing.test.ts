import { describe, expect, it } from 'vitest';
import { Homing, HOMING, ways } from '../src/car/homing';
import { offRails } from '../src/car/train';
import { IDLE, type Ground } from '../src/car/physics';
import { Walls } from '../src/car/walls';
import type { Pose } from '../src/sim/types';
import { SL18, type Plan } from '../src/vehicle/plan';
import { MX3000, MX6 } from '../src/vehicle/mx3000/plan';
import { SL79 } from '../src/vehicle/sl79/plan';
import { SL95 } from '../src/vehicle/sl95/plan';

const flat = (walls = new Walls()): Ground => ({ height: () => 1, touch: (...a) => walls.touch(...a) });
const ALL: [string, Plan][] = [['SL18', SL18], ['SL95', SL95], ['SL79', SL79], ['MX3000', MX3000], ['MX3000 x 2', MX6]];
const FPS = 60;
const joints = (plan: Plan): number[] => [0, ...plan.pivots, plan.length];
/** A track to the east through the origin, of which the odometer reads x. */
const east = (s: number): Pose => ({ x: s, y: 1, z: 0, dx: 1, dz: 0 });
/** A bend to the right of radius r. */
const round = (r: number) => (s: number): Pose => ({ x: r * Math.sin(s / r), y: 1, z: r - r * Math.cos(s / r), dx: Math.cos(s / r), dz: Math.sin(s / r) });
/** Stretched out with its nose at x, z, facing `a` from the east towards the south. */
const stands = (x: number, z: number, a: number) => (back: number): Pose => ({ x: x - Math.cos(a) * back, y: 1, z: z - Math.sin(a) * back, dx: Math.cos(a), dz: Math.sin(a) });

/** Drives it home frame by frame. Everything about it goes on without a jump, and it stays in one piece. */
function run(h: Homing, plan: Plan, track: (s: number) => Pose, name: string, each: (h: Homing) => void = () => {}): { time: number; backed: boolean } {
  const J = joints(plan), at = [...J, plan.length * 0.37]; let was = at.map((d) => h.pose(d)), v = h.v, time = 0, backed = false;
  while (!h.done && time < 60) {
    h.step(1 / FPS); time += 1 / FPS; backed ||= h.v < -0.1;
    const now = at.map((d) => h.pose(d)), most = (Math.max(Math.abs(v), Math.abs(h.v)) / FPS) * 1.25 + 0.06;
    const wrong = (what: string, d: number) => expect.fail(`${name} at ${time.toFixed(2)} s, ${d} m back: ${what}`);
    if (!h.hops) now.forEach((p, i) => {
      const far = Math.hypot(p.x - was[i].x, p.z - was[i].z); if (far >= most) wrong(`jumps ${far}`, at[i]);
      if (p.dx * was[i].dx + p.dz * was[i].dz <= 0.985) wrong('turns at once', at[i]);
    });
    for (let i = 1; i < J.length; i++) { const off = Math.abs(Math.hypot(now[i].x - now[i - 1].x, now[i].z - now[i - 1].z) - (J[i] - J[i - 1])); if (off >= 0.35) wrong(`stretched ${off}`, J[i]); }
    if (Math.abs(h.v - v) > (HOMING.brake / FPS) * 1.3 + 0.7 && !h.hops) wrong(`from ${v} to ${h.v} m/s at once`, 0);
    each(h); was = now; v = h.v;
  }
  expect(h.done, name).toBe(true);
  for (const d of at) { const p = h.pose(d), q = track(h.s - d); expect(Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z), `${name} in the end`).toBeLessThan(1e-6); expect(p.dx * q.dx + p.dz * q.dz).toBeCloseTo(1, 9); }
  return { time, backed };
}

describe('the way back onto the rails', () => {
  it('leads from any place to any other in two bends and a straight', () => {
    for (let k = 0; k < 200; k++) {
      const from = { x: 0, z: 0, a: k }, to = { x: 30 * Math.sin(k * 7), z: 30 * Math.cos(k * 3), a: k * 2.3 };
      for (const w of ways(from, to, 12)) {
        let { x, z, a } = from;
        for (const [bend, l] of w) { expect(l).toBeGreaterThanOrEqual(0); if (bend) { x += (Math.sin(a + bend * l) - Math.sin(a)) / bend; z -= (Math.cos(a + bend * l) - Math.cos(a)) / bend; a += bend * l; } else { x += Math.cos(a) * l; z += Math.sin(a) * l; } }
        expect(Math.hypot(x - to.x, z - to.z)).toBeLessThan(1e-4); expect(Math.cos(a - to.a)).toBeCloseTo(1, 6);
      }
    }
  });
  it('is driven by every vehicle, at any speed, from either side, straight and in curves, without a jump', () => {
    for (const [type, plan] of ALL) for (const [kind, track] of [['straight', east], ['bend', round(40)]] as const) for (const v of [-6, 0, 6, 14, 25]) for (const z of [-14, -3, 0.4, 6, 20]) for (const a of [-0.6, 0, 0.5]) {
      const name = `${type} ${kind} ${v} m/s, ${z} m off, ${a}`, p = track(0), t = Math.atan2(p.dz, p.dx) + a, h = Homing.plan(flat(), stands(p.x, p.z + z, t), v, plan, { pose: track, at: 0, limit: Infinity })!;
      expect(h, name).toBeDefined(); expect(h.hops, name).toBe(false);
      const { time, backed } = run(h, plan, track, name);
      expect(backed, name).toBe(v < 0); expect(time, name).toBeLessThan(type === 'MX3000 x 2' ? 24 : 17);
      if (Math.abs(v) < HOMING.rolls) expect(h.v, name).toBe(0); else expect(h.v, name).toBeGreaterThan(5);
    }
  });
  it('keeps its speed when it runs along the rails', () => {
    for (const [type, plan] of ALL) { const h = Homing.plan(flat(), stands(0, 3, 0), 22, plan, { pose: east, at: 0, limit: Infinity })!; let least = 99; run(h, plan, east, type, () => { least = Math.min(least, h.v); }); expect(least, type).toBeGreaterThan(20); }
  });
  it('turns round where the track runs the other way', () => {
    for (const [type, plan] of ALL) { const h = Homing.plan(flat(), stands(0, 6, Math.PI), 0, plan, { pose: east, at: 0, limit: Infinity })!; expect(h.hops).toBe(false); run(h, plan, east, type); }
  });
  it('goes round a house, backs off from one, and hops where there is no way', () => {
    for (const [type, plan] of ALL.slice(0, 4)) {
      const box = (walls: Walls, x: number, z: number, X: number, Z: number) => { for (const [a, b, c, d] of [[x, z, X, z], [X, z, X, Z], [X, Z, x, Z], [x, Z, x, z]]) walls.add('house', a, b, c, d, 0, 9); };
      const inside = (h: Homing, x: number, z: number, X: number, Z: number) => { for (let d = 0; d <= plan.length; d += 1) { const p = h.pose(d); expect(p.x > x && p.x < X && p.z > z && p.z < Z, `${type} through the house`).toBe(false); } };
      const beside = new Walls(); box(beside, 12, 4, 30, 12);
      const a = Homing.plan(flat(beside), stands(0, 8, 0), 0, plan, { pose: east, at: 0, limit: Infinity })!; expect(a.hops, type).toBe(false); run(a, plan, east, type, () => inside(a, 12, 4, 30, 12));
      const ahead = new Walls(); box(ahead, 1.5, 4, 60, 30);
      const b = Homing.plan(flat(ahead), stands(0, 12, 0), 0, plan, { pose: east, at: 0, limit: Infinity })!; expect(b.hops, type).toBe(false); expect(run(b, plan, east, type, () => inside(b, 1.5, 4, 60, 30)).backed, type).toBe(true);
      const shut = new Walls(); shut.add('fence', -400, 6, 400, 6, 0, 9);
      const c = Homing.plan(flat(shut), stands(0, 12, 0), 0, plan, { pose: east, at: 0, limit: Infinity })!; expect(c.hops, type).toBe(true); expect(run(c, plan, east, type).time).toBeLessThan(2.5);
    }
  });
  it('brakes before it backs off, if it comes too fast for a way ahead', () => {
    for (const [type, plan] of ALL.slice(0, 4)) for (const v of [8, 20]) {
      const walls = new Walls(); walls.add('house', 24, 5, 24, 60, 0, 9); walls.add('house', 24, 5, 90, 5, 0, 9);
      const h = Homing.plan(flat(walls), stands(0, 14, 0), v, plan, { pose: east, at: 0, limit: Infinity })!, name = `${type} ${v}`; expect(h.hops, name).toBe(false);
      let far = 0; run(h, plan, east, name, () => { far = Math.max(far, h.pose(0).z > 5 ? h.pose(0).x : 0); }); expect(far, name).toBeLessThan(24);
    }
  });
  it('waits for a tram that is in its way, and goes on when that has gone', () => {
    for (const [type, plan] of ALL) {
      const h = Homing.plan(flat(), stands(0, 5, 0), 12, plan, { pose: east, at: 0, limit: Infinity })!, tram = Array.from({ length: 20 }, (_, i) => ({ x: 45 + i * 1.5, y: 1, z: 0 })), beside = tram.map((p) => ({ ...p, z: -3.5 }));
      for (let t = 0; t < 12; t += 0.05) { h.watch([beside, tram]); h.step(0.05); } expect(h.v, type).toBe(0); expect(h.pose(0).x, type).toBeLessThan(42); expect(h.pose(0).x, type).toBeGreaterThan(30); expect(h.done, type).toBe(false); expect(h.stuck, type).toBe(false);
      for (let t = 0; t < 14; t += 0.05) { h.watch([beside]); h.step(0.05); } expect(h.done, type).toBe(true);
      const k = Homing.plan(flat(), stands(0, 5, 0), 12, plan, { pose: east, at: 0, limit: Infinity })!; for (let t = 0; t < 30; t += 0.05) { k.watch([tram]); k.step(0.05); } expect(k.stuck, type).toBe(true); expect(k.pose(0).x, type).toBeLessThan(42);
    }
  });
  it('gives up when the rails are too far away, or far above or below', () => {
    const rails = { pose: east, at: 0, limit: Infinity };
    expect(Homing.plan(flat(), stands(0, HOMING.near + 1, 0), 0, SL18, rails)).toBeUndefined();
    expect(Homing.plan(flat(), stands(0, HOMING.near - 1, 0), 0, SL18, rails)).toBeDefined();
    expect(Homing.plan(flat(), stands(0, 5, 0), 0, SL18, { ...rails, pose: (s) => ({ ...east(s), y: 1 + HOMING.level + 1 }) })).toBeUndefined();
  });
  it('never goes on past the last place it may stand at', () => {
    for (const [type, plan] of ALL) for (const v of [0, 20]) for (const limit of [plan.length + 40, plan.length + 3, 5]) {
      const h = Homing.plan(flat(), stands(0, 4, 0), v, plan, { pose: east, at: 0, limit })!; run(h, plan, east, `${type} ${limit}`, () => expect(h.s).toBeLessThanOrEqual(limit + 0.01));
    }
  });
  it('can be taken over on the way, where it is and as fast as it goes', () => {
    for (const [type, plan] of ALL) {
      const h = Homing.plan(flat(), stands(0, 12, 0.3), 9, plan, { pose: east, at: 0, limit: Infinity })!; for (let i = 0; i < 90; i++) h.step(1 / FPS);
      const l = offRails(flat(), (d) => h.pose(d), h.v, 'clear', plan); l.landed(); l.step(1 / FPS, { ...IDLE });
      expect(l.v, type).toBeGreaterThan(h.v - 0.5);
      for (const d of joints(plan)) { const p = l.pose(d), q = h.pose(d); expect(Math.hypot(p.x - q.x, p.z - q.z), type).toBeLessThan(0.5); expect(Math.abs(p.y - q.y), type).toBeLessThan(0.05); }
    }
  });
});
