import { afterEach, describe, expect, it, vi } from 'vitest';
import { again } from '../src/again';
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
