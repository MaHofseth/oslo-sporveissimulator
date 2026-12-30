/** The checks every hand-made building of a district goes through (tests/districts-*.test.ts). */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { ChunkData, NetworkData } from '../src/map';
import type { Church } from '../src/world/areas/churches/kit';
import type { Site } from '../src/world/areas/churches/plan';
import { District, type Models } from '../src/world/areas/district';
import { owned } from '../src/world/areas/own';
import { LAYERS, merged } from '../src/world/areas/stortorvet/kit';
import { inside } from '../src/world/index2d';
import { plainOf } from '../src/world/plain';

/** `tall`: over the ground, with the points and vanes that the laser missed. `laser`: a spot (u, v) and how high over the ground the laser saw the building there. `houses`: how many of the map's houses it replaces, if not one; none if the map leaves it out, as it does with open bell towers and sheds. */
export interface Known { site: Site; tall: number; laser: [u: number, v: number, h: number][]; houses?: number; /** Metres the model may lie inside or outside the outline, if not 0.5. */ slack?: number }

/** A canvas that takes whatever is drawn on it. */
const pen: unknown = new Proxy(() => pen, { get: () => pen, set: () => true, apply: () => pen });

export function checkPlaces(name: string, sites: readonly Site[], models: Models, own: readonly (readonly [number, number])[], all: readonly Known[]): void {
  it(`${name}: has a model and measures for each place, and no more`, () => {
    expect(all.map((a) => a.site.id)).toEqual(sites.map((s) => s.id)); expect(Object.keys(models).sort()).toEqual(sites.map((s) => s.id).sort());
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) });
    const d = new District(name, sites, () => Promise.resolve({ MODELS: models })); d.finish(models); expect(d.group.children.map((c) => c.children.length > 0)).toEqual(sites.map(() => true)); vi.unstubAllGlobals();
  });
  if (!all.length) return;
  describe.each(all)('$site.id', ({ site, tall, laser, houses = 1, slack = 0.5 }) => {
    const m: Church = models[site.id](site), geometries = LAYERS.map((skin) => [skin, merged([{ model: m, x: 0, z: 0, turn: 0 }], skin)] as const), b = new THREE.Box3();
    for (const [, g] of geometries) if (g) { g.computeBoundingBox(); b.union(g.boundingBox!); }
    it('is as high as it should be, and goes down into the ground', () => { expect(Math.abs(b.max.y - site.ground - tall)).toBeLessThan(0.6); expect(b.min.y).toBeLessThan(site.ground - 2); });
    it('has its roofs where the laser saw them', () => {
      expect(laser.length).toBeGreaterThan(2);
      const meshes = geometries.flatMap(([skin, g]) => (g && skin !== 'decal' && skin !== 'glass' ? [new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))] : []));
      for (const [u, v, h] of laser) { const hit = new THREE.Raycaster(new THREE.Vector3(u, site.ground + 200, -v), new THREE.Vector3(0, -1, 0)).intersectObjects(meshes)[0]; expect(hit, `${u}, ${v}`).toBeDefined(); expect(Math.abs(hit.point.y - site.ground - h), `${u}, ${v}: ${(hit.point.y - site.ground).toFixed(1)}`).toBeLessThan(1.6); }
    });
    it('has sound corners, and not too many', () => {
      let n = 0; for (const [skin, g] of geometries) { if (!g) continue; n += g.index!.count / 3; for (const key of ['position', 'normal', 'uv']) expect([...g.attributes[key].array].every(Number.isFinite), `${skin} ${key}`).toBe(true); }
      expect(n).toBeGreaterThan(200); expect(n).toBeLessThan(22_000);
    });
    it('stops whoever walks into it', () => { expect(m.collider().attributes.position.count).toBeGreaterThan(10); expect(Math.hypot(site.ux, site.uz)).toBeCloseTo(1, 3); });
    it.skipIf(!existsSync('public/map/network.json'))('takes the place of the map\'s houses, and covers them', () => {
      const size = (JSON.parse(readFileSync('public/map/network.json', 'utf8')) as NetworkData).chunkSize, ci = Math.floor(site.x / size), cj = Math.floor(site.z / size);
      const near = readdirSync('public/map/chunks').flatMap((f) => { const [i, j] = f.replace('.json', '').split('_').map(Number); if (Math.abs(i - ci) > 1 || Math.abs(j - cj) > 1) return []; const c = JSON.parse(readFileSync(`public/map/chunks/${f}`, 'utf8')) as ChunkData; return [...c.buildings, ...plainOf(c, i * size, j * size).buildings]; });
      const frame = (x: number, z: number): [number, number] => { const dx = x - site.x, dz = z - site.z; return [dx * site.ux + dz * site.uz, dx * site.uz - dz * site.ux]; };
      const mine = own.filter(([x, z]) => { const [u, v] = frame(x, z); return u > b.min.x - 1 && u < b.max.x + 1 && -v > b.min.z - 1 && -v < b.max.z + 1; });
      const gone = near.filter((h) => mine.some(([x, z]) => inside(x, z, h.p))); expect(gone).toHaveLength(houses); expect(gone.some((h) => inside(...site.in, h.p))).toBe(houses > 0); expect(gone.every((h) => owned(h.p))).toBe(true);
      // Every corner of the outlines is within the model's walls, or very near.
      for (const h of gone) for (let i = 0; i < h.p.length; i += 2) { const [u, v] = frame(h.p[i], h.p[i + 1]); expect(u).toBeGreaterThan(b.min.x - slack); expect(u).toBeLessThan(b.max.x + slack); expect(-v).toBeGreaterThan(b.min.z - slack); expect(-v).toBeLessThan(b.max.z + slack); }
    });
  });
}
