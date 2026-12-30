/** The car roads are drawn where the wheels are. The measure is in clearways.ts, the other tests of it in clearways.test.ts. */
import { describe, expect, it } from 'vitest';
import { strays, town } from './clearways';

const the = town();

describe('the roads', () => {
  it('are drawn as high as wheels drive on them, over the whole map', async () => {
    const { looked, off } = strays(await the, 3);
    expect(looked).toBeGreaterThan(400_000);
    expect(off.filter((q) => Math.abs(q.by) > 0.6).map((q) => `${Math.round(q.x)}, ${Math.round(q.z)}: ${q.by.toFixed(2)} m off`)).toEqual([]);
    expect(off.length / looked).toBeLessThan(1 / 8000); // those more than 0.2 m off
  }, 600_000);
});
