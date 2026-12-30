import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { Scout } from '../src/scout';
import { withMetro } from '../src/sim/metrolines';
import { spotOf } from '../src/sim/travel';
import { Undergrounds } from '../src/world/areas/undergrounds';
import { hasMap, loadMap } from './sim-shared';

describe('a place got ready while the player chooses', () => {
  beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });
  const town = (pieces = 5) => {
    const asked: [number, number, number | undefined][] = [], built: number[] = [];
    let left = pieces;
    const areas = { get busy() { return left > 0; }, update(at: { x: number }) { built.push(at.x); if (left) left--; } };
    return { asked, built, scout: new Scout({ ready: async (x, z, _, within) => { asked.push([x, z, within]); } }, areas) };
  };
  it('has its streets first, then the special places, and is kept for as long as the list is open', async () => {
    const { asked, built, scout } = town(); void scout.go({ x: 900, z: 40 }, 250);
    await vi.advanceTimersByTimeAsync(300); expect(asked).toEqual([[900, 40, 250]]); expect(built).toEqual([900, 900, 900, 900, 900]);
    await vi.advanceTimersByTimeAsync(9000); expect(asked.length).toBeGreaterThan(3); // the world lets go of a place some seconds after
  });
  it('is dropped when nobody goes, for where one is, and when one goes the one who moves asks', async () => {
    const { asked, built, scout } = town(100); void scout.go({ x: 900, z: 40 }, 250); await vi.advanceTimersByTimeAsync(100);
    scout.stop({ x: 1, z: 2 }); expect(asked.at(-1)).toEqual([1, 2, 0]);
    const n = built.length, m = asked.length; await vi.advanceTimersByTimeAsync(9000); expect(built).toHaveLength(n); expect(asked).toHaveLength(m);
    void scout.go({ x: 5, z: 5 }, 600); await vi.advanceTimersByTimeAsync(100); scout.stop(); await vi.advanceTimersByTimeAsync(9000); expect(asked).toHaveLength(m + 1);
  });
  it('is not asked for before the list has been open', () => { const { asked, scout } = town(); scout.stop({ x: 1, z: 2 }); expect(asked).toEqual([]); });
  it('begins with the list and ends however that is left', () => {
    const pause = readFileSync('src/pause.ts', 'utf8');
    expect(pause.slice(pause.indexOf('private trams()'), pause.indexOf('private async swap'))).toContain('this.host.choosing(true)');
    for (const way of ['hide(): void { this.shut();', 'if (this.shown) { this.shut();', "this.shut(); this.root.className = '';"]) expect(pause).toContain(way);
  });
});

describe.skipIf(!hasMap)('a station under ground', () => {
  it('is all there at once for a train that is put down at any of its platforms, and no other is', () => {
    const network = loadMap(), net = withMetro(network.data), halls = new Undergrounds(net), { places } = halls as unknown as { places: { name: string; ready: boolean; work: Generator<void> }[] };
    expect(places.map((p) => p.name)).toContain('Nationaltheatret');
    for (const p of places) for (const site of net.stops.filter((s) => net.edges[s.edge].third && s.name === p.name)) {
      let pieces = 0;
      for (const q of places) { q.ready = false; q.work = (function* () { for (let i = 0; i < 30; i++) { if (q === p) pieces++; yield; } })(); } // its real ones need a page to paint on
      halls.finish(spotOf(network, site)); expect(pieces, p.name).toBe(30); expect(places.filter((q) => q.ready)).toEqual([p]);
    }
  });
});
