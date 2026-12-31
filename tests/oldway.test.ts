/**
 * On the map with the old trams: nothing that the special places (src/world/areas.ts) put up or draw stands beside an old track nearer than a tram needs, and nobody walks along its rails.
 * And on today's map all of it is as if there had never been such a question (src/world/oldways.ts).
 */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { NetworkData } from '../src/map';
import type { Area } from '../src/world/areas';
import { clearStreet } from '../src/world/areas/akershus/ground';
import { ROUNDS, Strollers, roundOf } from '../src/world/areas/karljohansgate/crowd';
import { along } from '../src/world/areas/karljohansgate/line';
import { furniture } from '../src/world/areas/karljohansgate/street';
import { strolls, things } from '../src/world/areas/lokka/clutter';
import { parasols, rounds } from '../src/world/areas/lokka/street';
import { rounds as toyen } from '../src/world/areas/toyen/plan';
import { rounds as gronland } from '../src/world/areas/gronland/street';
import { openForTracks } from '../src/world/decks';
import { offRails, offTracks, oldWays, onTrack, ROOM, TALL } from '../src/world/oldways';
import { town } from './clearways';
import { browser, drawn, inway, slices, stops, type Hit } from './inway';

const read = (folder: string): NetworkData => JSON.parse(readFileSync(`public/${folder}/network.json`, 'utf8')), OLD = read('old'), TODAY = read('map');

describe('the question', () => {
  afterAll(() => oldWays(TODAY));
  const laid = (): string => JSON.stringify([furniture(), things(), parasols(), [...ROUNDS.map((r) => roundOf(...r)), ...rounds(), ...strolls(), ...toyen(), ...gronland()].map((r) => offRails(r))]);
  it('changes nothing on today\'s map, also after the other one', () => {
    const before = laid(); oldWays(OLD); expect(laid()).not.toBe(before); oldWays(TODAY); expect(laid()).toBe(before);
    const list = [{ x: 838, z: 652 }], round = roundOf(...ROUNDS[7]); expect(offTracks(list, () => 1)).toBe(list); expect(offRails(round)[0]).toBe(round);
    for (const e of OLD.edges) for (let i = 0; i < e.p.length; i += 2) if (onTrack(e.p[i], e.p[i + 1], 5)) throw new Error('something is asked about an old track');
  });
  it('keeps lamps, parasols and the rest off the old tracks, and leaves the street its lamps', () => {
    oldWays(TODAY); const lamps = furniture().filter((t) => t.kind === 'lamp').length; oldWays(OLD);
    for (const t of furniture()) { const { x, z } = along(t.s, t.d); expect(onTrack(x, z, 0.1, t.kind === 'lamp' ? TALL : ROOM), `${t.kind} at ${x}, ${z}`).toBe(false); }
    expect(furniture().filter((t) => t.kind === 'lamp').length).toBeGreaterThan(lamps - 4); expect(things().some((t) => onTrack(t.x, t.z))).toBe(false); expect(parasols().some((t) => onTrack(t.x, t.z, 1.3, TALL))).toBe(false);
  });
  it('leaves people who cross a track, moves those who walk beside it, and parts a round that runs along it', () => {
    const straight = (n: number): NetworkData => ({ changed: ['0_0'], edges: Array.from({ length: n }, (_, i) => ({ old: true, p: Array.from({ length: 101 }, (_, k) => [k * 2, i * 3.4]).flat(), y: Array(101).fill(0) })) }) as unknown as NetworkData, d = (r: readonly (readonly [number, number])[]): number => Math.min(...r.map(([, z]) => Math.abs(z)));
    oldWays(straight(1));
    const over = [[50, -20], [50, 20], [52, 20], [52, -20]] as const; expect(offRails(over)).toHaveLength(1); expect(d(offRails(over)[0])).toBeLessThan(0.3);
    expect(d(offRails([[50, -20], [50, 0.5], [56, 0.5], [56, -20]])[0])).toBeGreaterThanOrEqual(ROOM); expect(d(offRails([[50, -20], [50, 4], [56, 4], [56, -20]])[0])).toBeGreaterThanOrEqual(ROOM); // who only turn on it, or right behind it
    const beside = [[20, 1.5], [120, 1.5], [120, 3.5], [20, 3.5]] as const; expect(offRails(beside)).toHaveLength(1); expect(d(offRails(beside)[0])).toBeGreaterThanOrEqual(ROOM);
    expect(offRails([[20, 0.4], [120, 0.4], [120, -0.4], [20, -0.4]])).toEqual([]);
    const half = offRails([[20, 0.5], [120, 0.5], [120, 9], [20, 9]]); expect(half).toHaveLength(1); expect(d(half[0])).toBeGreaterThanOrEqual(ROOM); expect(half[0].length).toBeGreaterThan(300);
  });
});

/** Houses, and what is fixed to them, that stand a little nearer than ROOM, or a bridge over the street: how far into it they reach. None may grow, and none come to them. A tram is 1.25 m to each side. */
const KNOWN: { at: [x: number, z: number]; by: number; why: string }[] = [
  { at: [2224.3, 1182.3], by: 1.9, why: 'the underside of the railway bridge over Oslo gate, 3.14 m over the rails' },
  { at: [2229.4, 1344.7], by: 0.6, why: 'the house at Geitabru, 1.34 m from the middle' }, { at: [2228, 1359.6], by: 0.1, why: 'the eaves of the same' },
  { at: [-278.6, 13.7], by: 0.4, why: 'the corner of a house at Briskeby' }, { at: [985.2, 944.4], by: 0.4, why: 'the wall of Krigsskolen' }, { at: [148.6, -806.2], by: 0.3, why: 'the corner of a house at Homansbyen' },
  { at: [2253, -1588], by: 0.3, why: 'the wall of the tram shed at Torshov' }, { at: [615, 515.4], by: 0.2, why: 'the corner of a house by Rosenkrantz\' gate' }, { at: [974.8, 702.1], by: 0.15, why: 'the corner of a house by Kirkegata' }, { at: [1740.8, -555.1], by: 0.15, why: 'the corner of a house by Olaf Ryes plass' },
];

describe('the way of the old trams', () => {
  let looked = 0, hits: Hit[] = []; const walks: string[] = []; let people = 0;
  beforeAll(async () => {
    browser((k, v) => vi.stubGlobal(k, v)); const { net } = await town('old'); openForTracks(net.edges); clearStreet();
    const l = slices(net).filter((s) => net.edges[s.edge].old && !s.tunnel), areas = new Set<Area>();
    const parts = async function* () {
      for await (const q of drawn(net, stops(l), (a) => a.constructor.name !== 'Vista')) { areas.add(q.area); if (!Object.values(q.area).some((s) => s instanceof Strollers && s.mesh === q.mesh)) yield q; } // people are looked at below, by where they walk
      const s = l[500], mesh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3)), group = new THREE.Group(); mesh.name = 'a box on the track'; mesh.position.set(s.x, s.y + 1, s.z); group.add(mesh); yield { area: { group } as unknown as Area, mesh };
    };
    ({ looked, hits } = await inway(l, parts(), ROOM));
    for (const a of areas) for (const s of Object.values(a)) if (s instanceof Strollers) for (const { x, z, n } of new Set((s as unknown as { list: { round: { x: Float32Array; z: Float32Array; n: number } }[] }).list.map((p) => p.round))) {
      people++; const on = (i: number): boolean => onTrack(x[i % n], z[i % n], -0.01); let run = 0;
      for (let i = 0; i < 2 * n && run < n; i++) if (on(i)) { run++; if (run > 26) { walks.push(`${a.constructor.name} at ${x[i % n].toFixed(0)}, ${z[i % n].toFixed(0)}: ${run / 2} m`); break; } } else run = 0;
    }
  }, 600_000);
  afterAll(() => { vi.unstubAllGlobals(); });

  it('has nothing standing in it', () => {
    expect(looked).toBeGreaterThan(50_000); expect(hits.some((h) => h.what.includes('a box on the track'))).toBe(true);
    const bad = hits.filter((h) => !h.what.includes('a box on the track') && h.by > 0.05 && !KNOWN.some((k) => Math.hypot(k.at[0] - h.x, k.at[1] - h.z) < 14 && h.by <= k.by));
    expect(bad.map((h) => `${h.what} at ${h.x.toFixed(1)}, ${h.z.toFixed(1)}, track ${h.edge}: ${h.by.toFixed(2)} m into its room, ${h.low.toFixed(2)} to ${h.high.toFixed(2)} m over the rails`)).toEqual([]);
  });
  it('has nobody walking along it', () => { expect(people).toBeGreaterThan(60); expect(walks).toEqual([]); });
});
