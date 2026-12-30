import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AXLES, JOINTS, Loose, LOOSE } from '../src/car/loose';
import { IDLE, type Controls, type Ground } from '../src/car/physics';
import { Walls } from '../src/car/walls';
import type { NetworkData } from '../src/map';
import { Network } from '../src/sim/network';
import { Service } from '../src/sim/service';
import { TRAM } from '../src/sim/tram';
import { RailPath } from '../src/sim/railpath';
import { toTrack } from '../src/sim/travel';
import { SL18, type Plan } from '../src/vehicle/plan';
import { K, PIVOTS, SECTIONS } from '../src/vehicle/sl18';
import { SL79 } from '../src/vehicle/sl79/plan';
import { SL95 } from '../src/vehicle/sl95/plan';
import type { Weather } from '../src/sim/tram';

const network = new Network(JSON.parse(readFileSync('public/map/network.json', 'utf8')) as NetworkData);
const flat = (walls = new Walls()): Ground => ({ height: () => 1, touch: (...a) => walls.touch(...a) });
const start = (ground = flat(), v = 0) => new Loose(ground, (back) => ({ x: 0, y: 1, z: back, dx: 0, dz: -1 }), v); // heading north
const go = (l: Loose, c: Partial<Controls>, seconds: number, each?: () => void) => { for (let t = 0; t < seconds; t += 0.05) { l.step(0.05, { ...IDLE, ...c }); each?.(); } return l.pose(0); };
/** In one piece: as long as ever, and bent no more than its hinges allow. */
const whole = (l: Loose) => {
  const at = JOINTS.map((d) => l.pose(d));
  for (let i = 0; i < 5; i++) expect(Math.hypot(at[i].x - at[i + 1].x, at[i].z - at[i + 1].z)).toBeCloseTo(JOINTS[i + 1] - JOINTS[i], 3);
  for (let i = 1; i < 5; i++) { const a = l.pose(JOINTS[i] - 1), b = l.pose(JOINTS[i] + 1); expect(Math.acos(Math.min(1, a.dx * b.dx + a.dz * b.dz))).toBeLessThan(LOOSE.hinge + 0.01); }
};

const WEATHERS = ['clear', 'rain', 'snow'] as const, TRAMS = [SL18, SL95, SL79], DEG = 180 / Math.PI;
const north = (back: number) => ({ x: 0, y: 1, z: back, dx: 0, dz: -1 });
const facing = (l: Loose, back = 1) => { const p = l.pose(back); return Math.atan2(p.dx, -p.dz); };
/** Drives it frame by frame, and tells after each how far its nose has turned in it, in degrees, and how askew its last wheels slide. */
const feel = (l: Loose, plan: Plan, c: Partial<Controls>, seconds: number, each: (now: { t: number; turned: number; slip: number }) => void = () => {}, fps = 60) => {
  const at = plan.axles.at(-1)![1]; let yaw = facing(l), q = l.pose(at);
  for (let i = 1; i <= Math.round(seconds * fps); i++) {
    l.step(1 / fps, { ...IDLE, ...c }); const now = facing(l), p = l.pose(at), vx = p.x - q.x, vz = p.z - q.z;
    each({ t: i / fps, turned: Math.atan2(Math.sin(now - yaw), Math.cos(now - yaw)) * DEG, slip: Math.atan2(p.dx * vz - p.dz * vx, p.dx * vx + p.dz * vz) * DEG }); yaw = now; q = p;
  }
};

describe('how the tram off its rails feels', () => {
  it('answers the wheel as fast at any speed, and swells into the turn instead of twitching', () => {
    for (const v of [6, 12, 20, 30, 40]) {
      const l = start(flat(), v), rate: number[] = []; feel(l, SL18, { gas: 0.5, turn: 1 }, 0.6, ({ turned }) => rate.push(turned));
      const most = Math.max(...rate), reached = (part: number) => (rate.findIndex((r) => r >= most * part) + 1) / 60;
      expect(rate[0], `at ${v}`).toBeLessThan(most * 0.15); expect(reached(0.5), `at ${v}`).toBeLessThan(0.17);
      const back: number[] = []; feel(l, SL18, { gas: 0.5 }, 0.6, ({ turned }) => back.push(turned));
      expect(back[0], `at ${v}`).toBeGreaterThan(most * 0.8); expect(Math.abs(back.at(-1)!), `at ${v}`).toBeLessThan(most * 0.1);
    }
  });
  it('holds a drift for as long as asked, in any weather, without spinning out or stopping', () => {
    for (const plan of TRAMS) for (const weather of WEATHERS) for (const v of [8, 14, 20, 30]) for (const turn of [-1, 1]) {
      const l = new Loose(flat(), north, v, weather, plan), name = `${plan.length} ${weather} ${v}`; let least = 90, most = 0;
      feel(l, plan, { gas: 1, turn, handbrake: true }, 6, ({ t, slip }) => { if (t > 0.6) { least = Math.min(least, -slip * turn); most = Math.max(most, -slip * turn); } });
      expect(least, name).toBeGreaterThan(20); expect(most, name).toBeLessThan(55); expect(l.v, name).toBeGreaterThan(14);
    }
  });
  it('steers the drift both ways, and goes on when the wheel is let go', () => {
    for (const plan of TRAMS) for (const weather of WEATHERS) {
      const l = new Loose(flat(), north, 18, weather, plan), on = { gas: 1, handbrake: true }; let slid = 0;
      feel(l, plan, { ...on, turn: 1 }, 1); feel(l, plan, { ...on, turn: -1 }, 1, ({ slip }) => { slid = slip; expect(l.v).toBeGreaterThan(15); }); expect(slid).toBeGreaterThan(20);
      feel(l, plan, on, 3, ({ slip }) => { slid = slip; expect(l.v).toBeGreaterThan(15); }); expect(slid).toBeGreaterThan(8);
    }
  });
  it('lands back in line with a sweep of its tail past it', () => {
    for (const plan of TRAMS) for (const weather of WEATHERS) {
      const l = new Loose(flat(), north, 18, weather, plan); let past = 0, step = 0, was: number | undefined;
      feel(l, plan, { gas: 1, turn: 1, handbrake: true }, 0.8);
      feel(l, plan, { gas: 1 }, 3, ({ slip }) => { past = Math.max(past, slip); step = Math.max(step, Math.abs(slip - (was ?? slip))); was = slip; });
      expect(past).toBeGreaterThan(2); expect(past).toBeLessThan(15); expect(step).toBeLessThan(5); expect(l.v).toBeGreaterThan(20);
      expect(Math.abs(facing(l) - facing(l, plan.length - 1)) * DEG).toBeLessThan(3);
    }
  });
  it('is led by the bogie at the driven end on an SL79, and the wheels under its hinge roll after it', () => {
    for (const weather of WEATHERS) for (const turn of [-1, 1]) for (const v of [5, 12, 25, -6]) {
      const l = new Loose(flat(), north, v, weather, SL79), ahead = v > 0, [first, last] = [SL79.axles[0][1], SL79.axles[1][1]], hinge = SL79.pivots[0], name = `${weather} ${v} ${turn}`;
      const at = [ahead ? first : last, hinge]; let was = at.map((d) => l.pose(d));
      feel(l, SL79, { gas: ahead ? 0.3 : -1, turn }, 5, ({ t }) => {
        // Sideways to the half that leads, positive into the turn.
        const now = at.map((d) => l.pose(d)), { dx, dz } = l.pose(ahead ? hinge - 1 : hinge + 1), [lead, joint] = now.map((p, i) => (((p.z - was[i].z) * dx - (p.x - was[i].x) * dz) * turn) / Math.hypot(p.x - was[i].x, p.z - was[i].z)); was = now;
        if (t > 0.3) { expect(lead, name).toBeGreaterThan(0.08); expect(Math.abs(joint), name).toBeLessThan(lead / 2); }
        const a = l.pose(1), b = l.pose(SL79.length - 1); expect(Math.acos(Math.min(1, a.dx * b.dx + a.dz * b.dz)), name).toBeLessThan(LOOSE.hinge - 0.01); // never folded up as far as it goes
      });
    }
  });
  it('swings away from a standstill too, and the handbrake alone still holds it', () => {
    const l = start(); feel(l, SL18, { gas: 1, turn: 1, handbrake: true }, 2); expect(l.v).toBeGreaterThan(8);
    const s = start(); feel(s, SL18, { handbrake: true, gas: 1 }, 2); expect(s.v).toBe(0);
    const n = start(flat(), 15); feel(n, SL18, { handbrake: true, gas: 1, turn: 1 }, 0.03); feel(n, SL18, { handbrake: true, gas: 1 }, 2.5); expect(n.v).toBe(0); // a touch of the wheel is no drift
  });
  it('slides on along a wall without a jerk, and is heard once for each blow', () => {
    for (const plan of TRAMS) for (const v of [8, 15, 25]) for (const a of [10, 20, 35, 50, 70, 80]) {
      const walls = new Walls(), dx = Math.sin(a / DEG) * 300, dz = Math.cos(a / DEG) * 300, name = `${plan.length} at ${v}, ${a} degrees`; walls.add('house', -dx, -20 + dz, dx, -20 - dz, 0, 9);
      const l = new Loose(flat(walls), north, v, 'clear', plan); let was = v, bumps = 0; l.onBump = () => { bumps++; };
      feel(l, plan, { gas: 1 }, 3, ({ turned }) => { expect(was - l.v, name).toBeLessThan(1.6); expect(Math.abs(turned), name).toBeLessThan(3); was = l.v; });
      expect(l.v, name).toBeGreaterThan(17); expect(bumps, name).toBeLessThan(6);
    }
  });
  it('heaves over a kerb on its springs, and lies on the ground again after it, also up a hill', () => {
    for (const v of [8, 20]) {
      const l = start({ height: (_x, z) => (z < -20 ? 1.15 : 1), touch: () => undefined }, v); let was = 1;
      feel(l, SL18, {}, 0.7); feel(l, SL18, { gas: 0.3 }, 3, () => { const { y } = l.pose(0); expect(Math.abs(y - was)).toBeLessThan(0.06); was = y; }); expect(was).toBeCloseTo(1.15, 2);
    }
    const hill = (z: number) => 100 - z * 0.2, l = new Loose({ height: (_x, z) => hill(z), touch: () => undefined }, (back) => ({ ...north(back), y: hill(back) }), 20);
    feel(l, SL18, { gas: 1 }, 3, ({ t }) => { const p = l.pose(0); if (t > 1) expect(Math.abs(p.y - hill(p.z))).toBeLessThan(0.02); });
  });
  it('feels the weather, but is never helpless', () => {
    const far = (weather: Weather, c: Partial<Controls>, v: number, seconds: number) => { const l = new Loose(flat(), north, v, weather); feel(l, SL18, c, seconds); return -l.pose(0).z; };
    const [clear, rain, snow] = WEATHERS.map((w) => far(w, { gas: 1 }, 0, 4)); expect(rain).toBeLessThan(clear); expect(snow).toBeLessThan(rain); expect(snow).toBeGreaterThan(clear * 0.7);
    const [a, b, c] = WEATHERS.map((w) => far(w, { handbrake: true }, 20, 3)); expect(b).toBeGreaterThan(a); expect(c).toBeGreaterThan(b); expect(c).toBeLessThan(a * 1.5);
  });
  it('goes the same way at 30, 60 and 144 frames a second', () => {
    for (const plan of TRAMS) {
      const ends = [30, 60, 144].map((fps) => { const l = new Loose(flat(), north, 12, 'clear', plan); for (const c of [{ turn: 1 }, { turn: -1 }, { turn: 1, handbrake: true }, { turn: -1, handbrake: true }, {}]) feel(l, plan, { gas: 1, ...c }, 1, undefined, fps); return [l.pose(0), l.pose(plan.length)]; });
      for (const e of ends) for (const k of [0, 1]) expect(Math.hypot(e[k].x - ends[1][k].x, e[k].z - ends[1][k].z)).toBeLessThan(1);
    }
  });
});
describe('the tram off its rails', () => {
  it('pulls away, steers both ways like a car, and brakes to a stand', () => {
    for (const turn of [-1, 1]) {
      const l = start(), p = go(l, { gas: 1 }, 4);
      expect(l.v).toBeGreaterThan(10); expect(Math.abs(p.x)).toBeLessThan(0.01); expect(p.z).toBeLessThan(-20);
      go(l, { turn }, 1.5, () => whole(l));
      expect(Math.sign(l.pose(0).x)).toBe(turn);
      go(l, { gas: -1 }, 5); expect(l.v).toBeLessThanOrEqual(0);
    }
  });
  it('turns round in about its own length when slow', () => {
    const l = start(); let wide = 0;
    go(l, { gas: 0.4, turn: 1 }, 14, () => { if (l.v > 4) l.v = 4; whole(l); wide = Math.max(wide, l.pose(0).x); });
    expect(wide).toBeLessThan(LOOSE.radius * 2 + 4);
  });
  it('backs with the rear end in front, and stays in one piece going back and forth', () => {
    const l = start(); go(l, { gas: -1 }, 5);
    expect(l.v).toBeLessThan(-3); expect(l.pose(TRAM.length).z).toBeGreaterThan(TRAM.length + 8);
    for (let i = 0; i < 6; i++) go(l, { gas: i % 2 ? -1 : 1, turn: i % 3 - 1 }, 4, () => whole(l));
  });
  it('has its hinges and wheels where the model has them', () => {
    expect(JOINTS.slice(1, 5)).toEqual(PIVOTS.map((p) => p * K));
    expect(AXLES).toEqual(SECTIONS.filter((q) => q.bogie).map((q) => q.centre * K));
  });
  it('slides its rear out with the handbrake, and gathers it up again', () => {
    const wide = (handbrake: boolean) => { const l = start(flat(), 18); let most = 0; go(l, { turn: 1, handbrake, gas: handbrake ? 0 : 0.3 }, 1.5, () => { whole(l); most = Math.max(most, -l.pose(TRAM.length).x); }); return { l, most }; };
    const { l, most } = wide(true);
    expect(most).toBeGreaterThan(wide(false).most + 1);
    go(l, { gas: 1 }, 5); const a = l.pose(1), b = l.pose(33); expect(a.dx * b.dx + a.dz * b.dz).toBeGreaterThan(0.98);
  });
  it('stays in one piece, outside the houses and without a jump, in narrow streets driven madly', () => {
    const walls = new Walls(); let seed = 5; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = -6; i <= 6; i++) for (let k = -6; k <= 6; k++) { const x = i * 50 + 8, z = k * 50 + 8, s = 34; for (const [a, b, c, d] of [[0, 0, s, 0], [s, 0, s, s], [s, s, 0, s], [0, s, 0, 0]]) walls.add('house', x + a, z + b, x + c, z + d, 0, 9); }
    for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) walls.add('fence', 25 + a * 333, 25 + b * 333, 25 + c * 333, 25 + d * 333, 0, 9);
    const inside = (p: { x: number; z: number }) => { const u = ((p.x - 8) % 50 + 50) % 50, w = ((p.z - 8) % 50 + 50) % 50; return Math.min(u, 34 - u, w, 34 - w); };
    const l = new Loose(flat(walls), (back) => ({ x: 0, y: 1, z: back, dx: 0, dz: -1 }), 0); let deep = 0, out = false, seen = 0, jump = 0, still = 0, longest = 0, fast = 0, hops = 0, up = false, was = JOINTS.map((d) => l.pose(d));
    for (let n = 0; n < 500; n++) {
      const c = { gas: random() < 0.7 ? 1 : -1, turn: Math.round(random() * 2 - 1), handbrake: random() < 0.15, boost: random() < 0.1 };
      go(l, c, 0.4 + random(), () => {
        whole(l);
        still = Math.abs(l.v) < 0.5 ? still + 0.05 : 0; longest = Math.max(longest, still);
        const now = JOINTS.map((d) => l.pose(d));
        if (l.hopping) { hops += +!up; } else now.forEach((p, i) => { if (!up) jump = Math.max(jump, Math.hypot(p.x - was[i].x, p.z - was[i].z) - Math.max(fast, Math.abs(l.v)) * 0.05 * 1.6); if (Math.max(Math.abs(p.x - 25), Math.abs(p.z - 25)) > 333.2) out = true; if (Math.abs(p.x) < 280 && Math.abs(p.z) < 280) { seen++; deep = Math.max(deep, inside(p)); } });
        up = l.hopping; was = now; fast = Math.abs(l.v);
      });
    }
    expect(seen).toBeGreaterThan(5000);
    expect(deep).toBeLessThan(0.1); expect(jump).toBeLessThan(1.5);
    expect(longest).toBeLessThan(6); expect(out).toBe(false); expect(hops).toBeLessThan(20); // it never stays stuck
  });
  it('has sides that no corner gets into, all along and not only at the hinges', () => {
    for (const plan of TRAMS) {
      const walls = new Walls(); let seed = 11, deep = 0, seen = 0; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, s = 34;
      for (let i = -6; i <= 6; i++) for (let k = -6; k <= 6; k++) { const x = i * 50 + 8, z = k * 50 + 8; for (const [a, b, c, d] of [[0, 0, s, 0], [s, 0, s, s], [s, s, 0, s], [0, s, 0, 0]]) walls.add('house', x + a, z + b, x + c, z + d, 0, 9); }
      const into = (p: { x: number; z: number }) => { const u = ((p.x - 8) % 50 + 50) % 50, w = ((p.z - 8) % 50 + 50) % 50; return Math.min(u, s - u, w, s - w); };
      const l = new Loose(flat(walls), north, 0, 'clear', plan); let up = false;
      for (let n = 0; n < 200; n++) go(l, { gas: random() < 0.75 ? 1 : -1, turn: Math.round(random() * 2 - 1), handbrake: random() < 0.15 }, 0.4 + random(), () => {
        if (!l.hopping && !up) for (let d = 1.2; d < plan.length - 1; d += 0.5) { const p = l.pose(d); if (Math.abs(p.x) < 280 && Math.abs(p.z) < 280) { seen++; deep = Math.max(deep, into(p)); } }
        up = l.hopping;
      });
      expect(seen).toBeGreaterThan(20000); expect(deep, `${plan.length} m`).toBeLessThan(0.1);
    }
  });
  it('is quick and nimble in any weather, and goes on along a wall it did not hit straight on', () => {
    for (const weather of ['clear', 'rain', 'snow'] as const) {
      const l = new Loose(flat(), (back) => ({ x: 0, y: 1, z: back, dx: 0, dz: -1 }), 50 / 3.6, weather);
      go(l, { turn: 1, gas: 0.6 }, 2); const p = l.pose(0); expect(Math.hypot(p.x, p.z)).toBeLessThan(35); expect(p.dx > 0.6 || p.dz > 0).toBe(true);
    }
    const u = start(flat(), 40 / 3.6); go(u, { turn: 1, gas: 1, handbrake: true }, 3); expect(u.v).toBeGreaterThan(10);
    const walls = new Walls(); walls.add('house', -100, 60, 60, -100, 0, 9); // at 45 degrees across its way
    const l = start(flat(walls), 60 / 3.6); go(l, { gas: 1 }, 4); expect(l.v).toBeGreaterThan(15);
    const s = start(flat(), 20); go(s, { handbrake: true }, 2.5); expect(s.v).toBe(0);
  });
  it('hops free when folded up between walls, and lies stretched out after it', () => {
    const walls = new Walls(); walls.add('house', -200, -9, 200, -9, 0, 9); walls.add('house', -200, 9, 200, 9, 0, 9); // a street to the east
    const l = new Loose(flat(walls), (back) => ({ x: back, y: 1, z: 7 * Math.sin(back / 5), dx: -1, dz: 0 }), 0); let flew = false;
    (l as unknown as { idle: number }).idle = 5; l.step(0.05, { ...IDLE, gas: 0.001 });
    for (let t = 0; t < 1.5; t += 0.05) { flew ||= l.hopping; l.step(0.05, IDLE); whole(l); }
    expect(flew).toBe(true); expect(l.hopping).toBe(false);
    const a = l.pose(0), b = l.pose(TRAM.length); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(TRAM.length, 1); for (const p of [a, b]) expect(Math.abs(p.z)).toBeLessThan(9 - 1.3);
  });
  it('takes back no points for a stop that was served a little short of its marker', () => {
    const s = new Service(network, { kind: 'line', line: '12', dir: 0 }), stop = s.route[0].s;
    for (let i = 0; i < 3; i++) { s.toggleDoors(); for (let t = 0; t < 60 && (s.boarding > 0 || t < 5); t++) s.step(1); s.toggleDoors(); s.tram.s = s.route[s.next].s - 10; s.tram.v = 0; for (let t = 0; t < 5; t++) s.step(1); }
    s.toggleDoors(); for (let t = 0; t < 40; t++) s.step(1); s.toggleDoors();
    const { score, next } = s, n = s.results.length, p = s.path.pose(s.tram.s);
    expect(s.tram.s).toBeGreaterThan(stop); expect(next).toBeGreaterThan(2);
    s.derail(start()); toTrack(s, () => p);
    expect([s.score, s.next, s.results.length]).toEqual([score, next, n]);
  });
  it('gets away from any hill, both ways and in snow', () => {
    for (const gas of [1, -1]) {
      const hill: Ground = { height: (_x, z) => 100 - z * 0.3 * gas, touch: () => undefined };
      const l = new Loose(hill, (back) => ({ x: 0, y: 100 - back * 0.3 * gas, z: back, dx: 0, dz: -1 }), 0, 'snow');
      go(l, { gas }, 5); expect(l.v * gas).toBeGreaterThan(3);
      // Not longer uphill.
      const a = l.pose(0), b = l.pose(TRAM.length); expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeCloseTo(TRAM.length, 0);
    }
  });
  it('never gets through a wall, whatever the angle and the speed', () => {
    for (let a = 0; a < 12; a++) {
      const walls = new Walls(), k = (a - 6) * 8; walls.add('house', -60, -70 + k, 60, -70 - k, 0, 9);
      const l = start(flat(walls)); let bumps = 0; l.onBump = () => { bumps++; };
      const beyond = (p: { x: number; z: number }) => p.z < -70 - (k * p.x) / 60;
      go(l, { gas: 1, boost: a % 2 === 0 }, 6, () => { const p = l.pose(0); if (Math.abs(p.x) < 55) expect(beyond(p)).toBe(false); });
      expect(bumps).toBeGreaterThan(0);
    }
  });
  it('is put back at the nearest place along the trip, also near the ends of it and in the harbour', () => {
    for (const { id, dirs } of network.data.lines) for (const dir of dirs.map((_, i) => i as 0 | 1)) {
      const { route, path } = new Service(network, { kind: 'line', line: id, dir }), [from, to] = [route[0].s, route.at(-1)!.s];
      const trip: { x: number; z: number }[] = []; for (let s = from; s < to; s += 2) trip.push(path.pose(s)); trip.push(path.pose(to));
      const places = [from, to].flatMap((s) => { const p = path.pose(s); return Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 70 : 130, a = (i / 16) * 2 * Math.PI; return { x: p.x + r * Math.cos(a), z: p.z + r * Math.sin(a) }; }); });
      for (const at of [...places, { x: 60, z: 330 }, { x: -60, z: 420 }]) {
        const s = new Service(network, { kind: 'line', line: id, dir }); s.derail(start());
        toTrack(s, (back) => ({ x: at.x + back * 0.01, z: at.z, dx: 1, dz: 0 }));
        if (s.mode.kind !== 'line') continue; // over other rails
        const q = s.path.pose(s.tram.s), off = Math.hypot(q.x - at.x, q.z - at.z), least = Math.min(...trip.map((p) => Math.hypot(p.x - at.x, p.z - at.z)));
        expect(off, `line ${id} ${dir} from ${at.x | 0}, ${at.z | 0}`).toBeLessThan(least + 3);
      }
    }
  });
  it('is elsewhere for everybody who asks, gets no stops, and finds its way back on any line', () => {
    for (const { id } of network.data.lines) {
      const s = new Service(network, { kind: 'line', line: id, dir: 0 }), i = Math.floor(s.route.length / 2), p = s.path.pose(s.route[i].s + 40), score = s.score;
      s.derail(start()); s.tram.passengers = 10;
      expect(s.path.pose(s.tram.s).z).toBeCloseTo(0, 3); expect(s.current).toBeUndefined(); expect(s.atStop).toBe(false);
      s.toggleDoors(); expect(s.tram.passengers).toBe(10); expect(s.score).toBe(score); s.toggleDoors();
      toTrack(s, () => ({ ...p, x: p.x + 12 }));
      const q = s.path.pose(s.tram.s);
      expect(s.loose).toBeUndefined(); expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeLessThan(30);
      expect(s.route[s.next].s).toBeGreaterThan(s.tram.s); expect(s.results.length).toBe(s.next);
    }
    const s = new Service(network, { kind: 'free', depot: 'grefsen' }); s.derail(start());
    toTrack(s, () => ({ x: 930, z: 600, dx: 1, dz: 0 }));
    const q = s.path.pose(s.tram.s); expect(Math.hypot(q.x - 930, q.z - 600)).toBeLessThan(40); expect(q.dx).toBeGreaterThan(-0.1);
    s.tram.setNotch(3); for (let t = 0; t < 3; t += 0.02) s.step(0.02); expect(s.tram.v).toBeGreaterThan(1);
  });
  it('goes back on the very track it stands over, facing as it does', () => {
    const { edges } = network.data; let tried = 0;
    edges.forEach((e, edge) => {
      if (e.tunnel || e.length < 60) return;
      for (const dir of [1, -1] as const) for (const mode of [{ kind: 'free', depot: 'grefsen' }, { kind: 'line', line: '12', dir: 0 }] as const) {
        const s = new Service(network, mode), at = new RailPath(network, { edge, dir }, e.length * 0.6), front = e.length * 0.6;
        // A little beside the rails and a little askew, as it is after a drive.
        const pose = (back: number) => { const p = at.pose(front - back), k = 0.6 - back * 0.02; return { ...p, x: p.x - p.dz * k, z: p.z + p.dx * k }; };
        s.derail(start()); toTrack(s, pose); tried++;
        const was = at.pose(front), now = s.path.pose(s.tram.s), name = `edge ${edge} ${dir} ${mode.kind}`;
        expect(s.loose, name).toBeUndefined();
        expect(Math.hypot(now.x - was.x, now.z - was.z), name).toBeLessThan(2.5);
        expect(now.dx * was.dx + now.dz * was.dz, name).toBeGreaterThan(0.8);
      }
    });
    expect(tried).toBeGreaterThan(400);
  });
  it('stays on its line over the rails of the line, and leaves it over others', () => {
    const s = new Service(network, { kind: 'line', line: '13', dir: 0 }); let left = 0; s.onLeftLine = () => { left++; };
    const { path } = s, i = 9, front = s.route[i].s + 60, here = (back: number) => path.pose(front - back);
    const on = Array.from({ length: 20 }, (_, k) => here(k * 2));
    s.derail(start()); toTrack(s, (back) => on[Math.min(19, Math.round(back / 2))]);
    expect(s.mode.kind).toBe('line'); expect(left).toBe(0); expect(Math.abs(s.tram.s - front)).toBeLessThan(1); expect(s.next).toBe(i + 1);
    // Turned round on the same rails: it stays there, facing back.
    s.derail(start()); toTrack(s, (back) => { const p = on[19 - Math.min(19, Math.round(back / 2))]; return { ...p, dx: -p.dx, dz: -p.dz }; });
    expect(s.mode.kind).toBe('free'); expect(left).toBe(1);
    const p = s.path.pose(s.tram.s); expect(Math.hypot(p.x - on[19].x, p.z - on[19].z)).toBeLessThan(3); expect(p.dx * on[19].dx + p.dz * on[19].dz).toBeLessThan(-0.8);
    s.tram.setNotch(3); for (let t = 0; t < 3; t += 0.02) s.step(0.02); expect(s.tram.v).toBeGreaterThan(1);
  });
  it('goes to the next track once its nose is over it, though its tail is still over the line', () => {
    let tried = 0;
    for (const id of ['12', '13', '17', '18', '19']) {
      const route = new Service(network, { kind: 'line', line: id, dir: 0 }), path = network.data.lines.find((l) => l.id === id)!.dirs[0].path, own = new Set(path.map((l) => l.edge));
      for (const { s: at } of route.route.slice(1, -1)) {
        const f = at + 20, nose = route.path.pose(f);
        // The nearest other track to the left there, running along.
        let best = { d: 5, i: -1, k: 0 };
        network.data.edges.forEach((e, i) => { if (!own.has(i) && !e.tunnel && !e.depot) for (let k = 2; k < e.p.length - 2; k += 2) {
          const x = e.p[k] - nose.x, z = e.p[k + 1] - nose.z, d = Math.hypot(x, z), l = Math.hypot(e.p[k + 2] - e.p[k], e.p[k + 3] - e.p[k + 1]);
          if (d > 3 && d < best.d && Math.abs(x * nose.dx + z * nose.dz) < 1 && Math.abs((e.p[k + 2] - e.p[k]) * nose.dx + (e.p[k + 3] - e.p[k + 1]) * nose.dz) / l > 0.97) best = { d, i, k };
        } });
        if (best.i < 0) continue;
        const e = network.data.edges[best.i], dx = e.p[best.k] - nose.x, dz = e.p[best.k + 1] - nose.z;
        const s = new Service(network, { kind: 'line', line: id, dir: 0 }); s.derail(start()); tried++;
        toTrack(s, (back) => { const p = route.path.pose(f - back), k = Math.max(0, 1 - back / 14); return { ...p, x: p.x + dx * k, z: p.z + dz * k }; });
        const p = s.path.pose(s.tram.s); expect(s.mode.kind, `${id} ${at}`).toBe('free');
        expect(Math.hypot(p.x - nose.x - dx, p.z - nose.z - dz), `${id} ${at}`).toBeLessThan(2);
      }
    }
    expect(tried).toBeGreaterThan(30);
  });
  it('counts as over the rails when only its tail is', () => {
    const s = new Service(network, { kind: 'free', depot: 'grefsen' }), at = new Service(network, { kind: 'line', line: '17', dir: 0 }), f = at.route[5].s + 30;
    const tail = at.path.pose(f); s.derail(start());
    toTrack(s, (back) => ({ x: tail.x + tail.dx * (TRAM.length - back) - tail.dz * (TRAM.length - back) * 0.2, z: tail.z + tail.dz * (TRAM.length - back) + tail.dx * (TRAM.length - back) * 0.2, dx: tail.dx, dz: tail.dz }));
    const p = s.path.pose(s.tram.s - TRAM.length); expect(Math.hypot(p.x - tail.x, p.z - tail.z)).toBeLessThan(8);
  });
});
