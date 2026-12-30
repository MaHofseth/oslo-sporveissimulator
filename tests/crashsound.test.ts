import { existsSync, readFileSync, statSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Crashes, CrashSound, LOUDEST, softly, type Bit, type Impact } from '../src/sound/crash';
import { CRASH_FILE, CRASH_FROM, GRAINS, type Part } from '../src/sound/crashgrains';

const dice = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const car = (hard: number, more: Partial<Impact> = {}): Impact => ({ what: 'car', how: 'hit', hard, level: 1, ...more }), bike = (hard: number, more: Partial<Impact> = {}): Impact => car(hard, { what: 'bike', ...more });
const has = (bits: Bit[], part: Part) => bits.filter((b) => b.part === part);
const many = (i: Impact, n = 200) => { const c = new Crashes(dice(3)); return Array.from({ length: n }, () => c.plan(i)); };
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;

describe('the sound of a crash', () => {
  it('is never the same twice, and no piece of it comes twice in a row', () => {
    for (const i of [car(3), car(14), car(5, { how: 'land' }), bike(3), bike(14), bike(3, { how: 'land' }), car(8, { how: 'scrape' }), car(9, { what: 'wood' }), car(9, { what: 'pole' }), car(9, { what: 'leaves' })]) {
      const plans = many(i), last = new Map<Part, number>();
      expect(new Set(plans.map((p) => JSON.stringify(p))).size).toBe(plans.length);
      for (const b of plans.flat()) { expect(b.n).not.toBe(last.get(b.part)); expect(GRAINS[b.part][b.n]).toBeDefined(); last.set(b.part, b.n); }
    }
    for (const i of [car(14), bike(14)]) expect(new Set(many(i).map((p) => p.map((b) => b.part).sort().join())).size).toBeGreaterThanOrEqual(8); // nor always the same parts
  });
  it('is a dent and a scrape at walking pace, and everything at town speed', () => {
    const slow = many(car(3)), fast = many(car(14));
    expect(slow.every((p) => !has(p, 'glass').length && !has(p, 'slam').length && has(p, 'scrape').length === 1)).toBe(true);
    expect(fast.every((p) => has(p, 'glass').length && has(p, 'slam').length && has(p, 'thump').length && has(p, 'crumple').length >= 4)).toBe(true);
    const loud = (plans: Bit[][]) => mean(plans.map((p) => p.reduce((s, b) => s + b.level, 0)));
    expect(loud(fast)).toBeGreaterThan(loud(slow) * 2.5);
    expect(mean(fast.map((p) => Math.max(...p.map((b) => b.at))))).toBeGreaterThan(0.3); // a chain, not one bang
  });
  it('of a wall is a blow and then a shower of small pieces, more of them the more has gone, with glass only where there is some', () => {
    const wall = (hard: number, more: Partial<Impact> = {}) => many(car(hard, { what: 'wall', ...more })), few = wall(1.5), lots = wall(13), late = (p: Bit[]) => p.filter((b) => b.at > 0.2).length;
    expect(mean(lots.map(late))).toBeGreaterThan(mean(few.map(late)) * 2); expect(few.every((p) => late(p) >= 2)).toBe(true);
    for (const p of [...few, ...lots]) { for (const part of ['slam', 'crumple', 'bell', 'frame', 'glass'] as const) expect(has(p, part)).toEqual([]); expect(Math.max(...p.map((b) => b.level))).toBeLessThan(LOUDEST); }
    expect(wall(5, { glass: true }).every((p) => has(p, 'glass').length > 0)).toBe(true);
  });
  it('of a tree is one crack after the other with no steel in it, of a pole a clang, lower for a heavy one, and of a hedge a rustle', () => {
    const of = (what: Impact['what'], more: Partial<Impact> = {}) => many(car(12, { what, ...more })), cracks = (p: Bit[]) => has(p, 'bang').length + has(p, 'slam').length;
    for (const p of [...of('wood'), ...of('wood', { how: 'land' }), ...of('leaves')]) for (const part of ['bell', 'frame', 'crumple', 'glass'] as const) expect(has(p, part)).toEqual([]);
    expect(of('wood').every((p) => cracks(p) >= 6)).toBe(true); expect(of('wood', { how: 'land' }).every((p) => !has(p, 'bang').length && has(p, 'thump').length === 1)).toBe(true);
    const ring = (l: Bit[][]) => mean(l.map((p) => has(p, 'bell')[0].rate)); expect(ring(of('pole', { big: true }))).toBeLessThan(ring(of('pole')) * 0.7); expect(of('pole').every((p) => !has(p, 'glass').length)).toBe(true); expect(of('pole', { glass: true }).every((p) => has(p, 'glass').length)).toBe(true);
    const loud = (l: Bit[][]) => mean(l.map((p) => p.reduce((n, b) => n + b.level, 0))); expect(loud(of('leaves'))).toBeLessThan(loud(of('wood')) * 0.6);
    for (const what of ['wood', 'pole', 'leaves'] as const) for (const p of of(what, { hard: 40, big: true, glass: true })) expect(Math.max(...p.map((b) => b.level))).toBeLessThan(LOUDEST);
  });
  it('of a bicycle has nothing of a car in it, and a rider is only a soft bump', () => {
    for (const p of [...many(bike(14, { rider: true })), ...many(bike(4, { how: 'land' }))]) for (const part of ['slam', 'crumple', 'glass', 'bang'] as const) expect(has(p, part)).toEqual([]);
    for (const p of many(bike(20, { rider: true }))) { expect(has(p, 'soft').length).toBe(1); expect(has(p, 'soft')[0].level).toBeLessThan(0.25); }
    expect(many(bike(14)).every((p) => !has(p, 'soft').length)).toBe(true);
  });
  it('never gets louder than the loudest crash there was before, whatever comes together', () => {
    let was = -1;
    for (let x = -1; x <= 1; x += 1 / 512) { expect(Math.abs(softly(x))).toBeLessThanOrEqual(LOUDEST); expect(softly(x)).toBeGreaterThan(-LOUDEST - 1e-9); if (x > -1) expect(softly(x)).toBeGreaterThanOrEqual(was); was = softly(x); }
    expect(softly(0.1)).toBeCloseTo(0.4); // and leaves alone what is not loud
    expect(LOUDEST).toBeCloseTo(1.158, 2);
  });
  it('comes from a file that is there, small, and long enough for all its pieces', () => {
    expect(existsSync(`public/${CRASH_FILE}`)).toBe(true); expect(statSync(`public/${CRASH_FILE}`).size).toBeLessThan(400_000);
    const b = readFileSync(`public/${CRASH_FILE}`), at = b.indexOf('mvhd'), seconds = b.readUInt32BE(at + 20) / b.readUInt32BE(at + 16);
    let end = 0;
    for (const [from, long] of Object.values(GRAINS).flat()) { expect(from).toBeGreaterThan(end); expect(long).toBeGreaterThan(0.1); end = from + long; }
    expect(end).toBeLessThan(seconds);
    const told = readFileSync('README.md', 'utf8');
    for (const [id, by] of CRASH_FROM) { expect(told).toContain(`https://freesound.org/s/${id}/`); expect(told).toContain(by.startsWith('deleted') ? 'a maker who has left' : by); }
  });
});

describe('playing it', () => {
  afterEach(() => vi.unstubAllGlobals());
  /** Counts what is started and through what it goes. */
  function stage(ok: boolean) {
    const started: { to: unknown }[] = [], plain: number[] = [];
    const node = (kind: string) => ({ kind, gain: { value: 1 }, frequency: { value: 0 }, Q: { value: 0 }, playbackRate: { value: 1 }, to: undefined as unknown, connect(n: unknown) { this.to = n; return n; }, start() { started.push(this); }, stop() {} });
    const ctx = { currentTime: 1, createGain: () => node('gain'), createBiquadFilter: () => node('dull'), createWaveShaper: () => node('top'), createBufferSource: () => node('source'), decodeAudioData: () => Promise.resolve({}) };
    vi.stubGlobal('fetch', () => Promise.resolve({ ok, arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) }));
    return { ctx, started, plain, sound: new CrashSound(ctx as never, node('out') as never, (l) => plain.push(l)) };
  }
  it('goes through the dull way in the cab and the open one outside, and scrapes only one at a time', async () => {
    const { started, plain, sound } = stage(true), way = () => new Set(started.splice(0).map((s) => (s.to as { to: { kind: string } }).to.kind));
    await new Promise((r) => setTimeout(r));
    sound.play(car(14), true); expect(way()).toEqual(new Set(['dull']));
    sound.play(car(14), false); expect(way()).toEqual(new Set(['gain']));
    for (let i = 0; i < 9; i++) sound.play(car(9, { how: 'scrape' }), false);
    expect(started.length).toBe(1); expect(plain).toEqual([]);
  });
  it('falls back on the plain crash where the file cannot be had', async () => {
    const { started, plain, sound } = stage(false);
    await new Promise((r) => setTimeout(r));
    sound.play(car(14), false); expect(started).toEqual([]); expect(plain.length).toBe(1); expect(plain[0]).toBeLessThanOrEqual(1);
  });
});
