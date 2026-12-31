import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { panes, rooms } from '../src/shade/rooms';

const compiled = (m: THREE.MeshStandardMaterial) => {
  const s = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
  m.onBeforeCompile(s as never, undefined as never);
  return s;
};
describe('Lit windows', () => {
  it('finds its places in the shaders of three.js, and needs the night to light anything', () => {
    const { vertexShader, fragmentShader } = compiled(rooms(new THREE.MeshStandardMaterial()));
    expect(vertexShader).toContain('vRoom = (modelMatrix');
    expect(fragmentShader).toMatch(/#ifdef airNight\s+if \(airNight > \.01\)[\s\S]*totalEmissiveRadiance \+=/);
    expect(fragmentShader.indexOf('diffuseColor *= ')).toBeLessThan(fragmentShader.indexOf('roomLight(vRoom)'));
  });
  it('has one lamp for all of a pane, and another for the next room', () => {
    const quad = (x: number, y: number): number[] => [x, y, 0, x + 2, y, 0, x + 2, y + 2, 0, x, y + 2, 0], pos = [...quad(0, 0), ...quad(30, 0), ...quad(60, 9)], idx = [0, 4, 8].flatMap((i) => [i, i + 1, i + 2, i, i + 2, i + 3]);
    const lit = panes(pos, idx); for (const i of [0, 4, 8]) { expect(new Set(lit.slice(i, i + 4)).size).toBe(1); expect(lit[i]).toBeGreaterThan(0); } expect(new Set(lit).size).toBe(3);
  });
  it('keeps what the material did before, and shares no program with another kind of glass', () => {
    const plain = rooms(new THREE.MeshStandardMaterial()), own = new THREE.MeshStandardMaterial();
    own.onBeforeCompile = (s) => { s.fragmentShader = `// mine\n${s.fragmentShader}`; };
    expect(compiled(rooms(own, { pane: 'pane' })).fragmentShader.startsWith('// mine')).toBe(true);
    expect(own.customProgramCacheKey()).not.toBe(plain.customProgramCacheKey());
    expect(rooms(new THREE.MeshStandardMaterial()).customProgramCacheKey()).toBe(plain.customProgramCacheKey());
  });
});
