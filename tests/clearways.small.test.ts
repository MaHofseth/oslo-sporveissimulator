/** So are the lanes and the streets away from the lines, which have no heights of their own. The measure is in clearways.ts, the other tests of it in clearways.test.ts. */
import { describe, expect, it } from 'vitest';
import { lesser, town } from './clearways';

const the = town();

describe('the roads', () => {
  it('are drawn as high as wheels are on the smallest of them too', async () => {
    const { looked, off } = lesser(await the, 6);
    expect(looked).toBeGreaterThan(1_000_000);
    expect(off.length / looked).toBeLessThan(1 / 20000); // those more than 0.2 m off: by walls of earth that the land has across a lane. 65 of 1,869,811, and 960 while squares were folded the wrong way and places with land of their own had two answers
  }, 600_000);
});
