import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Tram } from '../src/sim/tram';
import type { Pose, RailView } from '../src/sim/types';
import { Vehicle } from '../src/vehicle';
import { BENT, touching } from '../src/vehicle/dents';
import { drawnAs } from '../src/vehicle/kinds';
import { Marks, on } from '../src/world/marks';
import { strike } from '../src/world/struck';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const P = (s: number): Pose => ({ x: 0, y: 0, z: -s, dx: 0, dz: -1 }), flat: RailView = { pose: P, height: () => 0, grade: () => 0, curvature: () => 0, limit: () => 99, limitOver: () => 99, nextLimit: () => undefined, end: 1e9 };
const LIVERIES = ['standard', 'sl79', 'sl95', 'mx3000'] as const;
const stand = (id: (typeof LIVERIES)[number]) => {
  const kind = drawnAs(id), v = new Vehicle({ pose: P }, kind), tram = new Tram(flat, 'clear', kind.drive), scene = new THREE.Scene(); tram.s = 100; scene.add(v.group); v.furnish(false);
  const go = (n = 1, cab = false) => { for (let i = 0; i < n; i++) v.update(tram, 50, cab, 0.02); scene.updateMatrixWorld(true); }; go(); return { kind, v, scene, go };
};
/** All shapes it is drawn with. */
const shapes = (v: Vehicle) => { const all: THREE.BufferGeometry[] = []; v.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) all.push((o as THREE.Mesh).geometry); }); return all; };

describe('dents in a tram', () => {
  beforeAll(() => { const g = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? (...a: number[]) => ({ data: new Uint8ClampedArray(4 * (a.at(-1) ?? 1) * (a.at(-2) ?? 1)) }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop: () => {} }) : () => {}), set: () => true }); vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => g }) }); });
  afterAll(() => vi.unstubAllGlobals());

  it('press the side in where the blow is, and nowhere else', () => {
    for (const id of LIVERIES) {
      const { kind, v, scene, go } = stand(id), { half } = kind.plan, metal = (b: number, y: number) => { const [h] = strike(scene, V(12, y, -(100 - b)), V(-1, 0, 0), 14); return h?.stuff === 'metal' && !(h.on as THREE.InstancedMesh).isInstancedMesh ? h.far : undefined; };
      // A place with plain metal there and two metres on.
      let back = 0, y = 0; for (let b = 3; b < 12 && !back; b += 0.25) for (const up of [0.2, 0.35, 0.5]) { const h = kind.plan.floor(1, b) + up; if (!back && [b, b + 2].every((q) => (metal(q, h) ?? 99) < 12.3 - half)) { back = b; y = h; } }
      expect(back, id).toBeGreaterThan(0); const side = (b: number) => metal(b, y)!, was = [side(back), side(back + 2)];
      v.bend(back, half, y, -1, 0, 0.8, 0.2); go(60); expect(v.bent, id).toBe(1);
      const now = [side(back), side(back + 2)]; expect(now[0] - was[0], id).toBeGreaterThan(0.1); expect(now[0] - was[0], id).toBeLessThan(0.3); expect(now[1], id).toBeCloseTo(was[1], 5);
    }
  });
  it('come from a rocket too, which rocks it on its springs, and it stands straight again afterwards', () => {
    for (const id of LIVERIES) for (const side of [1, -1]) {
      const { kind, v, scene, go } = stand(id), lean = () => v.lie.length && scene.getObjectByProperty('isBone', true)!.rotation.z, b = kind.plan.length * 0.6; v.blasted(V(side * kind.plan.half, 1.4, -(100 - b)), V(-side, 0, 0));
      expect(v.bent, id).toBe(1); let most = 0, least = 0; for (let i = 0; i < 400; i++) { go(); const z = lean(); most = Math.max(most, z * side); least = Math.min(least, z * side); }
      expect(most, id).toBeGreaterThan(0.015); expect(most, id).toBeLessThan(0.07); expect(-least, id).toBeLessThan(most); expect(lean(), id).toBe(0);
      v.blasted(V(side * kind.plan.half, 1.4, -(100 - b)), V(-side, 0, 0)); v.mend(); go(); expect(v.bent, id).toBe(0); expect(lean(), id).toBe(0);
    }
  });
  it('are on this tram alone, and gone when it is as good as new', () => {
    for (const id of LIVERIES) {
      const { kind, v, go } = stand(id), other = stand(id).v, whole = shapes(v), theirs = shapes(other), sums = theirs.map((g) => (g.attributes.position.array as Float32Array).reduce((s, x) => s + Math.abs(x), 0));
      v.bend(0, 0, 1, 0, 1, 1, 0.3); v.bend(kind.plan.length, 0, 1, 0, -1, 1, 0.3); go(60); expect(shapes(v), id).not.toEqual(whole);
      expect(shapes(other).every((g, i) => g === theirs[i]), id).toBe(true); expect(theirs.map((g) => (g.attributes.position.array as Float32Array).reduce((s, x) => s + Math.abs(x), 0)), id).toEqual(sums);
      v.mend(); go(); expect(v.bent).toBe(0); expect(shapes(v).every((g, i) => g === whole[i]), id).toBe(true);
    }
  });
  it('are worked out in every section of a tram that somebody has walked about in, where some shapes are still empty', () => {
    for (const id of LIVERIES) {
      const { kind, v, go } = stand(id); v.furnish(true); go(); // the desk at the back of the SL79 has a blind that is not there until it is drawn
      kind.plan.sections.forEach((s) => v.bend(s.centre, kind.plan.half, 1.2, -1, 0, 0.8, 0.2)); expect(() => go(90), id).not.toThrow(); expect(v.bent, id).toBe(kind.plan.sections.length);
      const then = shapes(v); go(20); expect(shapes(v).every((g, i) => g === then[i]), id).toBe(true); // all are done
    }
  });
  it('come also while it is driven from the back, and are there in the front cab afterwards', () => {
    for (const id of LIVERIES) {
      const { kind, v, scene } = stand(id), tram = new Tram(flat, 'clear', kind.drive); tram.s = 100; const go = () => { for (let i = 0; i < 60; i++) v.update(tram, 50, true, 0.02); scene.updateMatrixWorld(true); };
      v.fitOut(); go(); tram.rear = true; go();
      expect(() => { v.bend(0, 0, 1, 0, 1, 1, 0.3); v.bend(kind.plan.length, 0, 1, 0, -1, 1, 0.3); v.furnish(true); go(); }, id).not.toThrow(); expect(v.bent, id).toBe(2);
      tram.rear = false; expect(go, id).not.toThrow();
    }
  });
  it('are never more than their number, nor deeper together than the most', () => {
    const { kind, v, scene, go } = stand('standard'), { half, sections } = kind.plan, back = sections[0].centre + 1, side = () => strike(scene, V(12, 1.2, -(100 - back)), V(-1, 0, 0), 20).find((h) => h.stuff === 'metal')!.far, was = side();
    for (let i = 0; i < 40; i++) v.bend(back, half, 1.2, -1, 0, 0.8, 0.2); go(90); expect(side() - was).toBeLessThan(BENT.blow * 1.4);
    for (let i = 0; i < 200; i++) v.bend(i % kind.plan.length, half, 1.2, -1, 0, 0.4, 0.1); expect(v.bent).toBeLessThanOrEqual(BENT.most);
  });
  it('one at a time is worked out for each picture, and nothing once all are there', () => {
    const { kind, v, go } = stand('standard'), kinds = () => new Set(shapes(v)); for (let i = 0; i < 6; i++) v.bend(2 + i, kind.plan.half, 1.2, -1, 0, 0.6, 0.1);
    go(60); const then = [...kinds()]; go(20); expect([...kinds()].every((g) => then.includes(g))).toBe(true);
  });
  it('leave the shell of the cab whole for whoever sits in it', () => {
    const { v, go } = stand('standard'), seat = () => { const all: THREE.BufferGeometry[] = []; v.cab.traverse((o) => { if ((o as THREE.Mesh).isMesh) all.push((o as THREE.Mesh).geometry); }); return all; };
    go(2, true); const was = seat(); go(2); v.bend(0, 0, 1, 0, 1, 1, 0.3); go(60); go(1, true); expect(seat().every((g, i) => g === was[i])).toBe(true);
  });
  it('take the doors along', () => {
    const { kind, v, scene, go } = stand('standard'); let back = 0; const leaf = (b: number) => { const [h] = strike(scene, V(12, 1.0, -(100 - b)), V(-1, 0, 0), 14); return h && (h.on as THREE.InstancedMesh).isInstancedMesh ? h.far : undefined; };
    for (let b = 3; b < 12 && !back; b += 0.1) if (leaf(b)) back = b + 0.3; const was = leaf(back)!; v.bend(back, kind.plan.half, 1.1, -1, 0, 0.9, 0.2); go(5); expect(leaf(back)! - was).toBeGreaterThan(0.05); v.mend(); go(); expect(leaf(back)).toBeCloseTo(was, 5);
  });
  it('from a shot are small, and the marks go in with the metal', () => {
    const { kind, v, scene, go } = stand('standard'), back = kind.plan.sections[0].centre + 1, marks = new Marks(), look = () => strike(scene, V(12, 1.2, -(100 - back)), V(-1, 0, 0), 20).find((h) => h.stuff === 'metal')!, hit = look(); marks.add(hit, on(hit, scene));
    const bent = v.shotAt(hit.on, hit.at, V(-1, 0, 0))!; expect(Vehicle.of(hit.on)).toBe(v); marks.press(bent.section, bent.dent); go(60);
    const now = look(); expect(now.far - hit.far).toBeGreaterThan(0.015); expect(now.far - hit.far).toBeLessThan(0.06);
    marks.update(V(0, 0, 0)); const m = new THREE.Matrix4(); marks.mesh.getMatrixAt(0, m); expect(V(0, 0, 0).setFromMatrixPosition(m).distanceTo(now.at)).toBeLessThan(0.012);
  });
});

describe('where a tram touches a wall', () => {
  /** A wall to the right of a tram that goes north, or ahead of it. */
  const right = (x: number) => (px: number, _z: number, r: number) => (px + r > x ? { nx: -1, nz: 0, depth: px + r - x } : undefined), ahead = (z: number) => (_x: number, pz: number, r: number) => (pz - r < z ? { nx: 0, nz: 1, depth: z - pz + r } : undefined), pose = (b: number) => P(-b);
  it('finds the nose, the side, and nothing where there is nothing', () => {
    expect(touching(pose, 34, 1.33, ahead(-0.2), true)).toMatchObject({ back: 0, aft: 1 }); const side = touching(pose, 34, 1.33, right(1.4), true)!; expect(side.x).toBeCloseTo(1.33); expect(side.right).toBeCloseTo(-1); expect(touching(pose, 34, 1.33, right(9), true)).toBeUndefined();
  });
});
