/** Nothing is drawn over a road that does not belong there: the measure is in clearways.ts, which follows every road over its whole width. */
import { describe, expect, it } from 'vitest';
import { hanging, KERB, ledges, lesser, places, strays, town, TUBE, splinters } from './clearways';

/**
 * Where a tube still comes up through a street, by the station closest to it: the place, how many metres round it, how many of the places looked at
 * at most, and why. Nothing may be added here to make a test pass. A place that is mended is taken out.
 */
const MOUTH = 'the road runs over the very mouth, and the land there falls to the track beside it', LOW = 'the map has the lane across the mouth hardly higher than the rails, too low for any tube under it';
const LEFT: readonly { name: string; x: number; z: number; r: number; most: number; why: string }[] = [
  { name: 'Lindeberg', x: 8783, z: -1758, r: 25, most: 18, why: LOW }, { name: 'Kalbakken', x: 7831, z: -4184, r: 25, most: 16, why: LOW }, { name: 'Grorud', x: 8604, z: -4782, r: 20, most: 9, why: LOW },
  { name: 'Skullerud, towards Mortensrud', x: 6252, z: 6089, r: 20, most: 15, why: LOW }, { name: 'Tveita, towards Hellerud', x: 6540, z: 302, r: 20, most: 13, why: LOW },
  { name: 'Rødtvet', x: 7122, z: -3474, r: 20, most: 1, why: MOUTH }, { name: 'Helsfyr', x: 4202, z: 685, r: 15, most: 2, why: MOUTH },
];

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
    expect(off.filter((q) => Math.abs(q.by) > 0.6).map((q) => `${Math.round(q.x)}, ${Math.round(q.z)}: ${q.by.toFixed(2)} m off`)).toEqual([]);
    expect(off.length / looked).toBeLessThan(1 / 8000); // those more than 0.2 m off
  }, 600_000);

  it('are drawn as high as wheels are on the smallest of them too', async () => {
    const { looked, off } = lesser(await the, 6);
    expect(looked).toBeGreaterThan(1_000_000);
    expect(off.length / looked).toBeLessThan(1 / 1500); // those more than 0.2 m off: by walls of earth that the land has across a lane
  }, 600_000);

  it('are lit as they lie, without splinters in the asphalt', async () => {
    const t = await the, { looked, off } = splinters(t, t.net.chunks.filter((_, i) => i % 3 === 0), 3);
    expect(looked).toBeGreaterThan(400_000);
    expect(off.length / looked).toBeLessThan(1 / 3000); // those at the foot of walls, and where one road ends upon another
  }, 600_000);

  it('have no steps along them, by another road or inside a bend', async () => {
    const t = await the, { looked, off } = ledges(t, t.net.chunks.filter((_, i) => i % 3 === 0), 4, 0.12);
    expect(looked).toBeGreaterThan(2_000_000);
    expect(off.length / looked).toBeLessThan(1 / 9000); // those by decks and platforms, and where two roads are more than 0.6 m apart in height
  }, 600_000);
});

describe('the tunnels', () => {
  it('have no ground hanging down into them', async () => {
    const { looked, at } = hanging(await the);
    expect(looked).toBeGreaterThan(100_000);
    expect(at.map((q) => `${Math.round(q.x)}, ${Math.round(q.z)}: ${q.up.toFixed(1)} m over the rails`)).toEqual([]);
  }, 600_000);
});
