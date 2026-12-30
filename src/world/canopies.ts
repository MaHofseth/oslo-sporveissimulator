/** Roofs with nothing under them but posts, in the town away from the lines: over petrol pumps, bicycles and ways in. How thick they are, their colours and where the posts stand are guesses. */
import * as THREE from 'three';
import { Mesher, rgb, type Part } from './mesh';

const THICK = 0.3, INSET = 0.45, APART = 7.5, POST = 0.09, COLOURS = ['#d9dad6', '#b9bcba', '#7d8285', '#5d6266', '#a39c90'];
export interface Under { height(x: number, z: number): number; street(x: number, z: number): boolean; house(x: number, z: number): boolean }

/** Where the posts of an outline stand: a little inside its corners and evenly between them, but not in a street or a house. */
export function posts(p: readonly number[], at: Under): [number, number][] {
  const n = p.length / 2, out: [number, number][] = []; let turn = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; turn += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], dx = p[j * 2] - ax, dz = p[j * 2 + 1] - az, l = Math.hypot(dx, dz); if (l < 1.5) continue;
    const s = turn > 0 ? 1 : -1, nx = (-dz / l) * s * INSET, nz = (dx / l) * s * INSET, k = Math.max(1, Math.ceil((l - 2 * INSET) / APART));
    for (let q = 0; q <= k; q++) { const t = (INSET + ((l - 2 * INSET) * q) / k) / l, x = ax + dx * t + nx, z = az + dz * t + nz; if (!at.street(x, z) && !at.house(x, z) && !out.some(([a, b]) => Math.hypot(a - x, b - z) < 1.2)) out.push([x, z]); }
  }
  return out;
}

export function canopies(list: readonly { h: number; p: number[] }[], x0: number, z0: number, at: Under): Part | undefined {
  const m = new Mesher(x0, z0), steel = rgb('#8b9094'), dark = rgb('#6f7375');
  for (const { h, p } of list) {
    const ring: THREE.Vector2[] = []; for (let i = 0; i < p.length; i += 2) ring.push(new THREE.Vector2(p[i], p[i + 1]));
    if (ring.length < 3) continue; if (THREE.ShapeUtils.area(ring) < 0) ring.reverse(); // from here on clockwise as seen from above, as z runs south
    const c = ring.reduce((a, q) => a.add(q), new THREE.Vector2()).divideScalar(ring.length), y = Math.max(at.height(c.x, c.y), ...ring.map((q) => at.height(q.x, q.y) - 0.6)) + h, css = rgb(COLOURS[Math.abs(Math.round(c.x * 7 + c.y * 13)) % COLOURS.length]);
    const top = m.count; for (const q of ring) m.vertex(q.x, y, q.y, 0, 1, 0, css);
    const below = m.count; for (const q of ring) m.vertex(q.x, y - THICK, q.y, 0, -1, 0, dark);
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(ring, [])) { m.idx.push(top + a, top + d, top + b); m.idx.push(below + a, below + b, below + d); }
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; m.quad([b.x, y - THICK, b.y], [a.x, y - THICK, a.y], [a.x, y, a.y], [b.x, y, b.y], css); });
    for (const [x, z] of posts(ring.flatMap((q) => [q.x, q.y]), at)) { const g = at.height(x, z) - 0.3; if (y - g > 1) m.post(x, g, z, POST, y - THICK - g, steel); }
  }
  return m.part();
}
