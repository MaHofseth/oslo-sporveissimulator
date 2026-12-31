import { afterEach, describe, expect, it, vi } from 'vitest';
import { again } from '../src/again';
import { Walls } from '../src/car/walls';
import { handheld, lean } from '../src/phone';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 16; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36', WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';

describe('the frame for phones', () => {
  it('is for phones and tablets', () => {
    expect(handheld(IPHONE, 5, 402, true)).toBe(true);
    expect(handheld(ANDROID, 5, 412, true)).toBe(true);
    expect(handheld(MAC, 5, 1024, true)).toBe(true); // a tablet that says it is a computer
  });
  it('and not for computers, nor for those with a screen that can be touched', () => {
    expect(handheld(MAC, 0, 945, false)).toBe(false);
    expect(handheld(WINDOWS, 10, 900, false)).toBe(false);
    expect(handheld(WINDOWS, 10, 900, true)).toBe(false);
    expect(lean).toBeUndefined();
  });
});

describe('what did not come over the network', () => {
  afterEach(() => { vi.useRealTimers(); });
  it('is asked for again on a phone, a few times', async () => {
    vi.useFakeTimers(); let n = 0; const got = again(async () => { if (++n < 3) throw new Error('gone'); return n; }, 3);
    await vi.runAllTimersAsync(); expect(await got).toBe(3);
    n = -9; const never = expect(again(async () => { n++; throw new Error('gone'); }, 3)).rejects.toThrow('gone'); await vi.runAllTimersAsync(); await never; expect(n).toBe(-5);
  });
  it('and once on a computer', async () => { let n = 0; await expect(again(async () => { n++; throw new Error('gone'); })).rejects.toThrow('gone'); expect(n).toBe(1); });
});


describe('walls that sleep until somebody comes', () => {
  it('stand just where the others do', () => {
    let seed = 7; const r = (a: number, b: number): number => { seed = (seed * 16807) % 2147483647; return a + ((b - a) * seed) / 2147483647; };
    const lines = Array.from({ length: 900 }, (): [number, number, number, number, number, number] => { const x = r(-900, 900), z = r(-900, 900); return [x, z, x + r(-40, 40), z + r(-40, 40), r(-2, 1), r(1.5, 5)]; });
    const now = new Walls(), later = new Walls(); later.rest(); lines.forEach((l, i) => { for (const w of [now, later]) w.add(i % 3 ? 'kerb' : 'rail', ...l); }); later.settle();
    let met = 0;
    for (let i = 0; i < 6000; i++) {
      const x = r(-950, 950), z = r(-950, 950), a = now.touch(x, z, 2, 0, 1.5), b = later.touch(x, z, 2, 0, 1.5); if (a) met++;
      expect(b?.depth ?? 0).toBeCloseTo(a?.depth ?? 0, 9);
      const to = [x + r(-60, 60), z + r(-60, 60)] as const; expect(later.clear(x, z, ...to, 1)).toBeCloseTo(now.clear(x, z, ...to, 1), 9); expect(later.meet(x, z, ...to, 1).map((m) => [m.t, m.owner])).toEqual(now.meet(x, z, ...to, 1).map((m) => [m.t, m.owner]));
    }
    expect(met).toBeGreaterThan(100);
  });
  it('and a hole in them is there, too, whether they were awake or not', () => {
    const walls = [new Walls(), new Walls()]; walls[1].rest(); for (const w of walls) w.add('kerb', 0, 0, 20, 0, 0, 4); walls[1].settle();
    for (const w of walls) { w.open({ x: 10, z: 0, ux: 1, uz: 0, half: 2, out: 1, inn: 1, low: 0, high: 5 }); expect(w.clear(10, -3, 10, 3, 1)).toBe(1); expect(w.clear(4, -3, 4, 3, 1)).toBeLessThan(1); w.mend(); expect(w.clear(10, -3, 10, 3, 1)).toBeLessThan(1); }
  });
});
