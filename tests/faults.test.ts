import { describe, expect, it } from 'vitest';
import { amiss, faultsOf, type Faults } from '../src/sim/faults';
import { Tram } from '../src/sim/tram';
import { Service } from '../src/sim/service';
import type { Pose, RailView } from '../src/sim/types';
import { hasMap, loadMap } from './sim-shared';

const flat: RailView = { pose: (s) => ({ x: 0, y: 0, z: -s, dx: 0, dz: -1 }), height: () => 0, grade: () => 0, curvature: () => 0, limit: () => 99, limitOver: () => 99, nextLimit: () => undefined, end: 1e9 };
const go = (t: Tram, seconds: number) => { for (let i = 0; i < seconds * 20; i++) t.step(1 / 20); };
/** The names of what is the matter. */
const which = (t: Tram) => Object.entries(faultsOf(t)).filter(([, on]) => on).map(([k]) => k as keyof Faults);

describe('what is the matter with a tram', () => {
  it('is nothing as it stands ready', () => { const t = new Tram(flat); expect(which(t)).toEqual([]); expect(amiss(faultsOf(t))).toBe(false); });
  it('is the wire while the arm is down and until it is up again', () => {
    const t = new Tram(flat); t.armUp = false; expect(which(t)).toEqual(['noWire']); go(t, 4); t.armUp = true; go(t, 1); expect(which(t)).toEqual(['noWire']); go(t, 3); expect(which(t)).toEqual([]);
  });
  it('is the breakers while they are open: the arm is up, but it does not pull', () => {
    const t = new Tram(flat); t.breakers(true); t.setNotch(5); go(t, 5);
    expect([which(t), t.wired, t.powered, t.v]).toEqual([['breakers'], true, false, 0]); expect(amiss(faultsOf(t))).toBe(true);
    t.breakers(false); go(t, 5); expect(which(t)).toEqual([]); expect(t.v).toBeGreaterThan(3);
  });
  it('is the emergency brake, and the full brake; open doors are told but are no fault', () => {
    const t = new Tram(flat); t.emergency = true; expect(which(t)).toEqual(['emergency']); t.emergency = false; t.farebrems = true; expect(which(t)).toEqual(['fullBrake']); t.farebrems = false;
    t.doorsOpen = true; go(t, 1); expect(which(t)).toEqual(['doorsOpen']); expect(amiss(faultsOf(t))).toBe(false);
    t.setNotch(2); expect(which(t)).toEqual(['doorsOpen', 'startBlocked']); t.setNotch(0);
    t.doorsOpen = false; expect(which(t)).toEqual(['doorsOpen']); go(t, 3); expect(which(t)).toEqual([]); // until they are shut
  });
});

describe('the speed', () => { it('is too high over what the tram is made for', () => { const t = new Tram(flat); t.v = t.type.topSpeed + 2; go(t, 0.1); expect(which(t)).toEqual(['tooFast']); expect(amiss(faultsOf(t))).toBe(false); }); });

describe.skipIf(!hasMap)('what is the matter with a tram off its rails', () => {
  it('is that, and after it is back the faults stay till the breakers have been out', () => {
    const s = new Service(loadMap(), { kind: 'free', depot: 'grefsen' }), { tram } = s, here: Pose = s.path.pose(tram.s);
    s.derail({ pose: () => here }); expect(which(tram)).toEqual(['derailed', 'shaken']);
    tram.breakers(true); tram.breakers(false); expect(which(tram)).toEqual(['derailed', 'shaken']); // not while it lies there
    s.regain(0); expect(which(tram)).toEqual(['shaken']);
    tram.breakers(true); expect(which(tram)).toEqual(['breakers']); tram.breakers(false); expect(which(tram)).toEqual([]);
    s.derail({ pose: () => here }); tram.park(tram.s); expect(which(tram)).toEqual([]); // put back
  });
});
