import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { AtWheel, REAR } from '../src/body/outside';
import { SKIN } from '../src/hands/hand';
import type { RailView } from '../src/sim/types';
import { Tram } from '../src/sim/tram';
import { Vehicle } from '../src/vehicle';
import { Driver, meSoon } from '../src/vehicle/driver';
import { CAST, ME, onDuty, person } from '../src/vehicle/driver/cast';
import { BONE, HAND, PLACE, making } from '../src/vehicle/driver/figure';
import { KINDS, type Kind } from '../src/vehicle/kinds';

type Inner = { all: THREE.Bone[]; mesh: THREE.SkinnedMesh; legs?: THREE.Mesh };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), inner = (d: Driver) => d as unknown as Inner, /** In the figure's own frame, where its bones stay: +z is ahead. */ wrist = (d: Driver, left: 0 | 1) => inner(d).all[BONE.arm[left] + HAND].getWorldPosition(V());
const pose = (s: number) => ({ x: 0, y: 0, z: -s, dx: 0, dz: -1 });
const flat: RailView = { pose, height: () => 0, grade: () => 0, curvature: () => 0, limit: () => 99, limitOver: () => 99, nextLimit: () => undefined, end: 1e9 };
const made = (whole: boolean) => { const steps = making(person(ME), whole); let s = steps.next(); while (!s.done) s = steps.next(); return s.value; };
const seated = (k: Kind) => { const kind = KINDS[k], v = new Vehicle({ pose }, kind), tram = new Tram(flat, 'clear', kind.drive); tram.s = 100; v.furnish(false); v.update(tram, 50, false, 0.02); return { v, tram }; };

describe('the player in their seat, seen from outside', () => {
  beforeAll(() => {
    const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => pen), set: () => true });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) });
    const s = meSoon(); while (!s.next().done);
  });
  afterAll(() => vi.unstubAllGlobals());

  it('looks like their own hands and sleeves, and is never on duty in another tram', () => {
    expect(person(ME).skin).toBe(SKIN);
    CAST.forEach((p, i) => { expect(person(i)).toBe(p); expect(p).not.toBe(person(ME)); });
    for (let i = 0; i < 400; i++) expect(onDuty(`shift ${i}`, (n) => n % 3 === i % 3)).toBeLessThan(CAST.length);
  });

  it('sits in every kind of tram with the left hand on the controller, which moves with the notch', () => {
    for (const k of Object.keys(KINDS) as Kind[]) {
      const { v, tram } = seated(k);
      v.man(tram, 0.02); expect(v.pilot.group.visible, k).toBe(true);
      const at = (notch: number) => { tram.setNotch(notch); for (let i = 0; i < 90; i++) v.man(tram, 0.05); return wrist(v.pilot, 1); };
      const push = at(5), pull = at(-5), moved = push.z - pull.z;
      expect(moved, `${k}: power is away from them`).toBeGreaterThan(0.02); expect(moved, k).toBeLessThan(0.08);
      v.vacate(); expect(v.pilot.group.visible, k).toBe(false);
    }
  });

  it('has the back against the seat, not in it and not far from it', () => {
    for (const k of Object.keys(KINDS) as Kind[]) {
      const { v, tram } = seated(k); v.man(tram, 0.02); v.vacate(); v.group.updateMatrixWorld(true);
      const about: THREE.Object3D[] = []; v.cab.traverseVisible((o) => { if ((o as THREE.Mesh).isMesh) about.push(o); });
      const back = V(0, 0, 1).transformDirection(v.cab.matrixWorld), ray = new THREE.Raycaster(); let near = 9;
      for (const y of [1.7, 1.8, 1.9]) {
        ray.set(v.cab.localToWorld(V(PLACE.x, y, PLACE.z)), back); const hit = ray.intersectObjects(about, false)[0]?.distance ?? 9;
        // The trunk leans 0.12 ahead from the hips, and its own back is about 0.11 m from its middle.
        expect(hit - 0.11 + (y - 1.6) * 0.12, `${k} at ${y}`).toBeGreaterThan(-0.005); near = Math.min(near, hit - 0.11 + (y - 1.6) * 0.12);
      }
      expect(near, k).toBeLessThan(0.2);
    }
  });

  it('is only a trunk where the player has other legs: no controller, desk or legs from a tram', () => {
    const whole = made(true), bare = made(false), { position, skinIndex } = bare.attributes; expect(position.count).toBeLessThan(whole.attributes.position.count);
    for (let i = 0; i < position.count; i++) { if (skinIndex.getX(i) < BONE.arm[0]) expect(position.getY(i)).toBeGreaterThan(1.4); expect(skinIndex.getX(i)).not.toBe(BONE.lever); }
  });

  it('bends over the desk at the back of an SL79, on their own two feet, with both hands on it', () => {
    const { v, tram } = seated('sl79'); tram.rear = true; v.update(tram, 50, false, 0.02); expect(v.rear).toBe(true);
    for (let i = 0; i < 60; i++) v.man(tram, 0.05); v.group.updateMatrixWorld(true);
    const d = v.pilot, { legs } = inner(d); expect(d.group.visible).toBe(true); expect(legs?.visible).toBe(true);
    for (const [i, p] of [[0, REAR.right], [1, REAR.left]] as const) expect(wrist(d, i).distanceTo(p.wrist), `hand ${i}`).toBeLessThan(0.02);
    // Back in the cab in front the legs are the seated figure's again.
    tram.rear = false; v.update(tram, 50, false, 0.02); v.man(tram, 0.05); expect(inner(d).legs?.visible).toBe(false); expect(d.group.visible).toBe(true);
  });

  it('has both hands on the wheel of the van however far it is turned', () => {
    const middle = V(-0.41, 1.05, -0.95), lean = -0.42, r = 0.185, wheel = new AtWheel({ middle, lean, r }), d = new Driver(); d.relieve(ME); d.place(wheel.post, middle.x);
    const over = V(0, Math.sin(-lean), Math.cos(lean));
    for (const turned of [-5, -2, -0.6, 0, 0.6, 2, 5]) {
      wheel.steer(turned); d.update(0.02, 0, false); d.group.updateMatrixWorld(true);
      for (const i of [0, 1] as const) {
        const { mesh } = inner(d), p = i ? wheel.post.left.wrist : wheel.post.right.wrist, own = wrist(d, i), at = mesh.localToWorld(own.clone()), off = at.clone().sub(middle), up = off.dot(over);
        expect(own.distanceTo(p), `${turned}, hand ${i}: in reach`).toBeLessThan(0.02);
        expect(Math.sqrt(off.lengthSq() - up * up), `${turned}, hand ${i}: by the rim`).toBeLessThan(r + 0.06); expect(Math.abs(up)).toBeLessThan(0.1);
      }
    }
  });
});
