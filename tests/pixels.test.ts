import { Vector2, Vector4, type WebGLRenderer, type WebGLRenderTarget } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { blockOf, blocksOf, Smooth } from '../src/pixels';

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

describe('the smoothed picture', () => {
  /** As much of a renderer as it asks for: a window of 100 by 50 points at 2 dots, and what is done in which order. */
  function stage(size = { x: 200, y: 100 }) {
    const view = new Vector4(0, 0, 100, 50), cut = new Vector4(), done: string[] = [], gl = Object.create({ invalidateFramebuffer: () => done.push('thrown away') }) as { invalidateFramebuffer(): void }; let test = false, to: WebGLRenderTarget | null = null;
    const renderer = {
      getDrawingBufferSize: (v: Vector2) => v.copy(size as Vector2), getPixelRatio: () => 2, getContext: () => gl, getViewport: (v: Vector4) => v.copy(view), getScissor: (v: Vector4) => v.copy(cut), getScissorTest: () => test, getRenderTarget: () => to,
      setRenderTarget: (t: WebGLRenderTarget | null) => { to = t; done.push(t ? 'picture' : 'canvas'); }, render: () => { done.push(`drawn ${to ? 'there' : 'here'}`); if (to) gl.invalidateFramebuffer(); },
    };
    return { smooth: new Smooth(renderer as unknown as WebGLRenderer), renderer, size, done, part: (x: number, y: number, w: number, h: number) => { cut.set(x, y, w, h); test = true; }, look: (w: number, h: number) => view.set(0, 0, w, h) };
  }
  it('is drawn to first, in the part the renderer is set to, and then put on the canvas', () => {
    const { smooth, renderer, done, part, look } = stage(); part(10, 5, 30.2, 20); look(40, 20); let seen: WebGLRenderTarget | null = null;
    smooth.show(() => { seen = renderer.getRenderTarget(); renderer.render(); });
    const t = seen as unknown as WebGLRenderTarget; expect([t.samples, t.width, t.height, t.scissorTest]).toEqual([4, 200, 100, true]); expect(t.scissor.toArray()).toEqual([20, 10, 60, 40]); expect(t.viewport.toArray()).toEqual([0, 0, 80, 40]);
    expect(done).toEqual(['picture', 'drawn there', 'thrown away', 'canvas', 'drawn here']);
    expect(smooth.picture()).toBe(t); expect(t.scissorTest).toBe(false); expect(t.viewport.toArray()).toEqual([0, 0, 200, 100]); // all of it again for the town
  });
  it('keeps its samples between two goes, and only then, whatever happens in them', () => {
    const { smooth, renderer, done } = stage(); smooth.show(() => { renderer.render(); renderer.render(); }, true); expect(done).not.toContain('thrown away');
    expect(() => smooth.show(() => { throw new Error('no vehicle'); }, true)).toThrow('no vehicle'); expect(renderer.getRenderTarget()).toBeNull();
    smooth.show(() => renderer.render()); expect(done).toContain('thrown away');
  });
  it('is as large as the canvas, and the old one goes when that changes', () => {
    const { smooth, size } = stage(), was = smooth.picture(), gone = vi.fn(); was.addEventListener('dispose', gone); expect(smooth.picture()).toBe(was);
    size.x = 300; expect(smooth.picture().width).toBe(300); expect(gone).toHaveBeenCalledOnce();
  });
});
