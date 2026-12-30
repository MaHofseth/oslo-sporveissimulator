import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Livery } from '../src/livery';
import { Tram } from '../src/sim/tram';
import type { Pose, RailView } from '../src/sim/types';
import { Vehicle } from '../src/vehicle';
import { drawnAs } from '../src/vehicle/kinds';
import { opens } from '../src/vehicle/plan';

const P = (s: number): Pose => ({ x: 0, y: 0, z: -s, dx: 0, dz: -1 });
const flat: RailView = { pose: P, height: () => 0, grade: () => 0, curvature: () => 0, limit: () => 99, limitOver: () => 99, nextLimit: () => undefined, end: 1e9 };

const seen = (o: THREE.Object3D | null): boolean => !o || (o.visible && seen(o.parent));

describe('an open doorway', () => {
  beforeAll(() => {
    const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => pen), set: () => true });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) });
  });
  afterAll(() => vi.unstubAllGlobals());
  it.each(['standard', 'sl79', 'original79', 'sl95', 'mx3000'] as Livery[])('of the %s has nothing across it, neither from the cab nor from the saloon', (livery) => {
    const kind = drawnAs(livery), v = new Vehicle({ pose: P }, kind), tram = new Tram(flat, 'clear', kind.drive), { plan } = kind; tram.s = 100; tram.doorsOpen = true;
    if (tram.doorSwitch) tram.doorSwitch.mode = 'all';
    v.furnish(true);
    const panes = () => { let n = 0; v.group.traverse((o) => { if (o.userData.pane && seen(o)) n++; }); return n; }, shut = (v.update(tram, 50, false, 0), panes()); expect(shut).toBeGreaterThan(plan.sections.length);
    for (const side of [1, -1] as const) {
      if (!plan.doors.some((d) => opens(d, side))) continue;
      v.doorSide = side; for (let i = 0; i < 80; i++) { tram.moveDoors(0.1); v.update(tram, 50, true, 0.1); }
      const across: string[] = [];
      // Seen from the cab, and by somebody who walks about in the saloon.
      for (const cab of [true, false]) { v.update(tram, 50, cab, 0.1); v.furnish(true); v.group.updateMatrixWorld(true); const all: THREE.Object3D[] = []; v.group.traverse((o) => { if ((o as THREE.Mesh).isMesh && seen(o)) all.push(o); }); plan.doors.forEach((d, i) => {
        if (!opens(d, side) || (cab && d.section)) return; expect(v.open(i, side), `door ${i}`).toBe(1);
        // Straight out through the middle of the opening, from over the uppermost step to over the platform.
        for (const along of [-0.35, 0, 0.35]) for (let y = plan.floor(0.6 * side, d.d) + 0.05; y < plan.floor(0.6 * side, d.d) + 1.6; y += 0.08) {
          const ray = new THREE.Raycaster(new THREE.Vector3(side * (plan.half - 0.3), y, d.d + along * d.leaf - 100), new THREE.Vector3(side, 0, 0), 0, 0.5);
          for (const hit of ray.intersectObjects(all, false)) across.push(`door ${i}, ${y.toFixed(2)} m up, ${along}: ${hit.object.type} at x ${hit.point.x.toFixed(2)}`);
        }
      }); }
      expect(panes(), 'the panes of the doors mirror the saloon only while those are shut').toBe(shut - plan.doors.filter((d) => opens(d, side)).length);
      expect([...new Set(across)].slice(0, 6)).toEqual([]);
    }
  }, 30000);
});
