import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { drawnAs, KINDS } from '../src/vehicle/kinds';
import { SIGN } from '../src/vehicle/signs';

const ALL = [...Object.entries(KINDS), ['the first SL79', drawnAs('original79')], ['six cars', drawnAs('mx3000', 6)]] as const;

describe('the line display at the front', () => {
  it.each(ALL)('stands upright and faces straight ahead, with nothing of the body before it: %s', (_, kind) => {
    const { parts } = kind.model(), ends = parts.filter((p) => p.signs && triangles(p.signs).length);
    expect(ends.length).toBeGreaterThan(0);
    for (const p of ends) {
      const corners = triangles(p.signs!), box = new THREE.Box3().setFromPoints(corners);
      expect(box.max.z - box.min.z, 'leans or bends').toBeLessThan(1e-4);
      expect(box.max.y - box.min.y).toBeGreaterThan(0.2); expect(box.max.x + box.min.x).toBeCloseTo(0, 4);
      const [a0, b0, c0] = corners, out = Math.sign(b0.clone().sub(a0).cross(c0.clone().sub(a0)).z), z = box.min.z; // the side it is seen from: ahead, or back at a rear end that is not a front turned round
      p.paint.computeBoundingBox(); const body = p.paint.boundingBox!;
      expect(out, 'faces out of the tram').toBe(Math.sign(z - (body.min.z + body.max.z) / 2));
      const paint = new THREE.Mesh(p.paint, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(); paint.updateMatrixWorld();
      for (const a of [0.02, 0.25, 0.5, 0.75, 0.98]) for (const b of [0.05, 0.5, 0.95]) {
        const x = THREE.MathUtils.lerp(box.min.x, box.max.x, a), y = THREE.MathUtils.lerp(box.min.y, box.max.y, b);
        ray.set(new THREE.Vector3(x, y, z + out * 3), new THREE.Vector3(0, 0, -out));
        const hit = ray.intersectObject(paint)[0];
        expect(hit, 'its case').toBeDefined(); expect((z - hit.point.z) * out, `${x.toFixed(2)}, ${y.toFixed(2)}`).toBeGreaterThan(0);
      }
    }
  });
});

/** The corners of the triangles with the picture of the front's display on them. */
function triangles(g: THREE.BufferGeometry): THREE.Vector3[] {
  const { position, uv } = g.attributes, [, low] = SIGN.front, out: THREE.Vector3[] = [];
  for (let i = 0; i < uv.count; i += 3) if ([0, 1, 2].every((k) => uv.getY(i + k) > low - 1e-4)) for (const k of [0, 1, 2]) out.push(new THREE.Vector3().fromBufferAttribute(position, i + k));
  return out;
}
