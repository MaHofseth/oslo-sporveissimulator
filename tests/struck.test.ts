import * as THREE from 'three';
import { expect, it } from 'vitest';
import { nearby, onWay } from '../src/world/damage/cut';
import { strike } from '../src/world/struck';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), dice = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** Many small triangles all over the place, as neighbours in the list are in town. */
const heap = (n: number, roll: () => number, run = 60) => { const at: number[] = [], c = V(0, 0, 0); for (let i = 0; i < n; i++) { if (i % run === 0) c.set(roll() * 80 - 40, roll() * 20, roll() * 80 - 40); for (let k = 0; k < 9; k += 3) at.push(c.x + roll() * 3, c.y + roll() * 3, c.z + roll() * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide })); };

it('finds the same as one that looks at every triangle, also once corners have moved', () => {
  const roll = dice(7), m = heap(6000, roll), p = m.geometry.attributes.position as THREE.BufferAttribute, scene = new THREE.Scene(); scene.add(m); m.rotation.set(0.3, 1, 0.2); m.scale.setScalar(1.7); scene.updateMatrixWorld(true); let hits = 0;
  for (let n = 0; n < 300; n++) {
    if (n === 150) { for (let i = 0; i < 9000; i++) p.setXYZ(i, p.getX(i) + 30, p.getY(i), p.getZ(i)); p.needsUpdate = true; m.geometry.computeBoundingSphere(); }
    const from = V(roll() * 160 - 80, roll() * 40, roll() * 160 - 80), dir = V(roll() * 60 - 30, roll() * 20, roll() * 60 - 30).sub(from).normalize(), ray = new THREE.Ray(from, dir); let far = 200;
    for (let i = 0; i < p.count; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => V(0, 0, 0).fromBufferAttribute(p, i + k).applyMatrix4(m.matrixWorld)), at = ray.intersectTriangle(a, b, c, false, V(0, 0, 0)); if (at) far = Math.min(far, at.distanceTo(from)); }
    const got = strike(scene, from, dir, 200); expect(got.length, `${n}`).toBe(far < 200 ? 1 : 0); if (got.length) { hits++; expect(got[0].far).toBeCloseTo(far, 3); }
  }
  expect(hits).toBeGreaterThan(60);
});
it('passes over nearly all of a large shape', () => {
  const m = heap(30_000, dice(3), 480), n = 90_000; let looked = 0; for (let i = 0; i < 40; i++) for (const [a, b] of onWay(m.geometry, new THREE.Ray(V(-60, 2 + i / 4, i - 20), V(1, 0, 0)), 0, n - 2)) looked += b - a;
  expect(looked / 40).toBeLessThan(n * 0.15); expect(nearby(m.geometry, new THREE.Box3(V(500, 0, 0), V(501, 1, 1)))).toHaveLength(0);
});
