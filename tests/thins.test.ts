/** On a phone the shaders that let houses give way to the outside camera are made only once that is used, and worn only while it is on (src/shade/thins.ts). */
import * as THREE from 'three';
import { expect, it } from 'vitest';
import { hides, Thins } from '../src/shade/thins';

const house = (m: THREE.Material = new THREE.MeshStandardMaterial(), size = 12) => { const o = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), m); o.castShadow = true; return o; };
const thin = (m: THREE.Material) => 'AIR_THINS' in (m.defines ?? {});
const town = (...of: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...of); const asked: THREE.Material[] = [], done: (() => void)[] = []; const t = new Thins({} as THREE.WebGLRenderer, new THREE.Scene(), new THREE.Camera(), [g], ((_: unknown, o: THREE.Mesh) => { asked.push(o.material as THREE.Material); return new Promise<void>((r) => done.push(r)); }) as never); return { g, t, asked, done }; };
const soon = () => new Promise((r) => setTimeout(r, 0));

it('takes large things with their windows and signs, and neither the ground, the track, vehicles, people nor small things', () => {
  expect(hides(house())).toBe(true); for (const d of ['AIR_PUDDLES', 'AIR_GROUND', 'AIR_STAYS', 'AIR_COAT']) { const m = new THREE.MeshStandardMaterial(); m.defines = { ...m.defines, [d]: '' }; expect(hides(house(m)), d).toBe(false); }
  expect(hides(house(new THREE.MeshStandardMaterial(), 1))).toBe(false); expect(hides(house(new THREE.MeshStandardMaterial({ transparent: true })))).toBe(true); expect(hides(new THREE.InstancedMesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshStandardMaterial(), 3))).toBe(false);
});
it('makes nothing in the cab, a few at a time outside, and all are worn at once when the last is there, and only outside', async () => {
  const a = new THREE.MeshStandardMaterial(), b = new THREE.MeshStandardMaterial({ roughness: 0.5 }), more = Array.from({ length: 3 }, () => house()), { t, asked, done } = town(house(a), house(a), house(b), ...more), go = (on: boolean, n = 9) => { for (let i = 0; i < n; i++) t.step(on); }; go(false, 50); expect(asked).toHaveLength(0); expect(thin(a) || thin(b)).toBe(false);
  go(true); expect(asked).toHaveLength(3); expect(thin(asked[0])).toBe(true); for (let i = 0; i < 4; i++) { done[i](); await soon(); go(true); expect(thin(a) || thin(b)).toBe(false); } expect(asked).toHaveLength(5); done[4](); await soon(); go(true); expect(thin(a) && thin(b)).toBe(true); expect(t.made).toBe(5);
  const { version } = a; go(true); expect(a.version).toBe(version); go(false, 1); expect(thin(a) || thin(b)).toBe(false); expect(a.version).toBe(version + 1); go(true, 1); expect(thin(a) && thin(b)).toBe(true); go(true, 50); expect(asked).toHaveLength(5);
});
it('has the shader made under the very name its material will ask for', () => {
  const m = new THREE.MeshStandardMaterial(); m.onBeforeCompile = () => { /* its own */ }; m.defines = { ...m.defines, OWN: '' }; const { t, asked } = town(house(m)); t.step(true); expect(asked[0].customProgramCacheKey()).toBe(m.customProgramCacheKey()); expect(asked[0].onBeforeCompile).toBe(m.onBeforeCompile); expect(asked[0].defines).toEqual({ ...m.defines, AIR_THINS: '' });
});
it('makes one for each kind of thing that wears the material, as all of it changes with it', async () => {
  const m = new THREE.MeshStandardMaterial(), many = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, 5), { t, asked, done } = town(house(m, 1), many, house(m)); for (let i = 0; i < 5; i++) { t.step(true); done.at(-1)?.(); await soon(); } expect(asked).toHaveLength(2); t.step(true); expect(thin(m)).toBe(true);
});
it('finds what has come to town since', async () => { const { g, t, asked, done } = town(house()); t.step(true); done[0](); await soon(); const m = new THREE.MeshStandardMaterial(); g.add(house(m)); t.step(true); t.step(true); expect(asked).toHaveLength(2); });
