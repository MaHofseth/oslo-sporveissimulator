/** A tram or a train that goes over an edge (car/fall.ts): it tips, falls, lies still, and never gets into the ground. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { Fall, FALL } from '../src/car/fall';
import { Loose } from '../src/car/loose';
import { IDLE, type Controls, type Ground } from '../src/car/physics';
import { offRails, type OffRails } from '../src/car/train';
import type { NetworkData } from '../src/map';
import { Network } from '../src/sim/network';
import { Service } from '../src/sim/service';
import { toTrack } from '../src/sim/travel';
import { SL18, strewn, frames, lay, type Plan } from '../src/vehicle/plan';
import { MX3000 } from '../src/vehicle/mx3000/plan';
import { SL79 } from '../src/vehicle/sl79/plan';
import { SL95 } from '../src/vehicle/sl95/plan';

const FLEET: [string, Plan, boolean][] = [['SL18', SL18, false], ['SL79', SL79, false], ['SL95', SL95, false], ['MX3000', MX3000, true]], TOP = 2, R = new Vector3();
/** Land 2 m high, with an edge along z = 0 and a bottom `low` beyond it, and perhaps water on that. With `rail` it is the side of a bridge. */
const edge = (low: number, wet?: number, rail = false): Ground => {
  const floor = (_: number, z: number) => (z < 0 ? low : TOP);
  return { height: (x, z, y) => (rail && z < 0 && y > low + 1 ? undefined : floor(x, z)), floor, water: (_, z) => (z < 0 ? wet : undefined), railed: (_, z) => (rail && z > -1.1 ? { nx: 0, nz: 1 } : undefined), touch: () => undefined };
};
const start = (plan: Plan, ground: Ground, v: number, askew = 0, back = 6): OffRails => { const dx = Math.sin(askew), dz = -Math.cos(askew), l = offRails(ground, (b) => ({ x: -dx * (back + b), y: TOP, z: -dz * (back + b), dx, dz }), v, 'clear', plan); l.landed(); return l; };
interface Seen { t: number; deep: number; apart: number; jump: number; late: number }
/** Goes on until it lies still, and sees how deep anything of it got into the ground, how far its hinges came apart, and how far it jumped more than its speed. */
function until(l: OffRails, plan: Plan, ground: Ground, c: Partial<Controls> = {}): Seen {
  const seen: Seen = { t: 0, deep: 0, apart: 0, jump: 0, late: 0 }; let was: Vector3[] | undefined;
  for (; seen.t < 45 && !l.fall?.rests; seen.t += 1 / 60) {
    const before = l.fall?.bodies.map((b) => b.v.length()); l.step(1 / 60, { ...IDLE, ...c }); const f = l.fall; if (!f) continue;
    for (const b of f.bodies) for (const s of b.spots) { R.copy(s.at).applyQuaternion(b.q).add(b.p); const h = ground.floor!(R.x, R.z, R.y)!; if (h > R.y) seen.deep = Math.max(seen.deep, Math.min(h - R.y, h === TOP ? Math.abs(R.z) : Infinity)); }
    for (let i = 1; i < f.bodies.length; i++) { const at = (k: number) => { const b = f.bodies[k]; return new Vector3(0, -0.25, plan.pivots[i - 1] - b.mid).applyQuaternion(b.q).add(b.p); }; seen.apart = Math.max(seen.apart, at(i - 1).distanceTo(at(i))); }
    f.bodies.forEach((b, i) => { if (was && before) seen.jump = Math.max(seen.jump, b.p.distanceTo(was[i]) - Math.max(before[i], b.v.length()) / 60); }); was = f.bodies.map((b) => b.p.clone());
  }
  return seen;
}

describe('over an edge', () => {
  for (const [name, plan] of FLEET) it(`the ${name} falls, stays in one piece and out of the ground, and lies still`, () => {
    for (const [low, wet] of [[-3, 0.3], [-5, undefined], [-22, undefined]] as const) for (const v of [8, 20, 38]) for (const askew of [0, 0.5, 1.2]) {
      const ground = edge(low, wet), l = start(plan, ground, v, askew), at = `${low} at ${v} m/s, ${askew}`, seen = until(l, plan, ground);
      expect(l.fall?.rests, at).toBe(true); expect(seen.t, at).toBeLessThan(22); expect(seen.deep, at).toBeLessThan(0.3); expect(seen.apart, at).toBeLessThan(0.08); expect(seen.jump, at).toBeLessThan(0.08);
      expect(l.pose(0).y, at).toBeLessThan(TOP - 1); expect(l.v).toBe(0);
      const before = l.pose(3); for (let i = 0; i < 120; i++) l.step(1 / 60, IDLE); expect(l.pose(3)).toEqual(before); // not a tremble
    }
  }, 60_000);
  it('hangs over it by the nose when it is slow, with the rest of it still up there', () => {
    for (const [name, plan] of FLEET) {
      const ground = edge(-6), l = start(plan, ground, 3.5, 0, 0.5), { t } = until(l, plan, ground), nose = l.pose(0), tail = l.pose(plan.length); expect(t, name).toBeLessThan(25);
      expect(nose.z, name).toBeLessThan(0); expect(nose.pitch!, name).toBeLessThan(-0.015); expect(tail.y, name).toBeCloseTo(TOP, 0); expect(Math.abs(tail.pitch!), name).toBeLessThan(0.1);
    }
  });
  it('tips the nose first, and pulls the others after it', () => {
    const l = start(SL18, edge(-8), 14), when: number[] = []; for (let t = 0; t < 6; t += 1 / 60) { l.step(1 / 60, IDLE); l.fall?.bodies.forEach((b, i) => { when[i] ??= NaN; if (Number.isNaN(when[i]) && l.pose(b.mid).pitch! < -0.08) when[i] = t; }); }
    expect(when[0]).toBeLessThan(when[2]); expect(when[2]).toBeLessThan(when[4]);
  });
  it('tells how hard it lands, and of the water before the bottom', () => {
    const l = start(SL18, edge(-3, 0.3), 15), blows: string[] = []; l.onFall = (f) => { f.onBlow = (b) => { blows.push(b.what); expect(b.hard).toBeGreaterThan(0.9); expect(b.back).toBeGreaterThanOrEqual(0); expect(b.back).toBeLessThanOrEqual(SL18.length); }; };
    for (let t = 0; t < 8; t += 1 / 60) l.step(1 / 60, IDLE); expect(blows).toContain('water'); expect(blows.lastIndexOf('ground')).toBeGreaterThan(blows.indexOf('water')); expect(blows.length).toBeLessThan(30);
  });
  it('sinks slowly, and faster on land', () => {
    const time = (wet?: number) => { const l = start(SL79, edge(-9, wet), 30); let t = 0; for (; t < 20 && l.pose(5).y > -7; t += 1 / 60) l.step(1 / 60, IDLE); return t; }; expect(time(0.3)).toBeGreaterThan(time() * 1.5); expect(time(0.3)).toBeLessThan(12);
  });
  it('does not mind how long a picture takes', () => {
    for (const fps of [20, 60, 144]) { const l = start(SL18, edge(-6), 16); for (let i = 0; i < fps * 12; i++) l.step(1 / fps, IDLE); const p = l.pose(0); expect(l.fall!.rests, `${fps}`).toBe(true); expect(p.y).toBeCloseTo(-6, 0); expect(Math.abs(p.z + 45)).toBeLessThan(14); }
  });
});
describe('off the side of a bridge', () => {
  /** A deck 9 m wide and as good as without thickness, `top` over the ground. */
  const bridge = (top: number): Ground => { const on = (z: number, y: number) => z >= 0 && z < 9 && y > top - 1; return { height: (_, z, y) => (on(z, y) ? top : 0), floor: (_, z, y) => (z >= 0 && z < 9 && y >= top - 0.35 ? top : 0), touch: () => undefined }; };
  it('it ends on its wheels, its side or its roof, or leans against it, and is never thrown up again', () => {
    for (const [name, plan] of FLEET) for (const top of [6, 16]) for (const v of [7, 14, 25]) for (const askew of [0.6, 1.2]) {
      const g = bridge(top), dx = Math.sin(askew), dz = -Math.cos(askew), l = offRails(g, (b) => ({ x: -dx * (b + 3), y: top, z: Math.min(8, -dz * (b + 3)), dx, dz }), v, 'clear', plan), at = `${name} from ${top} m at ${v} m/s, ${askew}`; l.landed();
      const energy = (f: Fall): number => f.bodies.reduce((e, b) => { const w = R.copy(b.w).applyQuaternion(b.q.clone().invert()); return e + (b.v.lengthSq() / 2 + 9.81 * b.p.y) / b.im + (w.x ** 2 / b.ii.x + w.y ** 2 / b.ii.y + w.z ** 2 / b.ii.z) / 2; }, 0); let t = 0, low = Infinity, up = 0;
      for (; t < 30 && !l.fall?.rests; t += 1 / 60) { l.step(1 / 60, IDLE); if (!l.fall || l.fall.age < 1) continue; const e = energy(l.fall) / l.fall.bodies.reduce((m, b) => m + 9.81 / b.im, 0); up = Math.max(up, e - low); low = Math.min(low, e); }
      expect(l.fall?.rests ?? l.v === 0, at).toBe(true); expect(t, at).toBeLessThan(22); expect(up, at).toBeLessThan(1);
    }
  }, 60_000);
});
describe('J', () => {
  it('brings it back onto the rails from the ground under a bridge, and from the bottom of the fjord', () => {
    const network = new Network(JSON.parse(readFileSync('public/map/network.json', 'utf8')) as NetworkData), [line] = network.data.lines;
    for (const [low, wet] of [[-12, undefined], [-3, 0.3]] as const) {
      const s = new Service(network, { kind: 'line', line: line.id, dir: 0 }, 'clear', () => 0.5), { path } = s, front = s.route[1].s; s.relocate(path.laidOut[0], front, path.laidOut);
      const y0 = path.pose(front).y, l = start(SL18, edge(low, wet), 15), moved = { pose: (b: number) => { const p = l.pose(b), q = path.float(front); return { ...p, x: p.x + q.x, y: p.y + y0, z: p.z + q.z }; } }; s.derail(moved); until(l, SL18, edge(low, wet)); expect(l.fall?.rests).toBe(true);
      expect(s.loose).toBeDefined(); toTrack(s, (b) => path.pose(s.tram.s - b)); expect(s.loose).toBeUndefined(); expect(s.tram.v).toBe(0);
      for (const b of [0, 12, 30]) { const p = path.pose(s.tram.s - b), e = path.locate(s.tram.s - b); expect(p.pitch).toBeUndefined(); expect(p.roll).toBeUndefined(); expect(network.data.edges[e.edge].y.some((y) => Math.abs(y - p.y) < 3)).toBe(true); }
    }
  });
});
describe('what is no edge', () => {
  it('is driven down as before: kerbs, steps and banks', () => {
    for (const [name, plan] of FLEET) for (const low of [TOP - 0.2, TOP - 1, TOP - 1.4]) { const l = start(plan, edge(low), 10); for (let t = 0; t < 8; t += 1 / 60) l.step(1 / 60, { ...IDLE, gas: 0.5 }); expect(l.fall, `${name} ${low}`).toBeUndefined(); expect(l.pose(plan.length).y).toBeCloseTo(low, 1); }
    const bank: Ground = { height: (_, z) => Math.min(0, z * 0.5), floor: (_, z) => Math.min(0, z * 0.5), touch: () => undefined }, l = new Loose(bank, (b) => ({ x: 0, y: 0, z: 6 + b, dx: 0, dz: -1 }), 20); l.landed(); for (let t = 0; t < 3; t += 1 / 60) l.step(1 / 60, IDLE); expect(l.fall).toBeUndefined(); expect(l.pose(0).y).toBeLessThan(-10);
  });
});
describe('the railing of a bridge', () => {
  it('holds a slow tram, and gives way to a fast one', () => {
    for (const [name, plan] of FLEET) {
      const slow = start(plan, edge(-7, undefined, true), 2.8, 0, 0.5); let bumps = 0; slow.onBump = () => { bumps++; }; for (let t = 0; t < 3; t += 1 / 60) slow.step(1 / 60, IDLE); expect(slow.fall, name).toBeUndefined(); expect(slow.pose(0).z, name).toBeGreaterThan(-0.2); expect(bumps, name).toBeGreaterThan(0);
      const fast = start(plan, edge(-7, undefined, true), 12), gone: number[] = []; fast.onRail = (_, v) => { gone.push(v); }; until(fast, plan, edge(-7)); expect(gone, name).toHaveLength(1); expect(gone[0]).toBeGreaterThan(FALL.rail); expect(fast.fall?.rests, name).toBe(true); expect(fast.pose(0).y, name).toBeLessThan(0);
    }
  });
});
describe('how it is drawn', () => {
  it('lies upright as it did on its wheels, before it tips', () => {
    for (const [, plan, train] of FLEET) {
      const at = (b: number) => ({ x: b * 0.6, y: 3 - b * 0.02, z: b * 0.8, dx: -0.6, dz: -0.8 }), f = new Fall(edge(-5), at, 0, plan, train), a = frames(plan), b = frames(plan); lay(at, a, plan); strewn((d) => f.pose(d), b, plan);
      a.forEach((p, i) => { expect(b[i].x).toBeCloseTo(p.x, 1); expect(b[i].y).toBeCloseTo(p.y, 1); expect(b[i].z).toBeCloseTo(p.z, 1); expect(b[i].yaw).toBeCloseTo(p.yaw, 2); expect(b[i].pitch).toBeCloseTo(p.pitch, 2); expect(b[i].roll).toBeCloseTo(0, 3); });
    }
  });
});
