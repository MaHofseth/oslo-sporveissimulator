import { describe, expect, it, vi } from 'vitest';
import { download } from '../src/download';
import { onward, part } from '../src/progress';

describe('how far the loading is', () => {
  it('never goes back, and never past the end', () => {
    const told: number[] = [], tell = onward((share) => told.push(share));
    for (const share of [0.1, 0.4, 0.2, 0.4, 0.9, 1.5, 1]) tell(share);
    expect(told).toEqual([0.1, 0.4, 0.9, 1]);
  });
  it('goes on from one part to the next', () => {
    const told: number[] = [], tell = (share: number) => told.push(share);
    for (const [from, to] of [[0, 0.5], [0.5, 1]]) for (const share of [0, 0.5, 1]) part(tell, from, to)(share);
    expect(told).toEqual([0, 0.25, 0.5, 0.5, 0.75, 1]);
    part(tell, 0.5, 1)(7); expect(told.at(-1)).toBe(1);
  });
  it('counts what has come of all files, and ends even if one is missing', async () => {
    vi.stubGlobal('fetch', async (url: string) => { if (url === 'gone') throw new Error('gone'); return new Response(new Uint8Array(url === 'a' ? 30 : 60)); });
    const told: number[] = [];
    await download([['a', 30], ['b', 60], ['gone', 10]], (share) => told.push(share));
    vi.unstubAllGlobals();
    expect(Math.max(...told.slice(0, -1))).toBeCloseTo(0.9); expect(told.at(-1)).toBe(1);
    expect(told).toEqual([...told].sort((a, b) => a - b));
  });
});
