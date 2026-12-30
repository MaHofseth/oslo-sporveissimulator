import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Around, type City } from '../src/car/around';
import type { NetworkData } from '../src/map';

const net: NetworkData = { ...JSON.parse(readFileSync('public/map/network.json', 'utf8')) }, at = { x: 5000, z: 5000 }; // far from the city's own walls
/** Blocks of houses along a street, each in one mesh, the further off the later, and a row of trees. */
const town = (): City => {
  const group = new THREE.Group(), chunk = new THREE.Group(), solids: THREE.Mesh[] = [], stuff = new THREE.MeshBasicMaterial(); group.add(chunk);
  for (let i = 0; i < 9; i++) { const g = new THREE.BoxGeometry(12, 9, 12, 40, 40, 40), m = new THREE.Mesh(g, stuff); m.position.set(at.x + 15 + i * 26, 4, at.z); solids.push(m); chunk.add(m); }
  const trees = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 3, 1), stuff, 5); for (let i = 0; i < 5; i++) trees.setMatrixAt(i, new THREE.Matrix4().makeTranslation(at.x + i * 8, 0, at.z + 14)); trees.computeBoundingSphere(); chunk.add(trees); group.updateMatrixWorld(true);
  return { height: () => 0, streets: () => [], group, solids } as unknown as City;
};
const spots = Array.from({ length: 240 }, (_, i) => [at.x + (i % 60) * 4, at.z - 8 + Math.floor(i / 60) * 7.3] as const), what = (a: Around) => spots.map(([x, z]) => { const t = a.ground.walls.touch(x, z, 1.5, 0.2, 1.8); return t && [t.nx, t.nz, t.depth].map((v) => v.toFixed(4)).join(); });
/** How many walls there are in all cells together. */
const count = (a: Around): number => [...(a.ground.walls as unknown as { cells: Map<number, object[]> }).cells.values()].reduce((n, l) => n + l.length, 0);

describe('the walls round somebody', () => {
  it('are the same when they are taken in a little at a time, the nearest first', () => {
    const whole = new Around(net, town(), [], [], []), parts = new Around(net, town(), [], [], []); whole.gather(at, 'now'); const all = what(whole); expect(all.filter(Boolean).length).toBeGreaterThan(40);
    parts.gather(at, 1 / 60, undefined, 0); const first = what(parts); expect(first.filter(Boolean).length).toBeLessThan(all.filter(Boolean).length); let calls = 1, near = 0;
    for (; calls < 2000 && JSON.stringify(what(parts)) !== JSON.stringify(all); calls++) { parts.gather(at, 1 / 60, undefined, 0); if (!near && parts.ground.walls.touch(at.x + 9, at.z, 1, 0.2, 1.8)) { near = calls; expect(parts.ground.walls.touch(at.x + 15 + 8 * 26 - 6, at.z, 1, 0.2, 1.8)).toBeUndefined(); } }
    expect(calls).toBeGreaterThan(9); expect(calls).toBeLessThan(2000); expect(near).toBeGreaterThan(0);
  });
  it('are all there at once for whoever needs them now, also halfway through', () => {
    const whole = new Around(net, town(), [], [], []), parts = new Around(net, town(), [], [], []); whole.gather(at, 'now'); for (let i = 0; i < 4; i++) parts.gather(at, 1 / 60, undefined, 0);
    parts.gather(at, 1 / 60); expect(what(parts)).toEqual(what(whole));
  });
  it('are whole again when a shape is taken away while it is only half taken in', () => {
    const whole = new Around(net, town(), [], [], []), parts = new Around(net, town(), [], [], []), { walls } = parts.ground; whole.gather(at, 'now');
    const owners = () => [...walls.owners()].filter((o) => o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh)); let n = 0; while (!owners().length && n++ < 50) parts.gather(at, 1 / 60, undefined, 0);
    expect(owners()).toHaveLength(1); walls.remove(owners()[0]); parts.gather(at, 'now'); expect(count(parts)).toBe(count(whole));
  });
});
