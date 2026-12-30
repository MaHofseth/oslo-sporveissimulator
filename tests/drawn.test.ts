import { CanvasTexture } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { awake, drawn, once, redrawn, rest, rests, shared, wake } from '../src/world/drawn';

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
  it('draws one that rests as soon as anybody asks for it, and not before', () => {
    const draw = vi.fn(), t = drawn(64, 32, draw), gone = vi.fn(); t.addEventListener('dispose', gone); const el = t.image as HTMLCanvasElement;
    t.onUpdate!(t); rest(t); rest(t); expect(gone).toHaveBeenCalled(); redrawn(); expect(draw).toHaveBeenCalledTimes(1); expect(el.width).toBe(0); // the graphics card has none to lose
    expect(wake(t)).toBe(true); expect(awake(t)).toBe(true); expect(awake(t)).toBe(false); expect(draw).toHaveBeenCalledTimes(2); expect(size(t)).toEqual([64, 32]); expect(t.image).toBe(el);
    rest(t); expect(el.width).toBe(0); expect(size(t)).toEqual([64, 32]); expect(draw).toHaveBeenCalledTimes(3); // never sent, and asked for by three.js itself
    t.onUpdate!(t); redrawn(); expect(draw).toHaveBeenCalledTimes(4);
  });
  it('packs a slow one, and brings it back without drawing it, or draws it if that fails', async () => {
    const picture = { close: vi.fn() }, put = vi.fn(), draw = vi.fn(); let fails = false; vi.stubGlobal('createImageBitmap', async () => { if (fails) throw new Error('broken'); return picture; });
    vi.stubGlobal('document', { createElement: () => ({ width: 8, height: 8, getContext() { return { drawImage: put }; }, toBlob(done: (b: object) => void) { done({}); } }) });
    const make = () => once(new CanvasTexture(document.createElement('canvas')), draw, true), t = make(), soon = async () => { for (let i = 0; i < 9; i++) await Promise.resolve(); };
    const other = make(); other.onUpdate!(other); rest(other); expect(wake(other)).toBe(true); rests.on = true; // where nothing ever rests nothing is packed
    t.onUpdate!(t); rest(t); expect(wake(t)).toBe(false); await soon(); expect(wake(t)).toBe(true); expect(size(t)).toEqual([8, 8]);
    expect(put).toHaveBeenCalledWith(picture, 0, 0); expect(picture.close).toHaveBeenCalledOnce(); expect(draw).not.toHaveBeenCalled();
    fails = true; rest(t); expect(wake(t)).toBe(false); await soon(); expect(wake(t)).toBe(true); expect(size(t)).toEqual([8, 8]); expect(draw).toHaveBeenCalledOnce(); rests.on = false;
  });
  it('draws one that many want for the first of them only', () => {
    const draw = vi.fn(() => ({})), brick = shared(draw); expect(brick()).toBe(brick()); expect(draw).toHaveBeenCalledTimes(1);
  });
});
