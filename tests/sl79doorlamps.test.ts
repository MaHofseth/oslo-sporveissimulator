import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Tram } from '../src/sim/tram';
import type { Pose, RailView } from '../src/sim/types';
import { moving } from '../src/shade/lamps';
import { Vehicle } from '../src/vehicle';
import { drawnAs, KINDS } from '../src/vehicle/kinds';
import { EACH, lampAt, PLACES } from '../src/vehicle/sl79/doorlamps';
import { POLES, type Openers } from '../src/vehicle/sl79/openers';
import { pushesOf, type Push } from '../src/vehicle/pushes';
import { switchFor } from '../src/sim/doors';
import { SL79 } from '../src/sim/drives';
import { DOORS, LENGTH, SECTIONS } from '../src/vehicle/sl79/plan';

const P = (s: number): Pose => ({ x: 0, y: 0, z: -s, dx: 0, dz: -1 });
const flat: RailView = { pose: P, height: () => 0, grade: () => 0, curvature: () => 0, limit: () => 99, limitOver: () => 99, nextLimit: () => undefined, end: 1e9 };

describe('the four lamps at the rear right of the SL79', () => {
  beforeAll(() => {
    const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => pen), set: () => true });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) });
  });
  afterAll(() => { vi.unstubAllGlobals(); moving.dark = 0; moving.clear(); });
  const start = (livery: 'sl79' | 'original79' | 'christmas79' = 'sl79') => {
    const kind = drawnAs(livery), v = new Vehicle({ pose: P }, kind), tram = new Tram(flat, 'clear', kind.drive), { lit } = (v as unknown as { doorLamps: { lit: THREE.Mesh } }).doorLamps; tram.s = 100;
    const go = (dt: number) => { tram.moveDoors(dt); v.update(tram, 50, false, dt); v.group.updateMatrixWorld(true); };
    return { v, tram, lit, go, at: () => new THREE.Vector3().setFromMatrixPosition(lit.matrixWorld) };
  };

  it('take turns from the top down, over and over', () => {
    expect(Array.from({ length: 9 }, (_, i) => lampAt((i + 0.5) * EACH))).toEqual([0, 1, 2, 3, 0, 1, 2, 3, 0]);
    const y = PLACES.map((m) => new THREE.Vector3().setFromMatrixPosition(m).y); expect(y).toHaveLength(4); for (let i = 1; i < 4; i++) expect(y[i - 1] - y[i]).toBeCloseTo(0.12, 2);
  });
  it('are lit one at a time while the doors are in use, until they are shut, and dark otherwise, in every coat', () => {
    for (const livery of ['sl79', 'original79', 'christmas79'] as const) {
      const { tram, lit, go, at } = start(livery); go(0.1); expect(lit.visible).toBe(false);
      tram.doorsOpen = true; const seen: number[] = []; for (let i = 0; i < 8; i++) { go(i ? EACH : 0); expect(lit.visible).toBe(true); seen.push(+at().y.toFixed(3)); }
      expect(seen.slice(4)).toEqual(seen.slice(0, 4)); expect([...seen.slice(0, 4)].sort((a, b) => b - a)).toEqual(seen.slice(0, 4)); expect(new Set(seen).size).toBe(4);
      tram.doorsOpen = false; go(1); expect(lit.visible).toBe(true); go(3); expect(tram.doors).toBe(0); expect(lit.visible).toBe(false);
      tram.doorsOpen = true; go(0); expect(+at().y.toFixed(3)).toBe(seen[0]); // from the top again
    }
  });
  it('sit on the round corner at the back, on the side with the doors, behind the last of them', () => {
    const { tram, go, at } = start(); tram.doorsOpen = true; go(0); const p = at(), back = p.z + 100; // the nose is at z -100
    expect(p.x).toBeGreaterThan(0.8); expect(p.x).toBeLessThan(1.25); expect(back).toBeGreaterThan(DOORS[3].d + DOORS[3].leaf); expect(back).toBeLessThan(LENGTH + 0.05); expect(back).toBeGreaterThan(LENGTH - 0.4);
  });
  it('glow in the dark, and only then', () => {
    const { tram, go } = start(), glows = (dark: number, open: boolean) => { moving.dark = dark; moving.clear(); tram.doorsOpen = open; go(open ? 0.1 : 9); return moving.glows.count; };
    glows(1, false); const none = glows(1, false); expect(glows(1, true)).toBe(none + 1); expect(glows(0, true)).toBe(0);
  });
  it('are joined by those in the buttons at the doors, lit while the doors are released: outside always, and inside where one sees the saloon', () => {
    for (const livery of ['sl79', 'original79', 'christmas79'] as const) {
      const { v, tram, go } = start(livery), { openers } = (v as unknown as { doorLamps: { openers: Openers } }).doorLamps, lit = () => [openers.outer, openers.inner].map((l) => l.map((o) => o.visible));
      const both = (outer: boolean, inner: boolean) => [[outer, outer], [inner, inner]], sw = tram.doorSwitch = switchFor(SL79)!;
      go(0.1); expect(lit()).toEqual(both(false, false)); tram.doorsOpen = true; go(0.1); expect(lit()).toEqual(both(true, false)); // released, though no door is open
      v.furnish(true); go(0.1); expect(lit()).toEqual(both(true, true)); sw.alone = sw.front = true; go(0.1); expect(lit()).toEqual(both(false, false)); // only door 1, by the driver
      sw.alone = false; go(0.1); expect(lit()).toEqual(both(true, true)); tram.doorsOpen = false; go(0.1); expect(lit()).toEqual(both(false, false));
      // On each button that the list for passengers has, outside, and inside on every pole but the one behind the front door.
      const at = (l: readonly THREE.Mesh[], p: Push) => l.some((o) => { const q = o.geometry.getAttribute('position'); let n = 0; for (let i = 0; i < q.count; i++) { const a = new THREE.Vector3().fromBufferAttribute(q, i); a.z += SECTIONS[l.indexOf(o)].centre; if (Math.hypot(a.x - p.x, a.y - p.y, a.z - p.d) < 0.09) n++; } return n > 20; });
      const list = pushesOf(drawnAs(livery)); for (const p of list.filter((q) => q.outside)) expect(at(openers.outer, p), `${livery} ${p.d}`).toBe(true);
      const white = list.filter((q) => !q.outside && Math.abs(q.y - 2.12) < 0.01); expect(white.filter((p) => !at(openers.inner, p)).map((p) => p.d)).toEqual([1.82]); expect(white.length).toBe(POLES.length + 1);
    }
  });
  it('are not on the other trams', () => { for (const k of ['sl18', 'sl95', 'mx3000'] as const) expect(KINDS[k].doorLamps).toBeUndefined(); });
});
