import { describe, expect, it } from 'vitest';
import { blockOf } from '../src/pixels';

describe('blockOf', () => {
  it('is a whole number of pixels, and about as coarse on every screen', () => {
    expect(blockOf(800)).toBe(2);
    expect(blockOf(1350)).toBe(3); // a MacBook at 1.5 pixels a point
    expect(blockOf(2160)).toBe(5);
  });
  it('still shows in a small window', () => { expect(blockOf(300)).toBe(2); });
});
