import { describe, expect, it } from 'vitest';
import { autopilot } from '../src/sim/autopilot';
import { LINGER } from '../src/sim/doors';
import { MX3000, SL79, SL95 } from '../src/sim/drives';
import { Service } from '../src/sim/service';
import { TRAM, type Drive } from '../src/sim/tram';
import { Network } from '../src/sim/network';
import { withMetro } from '../src/sim/metrolines';
import { hasMap, loadMap } from './sim-shared';

/** By the name, the line it starts on, how many doors it has on the right, and whether they open one by one. */
const KINDS: [string, Drive, string, number, boolean][] = [['SL18', TRAM, '12', 1, false], ['SL79', SL79, '12', 4, true], ['SL95', SL95, '12', 4, true], ['MX3000', MX3000, '4', 1, false]];

describe.skipIf(!hasMap)('the doors that the driver opens', () => {
  const network = hasMap ? new Network(withMetro(loadMap().data)) : undefined!;
  const start = (type: Drive, line: string, random = () => 0.5) => {
    const service = new Service(network, { kind: 'line', line, dir: 0 }, 'clear', random, type), { tram } = service, sw = tram.doorSwitch;
    expect(service.atStop).toBe(true);
    return { service, tram, sw, side: service.current!.site.side as 1 | -1, open: () => (sw ? sw.calls.map((_, i) => i).filter((i) => sw.open(i, tram.doorsOpen)) : tram.doorsOpen ? [0] : []) };
  };
  const run = (s: Service, seconds: number) => { for (let t = 0; t < seconds; t += 1 / 20) s.step(1 / 20); };

  it.each(KINDS)('of the %s stay open while the driver is out of the seat for 30 s and after that, until they are shut', (_, type, line) => {
    const { service, tram, sw, side, open } = start(type, line); service.workDoors(side); const first = open(); expect(first.length).toBeGreaterThan(0);
    run(service, 20); expect(open()).toEqual(first); // still in the seat
    if (sw) sw.away = true; run(service, 30); expect(open()).toEqual(first);
    if (sw) sw.away = false; run(service, 60); expect([tram.doorsOpen, tram.doors, open()]).toEqual([true, 1, first]);
    service.workDoors(side); run(service, 4); expect([tram.doorsOpen, tram.doors, open()]).toEqual([false, 0, []]);
  });
  it.each(KINDS)('of the %s all open where nobody wants them, at a stop or away from one', (_, type, line, doors) => {
    const { service, tram, side, open } = start(type, line); service.workDoors(side); run(service, 60); service.workDoors(side); run(service, 4);
    tram.setNotch(4); run(service, 14); tram.setNotch(-5); run(service, 12); expect([tram.v, service.atStop]).toEqual([0, false]);
    service.workDoors(1); expect(open()).toHaveLength(doors); run(service, 30); expect(open()).toHaveLength(doors); expect(service.boarding).toBe(0);
    service.workDoors(1); run(service, 4); expect(open()).toEqual([]);
  });
  it.each(KINDS.filter((k) => k[4]))('of the %s open at the door whose button is pressed, too, and on the side it is on', (_, type, line) => {
    const { service, side, open } = start(type, line), door = type === SL95 ? 3 : 2; service.workDoors(side, door); run(service, 40); expect(open()).toContain(door);
  });
  it.each(KINDS.filter((k) => k[4]))('of the %s go with the lever: down for open, all of them, and up for shut, time after time', (_, type, line, doors) => {
    const { service, tram, sw, side, open } = start(type, line), at = () => service.doorMode;
    for (let i = 0; i < 3; i++) {
      service.pullDoors(side); run(service, 6); expect([tram.doorsOpen, at(), open().length]).toEqual([true, 'all', doors]); run(service, 40); expect(open()).toHaveLength(doors);
      service.pullDoors(side); run(service, 6); expect([tram.doorsOpen, tram.doors, at(), open()]).toEqual([false, 0, 'off', []]);
    }
    // Up, the lever is in nobody's way: the button at a door opens, and so does the autopilot.
    service.workDoors(side); expect([tram.doorsOpen, sw!.mode]).toEqual([true, 'asked']); service.workDoors(side); expect(tram.doorsOpen).toBe(false);
    // Opened by the lever and shut in another way, it does not stay down.
    service.pullDoors(side); service.toggleDoors(); expect([tram.doorsOpen, sw!.mode]).toEqual([false, 'asked']);
    // Too fast to open: nothing moves.
    tram.v = 5; service.pullDoors(side); expect([tram.doorsOpen, sw!.mode]).toEqual([false, 'asked']);
  });
  it.each(KINDS.filter((k) => k[4]))('of the %s take no more time at a stop than when the passengers open them, and give the same points', (_, type, line) => {
    const [a, b] = [start(type, line), start(type, line)]; a.service.workDoors(a.side); b.service.toggleDoors();
    expect(a.service.boarding).toBe(b.service.boarding); expect(a.service.boarding).toBeGreaterThan(0);
    for (const { service } of [a, b]) { run(service, service.boarding + 0.1); expect(service.boarding).toBe(0); }
    expect([a.service.score, a.tram.passengers, a.service.flow]).toEqual([b.service.score, b.tram.passengers, b.service.flow]);
  });
  it.each(KINDS.filter((k) => k[4]))('of the %s shut by themselves when it is the passengers who open them, but not while nobody is in the seat', (_, type, line) => {
    const { service, sw, open } = start(type, line), but = () => open().filter((i) => type === SL79 || i > 0); // the SL95's front door waits for the driver in any case
    service.toggleDoors(); const first = but(); expect(first.length).toBeGreaterThan(0);
    sw!.away = true; run(service, 60); expect(but()).toEqual(first);
    sw!.away = false; run(service, LINGER + 0.2); expect(but()).toEqual(type === SL79 ? [0] : []); // the SL79: door 1 open, 2, 3 and 4 shut
  });
  it.each(KINDS.filter((k) => k[4]))('of the %s are the passengers\' again once the switch goes to the middle', (_, type, line) => {
    const { service, side, open } = start(type, line); service.workDoors(side); run(service, 60); service.setDoorMode('all'); expect(open()).toHaveLength(4);
    service.setDoorMode('asked'); run(service, 10); expect(open().filter((i) => type === SL79 || i > 0)).toEqual([]);
  });
  it('are shut by the autopilot when it takes over, and it drives on', () => {
    const { service, side, tram } = start(SL79, '12'); service.workDoors(side); let most = 0;
    for (let t = 0; t < 90; t += 1 / 20) { autopilot(service); service.step(1 / 20); most = Math.max(most, tram.v); } expect(most).toBeGreaterThan(3);
  });
});
