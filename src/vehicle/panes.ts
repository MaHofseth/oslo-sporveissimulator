import * as THREE from 'three';

/** How far a pane may lie out of line, radians: what it mirrors moves twice as much. */
const LEAN = 0.012;
const chance = (a: number, b: number): number => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };

/**
 * Sets each pane a little differently in its frame, as real ones are, so that what they mirror breaks from one to the next. Only the
 * normals are turned: nothing moves, and it costs nothing to draw. Triangles that share a corner are one pane.
 */
export function panes<G extends THREE.BufferGeometry>(g: G): G {
  const { position: at, normal } = g.attributes, near = new Map<string, number>(), up = Array.from({ length: at.count }, (_, i) => i), p = new THREE.Vector3(), n = new THREE.Vector3(), side = new THREE.Vector3();
  const top = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < at.count; i++) {
    const key = p.fromBufferAttribute(at, i).toArray().map((v) => Math.round(v * 1e3)).join(), same = near.get(key);
    if (same === undefined) near.set(key, i); else up[top(i)] = top(same);
    if (i % 3) up[top(i)] = top(i - 1);
  }
  const middles = new Map<number, THREE.Vector4>();
  for (let i = 0; i < at.count; i++) { const k = top(i), m = middles.get(k) ?? new THREE.Vector4(0, 0, 0, 0); middles.set(k, m.add(new THREE.Vector4(at.getX(i), at.getY(i), at.getZ(i), 1))); }
  for (let i = 0; i < at.count; i++) {
    const { x, y, z, w } = middles.get(top(i))!, a = chance(z / w + x / w, y / w), b = chance(y / w - x / w, z / w);
    n.fromBufferAttribute(normal, i); side.set(n.z, 0, -n.x); // level, along the pane
    normal.setXYZ(i, ...n.addScaledVector(side, a * LEAN).add(p.set(0, b * LEAN, 0)).normalize().toArray());
  }
  return g;
}
