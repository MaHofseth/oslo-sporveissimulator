import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NetworkData } from '../src/map';
import { Walks } from '../src/world/sidewalks/walks';
import { Terrain } from '../src/world/terrain';
import { finished, share, Turns, underWay } from '../src/world/turns';

/** A place that has so many ms of building left and asks for `wish` of them at a time, on a clock of our own. */
class Site { got: number[] = []; constructor(public left: number, public wish: number) {} }
let now = 0;
const work = (s: Site) => { if (s.left <= 0) return; const ms = Math.min(s.left, share(s.wish)); s.got.push(ms); s.left -= ms; now += ms; };
afterEach(() => vi.restoreAllMocks());

describe('whose turn it is to build', () => {
  it('lets a place on its own have what it asks for', () => { expect(share(30)).toBe(30); });
  it('gives all places together no more than there is, and gets all of them done', () => {
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const sites = [new Site(40, 30), new Site(12, 4), new Site(25, 45), new Site(0, 30)], turns = new Turns(sites);
    let pictures = 0;
    do { const from = now; turns.take(4, work); expect(now - from).toBeLessThanOrEqual(4); pictures++; } while (turns.busy && pictures < 100);
    expect(sites.map((s) => s.left)).toEqual([0, 0, 0, 0]);
    expect(pictures).toBeLessThan(25); // 77 ms of work
    expect(share(30)).toBe(30); // and nothing is held back afterwards
  });
  it('begins with whoever asks for most, as that one is nearest', () => {
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const [far, near] = [new Site(100, 2), new Site(8, 45)], turns = new Turns([far, near]);
    turns.take(4, work); turns.take(4, work); turns.take(4, work);
    expect(near.left).toBe(0);
  });
  it('holds nothing back after a place has failed', () => {
    expect(() => new Turns([{}]).take(4, () => { throw new Error('x'); })).toThrow(); expect(share(9)).toBe(9);
  });
});

describe('waiting for the places near by to be finished', () => {
  beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });
  /** Places that need `pieces` goes, and begin on that many more once `part` is here. */
  const town = (pieces: number, part?: Promise<unknown>, more = 0) => {
    const t = { looks: 0, busy: false, update() { t.looks++; t.busy = pieces > 0; if (pieces) pieces--; } };
    void part?.then(() => { pieces += more; }, () => {}); return t;
  };
  const over = async (t: ReturnType<typeof town>, ms: number, most = 4000): Promise<boolean> => { let done = false; void finished(t, 0, most).then(() => { done = true; }); await vi.advanceTimersByTimeAsync(ms); return done; };
  const after = (ms: number): Promise<void> => new Promise((done) => { setTimeout(done, ms); });

  it('takes no longer than the work itself when nothing is on its way', async () => {
    const t = town(5); expect(await over(t, 10)).toBe(true); expect(t.looks).toBe(7); // the five, and twice to see that there is no more
  });
  it('waits for a part that is on its way and for what is built of it, but not for ever', async () => {
    const part = underWay(after(60)), t = town(1, part, 4); expect(await over(t, 50)).toBe(false);
    await vi.advanceTimersByTimeAsync(40); expect(t.busy).toBe(false); expect(t.looks).toBeGreaterThan(6);
    void underWay(after(5000)); const slow = town(1); expect(await over(slow, 100)).toBe(false); await vi.advanceTimersByTimeAsync(60); const n = slow.looks; await vi.advanceTimersByTimeAsync(1000); expect(slow.looks).toBe(n);
    await vi.advanceTimersByTimeAsync(5000); expect(await over(town(0), 10)).toBe(true);
  });
  it('knows of the squares of the map and the sidewalks that a place asks for', async () => {
    let come!: (r: object) => void; vi.stubGlobal('fetch', () => new Promise((done) => { come = done; }));
    const land = new Terrain({ chunkSize: 500, chunks: ['0_0'] } as unknown as NetworkData, '').load('0_0'); land.catch(() => {});
    expect(await over(town(0), 100)).toBe(false); come({ ok: false, status: 503 }); await vi.advanceTimersByTimeAsync(20); expect(await over(town(0), 10)).toBe(true);
    const walks = new Walks(); walks.open(500, () => {}); void walks.ready(['0_0']);
    expect(await over(town(0), 100)).toBe(false); walks.add('0_0'); await vi.advanceTimersByTimeAsync(20); expect(await over(town(0), 10)).toBe(true); vi.unstubAllGlobals();
  });
  it('goes on without a part that fails, and stops when the time is up', async () => {
    const lost = underWay(after(30).then(() => { throw new Error('gone'); })); lost.catch(() => {}); expect(await over(town(0, lost), 60)).toBe(true);
    const endless = { looks: 0, busy: true, update() { endless.looks++; } }; let done = false; void finished(endless, 0, 200).then(() => { done = true; });
    await vi.advanceTimersByTimeAsync(300); expect(done).toBe(true);
  });
});
