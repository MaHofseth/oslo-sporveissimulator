import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { autopilot } from '../src/sim/autopilot';
import { Network } from '../src/sim/network';
import { Service } from '../src/sim/service';
import { SHUNTING, Tram } from '../src/sim/tram';
import type { Pose, RailView } from '../src/sim/types';
import { withMetro } from '../src/sim/metrolines';
import { Vehicle } from '../src/vehicle';
import { KINDS } from '../src/vehicle/kinds';

/** Changing ends on the move: `Service.changeCab`, the player's R. */
const network = new Network(withMetro(JSON.parse(readFileSync('public/map/network.json', 'utf8')))), DT = 1 / 60;
const NEW = KINDS.sl18, OLD = KINDS.sl79, METRO = KINDS.mx3000;
/** One that roams along line 17, and has got up to so much. */
const rolling = (kind = NEW, v = 10, line = '17') => {
  const s = new Service(network, { kind: 'line', line, dir: 0 }, 'clear', () => 0.5, kind.drive);
  s.leaveLine(); s.tram.s += 150; s.path.advance(s.tram.s); s.tram.v = v; s.tram.setNotch(0);
  return s;
};
/** The two ends of it in the world: its front on the track, and its tail. */
const ends = ({ path, tram }: Service) => [path.pose(tram.s), path.pose(tram.s - tram.type.length)];
const apart = (a: Pose, b: Pose) => Math.hypot(a.x - b.x, a.z - b.z);
const run = (s: Service, seconds: number, each: () => void = () => {}) => { for (let i = 0; i < seconds / DT; i++) { s.step(DT); each(); } };

describe('changing ends on the move', () => {
  it.each([['SL18', NEW, '17'], ['SL79', OLD, '17'], ['MX3000', METRO, '1']] as const)('leaves the %s rolling where it is, as fast as it did; power then stops it and drives it off the other way, without a jump', (_, kind, line) => {
    const s = rolling(kind, 10, line), { tram } = s, before = ends(s);
    expect(s.changeCab()).toBe(true);
    expect([tram.backing, tram.v]).toEqual([true, 10]);
    ends(s).forEach((p, i) => expect(apart(p, before[i])).toBe(0));
    let from = tram.s; run(s, 1); expect(tram.s - from).toBeGreaterThan(9); // still the way it went
    let turned = 0; s.onTurned = () => turned++;
    tram.setNotch(4); from = tram.s;
    let [front, rear] = ends(s), v = tram.v, was = true; const top = { step: 0, jump: 0 };
    run(s, 25, () => {
      const [f, r] = ends(s), same = was === tram.backing, there = same ? [f, r] : [r, f];
      top.step = Math.max(top.step, Math.max(apart(there[0], front), apart(there[1], rear)) - Math.max(v, tram.v) * DT); top.jump = Math.max(top.jump, same ? Math.abs(tram.v - v) : tram.v + v);
      [front, rear, v, was] = [f, r, tram.v, tram.backing];
    });
    expect(top.step).toBeLessThan(0.02); // no end of it was ever further from where it was a moment before than its speed takes it
    expect(top.jump).toBeLessThan(2.2 * DT);
    expect([turned, tram.backing]).toEqual([1, false]); expect(tram.v).toBeGreaterThan(3);
  });

  it('drives off at once when it has stopped, with the power it was stopped with', () => {
    const s = rolling(NEW, 6), { tram } = s; s.changeCab(); tram.setNotch(5);
    let stood = 0; run(s, 12, () => { if (tram.v < 0.05) stood += DT; });
    expect(stood).toBeLessThan(0.25); expect(tram.v).toBeGreaterThan(3);
  });

  it('changes nothing twice, whatever the controller did, and lets it be moved in between', () => {
    for (const n of [5, 3, 1, 0, -2, -5]) {
      const one = rolling(), two = rolling();
      for (const s of [one, two]) { s.tram.setNotch(n); run(s, 2); }
      two.changeCab(); two.changeCab();
      expect(two.tram.notch).toBe(n);
      for (const s of [one, two]) run(s, 2);
      expect([two.tram.s, two.tram.v, two.tram.effort, two.tram.backing]).toEqual([one.tram.s, one.tram.v, one.tram.effort, false]);
      expect(ends(two)).toEqual(ends(one));
    }
    const s = rolling(); s.tram.setNotch(4); s.changeCab(); expect(s.tram.notch).toBe(0);
    s.tram.setNotch(3); s.changeCab(); expect(s.tram.notch).toBe(0); // power the one way is no power the other
  });

  it('brakes as ever, and then stands until there is power: with the controller, the mushroom and the far end of it', () => {
    for (const how of ['brake', 'mushroom', 'far end'] as const) {
      const a = rolling(), b = rolling(); b.changeCab();
      for (const { tram } of [a, b]) { tram.setNotch(how === 'brake' ? -4 : -5); tram.emergency = how === 'mushroom'; tram.farebrems = how === 'far end'; }
      const took = [a, b].map((s) => { let t = 0; run(s, 15, () => { if (s.tram.v) t += DT; }); return t; });
      expect(took[1]).toBeCloseTo(took[0], 6); expect([b.tram.v, b.tram.backing]).toEqual([0, false]);
      expect(apart(ends(a)[0], ends(b)[1])).toBeLessThan(1e-6); // the same place, seen from the other end
    }
  });

  it('is pushed the way one looks by the super boost, and holds its speed on the first notch', () => {
    const s = rolling(NEW, 15); s.changeCab(); s.tram.boost = true;
    let t = 0; while (s.tram.backing && t < 5) { s.step(DT); t += DT; }
    expect(t).toBeLessThan(1.5); run(s, 1); expect(s.tram.v).toBeGreaterThan(8);
    const c = rolling(NEW, 8); c.tram.setNotch(1); run(c, 1); const { v } = c.tram; c.changeCab(); expect(c.tram.notch).toBe(1); run(c, 4); expect(c.tram.v).toBeCloseTo(v, 1);
  });

  it('leaves a line at once, shuts the doors, and stays there when one comes back', () => {
    const s = new Service(network, { kind: 'line', line: '17', dir: 0 }, 'clear', () => 0.5); let left = 0; s.onLeftLine = () => left++;
    s.tram.s += 60; s.path.advance(s.tram.s); s.tram.v = 1; s.tram.doorsOpen = true;
    expect(s.changeCab()).toBe(true); expect([s.mode.kind, left, s.tram.doorsOpen]).toEqual(['free', 1, false]);
    s.changeCab(); expect([s.mode.kind, left, s.tram.backing]).toEqual(['free', 1, false]);
  });

  it('is changing ends as before at a standstill', () => {
    const a = rolling(NEW, 0), b = rolling(NEW, 0); a.changeEnds(); b.changeCab();
    expect([ends(b), b.tram.notch, b.tram.backing]).toEqual([ends(a), a.tram.notch, false]);
  });

  it('slows the SL79 gently to what it may do from its desk at the back, without a fine for the time that takes', () => {
    const s = rolling(OLD, 12), { tram, path } = s; while (path.limitOver(tram.s - 30, tram.s + 160) < 45) path.advance(++tram.s); // where the track itself allows it
    tram.rear = true; s.changeCab();
    let hard = 0; const said: string[] = []; s.onNotice = (n) => { if (n.text.startsWith('Speeding')) said.push(n.text); }; run(s, 3, () => { hard = Math.min(hard, tram.a); });
    expect(hard).toBeGreaterThan(-1); expect(tram.v).toBeGreaterThan(9); expect(tram.v).toBeLessThan(11.5);
    let t = 3; while (tram.v > SHUNTING + 0.1 && t < 60) { s.step(DT); t += DT; }
    expect(t).toBeGreaterThan(8); expect(t).toBeLessThan(25); expect([tram.backing, said]).toEqual([true, []]);
  });

  it('lets the autopilot stop it first, and only then drive on', () => {
    const s = rolling(); s.changeCab(); let t = 0;
    while (s.tram.backing && t < 20) { autopilot(s); s.step(DT); t += DT; }
    expect(t).toBeLessThan(15); for (let i = 0; i < 600; i++) { autopilot(s); s.step(DT); }
    expect(s.tram.v).toBeGreaterThan(2);
  });

  it('forgets it when the tram is put somewhere else', () => { const t = rolling().tram; t.changeCab(); t.park(5); expect(t.backing).toBe(false); });
});

describe('a tram seen while it rolls with its driver at the tail', () => {
  const flat: RailView = { pose: (s) => ({ x: 0, y: 0, z: -s, dx: 0, dz: -1 }), height: () => 0, grade: () => 0, curvature: () => 0, limit: () => 99, limitOver: () => 99, nextLimit: () => undefined, end: 1e9 };
  const seen = (kind = NEW, set: Partial<Tram> = {}) => {
    const v = new Vehicle(flat, kind), t = new Tram(flat, 'clear', kind.drive), eye = new THREE.Vector3(), ahead = new THREE.Vector3();
    Object.assign(t, { s: 100, v: 8, notch: 0 }, set); v.update(t, 50, false, 0.02); v.cab.updateMatrixWorld(true); v.cab.getWorldPosition(eye); v.cab.getWorldDirection(ahead).negate();
    return { v, eye, ahead };
  };
  it('puts the driver in the cab at the other end, looking back, and its headlights shine the way it goes', () => {
    const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => pen), set: () => true });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) });
    const { length, eye: at } = NEW.plan, { v, eye, ahead } = seen(NEW, { backing: true }), plain = seen();
    expect(eye.z).toBeCloseTo(-(100 - length + at[1]), 4); expect(ahead.z).toBeCloseTo(1, 5);
    expect(plain.eye.z).toBeCloseTo(-(100 - at[1]), 4); expect(plain.ahead.z).toBeCloseTo(-1, 5);
    expect(v.front.z).toBeCloseTo(-100, 4); expect(v.front.dz).toBeCloseTo(-1, 5); expect(plain.v.front.z).toBeCloseTo(-100, 4);
    v.doorSide = 1; plain.v.doorSide = 1; expect([v.side, plain.v.side]).toEqual([-1, 1]); // the same side of the street
    // One with a single cab stays as it lies: only the driver goes to the other end, and back.
    const one = seen(OLD), back = seen(OLD, { backing: true, rear: true });
    expect(back.v.lie).toEqual(one.v.lie); expect([back.v.rear, back.v.turned, back.v.behind(3)]).toEqual([true, false, 3]);
    expect(back.eye.z).toBeCloseTo(-(100 - OLD.plan.shunt![1]), 4); expect(back.ahead.z).toBeCloseTo(1, 5);
    vi.unstubAllGlobals();
  });
});
