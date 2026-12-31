/**
 * Along every track of the metro and the trams, in the open and in tunnels: nothing that a special place (src/world/areas.ts) or the metro's structures draw stands in the room of a
 * train, from the ends of the sleepers up to its roof. The ground, the tracks and the plain houses are clearways.test.ts's and metrostructures.test.ts's.
 */
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Area } from '../src/world/areas';
import { town } from './clearways';
import { drawn, inway, slices, stops, type Hit } from './inway';

/** A canvas that takes whatever is drawn on it. */
const pen: unknown = new Proxy(() => pen, { get: (_, k) => (k === Symbol.toPrimitive ? () => 1 : k === 'then' ? undefined : k === 'measureText' ? () => ({ width: 10 }) : k === 'createImageData' || k === 'getImageData' ? (...a: number[]) => ({ data: new Uint8ClampedArray((a.at(-1) ?? 1) * (a.at(-2) ?? 1) * 4) }) : pen), set: () => true, apply: () => pen });

/** The places that draw the tracks through them themselves: their rails, sleepers and third rail lie a little higher than the map's here and there. */
const TRACKS = /^(Majorstuen|Storo|Sinsen|Forskningsparken)\b/, RAILS = 0.5;
/** What is known to reach a little into a train, where tracks at different heights run into each other: how far in from its side, and how high over the rails. None may grow, and none come to them. */
const KNOWN: { at: [x: number, z: number]; by: number; high: number; why: string }[] = [
  { at: [-997, -1594.7], by: 0.6, high: 0.7, why: 'towards Frøen two tracks less than a metre apart lie half a metre apart in height on the map, and the floor of the higher ends there' },
  { at: [-979.7, -1607.5], by: 0.4, high: 0.85, why: 'the low wall between two of the tracks there, 2.6 m apart and up to 0.7 m in height' },
  { at: [-938.5, -1550], by: 1.45, high: 0.8, why: 'the rails and beds that Majorstuen draws where its tracks run together, over those of the map' }, { at: [-950, -1552], by: 1.45, high: 0.8, why: 'the same' },
  { at: [-934.6, -1532.9], by: 0.8, high: 0.8, why: 'the same' }, { at: [-875, -1477], by: 0.8, high: 0.55, why: 'the same' },
];

describe.skipIf(!existsSync('public/map/network.json'))('the way of the trains', () => {
  let looked = 0, hits: Hit[] = []; const put = new Set<string>();
  beforeAll(async () => {
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1, style: {} }), fonts: { load: async () => [], ready: Promise.resolve() } }); vi.stubGlobal('addEventListener', () => {});
    vi.stubGlobal('Path2D', class { constructor() { return pen as object; } }); vi.stubGlobal('Image', class { constructor() { return pen as object; } });
    vi.stubGlobal('fetch', async (url: string) => ({ ok: true, json: async () => JSON.parse(readFileSync(`public/${String(url).replace(/^\//, '')}`, 'utf8')) }));
    const { net } = await town(), l = slices(net), only = (a: Area): boolean => a.constructor.name !== 'Vista'; // the hills far off, which are never seen from within them
    const parts = async function* () {
      for await (const q of drawn(net, stops(l), only)) { put.add(q.area.group.name || q.area.constructor.name); yield q; }
      // And something put on a track, which must be found.
      const s = l.find((q) => q.metro && !q.tunnel)!, group = new THREE.Group(), mesh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3)); mesh.name = 'a box on the track'; mesh.position.set(s.x, s.y + 1, s.z); group.add(mesh); yield { area: { group } as unknown as Area, mesh };
    };
    ({ looked, hits } = await inway(l, parts()));
  }, 600_000);
  afterAll(() => { vi.unstubAllGlobals(); });

  it('is looked at with everything put up', () => { expect(looked).toBeGreaterThan(500_000); expect(put.size).toBeGreaterThan(40); for (const name of ['MetroStructures', 'Storo', 'StationsEast', 'Roa', 'Majorstuen']) expect(put).toContain(name); expect(hits.some((h) => h.what.includes('a box on the track'))).toBe(true); });
  it('has nothing standing in it', () => {
    const bad = hits.filter((h) => !h.what.includes('a box on the track') && h.by > 0.02 && !(TRACKS.test(h.what) && h.high < RAILS) && !KNOWN.some((k) => Math.hypot(k.at[0] - h.x, k.at[1] - h.z) < 14 && h.by <= k.by && h.high <= k.high));
    expect(bad.map((h) => `${h.what} at ${h.x.toFixed(1)}, ${h.z.toFixed(1)}, ${h.way} track ${h.edge}: ${h.by.toFixed(2)} m into the train, ${h.low.toFixed(2)} to ${h.high.toFixed(2)} m over the rails`)).toEqual([]);
  });
});
