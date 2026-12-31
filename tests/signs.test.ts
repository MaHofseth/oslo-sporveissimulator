import * as THREE from 'three';
import { expect, it } from 'vitest';
import { SIGN, signMaterial } from '../src/vehicle/signs';

it('leaves paint black without light and restores only the displays before fog', () => {
  const m = signMaterial(new THREE.Texture());
  expect(m.emissive.getHex()).toBe(0);
  expect(m.toneMapped).toBe(true);
  const shader = { fragmentShader: THREE.ShaderLib.standard.fragmentShader };
  m.onBeforeCompile(shader as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  const code = shader.fragmentShader;
  expect(code).toMatch(/<map_fragment>\s+vec3 displayColor = diffuseColor.rgb;/);
  const restore = /<tonemapping_fragment>\s+if \(vMapUv.y >= ([\d.]+)\) gl_FragColor.rgb = displayColor;\s+#include <colorspace_fragment>/.exec(code);
  expect(restore).toBeTruthy();
  const cut = Number(restore![1]);
  for (const area of [SIGN.fleet, SIGN.maker]) expect(area[3]).toBeLessThan(cut);
  for (const area of [SIGN.front, SIGN.side]) expect(area[1]).toBeGreaterThanOrEqual(cut);
});
