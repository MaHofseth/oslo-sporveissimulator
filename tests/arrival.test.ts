import { describe, expect, it } from 'vitest';
import { Arrival } from '../src/sim/arrival';
import { carsOn } from '../src/sim/cars';
import { metroLines } from '../src/sim/metrolines';
import { Network } from '../src/sim/network';
import { Service } from '../src/sim/service';
import { KINDS, MX6_KIND, type TramKind } from '../src/vehicle/kinds';
import { drive, hasMap, loadMap, toyNetwork } from './sim-shared';

/** Plays an arrival to its end and says how it went. */
function play(service: Service, oneWay = false) {
  const { tram, path } = service, stop = tram.s, there = path.pose(stop), { length } = tram.type, arrival = new Arrival(service, oneWay);
  const way = tram.s < stop ? 1 : -1, far = Math.abs(stop - tram.s), dt = 1 / 60, wrong: string[] = [];
  let t = 0, last = tram.s, turned = false;
  for (; !arrival.done && t < 20; t += dt) {
    const front = path.pose(tram.s), back = path.pose(tram.s - length), on = path.pose(tram.s + 0.5);
    if (tram.doorsOpen || tram.doors) wrong.push('doors open');
    if ((tram.s - last) * way < -1e-9) wrong.push('goes back');
    if (Math.abs(tram.s - last) > 9.01 * dt) wrong.push('jumps');
    if (tram.kmh > path.limitOver(tram.s - length, tram.s) + 1) wrong.push(`${tram.kmh.toFixed(0)} km/h`);
    // It is on the track, nose first, and has track under all of it.
    if ((on.x - front.x) * front.dx + (on.z - front.z) * front.dz < 0.4) wrong.push('nose the wrong way');
    if (Math.min(tram.s, tram.s - length) < path.begin - 1e-6) wrong.push('off the end of the track');
    if (Math.hypot(front.x - back.x, front.z - back.z) > length + 0.5) wrong.push('stretched');
    turned = !!path.elsewhere; last = tram.s;
    arrival.step(dt);
  }
  expect([...new Set(wrong)]).toEqual([]);
  // Then it stands exactly where it stood before, the right way round, and nothing of the trip has passed.
  const here = path.pose(tram.s);
  expect(tram).toMatchObject({ s: stop, v: 0, a: 0, doorsOpen: false, doors: 0, notch: -5 });
  expect(Math.hypot(here.x - there.x, here.z - there.z)).toBeLessThan(1e-9);
  expect(here.dx * there.dx + here.dz * there.dz).toBeGreaterThan(0.999);
  expect(service).toMatchObject({ time: 0, score: 0, results: [] });
  return { t, far, way, turned };
}

describe('coming in to the first stop', () => {
  it('takes a few seconds and leaves the drive as it was', () => {
    const service = new Service(toyNetwork(), { kind: 'line', line: '1', dir: 1, from: 2 }, 'clear', () => 0.5);
    const asked: string[] = []; service.onStopRequest = () => asked.push(service.current!.site.name);
    const { t, far } = play(service);
    expect(t).toBeGreaterThan(3); expect(t).toBeLessThan(4); expect(far).toBeGreaterThan(8);
    expect(asked).toEqual(['East']); // those who get off here have asked on the way in, and not once it stands
    expect(service.atStop).toBe(true);
    expect(drive(service, () => service.finished)).toEqual([]);
  });
  it.each([0, 0.5, 2, 3.2])('can be skipped after %s s, and it is as if it had come all the way', (after) => {
    const make = () => { const s = new Service(toyNetwork(), { kind: 'line', line: '1', dir: 1, from: 2 }, 'clear', () => 0.5), asked: string[] = []; s.onStopRequest = () => asked.push(s.current!.site.name); return { s, asked }; };
    const whole = make(), cut = make(); play(whole.s);
    const arrival = new Arrival(cut.s); for (let t = 0; t < after; t += 1 / 60) arrival.step(1 / 60);
    arrival.skip();
    expect(arrival.done).toBe(true); expect(cut.s.path.elsewhere).toBeUndefined(); expect(cut.asked).toEqual(whole.asked);
    for (const k of ['s', 'v', 'a', 'notch', 'doors', 'doorsOpen'] as const) expect(cut.s.tram[k], k).toEqual(whole.s.tram[k]);
    expect(cut.s).toMatchObject({ time: 0, score: 0, results: [], atStop: true });
    expect(drive(cut.s, () => cut.s.finished)).toEqual([]);
  });
});

describe.skipIf(!hasMap)('coming in to a stop in Oslo', () => {
  const net = hasMap ? loadMap().data : undefined!;
  if (hasMap) net.lines = [...net.lines.filter((l) => +l.id > 10), ...metroLines(net)];
  const network = hasMap ? new Network(net) : undefined!;
  const start = (line: string, dir: 0 | 1, from: number, kind: TramKind) => new Service(network, { kind: 'line', line, dir, from }, 'clear', () => 0.5, kind.drive);

  it.each(hasMap ? net.lines.map((l) => l.id) : [])('works from every stop of line %s, whatever is driven', (id) => {
    const line = net.lines.find((l) => l.id === id)!, metro = +id < 10;
    for (const kind of metro ? [KINDS.mx3000, ...(carsOn(net, id).cars === 6 ? [MX6_KIND] : [])] : [KINDS.sl18, KINDS.sl95, KINDS.sl79]) line.dirs.forEach(({ stops }, dir) => {
      for (let from = 0; from < stops.length - 1; from++) {
        const { t, far, way, turned } = play(start(id, dir as 0 | 1, from, kind), kind.plan.oneWay), at = `${net.stops[stops[from]].name}, ${kind.kind}`;
        expect(t, at).toBeGreaterThan(3); expect(t, at).toBeLessThan(4);
        expect(far, at).toBeGreaterThan(5);
        if (from) expect(way, at).toBe(1); // only at the end of a line are there buffers in the way
        expect(turned, at).toBe(way < 0 && !kind.plan.oneWay);
      }
    });
  });
  it('comes in from the line where the track ends behind the stop', () => {
    expect(play(start('13', 0, 0, KINDS.sl18))).toMatchObject({ way: -1, turned: true });
    expect(play(start('13', 0, 0, KINDS.sl79), true)).toMatchObject({ way: 1, turned: false }); // short enough for the track behind the stop
    expect(play(start('13', 0, 0, KINDS.sl18), true)).toMatchObject({ way: -1, turned: false }); // with one cab only it would be backed in
    expect(play(start('4', 1, 0, MX6_KIND))).toMatchObject({ way: 1, turned: false }); // it has room behind it too
    expect(play(start('13', 1, 0, KINDS.sl18))).toMatchObject({ way: 1, turned: false }); // round the loop at Ljabru
  });
  it('lets the drive go on from there without a penalty', () => {
    for (const [line, dir, kind] of [['13', 0, KINDS.sl18], ['17', 0, KINDS.sl95], ['4', 1, MX6_KIND], ['5', 1, KINDS.mx3000]] as const) {
      const service = start(line, dir, 0, kind);
      play(service);
      expect(drive(service, () => service.next === 3), line).toEqual([]);
      expect(service.results.map((r) => r.error !== null), line).toEqual([true, true, true]);
    }
  });
});
