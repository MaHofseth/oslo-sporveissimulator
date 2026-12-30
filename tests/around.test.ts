import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { expect, it } from 'vitest';
import { atOnce } from '../src/breath';
import { Around, CLOSE, type City } from '../src/car/around';
import type { NetworkData } from '../src/map';

const net = JSON.parse(readFileSync('public/map/network.json', 'utf8')) as NetworkData;
const house = (x: number): THREE.Mesh => { const m = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10)); m.position.set(x, 5, 0); return m; };
const city = (...solids: THREE.Mesh[]): City => ({ height: () => 0, streets: () => [], solids, group: new THREE.Group() });
/** Every wall, cell by cell, by its numbers alone. */
const all = (a: Around): number[] => [...(a.ground.walls as unknown as { cells: Map<number, object[]> }).cells].flatMap(([k, l]) => [k, l.length, ...l.flatMap((w) => Object.values(w).filter((v) => typeof v === 'number') as number[])]);

it('is the same made in pieces, or some of them and then the rest at once, as in one go', () => {
  const whole = new Around(net, city(), [], [], []), pieces = Around.soon(net, city(), [], [], []); let n = 0;
  while (n < 300) { expect(pieces.next().done).toBe(false); n++; }
  const later = atOnce(pieces), a = all(whole), b = all(later); expect(a.length).toBeGreaterThan(1000); expect(b.length).toBe(a.length); expect(a.findIndex((v, i) => v !== b[i])).toBe(-1);
  const at = net.edges.filter((e) => e.bridge || e.tunnel).map((e) => [e.p[0], e.p[1], e.y[0]] as const), heights = (o: Around) => at.map((p) => o.ground.height(...p)); expect(heights(later)).toEqual(heights(whole));
});

it('takes the nearest walls for those who fall, and the others as soon as somebody needs them', () => {
  const near = house(30), far = house(150), a = new Around(net, city(near, far), [], [], []), { walls } = a.ground;
  a.gather({ x: 0, z: 0 }, 1 / 60, CLOSE); expect([walls.has(near), walls.has(far)]).toEqual([true, false]);
  a.gather({ x: 0, z: 0 }, 1 / 60); expect([walls.has(near), walls.has(far)]).toEqual([true, true]);
});
