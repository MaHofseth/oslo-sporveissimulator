import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { drawn, redrawn, shared } from '../src/world/drawn';

/** The game's own pictures are let go of once the graphics card has them, and drawn again when it has lost them. */
describe('pictures drawn by the game', () => {
  beforeEach(() => { vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext() { return this; } }) }); });
  afterEach(() => { redrawn(); vi.unstubAllGlobals(); });
  const size = (t: { image: unknown }): number[] => { const { width, height } = t.image as HTMLCanvasElement; return [width, height]; };

  it('keeps a picture until it has been sent, and no longer', () => {
    const t = drawn(64, 32, () => {}); expect(size(t)).toEqual([64, 32]);
    t.onUpdate!(t); expect(size(t)).toEqual([0, 0]);
  });
  it('draws those let go of again, at full size, to be sent once more, and then lets go of them again', () => {
    const draw = vi.fn(), t = drawn(64, 32, draw, true), kept = vi.fn(), other = drawn(8, 8, kept), was = t.version;
    t.onUpdate!(t); redrawn();
    expect(size(t)).toEqual([64, 32]); expect(draw).toHaveBeenCalledTimes(2); expect(t.version).toBeGreaterThan(was);
    expect(size(other)).toEqual([8, 8]); expect(kept).toHaveBeenCalledTimes(1); // never sent, so still there
    redrawn(); expect(draw).toHaveBeenCalledTimes(2);
    t.onUpdate!(t); expect(size(t)).toEqual([0, 0]); redrawn(); expect(draw).toHaveBeenCalledTimes(3);
  });
  it('draws one that many want for the first of them only', () => {
    const draw = vi.fn(() => ({})), brick = shared(draw); expect(brick()).toBe(brick()); expect(draw).toHaveBeenCalledTimes(1);
  });
});
