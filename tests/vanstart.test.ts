import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bases, meeting } from '../src/car/bases';
import { Company } from '../src/car/company';
import { CityGround } from '../src/car/ground';
import { besideTram } from '../src/car/offstreet';
import { HULL } from '../src/car/physics';
import { Walls } from '../src/car/walls';
import type { ChunkData, StopSite } from '../src/map';
import { onMetro } from '../src/pick';
import { autopilot } from '../src/sim/autopilot';
import { sixCall } from '../src/sim/cars';
import { MX3000, MX6 } from '../src/sim/drives';
import { metroIds, withMetro } from '../src/sim/metrolines';
import { Network } from '../src/sim/network';
import { TRAM } from '../src/sim/tram';
import { besideStreet, railsNear, spotOf, type Spot } from '../src/sim/travel';
import { plainOf } from '../src/world/plain';
import { layout } from '../src/world/stops/layout';
import { crosses, driven } from '../src/world/street/roads';
import type { Street } from '../src/world/traffic/drivers';
import { hasMap, loadMap } from './sim-shared';

const seeded = (n = 7) => () => (n = (n * 16807) % 2147483647) / 2147483647;

describe('a place for a car', () => {
  const street = (p: number[], w = 8): Street => ({ p, w }), to: Spot = { x: 0, z: 0, dx: 1, dz: 0 };
  it('is near any part of the tram, and not only its front', () => {
    const roads = [street([-60, 6, -20, 6]), street([-60, 30, 60, 30])], body = [0, 10, 20, 30].map((d) => ({ x: -d, z: 0 }));
    expect(besideStreet(() => roads, to, () => false)!.x).toBeGreaterThan(-30);
    const at = besideStreet(() => roads, to, () => false, undefined, body)!;
    expect(Math.min(...body.map((b) => Math.hypot(b.x - at.x, b.z - at.z)))).toBeLessThan(6);
  });
  it('is not in the mouth of another street', () => {
    const at = besideStreet(() => [street([-60, 6, 60, 6]), street([0, 6, 0, 80])], to, () => false)!;
    expect(Math.abs(at.x)).toBeGreaterThan(11.4); expect(Math.abs(at.x)).toBeLessThan(18);
  });
  it('is not by a zebra crossing', () => {
    const at = besideStreet(() => [street([-60, 6, 60, 6])], to, () => false, undefined, undefined, () => [street([0, 2, 0, 10], 3)])!;
    expect(Math.abs(at.x)).toBeGreaterThan(8.9);
  });
});

describe('a place by the platform, where no street comes near', () => {
  const tram = [0, 3, 6, 9, 12].map((d) => ({ x: -d, y: 0, z: 0 })), rails = Array.from({ length: 100 }, (_, i) => ({ x: i * 2 - 100, z: 0 })), from = { x: 0, y: 0, z: 80 }, road = [{ w: 7, p: [-100, 80, 100, 80] }];
  const ground = (walls = new Walls(), height: (x: number, z: number) => number = () => 0) => ({ height: (x: number, z: number, y: number) => (Math.abs(height(x, z) - y) < 1 ? height(x, z) : undefined), touch: (...a: [number, number, number, number, number]) => walls.touch(...a) });
  const off = (p: { x: number; z: number }) => Math.min(...tram.map((b) => Math.hypot(b.x - p.x, b.z - p.z)));
  it('is right beside the tram, along it and off the rails', () => {
    const at = besideTram(ground(), from, tram, rails, road)!;
    expect(off(at)).toBeLessThan(8); expect(Math.abs(at.z)).toBeGreaterThan(3.4); expect(Math.abs(at.dx)).toBeCloseTo(1);
  });
  it('goes through the gap in a fence, and stays outside one without any', () => {
    const open = new Walls(), shut = new Walls();
    open.add('fence', -200, 30, 20, 30, -1, 2); open.add('fence', 25, 30, 200, 30, -1, 2); shut.add('fence', -300, 30, 300, 30, -1, 2);
    expect(besideTram(ground(open), from, tram, rails, road)!.z).toBeLessThan(10);
    expect(besideTram(ground(shut), from, tram, rails, road)!.z).toBeGreaterThan(30.9);
  });
  it('is not down a slope too steep to drive', () => expect(besideTram(ground(undefined, (_, z) => Math.max(0, z - 40) - 0), { ...from, y: 40 }, tram, rails, road)?.z ?? 80).toBeGreaterThan(60));
  it('is not in the way on another street', () => {
    const at = besideTram(ground(), from, tram, rails, [...road, { w: 8, p: [-100, 9, 100, 9] }])!;
    expect(Math.abs(at.z - 9)).toBeGreaterThan(4.9);
  });
});

describe.skipIf(!hasMap)('a van shift', () => {
  const net = hasMap ? withMetro(loadMap().data) : undefined!, network = hasMap ? new Network(net) : undefined!, runs = (line: string) => line !== '11';
  const type = (s: StopSite) => (!onMetro(net, s) ? TRAM : sixCall(net, s) ? MX6 : MX3000);
  const begin = (stop: StopSite, seed = 7) => new Company(network, spotOf(network, stop), 'clear', seeded(seed), runs, type(stop), stop);

  it('begins at the platform picked, or at one beside it or the depot where something calls', () => {
    for (const b of bases(net)) { const s = meeting(net, runs, b)!; expect(onMetro(net, s), b.id).toBe(false); expect(begin(s).away(b), b.id).toBeLessThan(170); }
    for (const s of net.stops) {
      const m = meeting(net, runs, bases(net)[0], s)!;
      expect(onMetro(net, m)).toBe(onMetro(net, s));
      if (net.lines.some((l) => runs(l.id) && l.dirs.some((d) => d.stops.includes(net.stops.indexOf(s))))) expect(m).toBe(s);
    }
  });
  it('has its tram standing there, or a train of the metro at the metro\'s, and it goes on by itself', () => {
    const alone: string[] = [];
    for (const s of net.stops) {
      const stop = meeting(net, runs, bases(net)[0], s)!, company = begin(stop, s.id + 1), { service, trip } = company, { tram, path } = service;
      expect(metroIds.has(trip.line), s.name).toBe(onMetro(net, s));
      if (service.atStop && service.current!.site === stop) { expect(Math.abs(service.toStop), s.name).toBeLessThan(2.5); expect(company.body.every((b) => Number.isFinite(b.x + b.z))).toBe(true); } else alone.push(`${s.name} ${s.id}`);
      autopilot(service); if (service.atStop) expect(tram.doorsOpen, s.name).toBe(true);
      expect(path.pose(tram.s)).toBeDefined();
    }
    // Only line 11 calls there, and it is closed: another line's tram comes by instead.
    expect(alone.filter((n) => !/^(Rosenborg|Briskeby|Riddervolds plass) /.test(n))).toEqual([]);
    for (const name of ['Jernbanetorget', 'Majorstuen', 'Holmenkollen']) for (const s of net.stops.filter((q) => q.name === name)) {
      const company = begin(meeting(net, runs, bases(net)[0], s)!), { service } = company, from = service.tram.s;
      for (let t = 0; t < 120; t += 0.1) company.step(0.1, service.path.pose(service.tram.s));
      if (service === company.service && !service.finished) expect(service.tram.s, name).toBeGreaterThan(from + 50);
    }
  }, 120_000);
  it('has the van as near it as a car can stand', () => {
    const chunks = new Map<string, ChunkData['roads']>(), across = new Map<string, ChunkData['roads']>(), size = net.chunkSize, ground = new CityGround(net, layout(net), () => 0);
    const mouths = (x: number, z: number) => { const file = `public/map/chunks/${Math.floor(x / size)}_${Math.floor(z / size)}.json`; if (!across.has(file)) across.set(file, existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as ChunkData).roads.filter(crosses) : []); return across.get(file)!; };
    const streets = (x: number, z: number) => {
      const key = `${Math.floor(x / size)}_${Math.floor(z / size)}`, file = `public/map/chunks/${key}.json`;
      if (!chunks.has(key)) { const c = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as ChunkData) : undefined; chunks.set(key, c ? [...c.roads, ...plainOf(c, Math.floor(x / size) * size, Math.floor(z / size) * size).roads].filter(driven) : []); } // as in chunk.worker.ts, with those that have no traffic
      return chunks.get(key)!;
    };
    const rows = net.stops.map((s) => {
      const stop = meeting(net, runs, bases(net)[0], s)!, company = begin(stop, s.id + 1), here = spotOf(network, stop), deep = !!net.edges[stop.edge].tunnel, to = deep ? { ...here, y: undefined } : here;
      const body = company.away(to) < type(stop).length ? company.body : [to], rails = railsNear(net.edges, to), y = network.height(stop.edge, stop.s);
      const taken = ({ x, z, dx, dz }: Spot) => HULL.at.some((f) => rails.some((r) => Math.hypot(r.x - x - dx * f, r.z - z - dz * f) < 2.5) || (!deep && !!ground.touch(x + dx * f, z + dz * f, HULL.r, y - 0.5, y + 2)));
      const at = besideStreet(streets, to, taken, undefined, body, mouths);
      if (at) expect(taken(at), s.name).toBe(false);
      return { name: `${s.name} ${s.id}`, metro: onMetro(net, s), off: at ? Math.min(...body.map((b) => Math.hypot(b.x - at.x, b.z - at.z))) : Infinity };
    });
    for (const metro of [false, true]) {
      const all = rows.filter((r) => r.metro === metro).sort((a, b) => a.off - b.off), at = (q: number) => all[Math.floor(all.length * q)].off;
      expect(all.filter((r) => r.off > 130)).toEqual([]);
      expect(at(0.5)).toBeLessThan(metro ? 30 : 15);
    }
  }, 120_000);
});
