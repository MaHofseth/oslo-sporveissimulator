/** Nothing is drawn over a road that does not belong there: the measure is in clearways.ts, which follows every road over its whole width. */
import { describe, expect, it } from 'vitest';
import { hanging, KERB, places, strays, town, TUBE } from './clearways';

/**
 * Where a tube still comes up through a street, by the station closest to it: the place, how many metres round it, how many of the places looked at
 * at most, and why. Nothing may be added here to make a test pass. A place that is mended is taken out.
 */
const MOUTH = 'the road runs over the very mouth, and the land there falls to the track beside it', LOW = 'the map has the lane across the mouth hardly higher than the rails, too low for any tube under it';
const LEFT: readonly { name: string; x: number; z: number; r: number; most: number; why: string }[] = [
  { name: 'Lindeberg', x: 8783, z: -1758, r: 25, most: 18, why: LOW }, { name: 'Kalbakken', x: 7831, z: -4184, r: 25, most: 16, why: LOW }, { name: 'Grorud', x: 8604, z: -4782, r: 20, most: 9, why: LOW },
  { name: 'Skullerud, towards Mortensrud', x: 6252, z: 6089, r: 20, most: 15, why: LOW }, { name: 'Tveita, towards Hellerud', x: 6540, z: 302, r: 20, most: 13, why: LOW },
  { name: 'Rødtvet', x: 7122, z: -3474, r: 20, most: 1, why: MOUTH }, { name: 'Helsfyr', x: 4202, z: 685, r: 15, most: 2, why: MOUTH }, { name: 'Tveita', x: 6289, z: 620, r: 15, most: 1, why: MOUTH },
];

/** Where the ground of a road is drawn more than 0.6 m off, and why. Nothing may be added here to make a test pass either. */
const OFF: readonly { x: number; z: number; r: number; why: string }[] = [{ x: 5186, z: 1427, r: 5, why: 'the road ends where a tunnel begins under the street above, and no mouth is drawn there yet' }];

const the = town(); // loaded once for all of these

describe('the roads', () => {
  it('stay whole where a tube passes under them, with no lid and no earth in them', async () => {
    const { net, survey } = await the, keys = new Set<string>();
    for (const e of net.edges) if (e.tunnel) for (let i = 0; i < e.p.length; i += 2) keys.add(`${Math.floor(e.p[i] / net.chunkSize)}_${Math.floor(e.p[i + 1] / net.chunkSize)}`);
    const { looked, faults } = survey(net.chunks.filter((k) => keys.has(k)), (way) => way === 'road' || way === 'lane' || way === 'quiet'), wrong = faults.filter((f) => f.what === TUBE || (f.what === KERB && f.kind !== 'gone'));
    expect(looked.road).toBeGreaterThan(50_000);
    const at = (l: (typeof LEFT)[number]) => (f: { x: number; z: number }): boolean => Math.hypot(f.x - l.x, f.z - l.z) < l.r;
    expect(places(wrong.filter((f) => !LEFT.some((l) => at(l)(f)))).map((p) => `${Math.round(p.x)}, ${Math.round(p.z)}: ${p.what}`)).toEqual([]);
    expect(LEFT.filter((l) => net.chunks.includes(`${Math.floor(l.x / net.chunkSize)}_${Math.floor(l.z / net.chunkSize)}`)).filter((l) => { const n = wrong.filter(at(l)).length; return n > l.most || !n; }).map((l) => `${l.name}: ${wrong.filter(at(l)).length} instead of ${l.most}`)).toEqual([]);
  }, 600_000);

  it('are drawn as high as wheels drive on them, over the whole map', async () => {
    const { looked, off } = strays(await the, 3);
    expect(looked).toBeGreaterThan(400_000);
    expect(off.filter((q) => Math.abs(q.by) > 0.6 && !OFF.some((l) => Math.hypot(q.x - l.x, q.z - l.z) < l.r)).map((q) => `${Math.round(q.x)}, ${Math.round(q.z)}: ${q.by.toFixed(2)} m off`)).toEqual([]);
    expect(off.length / looked).toBeLessThan(1 / 8000); // those more than 0.2 m off
  }, 600_000);
});

describe('the tunnels', () => {
  it('have no ground hanging down into them', async () => {
    const { looked, at } = hanging(await the);
    expect(looked).toBeGreaterThan(100_000);
    expect(at.map((q) => `${Math.round(q.x)}, ${Math.round(q.z)}: ${q.up.toFixed(1)} m over the rails`)).toEqual([]);
  }, 600_000);
});
