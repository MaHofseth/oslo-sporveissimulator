/** A car road that runs down into a cutting, as under a bridge of the metro, is clear all the way in: no corner of the bank comes out over it at the mouth. */
import { describe, expect, it } from 'vitest';
import { SITES } from '../src/world/land';
import { places, town } from './clearways';

describe('car roads into cuttings', () => {
  it('have no ground over them or across them at either end', async () => {
    const { net, survey } = await town(), size = net.chunkSize, ends = SITES.flatMap((s) => s.cuts.filter((c) => c.plan.kind === 'plain').flatMap((c) => [c.deck.at(0), c.deck.at(c.deck.length)]));
    const keys = new Set(ends.map((q) => `${Math.floor(q.x / size)}_${Math.floor(q.z / size)}`)), { looked, faults } = survey(net.chunks.filter((k) => keys.has(k)), (way) => way === 'road');
    expect(looked.road).toBeGreaterThan(10_000);
    const wrong = faults.filter((f) => (f.kind === 'over' || f.kind === 'wall') && f.what === 'the ground' && ends.some((q) => Math.hypot(q.x - f.x, q.z - f.z) < 9));
    expect(places(wrong).map((p) => `${Math.round(p.x)}, ${Math.round(p.z)}: ${p.what} by ${p.by.toFixed(2)}`)).toEqual([]);
  }, 600_000);
});
