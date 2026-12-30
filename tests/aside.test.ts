/** Leaves between the outside camera and the tram (src/shade/aside.ts). */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { expect, it } from 'vitest';
import { aside, clearView, noView, stepsAside } from '../src/shade/aside';

it('knows where the tram is, as the camera has it, and is off for all other cameras', () => {
  const c = new THREE.PerspectiveCamera(); c.position.set(10, 5, 0); c.lookAt(0, 5, 0); clearView(c, new THREE.Vector3(0, 5, 3), new THREE.Vector3(0, 5, -3));
  expect(aside.uAside.value).toBe(1); expect(aside.uAsideA.value.z).toBeCloseTo(-10); expect(aside.uAsideB.value.z).toBeCloseTo(-10); expect(Math.abs(aside.uAsideA.value.x)).toBeCloseTo(3); expect(aside.uAsideA.value.x).toBeCloseTo(-aside.uAsideB.value.x);
  noView(); expect(aside.uAside.value).toBe(0); const main = readFileSync('src/main.ts', 'utf8'); expect(main).toMatch(/round\.begin\(\); noView\(\);/); // whichever camera comes then
});
it('finds its places in the shader of the leaves', () => {
  const s = { uniforms: {} as Record<string, THREE.IUniform>, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; stepsAside(s); expect(s.uniforms.uAside).toBe(aside.uAside);
  expect(s.fragmentShader.match(/uniform float uAside;/g)).toHaveLength(1); expect(s.fragmentShader).toContain('discard;'); expect(s.fragmentShader).toContain('vViewPosition');
});
