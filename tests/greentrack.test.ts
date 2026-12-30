import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ChunkData, NetworkData } from '../src/map';
import { paving, split } from '../src/world/ground';
import { Index2d } from '../src/world/index2d';
import { plainOf } from '../src/world/plain';
import { Tracks } from '../src/world/tracks';

const map = new URL('../public/map/', import.meta.url), net = JSON.parse(readFileSync(new URL('network.json', map), 'utf8')) as NetworkData, size = net.chunkSize, tracks = new Tracks(net), known = new Set(net.chunks);
const plans = new Map<string, Index2d>();
/** The streets round a place, as the worker has them. */
const local = (x: number, z: number): Index2d => {
  const i = Math.floor(x / size), j = Math.floor(z / size), key = `${i}_${j}`; let l = plans.get(key);
  if (!l) { const data = known.has(key) ? (JSON.parse(readFileSync(new URL(`chunks/${key}.json`, map), 'utf8')) as ChunkData) : undefined; plans.set(key, l = new Index2d(data, data && plainOf(data, i * size, j * size))); }
  return l;
};
const trams = net.edges.flatMap((e, edge) => (e.metro || e.tunnel || e.bridge || e.depot ? [] : [{ edge, parts: split({ edge, from: 0, to: e.p.length / 2 - 1 }, tracks, (x, z) => local(x, z).street(x, z)) }]));
/** What the rails nearest to a place lie in. */
const under = (x: number, z: number): string => {
  let best = Infinity, kind = '';
  for (const t of trams) for (const b of t.parts) for (let i = 0; i < b.p.length; i += 2) { const d = Math.hypot(b.p[i] - x, b.p[i + 1] - z); if (d < best) { best = d; kind = b.kind; } }
  return best < 4 ? kind : 'nothing';
};

describe('tram tracks beside the lanes of a street', () => {
  it('lie in grass on either side of Sandaker senter, and in asphalt at the stop and the crossings', () => {
    for (const [x, z] of [[2392, -2495], [2368, -2453], [2347, -2415], [2320, -2368], [2240, -2203], [2222, -2166], [2202, -2124]]) expect(under(x, z), `${x},${z}`).toBe('grass');
    for (const [x, z] of [[2404, -2517], [2300, -2328], [2259, -2243], [2187, -2094]]) expect(under(x, z), `${x},${z}`).toBe('street');
  });
  it('lie in grass in Niels Henrik Abels vei and Trondheimsveien', () => {
    for (const [x, z] of [[-150, -2595], [-265, -2707], [-350, -2773], [2975, -1936], [3025, -1986]]) expect(under(x, z), `${x},${z}`).toBe('grass');
    expect(under(-318, -2744)).toBe('street');
  });
  it('follows the three grass strips beyond Forskningsparken and leaves the crossings clear', () => {
    for (const [x, z] of [[-430, -2855], [-490, -2882], [-575, -2892], [-604, -2935], [-594, -2984]]) expect(under(x, z), `${x},${z}`).toBe('grass');
    for (const [x, z] of [[-395, -2819], [-601, -2957]]) expect(under(x, z)).toBe('street');
  });
  it('lies in asphalt from Carl Berners plass up to the grass in Trondheimsveien', () => {
    for (const [x, z] of [[2898, -1832], [2918, -1866], [2942, -1898], [2955, -1913]]) expect(under(x, z), `${x},${z}`).toBe('street');
  });
  it('keeps grass on the outside of bends and on either side of Bjørvika', () => {
    for (const [x, z] of [[-428, -2856], [-457, -2876], [-565, -2887], [1590, 1148], [1650, 1177], [1960, 1326]]) expect(under(x, z), `${x},${z}`).toBe('grass');
    expect(under(1615, 1160)).toBe('street');
  });
  /**
   * A track whose rails no lane covers counts as lying in the street all the same if there is a lane right beside it. That is right where the rails
   * lie in asphalt between two lanes, and wrong where they lie in a lawn there: such a place belongs in street/lawns.ts. These are
   * paved: Grefsenveien by the map, which says so of its lanes, and the stop by aerial photos, which show concrete.
   */
  it('are taken for a part of the street only where that is known', () => {
    const asphalt = [{ name: 'Grefsenveien at Disen', box: [3080, -4940, 3150, -4710] }, { name: 'the stop at Sandaker senter', box: [2240, -2350, 2316, -2212] }], amiss: string[] = [];
    for (const { edge, parts } of trams) for (const { kind, p } of parts) {
      if (kind !== 'street') continue; let n = 0;
      for (let i = 0; i <= p.length; i += 2) {
        const x = p[i], z = p[i + 1], l = i < p.length ? local(x, z) : undefined;
        if (l && l.street(x, z) && !l.road(x, z, 0.8) && !l.square(x, z) && !paving(x, z) && !asphalt.some(({ box: b }) => x > b[0] && z > b[1] && x < b[2] && z < b[3])) { n++; continue; }
        if (n > 15) amiss.push(`edge ${edge}: ${n * 2} m up to ${p[i - 2].toFixed()},${p[i - 1].toFixed()}`); n = 0;
      }
    }
    expect(amiss).toEqual([]);
  });
});
