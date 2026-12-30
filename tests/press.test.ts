import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Hands } from '../src/hands/index';
import type { ThingId } from '../src/hands/kit';
import { Press, REACH, withinReach, type Touch } from '../src/hands/press';
import { WAVES } from '../src/hands/waves';
import type { Pose, RailView } from '../src/sim/types';
import { Tram } from '../src/sim/tram';
import { Vehicle } from '../src/vehicle';
import { readFileSync } from 'node:fs';
import { EYE_AT } from '../src/vehicle/cab/layout';
import { KINDS, type TramKind } from '../src/vehicle/kinds';

const P = (s: number): Pose => ({ x: 0, y: 0, z: -s, dx: 0, dz: -1 });
const flat: RailView = { pose: P, height: () => 0, grade: () => 0, curvature: () => 0, limit: () => 99, limitOver: () => 99, nextLimit: () => undefined, end: 1e9 };
const CABS = ['sl18', 'sl79', 'sl79 rear', 'sl95', 'mx3000'] as const;
const HELD: (ThingId | undefined)[] = [undefined, 'wave', 'finger', 'gun', 'water', 'cigarette', 'beer'];
const DT = 1 / 60;

/** A page with nothing on it, for the wheel and the glass. */
function page(): object {
  const el: object = new Proxy(function () { /* nothing */ }, {
    get: (t, k) => (k === 'querySelectorAll' ? () => Array.from({ length: 8 }, () => el) : k === 'width' || k === 'height' ? 1 : k === Symbol.toPrimitive ? () => '' : k === 'prototype' ? (t as { prototype: object }).prototype : el),
    set: () => true, apply: () => el,
  });
  return { createElement: () => el };
}
interface Cab { vehicle: Vehicle; tram: Tram; camera: THREE.PerspectiveCamera; actions: Map<string, THREE.Vector3> }
/** A driver's seat, and everything that can be clicked from it: what, and which way it is from the eyes. */
function cab(name: (typeof CABS)[number]): Cab {
  const kind: TramKind = KINDS[name.split(' ')[0] as keyof typeof KINDS], vehicle = new Vehicle({ pose: P }, kind), tram = new Tram(flat, 'clear', kind.drive);
  tram.s = 100; tram.rear = name.endsWith('rear');
  vehicle.update(tram, 50, true, DT); vehicle.cab.updateMatrixWorld(true);
  const camera = new THREE.PerspectiveCamera(62, 1.7, 0.05, 100), actions = new Map<string, THREE.Vector3>(), ray = new THREE.Ray();
  vehicle.cab.localToWorld(camera.position.copy(EYE_AT)); ray.origin.copy(camera.position);
  const turn = vehicle.cab.getWorldQuaternion(new THREE.Quaternion());
  for (let pitch = 0.6; pitch > -1.2; pitch -= 0.02) for (let yaw = -1.4; yaw < 1.4; yaw += 0.02) {
    ray.direction.set(0, 0, -1).applyEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')).applyQuaternion(turn);
    const on = vehicle.pick({ ray } as THREE.Raycaster);
    if (on && !actions.has(on.action)) actions.set(on.action, ray.direction.clone());
  }
  return { vehicle, tram, camera, actions };
}
/** Looks so that the way `to` is a little below and beside the middle, as it is when one clicks with a cursor. */
function look({ camera, vehicle }: Cab, to: THREE.Vector3): void {
  const turn = vehicle.cab.getWorldQuaternion(new THREE.Quaternion()), d = to.clone().applyQuaternion(turn.clone().invert()), yaw = Math.atan2(-d.x, -d.z), pitch = Math.asin(d.y);
  camera.quaternion.setFromEuler(new THREE.Euler(Math.min(0.1, Math.max(-0.7, pitch + 0.25)), yaw * 0.6, 0, 'YXZ')).premultiply(turn); camera.updateMatrixWorld(true);
}
const host = (told: string[] = []) => ({ notice: () => undefined, sound: () => undefined, fire: () => void told.push('fire'), changed: () => undefined, greet: () => undefined, named: () => undefined, soak: () => undefined, town: () => ({ feet: { x: 0, y: 0, z: 0 }, height: () => 0, roof: false }) }) as unknown as ConstructorParameters<typeof Hands>[0];
const SITS = { walked: 0, seat: true, eyes: true };
function holding(what: ThingId | undefined, camera: THREE.PerspectiveCamera, told?: string[]): Hands {
  const hands = new Hands(host(told)); hands.take(what);
  for (let i = 0; i < 60; i++) { hands.step(DT, false); hands.update(DT, camera, SITS); }
  return hands;
}
/** Every corner of what is seen of the hand and what it holds, in the world. */
function corners(hands: Hands, each: (p: THREE.Vector3) => void): void {
  const p = new THREE.Vector3();
  const walk = (o: THREE.Object3D, up: THREE.Matrix4, arm = false) => {
    if (!o.visible) return;
    if (!arm) o.updateMatrix();
    const w = up.clone().multiply(o.matrix), { geometry } = o as THREE.Mesh, at = geometry?.attributes.position;
    if (at) for (let i = 0; i < at.count; i++) each(p.fromBufferAttribute(at, i).applyMatrix4(w));
    for (const c of o.children) walk(c, w);
  };
  for (const arm of hands.group.children) if (arm.visible && !arm.matrixAutoUpdate) walk(arm, new THREE.Matrix4(), true);
}
beforeAll(() => { vi.stubGlobal('document', page()); vi.stubGlobal('addEventListener', () => undefined); vi.stubGlobal('matchMedia', () => ({ matches: false })); });
afterAll(() => vi.unstubAllGlobals());


describe('what is within reach', () => {
  it('is what a hand can get at, and it says so for anybody who asks', () => {
    const eyes = { x: 3, y: 2, z: -5 };
    expect(withinReach(eyes, { x: 3, y: 2, z: -5 - REACH + 0.01 })).toBe(true); expect(withinReach(eyes, { x: 3, y: 2, z: -5 - REACH - 0.01 })).toBe(false);
    expect(REACH).toBeGreaterThan(1.1); expect(REACH).toBeLessThan(1.6);
  });
});

describe('the right hand on the buttons of the cab', () => {
  // The far controls are the pedals and the controller, which the feet and the left hand see to.
  const NOT = /^(notch|KeyX|cab:pedal|cab:dead man|sand|KeyB|bell:fast|cab:turn:(left|right))$/;
  /** Metres from the middle of its top to the nearest corner of what touches it. A muzzle is a ring, and a knob is held at both sides. */
  const near = (sort: string, what?: ThingId) => (sort === 'knob' || sort === 'stick' ? 0.013 : what === 'gun' ? 0.0095 : what === 'beer' ? 0.012 : 0.005);
  it.each(CABS)('lands on every one of the %s, whatever it holds, and never goes through the panel', (name) => {
    const c = cab(name), on = new THREE.Matrix4(), n = new THREE.Vector3(), o = new THREE.Vector3(), wrong: string[] = [], left = [...c.actions.keys()].filter((a) => !c.vehicle.touch(a));
    expect(left.filter((a) => !NOT.test(a))).toEqual([]); expect(c.actions.size - left.length).toBeGreaterThan(18);
    const all = [...c.actions].filter(([a]) => c.vehicle.touch(a));
    HELD.forEach((what, h) => {
      const hands = holding(what, c.camera);
      all.forEach(([action, way], i) => {
        if (what && what !== 'wave' && i % 5 !== h % 5) return; // a fifth of them with each of the things
        const touch = c.vehicle.touch(action)!; let landed = false, t = 0;
        look(c, way); hands.press(touch, () => { landed = true; }, () => undefined);
        while (!landed && t < 0.5) { t += DT; hands.update(DT, c.camera, SITS); }
        if (t > 0.25) wrong.push(`${action} takes ${t.toFixed(2)} s`);
        for (let k = 0; k < 3; k++) hands.update(DT, c.camera, SITS);
        touch.at(on); o.setFromMatrixPosition(on); n.setFromMatrixColumn(on, 2).normalize();
        expect(withinReach(c.camera.position, o), action).toBe(true);
        let off = Infinity, deep = Infinity;
        corners(hands, (p) => { const d = p.sub(o).length(); if (d < off) off = d; if (d < 0.25) deep = Math.min(deep, p.dot(n)); });
        if (off > near(touch.sort, what)) wrong.push(`${what} is ${(off * 1000).toFixed(1)} mm from ${action}`);
        if (deep < (touch.sort === 'stick' ? -0.013 : -0.0008)) wrong.push(`${what} goes ${(-deep * 1000).toFixed(1)} mm into ${action}`);
        hands.lift(); for (let k = 0; k < 30; k++) hands.update(DT, c.camera, SITS);
      });
    });
    expect(wrong).toEqual([]);
  }, 60000);
  it('goes there in the middle of any wave with no more of a jerk than the wave has itself, and the wave goes on from where it was', () => {
    const c = cab('sl18'), touch = c.vehicle.touch('horn')!, step = 1 / 120, p = new THREE.Vector3(), rough: string[] = [];
    look(c, c.actions.get('horn')!);
    WAVES.forEach((wave, n) => {
      /** The hardest change of speed from one picture to the next, m/s, but for the stop at the button itself. */
      const run = (press: boolean) => {
        const hands = holding('wave', c.camera), arm = hands.group.children.find((g) => g.visible && !g.matrixAutoUpdate)!; hands.waves.chosen = n; hands.use();
        const was = new THREE.Vector3(), speed = new THREE.Vector3(), v = new THREE.Vector3(); let hardest = 0, landed = false, stopped = 0;
        const go = (seconds: number) => { for (let t = 0; t < seconds; t += step) {
          hands.update(step, c.camera, SITS); p.set(0, 0, -0.1).applyMatrix4(arm.matrix); v.subVectors(p, was).divideScalar(step);
          if (was.lengthSq() && speed.lengthSq() && !landed) hardest = Math.max(hardest, v.distanceTo(speed));
          if (was.lengthSq()) speed.copy(v); was.copy(p);
        } };
        go([0.2, 0.5, 0.9][n % 3]); const t = hands.waves.t; expect(hands.waves.busy).toBe(true); expect(hands.waves.now).toBe(n);
        if (press) {
          hands.press(touch, () => { landed = true; }, () => { stopped = hands.waves.t; }); go(0.3);
          expect(landed).toBe(true); expect(hands.waves.t).toBeCloseTo(t, 6); // it waits
          landed = false; speed.set(0, 0, 0); hands.lift(); go(0.6);
          expect(stopped).toBeCloseTo(t, 6); expect(hands.waves.t).toBeGreaterThan(t + 0.3); // and goes on
        } else go(0.7);
        return hardest;
      };
      const own = run(false), pushed = run(true);
      if (pushed > Math.max(1, own * 1.25)) rough.push(`${wave.name}: ${pushed.toFixed(2)} m/s, by itself ${own.toFixed(2)}`);
    });
    expect(rough).toEqual([]);
  }, 60000);
  it('comes up from below the picture when it holds nothing, and is gone again afterwards', () => {
    const c = cab('sl79'), touch = c.vehicle.touch('horn')!, hands = holding(undefined, c.camera), seen = () => hands.group.children.some((g) => g.visible && !g.matrixAutoUpdate);
    look(c, c.actions.get('horn')!); expect(seen()).toBe(false); expect(hands.busy).toBe(false);
    hands.press(touch, () => undefined, () => undefined); hands.lift(); hands.update(0.001, c.camera, SITS); expect(seen()).toBe(true); expect(hands.busy).toBe(true);
    let above = 0; corners(hands, (p) => { const q = p.project(c.camera); if (q.z < 1 && Math.abs(q.y) < 1 && Math.abs(q.x) < 1) above++; }); expect(above).toBe(0);
    for (let i = 0; i < 60; i++) hands.update(DT, c.camera, SITS); expect(seen()).toBe(false);
  });
  it('pushes with the gun and does not fire it, and tells once when it lands and once when it leaves', () => {
    const c = cab('sl95'), touch = c.vehicle.touch('horn') ?? c.vehicle.touch('boost')!, fired: string[] = [], hands = holding('gun', c.camera, fired), told: string[] = [];
    expect(hands.tool).toBe('metal'); look(c, c.actions.get('boost')!);
    hands.press(touch, () => told.push('on'), () => told.push('off')); hands.lift(); // a short click, over before the hand is there
    for (let i = 0; i < 60; i++) { hands.step(DT, false); hands.update(DT, c.camera, SITS); }
    expect(told).toEqual(['on', 'off']); expect(fired).toEqual([]);
    // Held down it stays, and it leaves off when the player goes.
    hands.press(touch, () => told.push('on'), () => told.push('off')); for (let i = 0; i < 90; i++) hands.update(DT, c.camera, SITS);
    expect(told).toEqual(['on', 'off', 'on']); hands.settle(); expect(told).toEqual(['on', 'off', 'on', 'off']);
    // One that is no longer there is given up.
    let gone = false; hands.press({ sort: 'button', at: (m) => { touch.at(m); if (gone) m.elements[12] += 9; return m; } }, () => told.push('on'), () => told.push('off')); for (let i = 0; i < 40; i++) hands.update(DT, c.camera, SITS);
    gone = true; for (let i = 0; i < 40; i++) hands.update(DT, c.camera, SITS); expect(told.splice(4)).toEqual(['on', 'off']); expect(hands.pressing).toBe(false);
    // And from one to the next.
    hands.press(touch, () => told.push('a'), () => told.push('a off')); hands.press(touch, () => told.push('b'), () => told.push('b off'));
    expect(told.slice(4)).toEqual(['a off']); // given up on the way
  });
  it('stands still with the game', () => {
    const c = cab('sl18'), touch: Touch = c.vehicle.touch('horn')!, press = new Press(), at = new THREE.Vector3(1, 2, 3), turn = new THREE.Quaternion(), to = new THREE.Vector3(), into = new THREE.Vector3(0, 0, -1);
    press.go(touch, () => undefined, () => undefined); press.step(0.02, at, turn, to, turn, into); const was = press.at.clone();
    for (let i = 0; i < 50; i++) press.step(0, at, turn, to, turn, into); expect(press.at.distanceTo(was)).toBe(0); expect(press.phase).toBe('there');
  });
  it('is only what is seen and heard: the click itself takes effect at once', () => {
    const main = readFileSync('src/main.ts', 'utf8'), at = main.indexOf('function take(on: CabControl'), take = main.slice(at, main.indexOf('\n  }\n', at));
    expect(take).toMatch(/vehicle\.press\(on\.action, true\);[^}]*use\(on\.action\);/); expect(take).not.toMatch(/setTimeout|await|useHand/);
  });
});
