import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Homing } from '../src/car/homing';
import type { NetworkData } from '../src/map';
import { SL79 as OLD, SL95 as MIDDLE } from '../src/sim/drives';
import { Network } from '../src/sim/network';
import { Service } from '../src/sim/service';
import { TRAM, type Drive } from '../src/sim/tram';
import { toTrack } from '../src/sim/travel';
import type { Pose } from '../src/sim/types';
import { SL18, type Plan } from '../src/vehicle/plan';
import { SL79 } from '../src/vehicle/sl79/plan';
import { SL95 } from '../src/vehicle/sl95/plan';

const network = new Network(JSON.parse(readFileSync('public/map/network.json', 'utf8')) as NetworkData);
const TRAMS: [string, Plan, Drive][] = [['SL18', SL18, TRAM], ['SL95', SL95, MIDDLE], ['SL79', SL79, OLD]];

describe('the way back onto the rails', () => {
  it('works all over the city: on every line, near points and in curves, and the line goes on', () => {
    const seen: number[] = []; let hops = 0, slowest = 0;
    for (const { id } of network.data.lines) for (const [, plan, drive] of TRAMS) for (let i = 1; i < 14; i += 4) for (const v of [0, 12]) {
      const s = new Service(network, { kind: 'line', line: id, dir: 0 }, 'clear', () => 0.5, drive), stop = s.route[i], next = s.route[i + 1]; if (!next) continue;
      const front = stop.s + (next.s - stop.s) * 0.4, { path } = s, name = `line ${id}, ${plan.length} m, from ${stop.site.name}, ${v} m/s`;
      if (network.data.edges[path.locate(front).edge].tunnel) continue;
      s.relocate(path.laidOut[0], front, path.laidOut);
      const p = path.pose(front), yaw = Math.atan2(p.dz, p.dx) + 0.25, from = (back: number): Pose => ({ x: p.x - p.dz * 7 - Math.cos(yaw) * back, y: p.y, z: p.z + p.dx * 7 - Math.sin(yaw) * back, dx: Math.cos(yaw), dz: Math.sin(yaw) });
      s.derail({ pose: from }); toTrack(s, from);
      const t0 = performance.now(), h = Homing.plan({ height: (_x, _z, y) => y, touch: () => undefined }, from, v, plan, { pose: (at) => path.float(at), at: s.tram.s, limit: s.mode.kind === 'line' ? s.route.at(-1)!.s : path.deadEnd ? path.end - 1 : Infinity });
      slowest = Math.max(slowest, performance.now() - t0);
      if (!h) { seen.push(0); continue; }
      seen.push(1); if (h.hops) hops++;
      s.derail(h); expect(s.path.pose(s.tram.s - 5)).toEqual(h.pose(5));
      const score = s.score; for (let t = 0; !h.done && t < 60; t += 0.05) { h.step(0.05); s.tram.s = h.s; }
      expect(h.done, name).toBe(true);
      const was = [0, 9, 20].map((d) => s.path.ride(s.tram.s - d)); s.regain(h.v);
      for (const [k, d] of [0, 9, 20].entries()) { const q = s.path.ride(s.tram.s - d); expect(Math.hypot(q.x - was[k].x, q.y - was[k].y, q.z - was[k].z), name).toBeLessThan(1e-6); }
      expect(s.loose, name).toBeUndefined(); expect(s.tram.v, name).toBe(h.v);
      if (s.mode.kind === 'line') { expect(s.results.length, name).toBe(s.next); for (let t = 0; t < 1; t += 0.05) s.step(0.05); expect(s.score, name).toBe(score); }
    }
    expect(seen.length).toBeGreaterThan(80); expect(seen.reduce((a, b) => a + b) / seen.length).toBeGreaterThan(0.9); expect(hops / seen.length).toBeLessThan(0.1);
    expect(slowest, 'milliseconds to find the way').toBeLessThan(250);
  });
});
