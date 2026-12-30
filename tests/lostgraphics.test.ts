import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { whenLost } from '../src/lost';
import { World } from '../src/world/world';

/** As much of a page as the message needs. */
class El extends EventTarget {
  id = ''; type = ''; textContent = ''; kids: El[] = []; up?: El; focused = false;
  constructor(readonly tag: string) { super(); }
  setAttribute(): void {} focus(): void { this.focused = true; }
  append(...k: El[]): void { for (const o of k) { o.up = this; this.kids.push(o); } }
  remove(): void { if (this.up) this.up.kids = this.up.kids.filter((o) => o !== this); }
}
describe('when the graphics are lost', () => {
  let body: El, canvas: El, reloaded: number, was: boolean[];
  const lose = () => canvas.dispatchEvent(new Event('webglcontextlost')), back = () => canvas.dispatchEvent(new Event('webglcontextrestored'));
  beforeEach(() => {
    vi.useFakeTimers(); body = new El('body'); canvas = new El('canvas'); reloaded = 0; was = [];
    vi.stubGlobal('document', { body, createElement: (tag: string) => new El(tag) }); vi.stubGlobal('location', { reload: () => { reloaded++; } });
    whenLost(canvas as unknown as HTMLCanvasElement, (yes) => was.push(yes));
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('the game stops at once, and the page soon says so, with a button to reload', () => {
    lose(); expect(was).toEqual([true]); expect(body.kids).toHaveLength(0);
    vi.advanceTimersByTime(3000); const [text, button] = body.kids[0].kids; expect(text.textContent).toMatch(/graphics.*reload/i); expect(button.focused).toBe(true);
    button.dispatchEvent(new Event('click')); expect(reloaded).toBe(1);
  });
  it('nothing is said if they are back at once', () => { lose(); vi.advanceTimersByTime(500); back(); vi.advanceTimersByTime(60000); expect(body.kids).toHaveLength(0); expect(was).toEqual([true, false]); });
  it('the message goes when they come back later, and comes again the next time', () => {
    lose(); vi.advanceTimersByTime(9000); back(); expect(body.kids).toHaveLength(0); expect(was.at(-1)).toBe(false);
    lose(); lose(); vi.advanceTimersByTime(9000); expect(body.kids).toHaveLength(1);
  });
});
describe('the ground, when the graphics come back', () => {
  /** A chunk with two sharp tiles on it, of which the player stands on the first, as far as painting goes. */
  function world() {
    const tile = () => ({ mesh: { visible: true }, weather: 'clear', waiting: false }), ground = { material: { map: null as unknown } }, tiles = { '0_0': tile(), '1_0': tile() };
    const w = Object.create(World.prototype) as { restored(): void; wanted(n: number): [string, string][]; receive(r: object): void; queue: { show(): void }[]; asked: Map<number, object> };
    Object.assign(w, {
      size: 400, weather: 'clear', focus: [{ x: 95, z: 50 }], anchor: undefined, asked: new Map(), failed: new Map(), queue: [], opts: { anisotropy: 1 }, known: new Set(['0_0']), nearTrack: new Set(Object.keys(tiles)), elsewhere: new Set(),
      chunks: new Map([['0_0', { key: '0_0', weather: 'clear', waiting: 0, ground }]]), tiles: new Map(Object.entries(tiles)),
    });
    return { w, ground, seen: () => Object.values(tiles).map((t) => t.mesh.visible) };
  }
  it('is painted first where the player is: the whole square at once, and then what is sharp, the nearest first', () => {
    const { w } = world(); w.restored(); expect(w.wanted(3)).toEqual([['paint', '0_0'], ['tile', '0_0'], ['tile', '1_0']]);
  });
  it('is not hidden by the sharp tiles on top of it, which are white until they are painted, too', () => {
    const { w, ground, seen } = world(); w.restored(); expect(seen()).toEqual([true, true]); // there is nothing better to show yet
    w.asked.set(1, { kind: 'paint', key: '0_0', res: 1024 }); w.receive({ kind: 'paint', id: 1, key: '0_0', weather: 'clear', texture: { close() {} } }); w.queue.shift()!.show();
    expect(ground.material.map).not.toBeNull(); expect(seen()).toEqual([false, false]);
  });
});
