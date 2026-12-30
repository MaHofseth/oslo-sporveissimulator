import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { panes } from '../src/vehicle/panes';
import { KINDS } from '../src/vehicle/kinds';

/** Two flat panes side by side, facing +x, of two and four triangles. */
const pair = () => {
  const at: number[] = [], quad = (z: number, y: number) => at.push(1, y, z, 1, y, z - 1, 1, y + 1, z - 1, 1, y, z, 1, y + 1, z - 1, 1, y + 1, z);
  quad(0, 1); quad(-2, 1); quad(-2, 2);
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 ? 0 : 1)), 3));
};
const normals = (g: THREE.BufferGeometry) => Array.from({ length: g.attributes.normal.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(g.attributes.normal, i));

describe('the panes of a vehicle', () => {
  it('lie each a little differently, but flat, and nothing moves', () => {
    const g = pair(), was = [...g.attributes.position.array], n = normals(panes(g));
    expect([...g.attributes.position.array]).toEqual(was);
    const [a, b] = [n.slice(0, 6), n.slice(6)];
    for (const pane of [a, b]) for (const v of pane) { expect(v.distanceTo(pane[0])).toBeLessThan(1e-6); expect(v.length()).toBeCloseTo(1, 5); expect(v.angleTo(new THREE.Vector3(1, 0, 0))).toBeLessThan(0.018); }
    expect(a[0].angleTo(b[0])).toBeGreaterThan(0.001);
    expect(normals(panes(pair())).map((v) => v.toArray())).toEqual(n.map((v) => v.toArray())); // the same every time
  });
  it.each(['sl18', 'sl95', 'sl79', 'mx3000'] as const)('are set like that on the %s', (id) => {
    const leans = new Set<string>();
    for (const { glass } of KINDS[id].model().parts) for (const v of normals(glass)) { expect(v.length()).toBeCloseTo(1, 4); if (Math.abs(v.x) > 0.99) leans.add(`${v.x > 0} ${v.z.toFixed(4)}`); }
    expect(leans.size).toBeGreaterThan(8);
  });
});
