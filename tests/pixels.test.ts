import { describe, expect, it } from 'vitest';
import { blockOf, blocksOf } from '../src/pixels';

describe('blockOf', () => {
  it('is a whole number of pixels, and about as coarse on every screen', () => {
    expect(blockOf(800)).toBe(2);
    expect(blockOf(1350)).toBe(3); // a MacBook at 1.5 pixels a point
    expect(blockOf(2160)).toBe(5);
  });
  it('still shows in a small window', () => { expect(blockOf(300)).toBe(2); });
});

describe('blocksOf', () => {
  it('has larger blocks close by than far away on every screen, and none between two pixels', () => {
    expect(blocksOf(1350)).toEqual({ near: 5, far: 2 });
    for (const height of [300, 900, 1080, 1350, 1440, 2160, 4320]) {
      const { near, far } = blocksOf(height), middle = blockOf(height);
      expect(near).toBeGreaterThan(middle); expect(far).toBeLessThan(middle); expect(far).toBeGreaterThan(0);
      for (const n of [near, far]) expect(Number.isInteger(n)).toBe(true);
      expect(near, 'the shader tries sizes down from the largest to 2').toBeLessThan(24);
    }
  });
});
