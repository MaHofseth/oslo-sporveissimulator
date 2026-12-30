import { describe, expect, it, vi } from 'vitest';
import { drawn } from '../src/world/drawn';
import { Atlas } from '../src/world/stops/atlas';
import { World } from '../src/world/world';

/**
 * When too many pages draw at once, the browser takes the graphics card from the one drawn longest ago and later gives it
 * back. three.js then sends every texture again, but the pictures on the ground were let go of once sent (world.ts): they came
 * back black, under the sidewalks, streets and grass alike. The world has to paint them again.
 */
describe('after the graphics card is given back', () => {
  /** A world with one chunk and one sharp tile by the track, as far as streaming goes: no worker, no graphics. */
  function world() {
    const w = Object.create(World.prototype) as Pick<World, 'restored'> & { wanted(n: number): ['chunk' | 'paint' | 'tile', string][] };
    const size = 400, tile = '0_0';
    Object.assign(w, {
      size, weather: 'clear', focus: [{ x: 50, z: 50 }], anchor: undefined, asked: new Map(), failed: new Map(),
      known: new Set(['0_0']), nearTrack: new Set([tile]), elsewhere: new Set(),
      chunks: new Map([['0_0', { key: '0_0', weather: 'clear', waiting: 0 }]]), tiles: new Map([[tile, { weather: 'clear', waiting: false }]]),
    });
    // Only what is loaded counts here: the chunks round it are missing in any case.
    const asks = () => w.wanted(500).filter(([kind]) => kind !== 'chunk');
    return { w, asks };
  }

  it('paints nothing again while all is well', () => {
    expect(world().asks()).toEqual([]);
  });

  it('paints the ground of every chunk and tile again', () => {
    const { w, asks } = world();
    w.restored();
    expect(asks()).toEqual(expect.arrayContaining([['paint', '0_0'], ['tile', '0_0']]));
    expect(asks()).toHaveLength(2);
  });

  it('has the pictures it draws for itself, and the signs at the stops, at full size again and ready to be sent', () => {
    const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => pen), set: () => true }), sign = vi.fn(), brick = vi.fn();
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => pen }) });
    const atlas = new Atlas(); atlas.want('sign', 100, 50, sign); const made = [drawn(64, 32, brick), atlas.texture()], sizes = made.map(({ image }) => [image.width, image.height]);
    for (const t of made) t.onUpdate!(t); // what three.js calls once a picture is on the graphics card
    expect(made.map(({ image }) => image.width)).toEqual([0, 0]); const was = made.map((t) => t.version);
    world().w.restored(); vi.unstubAllGlobals();
    expect(made.map(({ image }) => [image.width, image.height])).toEqual(sizes); expect(made.every((t, i) => t.version > was[i])).toBe(true);
    expect(sign).toHaveBeenCalledTimes(2); expect(brick).toHaveBeenCalledTimes(2);
  });
});
