import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Company } from '../src/car/company';
import { VEHICLES } from '../src/livery';
import { Arrival } from '../src/sim/arrival';
import { carsBy, change, leave, platforms, stays } from '../src/sim/change';
import { sixCall } from '../src/sim/cars';
import { MX3000, MX6, SL79, SL95 } from '../src/sim/drives';
import { isMetroLine, withMetro } from '../src/sim/metrolines';
import { Network } from '../src/sim/network';
import { Service } from '../src/sim/service';
import { TRAM, type Drive } from '../src/sim/tram';
import { spotOf, toPlace, type Spot } from '../src/sim/travel';
import { drive, hasMap, loadMap } from './sim-shared';

const seeded = (n = 7) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const main = readFileSync('src/main.ts', 'utf8'), pause = readFileSync('src/pause.ts', 'utf8');

describe('the row in a pause', () => {
  it('is never grey, and has the van among the trams', () => {
    expect(pause).toContain("row('trams', 'Change vehicle')}"); expect(pause).toContain('const ALL = VEHICLES.flatMap((v) => v.skins);');
    expect(VEHICLES.flatMap((v) => v.skins).map((s) => s.id)).toContain('car');
  });
  it('ends the arrival, and whatever is held or walked, before anything changes', () => {
    const swap = main.slice(main.indexOf('async function swap('), main.indexOf('/** The same in the van')), order = ['letGo()', 'if (arrival) { arrival.skip(); begun(); }', 'here()', 'board()', 'leave(service)', 'change(service'].map((t) => swap.indexOf(t));
    expect(order.every((at) => at >= 0)).toBe(true); expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(swap).not.toMatch(/setWeather|fleet\.begin|fleet\.clock|setTime|notice/); // weather, clock and settings stay, and nothing pops up
  });
});

describe.skipIf(!hasMap)('another vehicle in Oslo', () => {
  const net = hasMap ? withMetro(loadMap().data) : undefined!, network = hasMap ? new Network(net) : undefined!;
  const site = (name: string, metro = false) => net.stops.find((s) => s.name === name && !!net.edges[s.edge].third === metro)!;
  const line = (id: string, from = 0, type: Drive = TRAM) => new Service(network, { kind: 'line', line: id, dir: 0, from }, 'clear', () => 0.5, type);
  const roams = (name: string, type: Drive = TRAM) => { const s = new Service(network, { kind: 'free', depot: net.depots[0].id }, 'clear', () => 0.5, type); toPlace(s, site(name, type === MX3000 || type === MX6)); return s; };
  const middle = ({ path, tram }: Service) => path.pose(tram.s - tram.type.length / 2), off = (s: Service, to: { x: number; z: number }) => { const m = middle(s); return Math.hypot(m.x - to.x, m.z - to.z); };
  /** Standing still, shut, all of it on track of its own, in one piece, and it can set off. */
  const stands = (s: Service, type: Drive) => {
    const { tram, path } = s, train = type === MX3000 || type === MX6;
    expect(tram).toMatchObject({ type, v: 0, doorsOpen: false, emergency: false }); expect(s.loose).toBeUndefined(); expect(path.elsewhere).toBeUndefined();
    for (let back = 0; back <= type.length; back += 3) { const e = net.edges[path.locate(tram.s - back).edge]; expect(e.depot).toBeFalsy(); expect(train ? !!e.third : !e.third || !!e.wire).toBe(true); }
    const a = path.pose(tram.s), b = path.pose(tram.s - type.length), far = Math.hypot(a.x - b.x, a.z - b.z); expect(far).toBeLessThan(type.length + 0.5);
    expect(path.end - tram.s).toBeGreaterThan(20);
    tram.setNotch(3); for (let i = 0; i < 200; i++) s.step(0.05); expect(tram.v).toBeGreaterThan(1);
  };
  const places: [string, string][] = [['Jernbanetorget', 'the square'], ['Majorstuen', 'Majorstuen'], ['Holtet', 'Holtet'], ['Kjelsås', 'the end of a line'], ['Jar', 'line 13 beside the metro']];

  it.each(places)('stands near a fagleder with their tram far away, from %s', (name) => {
    const to = spotOf(network, site(name)), away = () => { const own = new Network(net); return new Company(own, spotOf(own, site('Ljabru')), 'clear', seeded()).service; }; // a network each, as they would hold each other's signals beside the metro
    for (const type of [TRAM, SL95, SL79]) {
      const s = change(away(), type, { ...to, x: to.x + 6 }, [], false);
      expect(s.mode.kind).toBe('free'); expect(off(s, to)).toBeLessThan(60); stands(s, type);
    }
    for (const type of [MX3000, MX6]) { const s = change(away(), type, to, [], false); expect(s.mode.kind).toBe('free'); stands(s, type); }
  });
  /** At the marker of a platform, so that the doors can be opened there and then, on the side they have. */
  const calls = (s: Service, type: Drive) => {
    expect(s.atStop).toBe(true); expect(Math.abs(s.toStop)).toBeLessThan(3); expect(s.travelled).toBe(0);
    if (type === SL79) expect(s.current!.site.side).toBe(1);
    if (type === MX6) expect(sixCall(net, s.current!.site)).toBe(true);
    s.toggleDoors(); expect(s.tram.doorsOpen).toBe(true); expect(s.boarding).toBeGreaterThan(0);
  };
  it('has a metro train at the nearest station, never in a tunnel between two, wherever one is', () => {
    const from = line('17');
    for (const stop of net.stops.filter((_, i) => i % 7 === 0)) for (const type of [MX3000, MX6]) {
      const at = spotOf(network, stop), to = { ...at, x: at.x + 90, z: at.z - 60 }, s = change(from, type, to, [], false), { site } = s.current!;
      const [first] = platforms(network, to, true).filter((p) => type === MX3000 || sixCall(net, p.site));
      calls(s, type); expect(Math.hypot(spotOf(network, site).x - to.x, spotOf(network, site).z - to.z), stop.name).toBeLessThan(first.off + 400);
    }
  });
  it('has a tram at a stop within 300 m, and along the track further from one or where all are taken', () => {
    const from = line('17'); let stops = 0, between = 0;
    for (const { p } of net.edges.filter((_, i) => i % 40 === 0)) for (const type of [TRAM, SL79]) {
      const to: Spot = { x: p[0] + 5, z: p[1], dx: 1, dz: 0 }, s = change(from, type, to, [], false), near = platforms(network, to, false).filter((q) => q.off < 300 && (type !== SL79 || q.site.side > 0));
      if (s.atStop && Math.abs(s.toStop) < 3) { stops++; calls(s, type); } else between++;
      if (!near.length) expect(s.atStop && Math.abs(s.toStop) < 3 && Math.hypot(spotOf(network, s.current!.site).x - to.x, spotOf(network, s.current!.site).z - to.z) < 300).toBe(false);
    }
    expect(stops).toBeGreaterThan(20); expect(between).toBeGreaterThan(5);
    const to = spotOf(network, site('Birkelunden')), taken: Service[] = [];
    for (let i = 0; i < 3; i++) { const s = change(from, TRAM, to, taken, false); for (const o of taken) expect(Math.hypot(middle(o).x - middle(s).x, middle(o).z - middle(s).z)).toBeGreaterThan(2.5); taken.push(s); }
  });
  it('takes the next platform when a train stands at the nearest', () => {
    const to = spotOf(network, site('Majorstuen', true)), a = change(line('17'), MX3000, to, [], false), b = change(line('17'), MX3000, to, [a], false);
    expect(b.current!.site).not.toBe(a.current!.site); calls(b, MX3000);
  });
  it('faces the way the van does, on the track that is run that way', () => {
    for (const name of ['Holtet', 'Olaf Ryes plass', 'Birkelunden']) for (const k of [1, -1]) {
      const at = spotOf(network, site(name)), to: Spot = { ...at, dx: at.dx * k, dz: at.dz * k }, s = change(line('17'), TRAM, to, [], false), m = middle(s), { edge, dir } = s.path.locate(s.tram.s);
      expect(m.dx * to.dx + m.dz * to.dz, name).toBeGreaterThan(0.5);
      expect(net.lines.some((l) => l.dirs.some((d) => d.path.some((p) => p.edge === edge && p.dir === dir))), name).toBe(true);
    }
  });
  it('keeps clear of whoever stands there', () => {
    const to = spotOf(network, site('Birkelunden')), there = change(line('17'), TRAM, to, [], false), s = change(line('17'), SL95, to, [there], false);
    let gap = Infinity;
    for (let a = 0; a <= TRAM.length; a += 1) for (let b = 0; b <= SL95.length; b += 1) { const p = there.path.pose(there.tram.s - a), q = s.path.pose(s.tram.s - b); gap = Math.min(gap, Math.hypot(p.x - q.x, p.z - q.z)); }
    expect(gap).toBeGreaterThan(2); expect(off(s, to)).toBeLessThan(150); stands(s, SL95);
  });
  it('is the tram the fagleder looks after, when that is beside them: on its trip, on time, with nothing missed', () => {
    const at = site('Birkelunden'), company = new Company(network, spotOf(network, at), 'clear', seeded(), undefined, TRAM);
    for (let i = 0; i < 400; i++) company.step(0.05, spotOf(network, at));
    const { service: was, trip } = company, here = was.path.pose(was.tram.s), next = was.next, s = change(was, SL79, spotOf(network, at), []);
    expect(s.mode).toMatchObject({ kind: 'line', line: trip.line, dir: trip.dir }); expect(s.next).toBe(next);
    expect(Math.hypot(s.path.pose(s.tram.s).x - here.x, s.path.pose(s.tram.s).z - here.z)).toBeLessThan(0.01);
    expect(s.score).toBe(0); expect(s.results).toHaveLength(next); expect(s.results.every((r) => r.skipped)).toBe(true);
    expect(Math.abs(s.delay)).toBeLessThan(1); expect(s.timetable).toHaveLength(s.route.length);
    expect(drive(s, () => s.results.length > next + 1)).toEqual([]);
    expect(s.results.at(-1)!.error).not.toBeNull();
  });
  it('goes from tram to van to tram on the same trip', () => {
    const s = line('12', 5); drive(s, () => s.results.length === 3);
    const left = leave(s)!, company = new Company(network, middle(left), 'clear', seeded(), undefined, TRAM, undefined, left);
    expect(company.service).toBe(left); expect(company.trip).toMatchObject({ line: '12', dir: 0 }); expect(left.tram).toMatchObject({ v: 0, doorsOpen: false });
    for (let i = 0; i < 2400; i++) company.step(0.05, middle(company.service));
    expect(company.service).toBe(left); expect(left.results.length).toBeGreaterThan(2); // the autopilot goes on with it
    const back = change(company.service, SL95, middle(left), []);
    expect(back.mode).toEqual(s.mode); expect(back.timetable).toEqual(s.timetable); stands(back, SL95);
  });
  it('is nothing for the autopilot to go on with if the tram roams', () => { expect(leave(roams('Birkelunden'))).toBeUndefined(); expect(leave(roams('Majorstuen', MX6))).toBeUndefined(); });
  it('stays on its trip from tram to tram and from train to train', () => {
    const s = line('17', 4), at = s.path.pose(s.tram.s), t = change(s, SL79, middle(s), []);
    expect(t.mode).toEqual(s.mode); expect(t.path.pose(t.tram.s)).toMatchObject({ x: at.x, z: at.z });
    const m = line('4', 4, MX6), n = change(m, MX3000, middle(m), []); expect(n.mode).toEqual(m.mode); expect(stays(m, true)).toBe(true);
  });
  it('goes over to the other network from tram to train and back, and roams there', () => {
    const s = line('17', 4), at = middle(s), train = change(s, MX6, at, []);
    expect(stays(s, true)).toBe(false); expect(train.mode.kind).toBe('free'); expect(train.time).toBe(s.time); stands(train, MX6);
    const m = line('4', 6, MX6), tram = change(m, TRAM, middle(m), []);
    expect(stays(m, false)).toBe(false); expect(tram.mode.kind).toBe('free'); stands(tram, TRAM);
  });
  it('drops an arrival where the tram was to stand', () => {
    for (const next of [SL95, undefined]) {
      const s = line('17', 3), stop = s.tram.s, arrival = new Arrival(s); arrival.step(0.5); expect(s.tram.s).not.toBe(stop);
      arrival.skip(); expect(arrival.done).toBe(true); expect(s.tram).toMatchObject({ s: stop, v: 0 }); expect(s.path.elsewhere).toBeUndefined();
      const t = next ? change(s, next, middle(s), []) : leave(s)!; expect(t.atStop).toBe(true); expect(t.next).toBe(0);
    }
  });
  it('puts a tram off its rails back on them first', () => {
    const lost = (id: string, type: Drive = TRAM) => { const s = line(id, 5, type), at = (back: number) => { const p = s.path.pose(s0 - back); return { ...p, x: p.x + 9 }; }, s0 = s.tram.s, track = Array.from({ length: Math.ceil(type.length) + 2 }, (_, i) => at(i)); s.derail({ pose: (back) => track[Math.max(0, Math.min(track.length - 1, Math.round(back)))] }); return s; };
    const a = lost('17'), at = middle(a);
    const other = change(a, SL95, at, []); expect(off(other, at)).toBeLessThan(60); stands(other, SL95);
    const train = change(lost('17'), MX3000, at, []); stands(train, MX3000);
    const left = leave(lost('17')); expect(left?.loose).toBeUndefined(); expect(left?.mode.kind ?? 'line').toBe('line');
    const tram = change(lost('4', MX6), TRAM, middle(line('4', 5, MX6)), []); stands(tram, TRAM);
  });
  it('knows how many cars the metro runs on a track', () => { expect(carsBy(net, site('Jernbanetorget', true).edge)).toBe(6); expect(carsBy(net, site('Holmenkollen', true).edge)).toBe(3); expect(net.lines.filter((l) => isMetroLine(net, l)).length).toBeGreaterThan(3); });
  it('is quick, and always finds a place', () => {
    const from = line('17');
    for (const s of net.stops.filter((_, i) => i % 9 === 0)) for (const type of [TRAM, MX6]) { const to = spotOf(network, s), t0 = performance.now(), c = change(from, type, to, [], false); expect(performance.now() - t0).toBeLessThan(1500); expect(c.path.end - c.tram.s, s.name).toBeGreaterThan(20); }
  });
});
