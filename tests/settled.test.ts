import { describe, expect, it } from 'vitest';
import { settled } from '../src/world/areas/district';

// A building of a district goes down to the ground of the game, which is smoother than the real one.
const site = { id: 'x', x: 100, z: 200, ux: 0.6, uz: 0.8, ground: 50, in: [100, 200] as [number, number] };
describe('a building on the ground of the game', () => {
  it('goes down until the highest spot round it touches', () => { expect(settled(site, (x) => 46 + (x - 100) * 0.1)).toBeCloseTo(-3.36, 5); });
  it('is never lifted', () => { expect(settled(site, () => 53)).toBe(0); });
  it('goes down by nine metres at most', () => { expect(settled(site, () => 20)).toBe(-9); });
  it('stays over water, and where there is no map', () => { expect(settled(site, () => 0)).toBe(0); expect(settled(site, () => undefined)).toBe(0); });
});
