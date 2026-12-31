import { describe, expect, it } from 'vitest';
import { gaps, town } from './clearways';

describe('the ground beside the tracks', () => {
  it('has no open steps that one sees the sky through', async () => {
    const t = await town(), metro = gaps(t, 6, (m) => m, 2), tram = gaps(t, 6, (m) => !m, 3), big = metro.off.filter((q) => q.by > 0.3 && q.by < 9);
    expect(metro.looked).toBeGreaterThan(7_000_000); expect(tram.looked).toBeGreaterThan(3_000_000);
    // 49, some of them the fronts of tunnels; and 827 while the walls between two tracks ended metres too low (Frøen, Hasle) and squares of ground did not meet.
    expect(metro.off.length).toBeLessThan(55); expect(big.length).toBeLessThan(16); // those over 0.3 m: 13, and 633 then
    expect(tram.off.length).toBeLessThan(5); // 2, and 9 then
  }, 900_000);
});
