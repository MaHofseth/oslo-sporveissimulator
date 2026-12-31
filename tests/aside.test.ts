/** What stands between the outside camera and what it follows gives way in the picture (src/shade/aside.ts). */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, expect, it } from 'vitest';
import { ASIDE, clearView, FIRST, leftOut, noView, OWN, tellAside, type Seen } from '../src/shade/aside';
import { FIELDS, patch, PATCHES } from '../src/shade/chunks';

const at = (x: number, y: number, z: number) => ({ x, y, z }), tram = (dist = 38): Seen => ({ line: [at(0, 1.8, -17), at(0, 1.8, 0), at(0, 1.8, 17)], round: 2.1, ground: 0, below: 0, dist, much: 1 });
/** Where the camera stands for a view of it from `yaw` round. */
const eyeAt = (yaw: number, pitch: number, dist = 38) => at(Math.sin(yaw) * Math.cos(pitch) * dist, 1.8 + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
const on = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, k: number) => at(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k);
afterEach(noView);

it('has the tram in sight in 200 streets, whatever houses stand between, from any side and distance', () => {
  let seed = 5, hits = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 200; n++) {
    const dist = [12, 24, 38, 80, 160][n % 5], eye = eyeAt(rnd() * 6.28, 0.16 + rnd() * 0.5, dist), seen = tram(dist), houses: number[][] = [];
    for (const side of [-1, 1]) for (let q = -180; q < 180; ) { const long = 10 + rnd() * 30, a = 5.5 + rnd() * 9, b = a + 8 + rnd() * 25; houses.push([side < 0 ? -b : a, side < 0 ? -a : b, q, q + long, 6 + rnd() * 30]); q += long + (rnd() < 0.4 ? rnd() * 20 : 0); }
    for (let i = 0; i < 25; i++) { // from the eye to a place on the tram: wherever that goes in or out of a house, the wall or the roof is not there
      const to = at((rnd() - 0.5) * 2, 0.8 + rnd() * 2.6, (rnd() - 0.5) * 32);
      for (const [x0, x1, z0, z1, high] of houses) for (let k = 0; k < 1; k += 0.004) { const p = on(eye, to, k), q = on(eye, to, k + 0.004), inside = (o: typeof p) => o.x > x0 && o.x < x1 && o.z > z0 && o.z < z1 && o.y < high; if (inside(p) !== inside(q)) { hits++; expect(leftOut(p, eye, seen), `${n}, ${dist} m, ${k}`).toBeGreaterThan(0.99); } }
    }
  }
  expect(hits).toBeGreaterThan(2000);
});
it('leaves the tram itself, what is behind it, what is well beside it, and the street', () => {
  for (const yaw of [0.3, 1.57, 2.6]) for (const pitch of [0.16, 0.3, 0.8]) {
    const eye = eyeAt(yaw, pitch), seen = tram(); for (let z = -17; z <= 17; z += 1) for (const x of [-1.33, 1.33]) for (const y of [0.3, 2, 3.6]) expect(leftOut(at(x, y, z), eye, seen), `${yaw}, ${x}, ${y}, ${z}`).toBe(0);
    for (let k = 0; k < 1; k += 0.05) expect(leftOut({ ...on(eye, at(0, 0, 0), k), y: 0.1 }, eye, seen, true)).toBe(0); // the street
    const past = on(eye, at(0, 1.8, 0), 1.5); expect(leftOut({ ...past, y: 6 }, eye, seen)).toBe(0); // a house on the other side
  }
  expect(leftOut(at(20, 8, -40), eyeAt(1.57, 0.2), tram())).toBe(0); // the same row of houses, further on
});
it('has a soft edge: nowhere is it there and gone within a hand, nor from one picture to the next', () => {
  const eye = eyeAt(1.57, 0.3), seen = tram(); let was: number | undefined, soft = 0; for (let z = 0; z < 60; z += 0.1) { const g = leftOut(at(14, 7, z), eye, seen); if (was !== undefined) expect(Math.abs(g - was)).toBeLessThan(0.06); if (g > 0.05 && g < 0.95) soft++; was = g; } expect(soft).toBeGreaterThan(20);
});
it('tells the shaders where the tram is, seen from the eye, and nothing at all to mirrors and other cameras', () => {
  const air = new Float32Array(FIELDS * 4), c = new THREE.PerspectiveCamera(), other = new THREE.PerspectiveCamera(), eye = at(100, 20, 5); expect(FIELDS).toBe(FIRST + OWN);
  clearView(c, tram()); tellAside(air, c, eye); expect(Array.from(air.slice(FIRST * 4, FIRST * 4 + 4))).toEqual([-100, expect.closeTo(-18.2, 4), -22, 1]);
  tellAside(air, other, eye); expect(air[FIRST * 4 + 3]).toBe(0); tellAside(air, c, eye); noView(); tellAside(air, c, eye); expect(air[FIRST * 4 + 3]).toBe(0);
  expect(readFileSync('src/main.ts', 'utf8')).toMatch(/round\.begin\(\); noView\(\);/); // whichever camera comes then
});
it('is in every shader with fog once, but not in those of the ground, and makes no shader more', () => {
  const chunks = { ...THREE.ShaderChunk } as Record<string, string>; if (!chunks.fog_pars_fragment.includes('airAside')) expect(patch(chunks)).toEqual([]);
  expect(chunks.fog_pars_fragment).toContain('#if !defined(AIR_PUDDLES) && !defined(AIR_GROUND)'); expect(chunks.clipping_planes_fragment.match(/airAside\(\)/g)).toHaveLength(1); expect(PATCHES.filter((p) => p.chunk === 'clipping_planes_fragment')).toHaveLength(1);
  expect(ASIDE.match(/discard;/g)).toHaveLength(1); for (const f of ['src/world/materials.ts', 'src/world/tracks.ts']) expect(readFileSync(f, 'utf8')).not.toContain('AIR_ASIDE');
});
