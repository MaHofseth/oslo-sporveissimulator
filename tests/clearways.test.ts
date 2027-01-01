/** Nothing is drawn over a road that does not belong there: the measure is in clearways.ts, which follows every road over its whole width.
 * The two longest measures have files of their own, so that they run beside this one: clearways.wheels.test.ts and clearways.small.test.ts. */
import { describe, expect, it } from 'vitest';
import { banked, borders, brims, cracks, hanging, heaps, KERB, ledge, ledges, places, sills, town, TUBE, splinters, teeth } from './clearways';

/**
 * Where a tube still comes up through a street, by the station closest to it: the place, how many metres round it, how many of the places looked at
 * at most, and why. Nothing may be added here to make a test pass. A place that is mended is taken out.
 */
const MOUTH = 'the road runs over the very mouth, and the land there falls to the track beside it', MEET = 'two lanes and a path meet over the tubes, and the bank beside them begins a hand over the edge of one', SIDE = 'the land falls to the track outside from under the edge of the lane, and the bank over the tube begins there';
const LEFT: readonly { name: string; x: number; z: number; r: number; most: number; why: string }[] = [
  { name: 'Lindeberg', x: 8783, z: -1758, r: 25, most: 1, why: MEET }, { name: 'Skullerud, towards Mortensrud', x: 6252, z: 6089, r: 20, most: 2, why: SIDE },
  { name: 'Rødtvet', x: 7122, z: -3474, r: 20, most: 1, why: MOUTH }, { name: 'Helsfyr', x: 4202, z: 685, r: 15, most: 2, why: MOUTH },
];

/** Where something stands within 1.2 m of the middle of a track, which is left so for now: what, where, and at how many places looked at. Nothing may be added here to make a test pass. */
const BESIDE: readonly { what: string; x: number; z: number; most: number }[] = [
  { what: 'the bridge Storo bru', x: 2817, z: -2972, most: 5 }, { what: 'the ground', x: 2808, z: -2952, most: 1 }, { what: 'the bridge Traktorveien at 4916, 2062', x: 4915, z: 2063, most: 5 },
  { what: 'the bridge The cycleway over the metro', x: 4749, z: 1046, most: 2 }, { what: 'the cutting The footway under Kolsåsbanen at Haslum', x: -9250, z: 394, most: 2 }, { what: 'the bridge Cycle path over Hoffselva at Hoff', x: -2806, z: -677, most: 1 },
];

/** Mouths with a floor that does not quite meet the ground, close by the wall and far from any wheel: 9 cm on a steep bank, and 2 cm. Nothing may be added here to make a test pass. */
const STEEP: readonly { x: number; z: number }[] = [{ x: 7112, z: -3405 }, { x: 8858, z: -1836 }];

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

  it('have no heaps of earth in them, where the ground beside is drawn too coarsely', async () => {
    const t = await the, { looked, off } = heaps(t, t.net.chunks.filter((_, i) => i % 10 === 7));
    expect(looked).toBeGreaterThan(2_500_000);
    expect(off.length / looked).toBeLessThan(1 / 4500); // those by decks and platforms, and where two roads overlap
    // Between the legs of a hairpin bend, one two metres over the other.
    const bend = heaps(t, ['4_7'], 0.4, [2380, 3842, 2400, 3860]);
    expect(bend.looked).toBeGreaterThan(1000);
    expect(bend.off).toEqual([]);
  }, 600_000);
});

describe('the land', () => {
  it('goes over without a step where a place has land of its own, into the map\'s and into the next place\'s', async () => {
    const { looked, off } = borders(await the);
    expect(looked).toBeGreaterThan(80_000);
    expect(off.length / looked).toBeLessThan(1 / 5000); // those by rails and walls right on the edge. It was 1 in 48 while two places that overlap each had their own land there
  }, 600_000);

  it('stands as clean walls between roads at different heights, without teeth', async () => {
    const t = await the, { looked, off } = teeth(t, t.net.chunks.filter((_, i) => i % 3 === 0));
    expect(looked).toBeGreaterThan(6000);
    expect(off.length / looked).toBeLessThan(1 / 50); // more than 0.3 m off: 274 of 22,500 on the whole map, by the mouths of tunnels and cuttings, and 1,114 before the ground was cut along such walls exactly
  }, 600_000);

  it('has no cracks along the lines of the map\'s squares', async () => {
    const t = await the, { looked, off } = cracks(t, t.net.chunks.filter((_, i) => i % 4 === 1));
    expect(looked).toBeGreaterThan(100_000_000 / 4);
    expect(off.length).toBeLessThan(30); // tenths of a metre more than 0.1 m high: 39 on the whole map, and 5,589 before the squares beside those that are cut had their points too
  }, 600_000);
});

describe('the tracks', () => {
  it('go on over one floor into every tunnel, from wall to wall', async () => {
    const { mouths, off } = sills(await the), known = (f: { x: number; z: number }): boolean => STEEP.some((q) => Math.hypot(q.x - f.x, q.z - f.z) < 3);
    expect(mouths).toBeGreaterThan(110);
    expect(off.filter((f) => !known(f)).map((f) => `${f.name} at ${f.x.toFixed(0)}, ${f.z.toFixed(0)}: ${f.by.toFixed(3)} m, ${f.across.toFixed(1)} m across`)).toEqual([]); // 97 of 115 before the floors were laid together
    expect(off.filter(known).filter((f) => f.by > 0.1 || Math.abs(f.across) < 2).map((f) => f.name)).toEqual([]);
  }, 600_000);

  it('lie between walls that reach up to the land in the metro\'s cuttings', async () => {
    const { looked, off } = brims(await the);
    expect(looked).toBeGreaterThan(4000);
    expect(off.filter((f) => f.by > 0.1).map((f) => `${f.x.toFixed(0)}, ${f.z.toFixed(0)}: ${f.by.toFixed(2)} m`)).toEqual([]);
  }, 600_000);

  it('have nothing over them, from the first metre in the open to the last', async () => {
    const { net, survey } = await the, { looked, faults } = survey(net.chunks, (way) => way === 'tram' || way === 'metro');
    expect(looked.tram).toBeGreaterThan(40_000); expect(looked.metro).toBeGreaterThan(55_000);
    // Not the cover of the third rail and what else belongs to a track, nor what is missing under it: Majorstuen's own station is not among what is looked at.
    const at = (b: (typeof BESIDE)[number]) => (f: { kind: string; what: string; x: number; z: number }): boolean => f.kind === 'wall' && f.what === b.what && Math.hypot(f.x - b.x, f.z - b.z) < 10;
    const wrong = faults.filter((f) => ((f.kind === 'over' && f.by > 0.3) || f.kind === 'wall') && f.what !== 'something along a track' && !BESIDE.some((b) => at(b)(f)));
    expect(places(wrong).map((p) => `${Math.round(p.x)}, ${Math.round(p.z)}: ${p.what} ${p.by.toFixed(2)}`)).toEqual([]);
    expect(BESIDE.filter((b) => faults.filter(at(b)).length > b.most).map((b) => b.what)).toEqual([]);
  }, 600_000);
});

describe('the stairs and ramps of the stations', () => {
  it('come out on something at both ends, and wherever their railings are open', async () => {
    const { looked, off } = ledge(await the); expect(looked).toBeGreaterThan(100);
    // Half a metre: where two flights cross at the side one steps over from the one to the other while they climb.
    expect(off.filter((q) => Math.abs(q.by) > (q.where.startsWith('its') ? 0.3 : 0.65)).map((q) => `${q.name}, ${q.where}: ${q.by.toFixed(2)} m to ${q.what}`)).toEqual([]);
  }, 600_000);
});

describe('the tunnels', () => {
  it('have no ground hanging down into them', async () => {
    const { looked, at } = hanging(await the);
    expect(looked).toBeGreaterThan(100_000);
    expect(at.map((q) => `${Math.round(q.x)}, ${Math.round(q.z)}: ${q.up.toFixed(1)} m over the rails`)).toEqual([]);
  }, 600_000);
  it('have none on the platforms of their stations', async () => {
    const { stations, at } = banked(await the);
    expect(stations).toBeGreaterThan(5);
    expect(at.slice(0, 20).map((q) => `${q.name} ${Math.round(q.x)}, ${Math.round(q.z)}: ${q.up.toFixed(1)} m over the rails`)).toEqual([]);
  }, 600_000);
});
