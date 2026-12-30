import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Aboard } from '../src/car/aboard';
import type { Livery } from '../src/livery';
import { DoorSwitch } from '../src/sim/doors';
import { Service } from '../src/sim/service';
import { Tram } from '../src/sim/tram';
import type { Pose, RailView } from '../src/sim/types';
import { Vehicle } from '../src/vehicle';
import { drawnAs } from '../src/vehicle/kinds';
import { opens } from '../src/vehicle/plan';
import { aimedAt, doorFor, pushesOf, type Push } from '../src/vehicle/pushes';
import { strike } from '../src/world/struck';
import { hasMap, loadMap } from './sim-shared';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), P = (s: number): Pose => ({ x: 0, y: 0, z: -s, dx: 0, dz: -1 });
const flat: RailView = { pose: P, height: () => 0, grade: () => 0, curvature: () => 0, limit: () => 99, limitOver: () => 99, nextLimit: () => undefined, end: 1e9 };
const ALL = ([['standard'], ['sl79'], ['original79'], ['sl95'], ['mx3000'], ['mx3000', 6]] as [Livery, 6?][]).map((id) => ({ name: id.join(' '), id }));
beforeAll(() => { const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => pen), set: () => true }); vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) }); });
afterAll(() => vi.unstubAllGlobals());
const say = (p: Push) => `${p.outside ? 'outside' : 'inside'} x ${p.x.toFixed(2)} y ${p.y.toFixed(2)} d ${p.d.toFixed(2)}`;

describe('the buttons for passengers', () => {
  it.each(ALL)('are drawn on the $name where the list has them, can be aimed at with a little to spare, and are not found from behind', ({ id }) => {
    const kind = drawnAs(...id), v = new Vehicle({ pose: P }, kind), tram = new Tram(flat, 'clear', kind.drive), scene = new THREE.Scene(), saloon = new Aboard(kind.plan), list = pushesOf(kind); tram.s = 100; scene.add(v.group); v.furnish(true); v.update(tram, 50, false, 0.02); saloon.stand((back) => P(100 - back), 1, 0); scene.updateMatrixWorld(true);
    for (const p of list) {
      const w = saloon.at(p.x, p.d, undefined, p.y), at = V(w.x, w.y, w.z), ways = p.out[0] || p.out[1] ? [V(p.out[0], 0, p.out[1])] : [V(1, 0, 0), V(-1, 0, 0), V(0, 0, 1), V(0, 0, -1)];
      const off = ways.map((out) => { const hit = strike(scene, at.clone().addScaledVector(out, 0.25), out.clone().negate(), 0.5).at(-1); return hit ? Math.abs(hit.far - 0.25) : 9; }); expect(Math.min(...off), `${id} ${say(p)}`).toBeLessThan(ways.length > 1 ? 0.06 : 0.012);
      const [out] = ways, from = at.clone().addScaledVector(out, 0.8), dir = out.clone().negate(), side = V(0, -1, 0).multiplyScalar(p.r + 0.03);
      expect(aimedAt(list, saloon, from, dir, 3)?.push, say(p)).toBe(p); expect(aimedAt(list, saloon, from.clone().add(side), dir, 3), say(p)).toBeDefined(); expect(aimedAt(list, saloon, from, dir, 0.7), say(p)).toBeUndefined();
      if (ways.length === 1) expect(aimedAt([p], saloon, at.clone().addScaledVector(out, -0.8), out, 3), say(p)).toBeUndefined();
    }
    // Every door has one outside, and one inside not far from it, but for the one beside the driver of the SL95, where none is known.
    kind.plan.doors.forEach((d, i) => { for (const s of [1, -1] as const) if (opens(d, s)) { expect(list.some((p) => p.outside && p.door === i && p.side === s), `${id} outside at door ${i}`).toBe(true); if (kind.kind !== 'sl95' || !d.single) expect(list.some((p) => !p.outside && Math.abs(p.d - d.d) < 2.2), `${id} inside at door ${i}`).toBe(true); } });
  }, 20000);
  it.skipIf(!hasMap).each(ALL)('open a door of the $name, each and every one: its own or the nearest, where the platform is', ({ id }) => {
    const kind = drawnAs(...id), { plan, drive } = kind, service = new Service(loadMap(), { kind: 'line', line: '12', dir: 0 }, 'clear', () => 0.5, drive), { tram } = service, there = service.current!.site.side as 1 | -1;
    for (const p of pushesOf(kind)) {
      const door = doorFor(plan, p, there); if (!plan.doors.some((d) => opens(d, there))) { expect(door).toBeUndefined(); continue; }
      expect(door!.side).toBe(there); expect(opens(plan.doors[door!.index], there)).toBe(true); if (p.door !== undefined && p.side === there) expect(door!.index, say(p)).toBe(p.door);
      const best = Math.min(...plan.doors.filter((d) => opens(d, there)).map((d) => Math.abs(d.d - p.d))); if (p.door === undefined) expect(Math.abs(plan.doors[door!.index].d - p.d), say(p)).toBeCloseTo(best, 6);
      if (tram.doorsOpen) service.toggleDoors(); for (let t = 0; t < 8; t += 0.1) service.step(0.1);
      service.workDoors(door!.side, door!.index); service.step(0.05); expect(tram.doorsOpen && (tram.doorSwitch?.open(door!.index, true) ?? true), `${id} ${say(p)}`).toBe(true);
    }
  }, 20000);
  // Whatever the driver has set: shut, released, the switch up, only the front door open, or that one shut by itself; and on the side away from the platform, too.
  it.skipIf(!hasMap).each(ALL.filter(({ name }) => name !== 'mx3000 6'))('outside on the $name open their own door in whatever way the doors are set, and keep it open', ({ id }) => {
    const kind = drawnAs(...id), { plan, drive } = kind, out = pushesOf(kind).filter((p) => p.outside), service = new Service(loadMap(), { kind: 'line', line: '12', dir: 0 }, 'clear', () => 0.5, drive), { tram } = service, there = service.current!.site.side;
    const shut = () => { if (tram.doorsOpen) service.toggleDoors(); if (tram.doorSwitch instanceof DoorSwitch) tram.doorSwitch.mode = 'asked'; for (let t = 0; t < 5; t += 0.1) service.step(0.1); };
    const set: Record<string, () => void> = {
      shut: () => undefined, released: () => { service.toggleDoors(); for (let t = 0; t < 30; t += 0.1) service.step(0.1); },
      ...(kind.kind === 'sl79' && { 'the switch up': () => service.setDoorMode('off'), 'door 1 alone': () => service.workFront(), 'door 1 shut by itself': () => { service.toggleDoors(); service.workFront(); service.workFront(); if (tram.doorSwitch!.open(0, true)) service.workFront(); } }),
      ...(kind.kind === 'sl95' && { 'door 3 taken from the passengers': () => { service.workDoor(3); service.workDoor(3); } }),
    };
    for (const [how, put] of Object.entries(set)) for (const p of out) {
      shut(); put(); const { index, side } = doorFor(plan, p, p.side)!, say2 = `${id}, ${how}: ${say(p)}`; expect([index, side], say2).toEqual([p.door, p.side]); if (tram.doorsOpen && side !== there) continue;
      const people = service.boarding; expect(service.openDoor(side, index, side === there, true), say2).toBe(true);
      const open = () => tram.doorsOpen && (tram.doorSwitch?.open(index, true) ?? true); expect(open(), say2).toBe(true); if (side !== there) expect(service.boarding, `${say2}: nobody gets on there`).toBe(people);
      for (let t = 0; t < 2.9; t += 0.1) service.step(0.1); expect(open(), `${say2}, a little later`).toBe(true); service.openDoor(side, index, side === there, true); service.step(0.1); expect(open(), `${say2}, pressed again`).toBe(true);
    }
    // Where nobody gets on or off, on the way, it is that door alone.
    if (tram.doorSwitch) for (const p of out) {
      const way = new Service(loadMap(), { kind: 'line', line: '12', dir: 0 }, 'clear', () => 0.5, drive); way.tram.v = 5; way.bold = true;
      way.openDoor(p.side!, p.door!, false, true); for (let t = 0; t < 1; t += 0.1) way.step(0.1);
      expect(plan.doors.map((_, i) => i).filter((i) => way.tram.doorsOpen && way.tram.doorSwitch!.open(i, true)), `${id}, on the way: ${say(p)}`).toEqual([p.door]);
    }
  }, 30000);
  it.skipIf(!hasMap)('ask for the next stop on the way, once', () => {
    const service = new Service(loadMap(), { kind: 'line', line: '12', dir: 0 }, 'clear', () => 0.5); let rung = 0; service.onStopRequest = () => { rung++; };
    service.toggleDoors(); service.toggleDoors(); service.tram.v = 5; service.step(0.05); service.request(); service.request(); expect(service.stopRequested).toBe(true); expect(rung).toBe(1);
  });
});
