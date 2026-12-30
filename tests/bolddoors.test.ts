import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Aboard } from '../src/car/aboard';
import { Walls } from '../src/car/walls';
import { autopilot } from '../src/sim/autopilot';
import { withMetro } from '../src/sim/metrolines';
import { Network } from '../src/sim/network';
import { Service } from '../src/sim/service';
import { Vehicle } from '../src/vehicle';
import { KINDS } from '../src/vehicle/kinds';
import { frames, lay, opens } from '../src/vehicle/plan';
import { Riders, type Bolter } from '../src/vehicle/riders';
import { OUTSIDE } from '../src/vehicle/riders/plan';
import { CHILD, Fallen } from '../src/world/fallen';
import { Flung, MOST, type Hull, type Town } from '../src/world/flung';
import { hasMap, loadMap } from './sim-shared';

/** Doors that the driver opens while the tram rolls, and the passengers who run out of them. */
const network = hasMap ? new Network(withMetro(loadMap().data)) : undefined!, DT = 1 / 60;
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const ALL = [['SL18', KINDS.sl18, '12'], ['SL79', KINDS.sl79, '12'], ['SL95', KINDS.sl95, '12'], ['MX3000', KINDS.mx3000, '4']] as const;
/** One on its line, between two stops, that goes this fast. */
const rolling = (kind: (typeof ALL)[number][1], line: string, v = 8, bold = true) => {
  const service = new Service(network, { kind: 'line', line, dir: 0 }, 'clear', dice(7), kind.drive), { tram } = service, said: string[] = []; service.onNotice = (n) => said.push(n.text);
  const side = service.current!.site.side as 1 | -1, run = (seconds: number, each = () => {}) => { for (let t = 0; t < seconds; t += DT) { service.step(DT); each(); } };
  service.toggleDoors(); run(3); service.boarding = 0; service.toggleDoors(); run(4); service.bold = bold; tram.passengers = 60; tram.s += 60; service.step(DT); tram.v = v; tram.setNotch(0); said.length = 0;
  return { service, tram, said, side, run };
};

beforeAll(() => { const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => pen), set: () => true }); vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) }); });

describe.skipIf(!hasMap)('doors opened on the move', () => {
  it.each(ALL)('of the %s: the player opens them, drives on, faster too, and they stay open until they are shut; nobody else can', (_, kind, line) => {
    const { service, tram, said, side, run } = rolling(kind, line, 5), { passengers } = tram; service.workDoors(side); expect([tram.doorsOpen, tram.wild, tram.boards]).toEqual([true, true, false]);
    tram.setNotch(5); run(4); expect(tram.v).toBeGreaterThan(7); expect([tram.doorsOpen, tram.doors]).toEqual([true, 1]); if (tram.doorSwitch) expect(tram.doorSwitch.any(true)).toBe(true); expect(tram.barred).toBe(true); expect(tram.passengers).toBe(passengers); expect(said.filter((t) => /door/i.test(t))).toEqual([]);
    service.workDoors(side); run(1); expect(tram.v).toBeGreaterThan(8); run(4); expect([tram.doorsOpen, tram.doors, tram.wild]).toEqual([false, 0, false]);
    const other = rolling(kind, line, 5, false); other.service.workDoors(side); other.service.toggleDoors(); expect([other.tram.doorsOpen, new Set(other.said)]).toEqual([false, new Set(['Stop before opening the doors'])]);
  });
  it.each(ALL)('of the %s: once it stands with them open it stays there until they are shut, as at any stop', (_, kind, line) => {
    const { service, tram, side, run } = rolling(kind, line, 4); service.workDoors(side); tram.setNotch(-5); run(8); expect([tram.v, tram.doorsOpen, tram.wild]).toEqual([0, true, false]);
    tram.setNotch(5); run(4); expect(tram.v).toBe(0); service.workDoors(side); run(6); expect(tram.v).toBeGreaterThan(0.5);
  });
  it('by all that the desk has for it: the switch and Dør 1 of the SL79, and the handles, the force and each door of the SL95', () => {
    const lever = rolling(KINDS.sl79, '12'); lever.service.setDoorMode('off'); lever.service.setDoorMode('asked'); expect(lever.tram.doorsOpen).toBe(false); lever.service.setDoorMode('all'); expect(lever.tram.wild).toBe(true); lever.service.setDoorMode('off'); expect(lever.tram.doorsOpen).toBe(false);
    const front = rolling(KINDS.sl79, '12'); front.service.workFront(); expect(front.tram.wild).toBe(true); expect([0, 1, 2, 3].map((i) => front.tram.doorSwitch!.open(i, true))).toEqual([true, false, false, false]); front.run(3); expect(front.tram.doorsOpen).toBe(true); front.service.workFront(); expect(front.tram.doorsOpen).toBe(false);
    for (const by of [(s: Service) => s.setDoorMode('all'), (s: Service) => s.forceDoors(true), (s: Service) => s.workDoor(1), (s: Service) => s.workDoor(3)]) { const { service, tram, run } = rolling(KINDS.sl95, '12'); by(service); run(4); expect([tram.doorsOpen, tram.wild, tram.doorSwitch!.any(true)]).toEqual([true, true, true]); }
  });
  it('boost and the way off the rails go on with them open', () => {
    const { service, tram, run, side } = rolling(KINDS.sl18, '12'); service.workDoors(side); tram.boost = true; run(1.5); expect(tram.v).toBeGreaterThan(20); tram.boost = false;
    const p = service.path.pose(tram.s); service.derail({ pose: () => p }); expect([tram.doorsOpen, tram.wild]).toEqual([true, true]); for (let i = 0; i < 60; i++) service.drift(DT, 9, 0); expect([tram.doorsOpen, tram.wild, tram.doors > 0.3]).toEqual([true, true, true]);
    service.drift(DT, 0, 0); service.drift(DT, 0, 0); expect(tram.wild).toBe(false);
  });
  it('people get on and off at the next stop it comes to with them open, if they are on its side, and stops it runs past are missed at once', () => {
    for (const right of [true, false]) {
      const { service, tram, run } = rolling(KINDS.sl18, '12'), stop = service.current!, there = stop.site.side as 1 | -1; tram.s = stop.s - 20; service.path.advance(tram.s); service.workDoors(right ? there : (-there as 1 | -1)); tram.setNotch(-4);
      run(14); expect(tram.v).toBe(0); expect(Math.abs(service.toStop)).toBeLessThan(40); expect(service.results.length, `${right}`).toBe(right ? 2 : 1); expect(service.boarding > 0 || service.flow.on > 0).toBe(true);
    }
    const past = rolling(KINDS.sl18, '12', 12), was = past.service.next; past.service.workDoors(1); past.tram.s = past.service.current!.s - 5; past.service.path.advance(past.tram.s); past.run(6); expect(past.service.next).toBe(was + 1); expect(past.said.some((t) => t.startsWith('Missed'))).toBe(true);
  });
  it.each(ALL)('of the %s stay as they are when the driver goes to the other cab or leaves the seat: open, the same ones, on the same side', (_, kind, line) => {
    const { service, tram, side } = rolling(kind, line, 6), vehicle = new Vehicle({ pose: (s) => service.path.pose(s) }, kind), { plan } = kind, first = kind === KINDS.sl95; vehicle.doorSide = side;
    // As main.ts does it.
    service.onTurned = () => { if (tram.doorsOpen || tram.doors > 0) vehicle.doorSide = -vehicle.doorSide; vehicle.turned = vehicle.rear; };
    const step = (dt = DT) => { if (dt) { service.step(dt); } vehicle.update(tram, 50, false, dt); };
    /** Where the open doors are in the world. */
    const spots = () => { const at: string[] = [], hold = new Aboard(plan); hold.stand((b) => service.path.pose(tram.s - vehicle.behind(b)), 1, 0); plan.doors.forEach((d, i) => { for (const s of [1, -1] as const) if (vehicle.open(i, s) > 0.9) { const p = hold.at(s * plan.half, d.d); at.push(`${p.x.toFixed(1)} ${p.z.toFixed(1)}`); } }); return at.sort(); };
    const near = (a: string[], b: string[]) => { expect(b.length).toBe(a.length); for (const p of a) { const [x, z] = p.split(' ').map(Number); expect(Math.min(...b.map((q) => { const [u, w] = q.split(' ').map(Number); return Math.hypot(u - x, w - z); })), p).toBeLessThan(0.75); } };
    step(); if (first) service.workDoor(1); else service.workDoors(side); if (tram.doorSwitch) tram.doorSwitch.away = true; for (let i = 0; i < 300; i++) { tram.v = 6; step(); } if (tram.doorSwitch) tram.doorSwitch.away = false;
    const before = spots(); expect(before.length).toBeGreaterThan(0); if (first) expect(before.length).toBe(1);
    const swap = () => { expect(service.changeCab()).toBe(true); if (plan.shunt) tram.rear = !tram.rear; else if (tram.wild) vehicle.flipDoors(); step(0); }; swap(); expect([tram.doorsOpen, tram.wild, tram.backing]).toEqual([true, true, true]); near(before, spots());
    swap(); near(before, spots()); swap(); near(before, spots()); // there and back again
    tram.setNotch(-5); let was = spots(), n = 0; while (tram.backing && n++ < 2000) { was = spots(); step(); } expect(tram.backing).toBe(false); near(was, spots()); for (let i = 0; i < 240; i++) step(); expect(tram.doorsOpen).toBe(true); near(was, spots());
    tram.setNotch(4); for (let i = 0; i < 120; i++) step(); expect(tram.v).toBe(0); service.toggleDoors(); for (let i = 0; i < 480; i++) step(); expect(tram.doors).toBe(0); expect(tram.v).toBeGreaterThan(0.5);
  });
  it('but R at a standstill shuts them, as before', () => { const { service, tram, side, run } = rolling(KINDS.sl18, '12', 3); service.workDoors(side); tram.setNotch(-5); run(6); expect([tram.v, tram.doorsOpen]).toEqual([0, true]); service.changeCab(); expect(tram.doorsOpen).toBe(false); });
  it('never by the autopilot, which shuts them, nor for a timetable', () => {
    const { service, tram } = rolling(KINDS.sl18, '12'); service.workDoors(1); for (let i = 0; i < 300; i++) { autopilot(service); service.step(DT); } expect(tram.doorsOpen).toBe(false);
    let moved = 0; for (let i = 0; i < 60 * 240; i++) { autopilot(service); service.step(DT); if (tram.doorsOpen && tram.v > 0) moved++; } expect(moved).toBe(0); expect(tram.wild).toBe(false);
  }, 20000);
});

describe.skipIf(!hasMap)('the passengers of a tram that rolls with its doors open', () => {
  const aboard = (kind: (typeof ALL)[number][1], line: string, many: number, v = 8, open?: (s: Service, side: 1 | -1) => void) => {
    const { service, tram, side, run: steps } = rolling(kind, line, v), { plan } = kind, sections = plan.sections.map(() => new THREE.Object3D()), riders = new Riders(sections, dice(many + 3), plan), lies = frames(plan), camera = new THREE.PerspectiveCamera(), out: Bolter[] = [], gaps = plan.doors.map(() => 0);
    tram.passengers = many; riders.child = CHILD; riders.onBolt = (who) => out.push(who); camera.position.set(0, 500, 0); camera.updateMatrixWorld(); let gap = 0;
    const frame = () => { lay((b) => service.path.pose(tram.s - b), lies, plan); lies.forEach((l, i) => { sections[i].position.set(l.x, l.y, l.z); sections[i].rotation.set(l.pitch, l.yaw, 0, 'YXZ'); sections[i].updateMatrix(); }); plan.doors.forEach((_, i) => { const goal = Number(tram.doorSwitch ? tram.doorSwitch.open(i, tram.doorsOpen) : tram.doorsOpen); gaps[i] += Math.max(-DT / 3, Math.min(DT / 3, goal - gaps[i])); }); gap = Math.max(...gaps); riders.ride(service, DT, gap, side, camera, false, false, gaps); };
    frame(); const run = (seconds: number, each = () => {}) => steps(seconds, () => { tram.v = v; frame(); each(); }); if (open) open(service, side); else service.workDoors(side);
    const small = () => riders.cabin.riders.filter((r) => (riders as unknown as { tall: Float32Array }).tall[r.slot] < CHILD).length; return { service, tram, side, riders, out, run, small, plan, sections };
  };
  it.each(ALL)('of the %s run out by the open doors, each counted off once, but no child; and nobody more once they are shut', (_, kind, line) => {
    const { service, tram, side, riders, out, run, small, plan, sections } = aboard(kind, line, 40), kids = small(), all = riders.cabin.riders.length; expect(all).toBe(40); let last = 0, most = 0;
    run(1.5); expect(out.length).toBe(0); // not before a door is wide enough
    run(5, () => { expect(tram.passengers).toBe(40 - out.length); expect(riders.cabin.riders.length).toBe(40 - out.length); most = Math.max(most, out.length - last); last = out.length; }); expect(most).toBeLessThan(6); const some = out.length; expect(some).toBeGreaterThan(5);
    // Outside the doorway, on the side that is open, and away from the tram.
    const o = out.at(-1)!, near = sections.map((s) => new THREE.Vector3(o.x, o.y, o.z).applyMatrix4(s.matrix.clone().invert())).sort((a, b) => Math.abs(a.z) - Math.abs(b.z))[0]; expect(Math.sign(near.x)).toBe(side); expect(Math.abs(near.x)).toBeGreaterThan(plan.half + 0.2); expect(Math.abs(near.x)).toBeLessThan(OUTSIDE + 0.5); expect(Math.hypot(o.out.x, o.out.z)).toBeCloseTo(1, 3);
    run(40); expect(small()).toBe(kids); expect(riders.cabin.riders.length).toBe(kids); expect(tram.passengers).toBe(kids); expect(out.every((w) => w.tall >= CHILD)).toBe(true); expect(out.length).toBe(40 - kids); expect(new Set(out.map((w) => w.looks.join())).size).toBeGreaterThan(out.length * 0.9);
    service.workDoors(side); run(8); expect([out.length, tram.passengers]).toEqual([40 - kids, kids]);
  });
  it('and all others on board are never run over by the tram that carries them, nor thrown by a bang beside it', () => {
    const { tram, riders, run, out, service } = aboard(KINDS.sl18, '12', 60, 15, () => {}), fallen = new Fallen(() => []), here: Town = { ground: () => 0, walls: new Walls() }; fallen.town = () => here; riders.mesh.updateMatrixWorld(true);
    run(3, () => { const p = service.path.pose(tram.s); fallen.hulls = [{ body: Array.from({ length: 11 }, (_, i) => service.path.pose(tram.s - 1 - i * 3)), dx: p.dx, dz: p.dz, v: 15, half: 1.33, high: 3.4 }]; fallen.update(DT, () => true); });
    const p = service.path.pose(tram.s - 10); expect(riders.mesh.visible && riders.mesh.count).toBe(60); expect(fallen.blast(p.x + 2, p.y + 1, p.z, 9, 13)).toBe(0); expect([tram.passengers, out.length, fallen.flung.list.length]).toEqual([60, 0, 0]); expect(riders.cabin.riders.every((r) => r.state === 'there')).toBe(true);
  });
  it('sit down again when the doors are shut before their turn, and nobody is lost in a doorway', () => {
    for (const seconds of [2.4, 2.9, 3.3, 4.1]) { const { service, tram, side, riders, out, run } = aboard(KINDS.sl18, '12', 80); run(seconds); service.workDoors(side); run(12); expect(tram.doors).toBe(0); expect(riders.cabin.riders.length + out.length).toBe(80); expect(tram.passengers).toBe(80 - out.length); expect(riders.cabin.riders.every((r) => r.state === 'there' && !r.bolts)).toBe(true); }
  });
  it('only use the door that is open, and wait when there is no room for more out there', () => {
    const { riders, out, run, plan } = aboard(KINDS.sl79, '12', 50, 8, (s) => s.workFront()); expect(opens(plan.doors[0], 1)).toBe(true); run(3); const from: number[] = []; const was = riders.cabin.onBolt; riders.cabin.onBolt = (r) => { from.push(r.z); was(r); }; run(6); expect(from.length).toBeGreaterThan(3); for (const z of from) expect(Math.abs(z - plan.doors[0].d)).toBeLessThan(0.7);
    riders.room = false; run(1); const n = out.length; run(4); expect(out.length).toBe(n); riders.room = true; run(4); expect(out.length).toBeGreaterThan(n);
  });
  it('leave a full MX3000 without holding up the picture', () => {
    const { run, out } = aboard(KINDS.mx3000, '4', 400); run(3); const from = performance.now(); let n = 0; run(5, () => { n++; }); const each = (performance.now() - from) / n; expect(out.length).toBeGreaterThan(20); expect(each).toBeLessThan(6);
  });
});

describe('whoever has jumped off', () => {
  const V = new THREE.Vector3(), walls = (list: [number, number, number, number][] = []) => { const w = new Walls(); for (const [a, b, c, d] of list) w.add('house', a, b, c, d, 0, 12); return w; };
  const town = (w = walls()): Town => ({ ground: () => 1, walls: w }), who = (z = 0) => ({ looks: new Float32Array(1), tall: 1, x: 1.6, y: 1.35, z, yaw: 0, stride: 1 }), out = { x: 1, z: 0 };
  const tram = (z: number, v: number): Hull => ({ body: Array.from({ length: 11 }, (_, i) => ({ x: 0, y: 1, z: z + i * 3 })), dx: 0, dz: -1, v, half: 1.33, high: 3.4 });
  const feet = (speed: number) => { let n = 0; for (let k = 1; k <= 60; k++) { const f = new Flung(dice(k * 31)), one = f.jump(who(), 0, -speed, out), seen = new Set<string>(); for (let t = 0; t < 3; t += DT) { f.step(DT, town(), [], () => true); seen.add(one.doing); } n += Number(!seen.has('lie') && !seen.has('slide')); } return n / 60; };
  it('lands on both feet at a walk, more and more seldom the faster it goes, and never at 70 km/h', () => { const [walk, slow, fast] = [1.5, 5.6, 19.4].map(feet); expect(walk).toBe(1); expect(slow).toBeGreaterThan(0.1); expect(slow).toBeLessThan(0.7); expect(fast).toBe(0); });
  it('goes the way of the tram, gets up again, runs about turning both ways, and is gone when nobody looks', () => {
    for (const speed of [2, 6, 19]) for (let k = 1; k <= 10; k++) {
      const f = new Flung(dice(k * 7 + speed)), one = f.jump(who(), 0, -speed, out); let left = 0, right = 0, yaw = one.yaw, path = 0, x = one.p.x, z = one.p.z;
      for (let t = 0; t < 14; t += DT) { f.step(DT, town(), [], () => true); if (one.doing === 'panic') { const by = Math.atan2(Math.sin(one.yaw - yaw), Math.cos(one.yaw - yaw)); if (by > 0) left += by; else right -= by; path += Math.hypot(one.p.x - x, one.p.z - z); expect(V.set(0, 1, 0).applyQuaternion(one.q).y).toBeGreaterThan(0.999); expect(f.pose(one)).toBeLessThan(-999); } yaw = one.yaw; x = one.p.x; z = one.p.z; expect(one.p.y).toBeGreaterThan(1.05); }
      expect(one.p.z).toBeLessThan(speed > 5 ? -speed * 0.5 : 20); expect(left, `${speed} ${k}`).toBeGreaterThan(1); expect(right).toBeGreaterThan(1); expect(path).toBeGreaterThan(12); f.step(DT, town(), [], () => false); expect(f.list.length).toBe(0);
    }
  });
  it('never gets into a house, nor under the tram, however fast, and bumps into others without standing in them', () => {
    let longest = 0, bumps = 0; const both = new Map<string, number>(), ids = new Map<object, number>(), id = (o: object) => { if (!ids.has(o)) ids.set(o, ids.size); return ids.get(o); };
    for (const speed of [1.5, 8, 19.4, 40]) for (let k = 1; k <= 4; k++) {
      const f = new Flung(dice(k * 11 + speed)), here = town(walls([[5, -400, 5, 400]])); let z = 0, wait = 0, inside = 0, beyond = 0; f.onThud = () => { bumps++; };
      for (let t = 0; t < 16; t += DT) {
        z -= speed * DT; if (t < 6 && (wait -= DT) < 0 && f.room) { wait = 0.25; f.jump(who(z + 4 + (Math.floor(t * 4) % 4) * 8), 0, -speed, out); }
        f.step(DT, here, [tram(z, speed)], () => true);
        for (const one of f.list) { if (one.p.x > 5) beyond++; if (one.p.y < 4 && Math.abs(one.p.x) < 1.2 && one.p.z > z && one.p.z < z + 30) inside++; }
        if (t > 9) { const up = f.list.filter((o) => o.doing === 'panic'); up.forEach((a, i) => up.forEach((b, j) => { if (i >= j) return; const key = `${speed} ${k} ${id(a)} ${id(b)}`, long = Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z) < 0.35 ? (both.get(key) ?? 0) + DT : 0; both.set(key, long); longest = Math.max(longest, long); })); }
      }
      expect([inside, beyond], `${speed} m/s, ${k}`).toEqual([0, 0]);
    }
    expect(longest).toBeLessThan(0.1); // seconds that two are in the same place
    expect(bumps).toBeGreaterThan(20);
  });
  it('there are never too many, and none of them disappears before the player\'s eyes', () => {
    const f = new Flung(dice(5)); let n = 0, gone = 0; for (let t = 0; t < 40; t += DT) { if (f.room) { f.jump(who(n++ * 2), 0, -12, out); } const was = f.list.length; f.step(DT, town(), [], () => true); gone += was - f.list.length; expect(f.moving).toBeLessThanOrEqual(MOST.flying); expect(f.list.length).toBeLessThanOrEqual(MOST.dazed); } expect(gone).toBe(0); expect(f.list.length).toBe(MOST.dazed);
  });
  it('are handed over with the speed of the tram, whichever way it goes', () => {
    for (const v of [9, -9]) { const fallen = new Fallen(() => []), t = town(); fallen.town = () => t; fallen.jump({ ...who(), out, ahead: { x: 0, z: -1 } }, tram(0, v)); expect(Math.sign(fallen.flung.list[0].v.z)).toBe(-Math.sign(v)); expect(fallen.flung.list[0].v.x).toBeGreaterThan(1); }
  });
});
