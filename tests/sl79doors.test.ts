import { describe, expect, it } from 'vitest';
import { SL79, SL95 } from '../src/sim/drives';
import { Service } from '../src/sim/service';
import { CREEP, Tram } from '../src/sim/tram';
import type { RailView } from '../src/sim/types';
import { hasMap, loadMap } from './sim-shared';

const rail = (grade: number): RailView => ({ pose: (s) => ({ x: 0, y: 0, z: -s, dx: 0, dz: -1 }), height: (s) => s * grade, grade: () => grade, curvature: () => 0, limit: () => 99, limitOver: () => 99, nextLimit: () => undefined, end: 1e9 });
const open = (grade = 0) => { const t = new Tram(rail(grade), undefined, SL79); t.doorsOpen = true; for (let i = 0; i < 100; i++) t.step(1 / 20); return t; };
/** Runs it, and says how fast it was at most. */
const go = (t: Tram, seconds: number) => { let top = 0; for (let i = 0; i < seconds * 60; i++) { t.step(1 / 60); top = Math.max(top, t.v); } return top; };

describe('creeping with open doors, on the button for it', () => {
  it('needs the button: without it an open door holds the tram', () => { const t = open(); t.setNotch(5); expect(go(t, 5)).toBe(0); });
  it('gets to 5 km/h and never over it, uphill, downhill or with all the power there is', () => {
    for (const grade of [0, 0.05, -0.05]) for (const notch of [1, 7]) {
      const t = open(grade); t.creeps = true; t.setNotch(notch); t.boost = true;
      const top = go(t, 20); expect(top, `${grade} ${notch}`).toBeLessThanOrEqual(CREEP + 0.01);
      if (notch > 1) expect(t.v, `${grade}`).toBeGreaterThan(CREEP * 0.7);
    }
  });
  it('stands still again soon after the button is let go, though the controller still gives power', () => {
    const t = open(); t.creeps = true; t.setNotch(5); go(t, 8); const from = t.s; t.creeps = false; go(t, 4);
    expect(t.v).toBe(0); expect(t.s - from).toBeLessThan(3); expect(go(t, 5)).toBe(0);
  });
  it('does not start, and stops, while somebody is in a doorway', () => {
    const t = open(); t.creeps = true; t.clear = false; t.setNotch(5); expect(go(t, 5)).toBe(0);
    t.clear = true; go(t, 5); expect(t.v).toBeGreaterThan(1); t.clear = false; go(t, 4); expect(t.v).toBe(0);
  });
  it('bars the doors from the moment the button is held until it stands and the button is up', () => {
    const t = open(); expect(t.barred).toBe(false); t.creeps = true; expect(t.barred).toBe(true); t.setNotch(5); go(t, 5);
    t.creeps = false; go(t, 0.1); expect([t.v > 0, t.barred]).toEqual([true, true]); go(t, 4); expect(t.barred).toBe(false);
    t.doorsOpen = false; go(t, 5); t.creeps = true; expect(t.barred).toBe(false); // with the doors shut it does nothing
  });
  it('changes nothing about driving with the doors shut', () => {
    const [a, b] = [new Tram(rail(0), undefined, SL79), new Tram(rail(0), undefined, SL79)]; b.creeps = true;
    for (const t of [a, b]) { t.setNotch(6); go(t, 10); } expect(b.v).toBe(a.v); expect(a.v).toBeGreaterThan(5);
  });
});

describe.skipIf(!hasMap)('the SL79 at a stop', () => {
  const network = hasMap ? loadMap() : undefined!;
  const start = (type = SL79) => {
    const service = new Service(network, { kind: 'line', line: '12', dir: 0 }, 'clear', () => 0.5, type), { tram } = service, sw = tram.doorSwitch!, notes: string[] = [];
    service.onNotice = (n) => notes.push(n.text); expect(service.atStop).toBe(true);
    return { service, tram, sw, notes, open: () => [0, 1, 2, 3].filter((i) => sw.open(i, tram.doorsOpen)) };
  };
  const served = (s: Service) => (s as unknown as { served: boolean }).served;
  const run = (service: Service, seconds: number) => { for (let t = 0; t < seconds; t += 1 / 20) service.step(1 / 20); };

  it('opens the front door by itself and shuts it, in every position of the door switch', () => {
    for (const mode of ['off', 'asked', 'all'] as const) {
      const { service, tram, sw, open } = start(); sw.mode = mode; service.workFront();
      expect([mode, tram.doorsOpen, open()]).toEqual([mode, true, [0]]);
      run(service, 30); expect(open(), mode).toEqual([0]); // until the driver shuts it
      service.workFront(); expect([mode, tram.doorsOpen, open()]).toEqual([mode, false, []]);
    }
  });
  it('serves the stop through it, and lets everybody on in their time', () => {
    const { service, tram } = start(), before = service.flow.on; service.workFront();
    expect(service.flow.on).toBeGreaterThan(before); expect(service.boarding).toBeGreaterThan(0);
    run(service, 120); expect(service.boarding).toBe(0); service.workFront(); run(service, 4); expect([tram.doors, served(service)]).toEqual([0, false]);
  });
  it('lets the other doors go when they are released after it, and shuts by itself while they are open', () => {
    const { service, tram, sw, open } = start(); sw.mode = 'all'; service.workFront(); service.releaseRest(); expect(open()).toEqual([0, 1, 2, 3]);
    service.workFront(); expect([tram.doorsOpen, open()]).toEqual([true, [1, 2, 3]]); service.workFront(); expect(open()).toEqual([0, 1, 2, 3]);
    service.toggleDoors(); run(service, 4); expect(open()).toEqual([]); service.toggleDoors(); expect(open()).toEqual([0, 1, 2, 3]); // nothing is left of it the next time
  });
  it('keeps the others open, too, when it is the driver who releases them with the button for it', () => {
    const { service, sw, open } = start(); expect(sw.mode).toBe('asked'); service.workFront(); run(service, 90); service.releaseRest(true);
    const now = open(); expect(now.length).toBeGreaterThan(1); run(service, 60); expect(open()).toEqual(now);
  });
  it('leaves it as it is when the door switch goes up, but shuts the others', () => {
    const { service, sw, open } = start(); sw.mode = 'all'; service.workFront(); service.releaseRest(); service.setDoorMode('off'); expect(open()).toEqual([0]);
  });
  it('does not open it while the tram moves, and leaves the SL95 alone', () => {
    const { service, tram } = start(); tram.setNotch(4); run(service, 4); expect(tram.v).toBeGreaterThan(1); service.workFront(); expect(tram.doorsOpen).toBe(false);
    const other = start(SL95); other.service.workFront(); expect(other.tram.doorsOpen).toBe(false);
  });
  it('lets nobody on or off while it creeps, takes no points for that, and has left the stop 40 m on', () => {
    const { service, tram, sw, notes } = start(), left: string[] = []; service.onStop = (what) => left.push(what);
    sw.mode = 'all'; service.toggleDoors(); const { score } = service; run(service, 1); const still = service.boarding; expect(still).toBeGreaterThan(0);
    tram.creeps = true; tram.setNotch(5); run(service, 10); expect(tram.v).toBeGreaterThan(1); expect(service.boarding).toBe(still); expect(served(service)).toBe(true);
    expect([score, left.filter((w) => w === 'departed')]).toEqual([service.score, []]); expect(notes.filter((t) => /signal|limit|missed/i.test(t))).toEqual([]);
    tram.creeps = false; run(service, 4); expect(tram.v).toBe(0); expect(service.boarding).toBeLessThan(still); // and goes on where it stands
    tram.creeps = true; run(service, 45); expect(left.filter((w) => w === 'departed')).toHaveLength(1); expect([served(service), service.boarding]).toEqual([false, 0]);
  });
});
