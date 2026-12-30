import { describe, expect, it } from 'vitest';
import { IDLE, type Controls, type Ground } from '../src/car/physics';
import { RIDE } from '../src/car/ride';
import { offRails, type OffRails } from '../src/car/train';
import { SL18, type Plan } from '../src/vehicle/plan';
import { MX3000 } from '../src/vehicle/mx3000/plan';
import { SL79 } from '../src/vehicle/sl79/plan';
import { SL95 } from '../src/vehicle/sl95/plan';

/** Ground that only rises and falls along the way, northwards: `f` by metres after a place. */
const land = (f: (s: number) => number, water?: number): Ground => ({ height: (_, z) => f(-z), floor: (_, z) => f(-z), water: () => water, touch: () => undefined });
const PLANS: [string, Plan][] = [['SL18', SL18], ['SL95', SL95], ['SL79', SL79], ['MX3000', MX3000]], FPS = 60, G = 9.81;
const ramp = (slope: number, high: number) => (s: number): number => (s > 0 ? 0 : Math.max(0, high + s * slope));
const start = (f: (s: number) => number, plan: Plan, v: number, back = 30, water?: number): OffRails => { const l = offRails(land(f, water), (b) => ({ x: 0, y: f(-back - b), z: back + b, dx: 0, dz: -1 }), v, 'clear', plan); l.landed(); return l; };
/** Seconds in the air of something thrown off the end of `f` with `up` m/s, and how high it gets. */
const thrown = (f: (s: number) => number, v: number, up: number): { t: number; high: number } => { const y = f(-1e-6); let t = 0.01; while (y + up * t - (G * t * t) / 2 > f(v * t)) t += 0.001; return { t, high: (up * up) / 2 / G }; };
/** How long its nose is in the air after the edge, and how high over that; `each` is called at every picture. */
const fly = (l: OffRails, f: (s: number) => number, v: number, c: Partial<Controls> = {}, each?: () => void): { t: number; high: number } => {
  let from = -1, t = 0, high = 0; const edge = f(-1e-6);
  for (let k = 0; k < 8 * FPS; k++) { if (!l.flying) l.v = v; l.step(1 / FPS, { ...IDLE, ...c }); each?.(); const p = l.pose(0), s = -p.z; if (s <= 0 || t) continue; high = Math.max(high, p.y - edge); if (from < 0) from = k; else if (p.y - f(s) < 0.03) t = (k - from) / FPS; }
  return { t, high };
};

describe('a tram that jumps', () => {
  it('stays in the air as long as anything thrown that way, and gets as high', () => {
    for (const [name, plan] of PLANS) for (const kmh of [40, 60, 80]) for (const [slope, high] of [[0, 1.2], [0.0875, 2], [0.176, 2]]) {
      if (slope === 0.176 && kmh < 80) continue; // the last of it is still on the ramp when the first comes down, and holds it back
      const v = kmh / 3.6, f = ramp(slope, high), g = slope ? f : (s: number): number => (s > 0 ? 0 : high), want = thrown(g, v, slope * v), l = start(g, plan, v), got = fly(l, g, v), at = `${name} ${kmh} km/h, ${slope}`;
      expect(l.fall, at).toBeUndefined(); expect(Math.abs(got.t - want.t), `${at}: ${got.t} s, not ${want.t}`).toBeLessThan(0.08); expect(Math.abs(got.high - want.high), at).toBeLessThan(0.1);
    }
  });
  it('leaves the ground over a crest at speed, and not when it is slow', () => {
    const crest = (s: number): number => -Math.abs(s) * 0.08;
    for (const [name, plan] of PLANS) { expect(fly(start(crest, plan, 22), crest, 22).t, name).toBeGreaterThan(0.6); let up = 0; const slow = start(crest, plan, 3, 6); fly(slow, crest, 3, {}, () => { up = Math.max(up, +slow.flying); }); expect(up, name).toBe(0); }
  });
  it('dips its nose slowly, bends a little, never gets into the ground, and hardly bounces', () => {
    for (const [name, plan] of PLANS) for (const v of [11, 17, 22]) {
      const f = ramp(0.0875, 2), l = start(f, plan, v), J = [0, ...plan.pivots, plan.length]; let was = 0, quick = 0, bent = 0, deep = 0, landed = false, again = 0, y = 0, jump = 0;
      l.onLand = ({ back }) => { if (!back) landed = true; };
      fly(l, f, v, {}, () => {
        const at = J.map((d) => l.pose(d)), pitch = (i: number): number => Math.atan2(at[i].y - at[i + 1].y, J[i + 1] - J[i]); if (!landed) quick = Math.max(quick, Math.abs(pitch(0) - was) * FPS); was = pitch(0);
        for (let i = 0; i + 2 < J.length; i++) bent = Math.max(bent, Math.abs(pitch(i) - pitch(i + 1))); for (const p of at) deep = Math.max(deep, f(-p.z) - p.y);
        if (landed && -at[0].z > 0) again = Math.max(again, at[0].y); if (y) jump = Math.max(jump, Math.abs(at[0].y - y)); y = at[0].y;
      });
      expect(landed, name).toBe(true); expect(quick, name).toBeLessThan(1.2); expect(bent, name).toBeLessThan(0.35); expect(deep, name).toBeLessThan(RIDE.squash + 0.01); expect(again, name).toBeLessThan(0.12); expect(jump, name).toBeLessThan(0.2);
    }
  });
  it('hardly bounces on a slope, either', () => {
    const f = (s: number): number => Math.min(0, -s * 0.3);
    for (const [name, plan] of PLANS) { const l = start(f, plan, 20); let down = false, again = 0; l.onLand = ({ back }) => { if (!back) down = true; }; fly(l, f, 20, {}, () => { const p = l.pose(0); if (down) again = Math.max(again, p.y - f(-p.z)); }); expect(down, name).toBe(true); expect(again, name).toBeLessThan(0.12); }
  });
  it('lies on the road as before: no hops on a street with bumps, and a kerb is no ramp', () => {
    const street = (s: number): number => 0.03 * Math.sin(s / 1.7) + 0.02 * Math.sin(s * 0.9), kerb = (s: number): number => (s > 0 ? 0.12 : 0);
    for (const [name, plan] of PLANS) for (const v of [6, 11, 14]) {
      let off = 0; const l = start(street, plan, v); fly(l, street, v, {}, () => { const p = l.pose(0); off = Math.max(off, p.y - street(-p.z)); }); expect(off, `${name} ${v}`).toBeLessThan(0.1);
      let high = 0; const k = start(kerb, plan, v); fly(k, kerb, v, {}, () => { high = Math.max(high, k.pose(0).y); }); expect(high, `${name} ${v}`).toBeLessThan(0.12 + 0.1);
    }
  });
  it('is not driven in the air, but goes on as it left the ground', () => {
    const f = (s: number): number => Math.min(0, -s * 0.36); // off the top of a bank, so long that all of a tram is off the ground at once. A metro train is too long for that
    for (const [name, plan] of PLANS.slice(0, 3)) for (const c of [{ gas: 1, boost: true }, { gas: -1 }, { turn: 1 }]) {
      const l = start(f, plan, 24); let v = 0, n = 0, side = 0, over = false; fly(l, f, 24, {}, () => { over ||= n > 0 && !l.flying; if (over || !l.flying) return; if (!n++) v = l.v; expect(l.v, name).toBeCloseTo(v, 6); l.step(1 / FPS, { ...IDLE, ...c }); if (l.flying) side = Math.max(side, Math.abs(l.pose(0).x)); });
      expect(n, name).toBeGreaterThan(5); expect(side, name).toBeLessThan(0.05);
    }
  });
  it('drives on after a jump it can take, and lies there after one that is too much, or into the water', () => {
    const bank = (h: number) => (s: number): number => (s > 0 ? 0 : h);
    for (const [name, plan] of PLANS) {
      const l = start(bank(3), plan, 20); fly(l, bank(3), 20); expect(l.fall, name).toBeUndefined(); expect(l.pose(0).y, name).toBeCloseTo(0, 1); const z = l.pose(0).z; l.step(0.5, { ...IDLE, gas: 1 }); expect(l.pose(0).z, name).toBeLessThan(z - 3);
      const high = start(bank(7), plan, 20); fly(high, bank(7), 20); expect(high.fall, name).toBeDefined();
      const slow = start(bank(3), plan, 5); fly(slow, bank(3), 5); expect(slow.fall, name).toBeDefined();
      const wet = start(bank(3), plan, 20, 30, 2); fly(wet, bank(3), 20); expect(wet.fall, name).toBeDefined();
    }
  });
});
