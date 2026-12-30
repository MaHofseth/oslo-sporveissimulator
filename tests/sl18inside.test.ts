import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Aboard } from '../src/car/aboard';
import { CAB_END, CEILING, DOORS, FLOOR, HALF, SECTIONS, SL18, TOTAL } from '../src/vehicle/plan';
import { Saloon } from '../src/vehicle/saloon';
import { sl18 } from '../src/vehicle/sl18';

interface Spot { x: number; up: number; back: number; fine: boolean }
/** Points all over the shapes inside the tram, its door leaves left out: x, height over the floor, metres back from the nose. */
function points(): Spot[] {
  const out: Spot[] = [], v = [0, 1, 2].map(() => new THREE.Vector3()), m = sl18(), spun = new THREE.Matrix4().makeRotationY(Math.PI);
  const add = (g: THREE.BufferGeometry, on: THREE.Matrix4, i: number, fine: boolean) => {
    const a = g.attributes.position;
    for (let t = 0; t < a.count; t += 3) {
      v.forEach((p, k) => p.fromBufferAttribute(a, t + k).applyMatrix4(on));
      const n = Math.max(1, Math.ceil(Math.max(v[0].distanceTo(v[1]), v[1].distanceTo(v[2]), v[2].distanceTo(v[0])) / 0.08));
      for (let p = 0; p <= n; p++) for (let q = 0; q <= n - p; q++) { const r = n - p - q, at = (k: 'x' | 'y' | 'z') => (v[0][k] * p + v[1][k] * q + v[2][k] * r) / n; out.push({ x: at('x'), up: at('y') - FLOOR, back: at('z') + SECTIONS[i].centre, fine }); }
    }
  };
  [m.front, m.hung, m.middle, m.hung, m.rear].forEach((p, i) => add(p.lit, i > 2 ? spun : new THREE.Matrix4(), i, false));
  const cars = SECTIONS.map(() => new THREE.Group()); new Saloon(cars);
  cars.forEach((c, i) => c.children.forEach((o) => { o.updateMatrix(); add((o as THREE.Mesh).geometry, o.matrix, i, true); }));
  return out.filter((p) => p.back > CAB_END + 0.02 && p.back < TOTAL - CAB_END - 0.02);
}

describe('the inside of the SL18', () => {
  beforeAll(() => {
    const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => pen), set: () => true });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) });
  });
  afterAll(() => vi.unstubAllGlobals());

  it('has nothing where one walks and nothing in the doorways, and every seat has its cushion', () => {
    const all = points(), aboard = new Aboard(SL18), wrong = new Set<string>(), seen = new Set<string>();
    // As for the MX3000: of the 20 cm everybody keeps to what they walk round, 11 have nothing in them. The loops hang down to 1.65 m, but they give way.
    const free = (x: number, back: number) => aboard.free(x, back) || Array.from({ length: 8 }, (_, k) => (k * Math.PI) / 4).some((a) => aboard.free(x + 0.11 * Math.cos(a), back + 0.11 * Math.sin(a)));
    for (const p of all) {
      const key = `${p.x.toFixed(2)} ${p.back.toFixed(2)}`;
      if (p.up > 0.03 && p.up < 1.64 && !seen.has(key)) { seen.add(key); if (free(p.x, p.back)) wrong.add(`in the way: ${key} at ${p.up.toFixed(2)}`); }
      if (p.up > 0.02 && p.up < 1.84 && Math.abs(p.x) > 0.6) for (const d of DOORS) if (Math.abs(p.back - d.d) < d.leaf - 0.01) wrong.add(`in a doorway: ${key} at ${p.up.toFixed(2)}`);
      if (p.fine && (Math.abs(p.x) > HALF - 0.01 || p.up < -0.001 || p.up > CEILING - FLOOR + 0.03)) wrong.add(`outside: ${key} at ${p.up.toFixed(2)}`);
    }
    expect([...wrong].slice(0, 12), `${wrong.size}`).toEqual([]);
    for (const s of SL18.seats) {
      const back = SECTIONS[s.section].centre + s.z, high = Math.max(...all.filter((p) => Math.abs(p.x - s.x) < 0.1 && Math.abs(p.back - back) < 0.1 && p.up > 0.3 && p.up < 1.3).map((p) => p.up));
      expect(high, `${s.x} ${back}`).toBeGreaterThan(0.46); expect(high, `${s.x} ${back}`).toBeLessThan(0.52);
    }
  });
});
