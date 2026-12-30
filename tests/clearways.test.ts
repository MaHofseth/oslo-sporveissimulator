/** Nothing is drawn over a road that does not belong there: the measure is in clearways.ts, which follows every road over its whole width. */
import { describe, expect, it } from 'vitest';
import { places, town, TUBE } from './clearways';

/**
 * Where a tube still comes up through a street, by the station closest to it: the place, how many metres round it, how many of the places looked at
 * at most, and why. Nothing may be added here to make a test pass. A place that is mended is taken out.
 */
const MOUTH = 'the road runs over the very mouth, and the land there falls to the track beside it', LOW = 'the map has the lane across the mouth hardly higher than the rails, too low for any tube under it';
const LEFT: readonly { name: string; x: number; z: number; r: number; most: number; why: string }[] = [
  { name: 'Lindeberg', x: 8783, z: -1758, r: 25, most: 18, why: LOW }, { name: 'Kalbakken', x: 7831, z: -4184, r: 25, most: 16, why: LOW }, { name: 'Grorud', x: 8604, z: -4782, r: 20, most: 9, why: LOW },
  { name: 'Skullerud, towards Mortensrud', x: 6252, z: 6089, r: 20, most: 15, why: LOW }, { name: 'Tveita, towards Hellerud', x: 6540, z: 302, r: 20, most: 13, why: LOW },
  { name: 'Rødtvet', x: 7122, z: -3474, r: 20, most: 9, why: MOUTH }, { name: 'Rødtvet, the north side', x: 7110, z: -3412, r: 10, most: 1, why: MOUTH }, { name: 'Helsfyr', x: 4202, z: 685, r: 15, most: 5, why: MOUTH }, { name: 'Tveita', x: 6289, z: 620, r: 15, most: 8, why: MOUTH },
  { name: 'Økern, towards Løren', x: 4499, z: -1109, r: 12, most: 4, why: MOUTH }, { name: 'Skullerud', x: 6260, z: 5851, r: 12, most: 4, why: MOUTH }, { name: 'Frøen', x: -1164, z: -1645, r: 12, most: 2, why: MOUTH }, { name: 'Bekkestua', x: -7814, z: 209, r: 12, most: 2, why: MOUTH },
];

describe('the roads', () => {
  it('stay whole where a tube passes under them, with no lid and no earth in them', async () => {
    const { net, survey } = await town(), keys = new Set<string>();
    for (const e of net.edges) if (e.tunnel) for (let i = 0; i < e.p.length; i += 2) keys.add(`${Math.floor(e.p[i] / net.chunkSize)}_${Math.floor(e.p[i + 1] / net.chunkSize)}`);
    const { looked, faults } = survey(net.chunks.filter((k) => keys.has(k)), (way) => way === 'road' || way === 'lane' || way === 'quiet'), wrong = faults.filter((f) => f.what === TUBE);
    expect(looked.road).toBeGreaterThan(50_000);
    const at = (l: (typeof LEFT)[number]) => (f: { x: number; z: number }): boolean => Math.hypot(f.x - l.x, f.z - l.z) < l.r;
    expect(places(wrong.filter((f) => !LEFT.some((l) => at(l)(f)))).map((p) => `${Math.round(p.x)}, ${Math.round(p.z)}: ${p.what}`)).toEqual([]);
    expect(LEFT.filter((l) => { const n = wrong.filter(at(l)).length; return n > l.most || !n; }).map((l) => `${l.name}: ${wrong.filter(at(l)).length} instead of ${l.most}`)).toEqual([]);
  }, 600_000);
});
