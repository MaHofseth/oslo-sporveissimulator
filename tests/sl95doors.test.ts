import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Message } from '../src/sound/speaker';
import { Caller } from '../src/sim/caller';
import { DoorHandles, SL95_DOORS, SHUTS, switchFor } from '../src/sim/doors';
import { SL95 } from '../src/sim/drives';
import { Service } from '../src/sim/service';
import { Tram } from '../src/sim/tram';
import type { Shown } from '../src/vehicle/cab/screens';
import { Mirrors } from '../src/vehicle/mirrors';
import { Sl95Desk } from '../src/vehicle/sl95/controls';
import { DESK } from '../src/vehicle/sl95/desk';
import { SL95 as PLAN } from '../src/vehicle/sl95/plan';
import { hasMap, loadMap } from './sim-shared';

const ALL = PLAN.doors.map((_, i) => i), { left: LEFT, right: RIGHT } = SL95_DOORS;

const DT = 1 / 20, SIDES = { left: -1, right: 1 } as const;
const run = (step: (dt: number) => void, seconds: number) => { for (let t = 0; t < seconds; t += DT) step(DT); };

describe('the doors of the SL95', () => {
  it('have a handle for each side with three places, up, middle and down, and the numbers that the drivers know them by', () => {
    for (const side of ['left', 'right'] as const) {
      const doors = ALL.filter((i) => (PLAN.doors[i].side ?? SIDES[side]) === SIDES[side]).sort((a, b) => PLAN.doors[a].d - PLAN.doors[b].d), stick = DESK.sticks.find((s) => s.ways[0].action === `doors:${side}:off`)!;
      expect([...SL95_DOORS[side]]).toEqual(doors);
      expect(stick.ways.map((w) => w.action)).toEqual(['off', 'asked', 'all'].map((m) => `doors:${side}:${m}`));
      expect(stick.ways.map((w) => /, (opp|midt|ned):/.exec(w.label)?.[1])).toEqual(['opp', 'midt', 'ned']);
    }
    // The handle's grips lie one before the other, up furthest from the driver.
    expect(DESK.sticks.filter((s) => s.keeps === 'doors').map((s) => s.face)).toEqual(['left', 'right']);
  });

  it('shut by themselves in the middle but for the front door, which waits for the driver', () => {
    const sw = new DoorHandles(), open = () => ALL.filter((i) => sw.open(i, true));
    expect(open()).toEqual([]); // released, and nobody there
    expect(sw.usable).toEqual(RIGHT);
    sw.hold(RIGHT[0], 1); sw.hold(RIGHT[2], 1); expect(open()).toEqual([RIGHT[0], RIGHT[2]].sort());
    run((dt) => sw.step(dt, true), 5); expect(open()).toEqual([RIGHT[0]]);
    expect([sw.isAjar(RIGHT[0]), sw.isAjar(RIGHT[1])]).toEqual([true, false]);
    run((dt) => sw.step(dt, false), 1); expect(sw.isAjar(RIGHT[0])).toBe(true); // on its way: the lamp is still lit
    run((dt) => sw.step(dt, false), 3); expect(ALL.some((i) => sw.isAjar(i))).toBe(false);
    expect(open()).toEqual([]); // forgotten once they are shut
  });
});

describe.skipIf(!hasMap)('the doors of the SL95 at a stop', () => {
  const network = hasMap ? loadMap() : undefined!;
  const start = () => {
    const service = new Service(network, { kind: 'line', line: '12', dir: 0 }, 'clear', () => 0.5, SL95), notes: string[] = [], { tram } = service, sw = tram.doorSwitch as DoorHandles;
    service.onNotice = (n) => notes.push(n.text);
    expect([service.atStop, service.current!.site.side]).toEqual([true, 1]);
    return { service, tram, notes, sw, open: () => ALL.filter((i) => sw.open(i, tram.doorsOpen)) };
  };
  const pass = (service: Service, seconds: number) => run((dt) => service.step(dt), seconds);

  it('up: shut. Middle: released, and only those that are asked for open. Down: all four on that side', () => {
    const { service, tram, sw, open } = start(), flow = { ...service.flow };
    expect([service.doorMode, open()]).toEqual(['off', []]);
    service.setDoorMode('asked');
    const people = service.flow.on - flow.on + service.flow.off - flow.off;
    expect([service.doorMode, tram.doorsOpen, people > 0, open().length]).toEqual(['asked', true, true, Math.min(4, people)]);
    pass(service, service.boarding + 0.1);
    expect(open().filter((i) => i !== RIGHT[0])).toEqual([]); // but the front door, if anybody used it
    service.setDoorMode('all'); expect(open()).toEqual([...RIGHT]);
    pass(service, 20); expect(open()).toEqual([...RIGHT]); // and stay open
    service.setDoorMode('asked'); expect(open()).toEqual([...RIGHT]); // back in the middle: those not in use shut after a while
    pass(service, SHUTS + 0.2); expect(open()).toEqual([RIGHT[0]]);
    service.setDoorMode('off'); expect([service.doorMode, tram.doorsOpen, open()]).toEqual(['off', false, []]);
    expect(sw.side).toBe(1);
  });

  it('are forced open and stay so until they are forced shut, on the left without the front door of the other end', () => {
    const { service, tram, sw, open } = start();
    service.forceDoors(true); pass(service, 30); expect([sw.forced, open()]).toEqual([true, [...RIGHT]]);
    service.forceDoors(false); expect([tram.doorsOpen, open()]).toEqual([false, []]);
    pass(service, 4); expect(sw.forced).toBe(false);
    sw.side = -1; sw.forced = true; expect(ALL.filter((i) => sw.open(i, true))).toEqual(LEFT.slice(0, 3));
  });

  it('are worked one by one by the driver, who can give them back to the passengers', () => {
    const { service, tram, sw, open } = start();
    service.workDoor(1); expect([open(), service.doorMode]).toEqual([[RIGHT[0]], 'off']); // the front door alone, with the handle up
    service.workDoor(1); expect([open(), tram.doorsOpen]).toEqual([[], false]);
    pass(service, 4);
    service.workDoor(3); expect(open()).toEqual([RIGHT[2]]); expect([...sw.manual]).toEqual([RIGHT[2]]);
    service.workDoor(3); pass(service, 4);
    service.setDoorMode('all'); expect(open()).toEqual(RIGHT.filter((i) => i !== RIGHT[2])); // it is out of the passengers' hands
    sw.giveBack(RIGHT[2]); expect(open()).toEqual([...RIGHT]);
  });

  it('do not open while it moves', () => {
    const { service, tram, notes, open } = start();
    tram.setNotch(3); pass(service, 4); expect(tram.v).toBeGreaterThan(1);
    service.setDoorMode('asked'); service.setDoorMode('all'); service.forceDoors(true); service.workDoor(1); service.workDoor(2);
    expect([tram.doorsOpen, open()]).toEqual([false, []]); expect(new Set(notes)).toEqual(new Set(['Stop before opening the doors']));
  });

  it('tells those outside which line it is and where it goes, when the driver asks for it', () => {
    const { service } = start(), said: Message[] = [], caller = new Caller(network.data, (m) => said.push(m));
    expect(caller.outside(service)).toBe(true); expect(said.map((m) => [m.where, m.pieces.length])).toEqual([['platform', 2]]);
    const free = new Service(network, { kind: 'free', depot: network.data.depots[0].id }, 'clear', undefined, SL95); expect([caller.outside(free), said.length]).toEqual([false, 1]);
  });
});

describe('the desk of the SL95', () => {
  beforeAll(() => {
    const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => pen), set: () => true });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) });
  });
  afterAll(() => vi.unstubAllGlobals());
  const track = (grade: number) => ({ pose: (s: number) => ({ x: s, y: 0, z: 0, dx: 1, dz: 0 }), height: () => 0, grade: () => grade, curvature: () => 0, limit: () => 50, limitOver: () => 50, nextLimit: () => undefined, end: 1000 }) as unknown as Tram['track'];
  const shown: Shown = { limit: 50, doorSide: 1, line: '12', text: 'Majorstuen', fleet: '101' };
  type Inner = { lamps(t: Tram, s: Shown, stop: boolean): Record<string, boolean>; stands(id: string, t: Tram): number; tilted(k: { id: string; action: string }, on: boolean): number; glass: { mode: number; pause?: number } };
  const desk = (grade = 0) => {
    const tram = new Tram(track(grade), 'clear', SL95), sw = tram.doorSwitch = switchFor(SL95) as DoorHandles, d = new Sl95Desk(DESK, new THREE.MeshBasicMaterial()), inner = d as unknown as Inner;
    const press = (action: string, seconds = 0.1) => { d.press(action, true); run((dt) => d.update(tram, shown, false, dt), seconds); d.press(action, false); d.update(tram, shown, false, DT); };
    return { tram, d, sw, press, lit: () => inner.lamps(tram, shown, false), stands: () => ['handleLeft', 'handleRight'].map((id) => inner.stands(id, tram)), glass: inner.glass };
  };

  it('shows where each handle is, and lights the lamp of every door until it is quite shut', () => {
    const { tram, sw, lit, stands } = desk();
    expect([stands(), lit().ready, lit().doorsRight]).toEqual([[-1, -1], true, false]);
    tram.doorsOpen = true; sw.mode = 'asked'; expect(stands()).toEqual([-1, 0]);
    sw.mode = 'all'; run((dt) => sw.step(dt, true), 1); expect(stands()).toEqual([-1, 1]);
    expect([1, 2, 3, 4].map((i) => [lit()[`openLeft${i}`], lit()[`openRight${i}`]])).toEqual([[false, true], [false, true], [false, true], [false, true]]);
    expect([lit().ready, lit().doorsLeft, lit().doorsRight]).toEqual([false, false, true]);
    sw.side = -1; expect(stands()).toEqual([1, -1]); expect(lit().doorsLeft).toBe(true);
  });

  it('has a button that lets go of the holding brake, so that it rolls down a slope but not on the level', () => {
    for (const [grade, moves] of [[-0.05, true], [0, false]] as const) {
      const { tram, lit } = desk(grade); tram.setNotch(0); run((dt) => tram.step(dt), 2);
      expect([tram.v, lit().brake]).toEqual([0, true]);
      tram.released = true; expect(lit().brake).toBe(false); run((dt) => tram.step(dt), 2); expect(tram.v > 0).toBe(moves);
      const fast = tram.v; tram.released = false; tram.setNotch(-5); run((dt) => tram.step(dt), 8); expect([tram.v, fast >= 0]).toEqual([0, true]);
    }
  });

  it('works the lights, the wipers, the mirrors and the footboard', () => {
    const { d, press, glass } = desk();
    expect(d.beam).toBe(1); press('cab:high'); expect(d.beam).toBe(2); press('cab:high'); expect(d.beam).toBe(1); press('cab:lights'); expect(d.beam).toBe(0);
    d.press('cab:flash', true); expect(d.beam).toBe(2); d.press('cab:flash', false);
    const wipes: [number, number | undefined][] = []; for (const a of ['interval', 'interval', 'interval', 'wiper', 'wiper', 'wiper']) { press(`cab:${a}`); wipes.push([glass.mode, glass.pause]); }
    expect(wipes.map(([m]) => m)).toEqual([1, 1, 0, 2, 3, 0]); expect(wipes[0][1]).toBeGreaterThan(wipes[1][1]!);
    press('cab:fold:left'); expect(d.folded).toEqual([true, false]); press('cab:fold:left'); expect(d.folded).toEqual([false, false]);
    press('cab:aim:right', 1); press('cab:aim:up', 1); expect([d.aim.out > 0.05, d.aim.down < -0.05]).toEqual([true, true]); press('cab:aim:left', 20); expect(d.aim.out).toBeGreaterThan(-0.3); // no further than it goes
  });

  it('flashes its warning until the driver has seen it, and lights every lamp for the test', () => {
    const { tram, press, lit, d } = desk(); tram.emergency = true;
    const seen = () => { const all = new Set<boolean>(); run((dt) => { d.update(tram, shown, false, dt); all.add(lit().warn); }, 2); return [...all].sort(); };
    expect(seen()).toEqual([false, true]); press('cab:warn'); expect(seen()).toEqual([true]); tram.emergency = false; expect(seen()).toEqual([false]);
  });

  it('turns the pictures in the mirrors with the glass, and a folded one shows the side of the tram', () => {
    const [a, b] = [new THREE.Object3D(), new THREE.Object3D()], mirrors = new Mirrors(a, b, { x: 1.4, y: 2.4, d: 0.5, down: 0.1, out: 0.05, angle: 40, sections: [{ centre: 5 }] });
    const way = () => a.children.map((c) => new THREE.Vector3(0, 0, -1).applyEuler(c.rotation)); // left, right; the tram runs towards -z
    mirrors.aim(0, 0, [false, false]); const [l, r] = way(); expect(l.x).toBeCloseTo(-r.x, 6); expect(l.x).toBeLessThan(0);
    mirrors.aim(0.1, 0.1, [false, false]); const [l2, r2] = way(); expect([l2.x > l.x, r2.x > r.x, l2.y < l.y]).toEqual([true, true, true]);
    mirrors.aim(0, 0, [true, false]); const [l3, r3] = way(); expect(l3.x).toBeGreaterThan(0.7); expect(r3.x).toBeCloseTo(r.x, 6);
  });
});
