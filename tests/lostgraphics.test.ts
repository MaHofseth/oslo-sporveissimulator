import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { whenLost } from '../src/lost';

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
