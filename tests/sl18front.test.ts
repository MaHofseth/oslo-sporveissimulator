import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { skin } from '../src/vehicle/cab/shape';
import { K, SECTIONS } from '../src/vehicle/plan';
import { KINDS } from '../src/vehicle/kinds';
import { nose } from '../src/vehicle/lights';
import { GLOW, Moving, SL18_AT } from '../src/shade/lamps';

describe('the front of the SL18', () => {
  it('shines in the dark from its lamps, and not from the air before them', () => {
    const m = new Moving(), at = new THREE.Vector3(), v = new THREE.Vector3(); m.dark = 1; m.front(0, 0, 0, 0, -1, false); m.rear(0, 0, 0, 0, -1);
    expect(m.glows.count).toBe(4);
    for (let i = 0; i < 4; i++) { v.fromArray(m.glows.data, i * GLOW); at.setFromMatrixPosition(nose(Math.sign(v.x) * 0.8, 0)); expect(v.distanceTo(at), `lamp ${i}`).toBeLessThan(0.01); }
    expect(SL18_AT[2]).toBeGreaterThan(0.2); // well behind the foremost point, as the nose is round
  });

  it('has no hole round the headlights, seen from in front', () => {
    const { parts } = KINDS.sl18.model(), ray = new THREE.Raycaster(), side = THREE.FrontSide;
    for (const [n, part] of [parts[0], parts.at(-1)!].entries()) {
      const mesh = new THREE.Mesh(part.paint, new THREE.MeshBasicMaterial({ side })); mesh.updateMatrixWorld();
      for (let s = -1.05; s <= 1.05; s += 0.05) for (let y = 0.7; y < 1.13; y += 0.04) {
        const at = skin(s || 1e-6, y); at.z = (at.z - SECTIONS[0].centre) * K;
        ray.set(new THREE.Vector3(at.x, at.y, at.z - 2), new THREE.Vector3(0, 0, 1));
        const hit = ray.intersectObject(mesh)[0];
        expect(hit, `end ${n}, ${s.toFixed(2)} m to the side, ${y.toFixed(2)} m up`).toBeDefined();
        expect(Math.abs(hit.point.z - at.z), `end ${n}, ${s.toFixed(2)} m to the side, ${y.toFixed(2)} m up`).toBeLessThan(0.12);
      }
    }
  });

  it('keeps the edges of the headlight\'s piece straight: under the body beside it, not out through it', () => {
    const { parts } = KINDS.sl18.model(), ray = new THREE.Raycaster(), mesh = new THREE.Mesh(parts[0].paint, new THREE.MeshBasicMaterial()); mesh.updateMatrixWorld();
    const color = parts[0].paint.getAttribute('color'), black: string[] = [];
    for (let s = 0.57; s < 0.99; s += 0.01) {
      const at = skin(s, 1.147); ray.set(new THREE.Vector3(at.x, at.y, (at.z - SECTIONS[0].centre) * K - 2), new THREE.Vector3(0, 0, 1));
      const hit = ray.intersectObject(mesh)[0]; if (color.getZ(hit.face!.a) > 0.2) black.push(s.toFixed(2)); // blue where the black band begins
    }
    expect(black).toEqual([]);
  });
});
