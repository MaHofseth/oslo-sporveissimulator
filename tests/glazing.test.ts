import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Tram } from '../src/sim/tram';
import type { Pose, RailView } from '../src/sim/types';
import { Vehicle } from '../src/vehicle';
import type { Shattered } from '../src/vehicle/glazing';
import { drawnAs } from '../src/vehicle/kinds';
import { strike } from '../src/world/struck';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const P = (s: number): Pose => ({ x: 0, y: 0, z: -s, dx: 0, dz: -1 }), flat: RailView = { pose: P, height: () => 0, grade: () => 0, curvature: () => 0, limit: () => 99, limitOver: () => 99, nextLimit: () => undefined, end: 1e9 };
/** Milliseconds. It stands still while a picture is made: a pane may take another one to go when the computer is held up just then. */
let clock = 1000;
const LIVERIES = ['standard', 'christmas', 'original79', 'sl79', 'sl95', 'mx3000'] as const;
const stand = (id: (typeof LIVERIES)[number], seated = false) => {
  const kind = drawnAs(id), v = new Vehicle({ pose: P }, kind), tram = new Tram(flat, 'clear', kind.drive), scene = new THREE.Scene(); tram.s = 100; scene.add(v.group); v.furnish(!seated);
  const go = (n = 1, cab = seated) => { for (let i = 0; i < n; i++, clock += 20) v.update(tram, 50, cab, 0.02); scene.updateMatrixWorld(true); }; go(2);
  /** Glass that a shot from there meets, nearest first. */
  const glass = (from: THREE.Vector3, dir: THREE.Vector3, far = 3) => strike(scene, from, dir.normalize(), far).filter((h) => h.stuff === 'glass' && !h.last);
  const shot = (from: THREE.Vector3, dir: THREE.Vector3, far = 3) => { const by = {}, met = glass(from, dir, far); for (const h of met) v.crack(h, by); go(); return met; };
  return { kind, v, scene, tram, go, glass, shot };
};
/** Places along the right side where a shot meets glass near the skin: how far back, and how high. */
const windows = ({ kind, glass }: ReturnType<typeof stand>) => { const all: [number, number][] = []; for (let b = 1.2; b < kind.plan.length - 1; b += 0.45) { const y = kind.plan.floor(1, b) + 1.35; if (glass(V(3, y, b - 100), V(-1, 0, 0), 2.2).length) all.push([b, y]); } return all; };

describe('the windows of a tram', () => {
  let fallen: Shattered[] = [];
  beforeAll(() => { vi.spyOn(performance, 'now').mockImplementation(() => clock); const g = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? (...a: number[]) => ({ data: new Uint8ClampedArray(4 * (a.at(-1) ?? 1) * (a.at(-2) ?? 1)) }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop: () => {} }) : () => {}), set: () => true }); vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => g }) }); Vehicle.onGlass = (s) => fallen.push(s); });
  afterAll(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); Vehicle.onGlass = () => {}; });

  it('crack at the first shot and fall out at the second, wherever that hits the pane, in all kinds and all along them', () => {
    for (const id of LIVERIES) {
      const t = stand(id), all = windows(t); expect(all.length, id).toBeGreaterThan(8);
      for (const [b, y] of all) {
        const from = V(3, y, b - 100), way = () => V(-1, 0, 0), where = `${id} ${b.toFixed(2)}`; t.v.mend(); t.go(); fallen = [];
        t.shot(from, way(), 2.2); expect([t.v.cracked, t.v.opened, fallen.length], where).toEqual([1, 0, 0]); expect(t.glass(from, way(), 2.2).length, where).toBeGreaterThan(0);
        const beside = from.clone().add(V(0, 0.1, 0.03)); t.shot(t.glass(beside, way(), 2.2).length ? beside : from, way(), 2.2); expect([t.v.cracked, t.v.opened, fallen.length], where).toEqual([0, 1, 1]); expect(fallen[0].out.x, where).toBeGreaterThan(0.95);
        expect(t.glass(from, way(), 2.2), where).toHaveLength(0); // open, all layers of it
      }
      t.v.mend(); t.go(); expect([t.v.cracked, t.v.opened]).toEqual([0, 0]); for (const [b, y] of all) expect(t.glass(V(3, y, b - 100), V(-1, 0, 0), 2.2).length, id).toBeGreaterThan(0);
    }
  });
  it('two shots in two panes break none, and other trams of the type stay whole', () => {
    for (const id of LIVERIES) {
      const t = stand(id), other = stand(id), all = windows(t), [a] = all, z = all.find(([b]) => b > a[0] + 8)!;
      for (const [b, y] of [a, z]) t.shot(V(3, y, b - 100), V(-1, 0, 0), 2.2); expect([t.v.cracked, t.v.opened], id).toEqual([2, 0]);
      t.shot(V(3, a[1], a[0] - 100), V(-1, 0, 0), 2.2); expect([t.v.cracked, t.v.opened], id).toEqual([1, 1]);
      other.go(3); expect(other.glass(V(3, a[1], a[0] - 100), V(-1, 0, 0), 2.2).length, id).toBeGreaterThan(0);
    }
  });
  it('at both ends, from outside and from the seat: the same pane, and the wiper goes with it', () => {
    for (const id of LIVERIES) for (const seated of [false, true]) {
      const t = stand(id, seated), { eye, length } = t.kind.plan, inside = V(eye[0], 2.2, eye[1] - 100), where = `${id} ${seated}`;
      const from = seated ? inside : V(eye[0], 2.3, -103), dir = () => V(0, 0, seated ? -1 : 1);
      expect(t.shot(from, dir(), 4).length, where).toBeGreaterThan(0); expect(t.v.drafty, where).toBe(false); t.shot(from, dir(), 4); expect(t.v.drafty, where).toBe(true); expect(fallen.at(-1)!.out.z, where).toBeLessThan(0);
      if (!seated) { const n = t.v.opened, back = V(0.3, 2.3, length - 97); t.shot(back, V(0, 0, -1), 4); t.shot(back, V(0, 0, -1), 4); expect(t.v.opened, where).toBeGreaterThan(n); }
      // Broken from outside it is open from the seat, too, and the other way round.
      t.go(3, !seated); const seen = seated ? t.glass(V(eye[0], 2.3, -103), V(0, 0, 1), 3.2) : t.glass(inside, V(0, 0, -1), 4); expect(seen, where).toHaveLength(0);
      t.v.mend(); t.go(3, seated); expect(t.v.drafty).toBe(false); expect(t.glass(from, dir(), 4).length, where).toBeGreaterThan(0);
    }
  });
  it('in a door go with the leaf', () => {
    for (const id of LIVERIES) {
      const t = stand(id), first = [...windows(t)].find(([b, y]) => { const [h] = t.glass(V(3, y, b - 100), V(-1, 0, 0), 2.2); return (h.on as THREE.InstancedMesh).isInstancedMesh; }); expect(first, id).toBeDefined();
      const [b, y] = first!, from = V(3, y, b - 100); t.shot(from, V(-1, 0, 0), 2.2); t.shot(from, V(-1, 0, 0), 2.2); expect(t.v.opened, id).toBe(1);
      t.tram.doors = 1 as never; t.go(80); t.tram.doors = 0 as never; t.go(120); expect(t.glass(from, V(-1, 0, 0), 2.2), id).toHaveLength(0);
    }
  });
  it('all near a blast fall out at once, each only one time', () => {
    for (const id of LIVERIES) { const t = stand(id), at = V(1.3, 2, -90); const n = t.v.shatter(at, 3); expect(n, id).toBeGreaterThan(1); expect(t.v.opened).toBe(n); t.go(); expect(t.v.shatter(at, 3)).toBe(0); expect(t.v.shatter(V(40, 0, 0), 3)).toBe(0); }
  });
});
