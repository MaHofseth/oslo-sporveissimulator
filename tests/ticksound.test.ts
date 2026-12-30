import { existsSync, readFileSync, statSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { pitchOf, Ticks, TickSound, type Bit, type Control, type Tick, type Tool } from '../src/sound/tick';
import { TICK_FILE, TICK_FROM, TICKS, type Piece } from '../src/sound/tickgrains';

const dice = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const CONTROLS: Control[] = ['button', 'rocker', 'knob', 'stick', 'glass', 'stop'], TOOLS: Tool[] = ['finger', 'metal', 'plastic', 'glass'];
const many = (t: Tick, n = 120) => { const all = new Ticks(dice(5)); return Array.from({ length: n }, () => all.plan(t)); };
const parts = (plan: Bit[]) => new Set(plan.map((b) => b.part));

describe('the tick of a button', () => {
  it('is never the same twice, and no piece of it comes twice in a row', () => {
    for (const control of CONTROLS) for (const tool of TOOLS) {
      const plans = many({ control, tool, id: 'horn' }), last = new Map<Piece, number>();
      expect(new Set(plans.map((p) => JSON.stringify(p))).size).toBe(plans.length);
      for (const b of plans.flat()) { expect(b.n).not.toBe(last.get(b.part)); expect(TICKS[b.part][b.n]).toBeDefined(); last.set(b.part, b.n); }
    }
  });
  it('is another one for each kind of control, and for what it is touched with', () => {
    const own = CONTROLS.map((control) => [...parts(many({ control, tool: 'finger', id: 'a' }, 1)[0])].join());
    expect(new Set(own).size).toBe(CONTROLS.length);
    const by = TOOLS.map((tool) => [...parts(many({ control: 'button', tool, id: 'a' }, 1)[0])].join());
    expect(new Set(by).size).toBe(TOOLS.length);
    expect(parts(many({ control: 'button', tool: 'metal', id: 'a' }, 1)[0])).toContain('metal'); // a gun
    expect(parts(many({ control: 'button', tool: 'glass', id: 'a' }, 1)[0])).toContain('clink');
  });
  it('has a pitch that stays with the button, and is heard once more when a button comes up', () => {
    expect(pitchOf('horn')).toBe(pitchOf('horn')); expect(new Set(['horn', 'KeyB', 'sand', 'KeyT', 'boost'].map(pitchOf)).size).toBe(5);
    for (const id of ['horn', 'KeyB', 'sand', 'x']) { expect(pitchOf(id)).toBeGreaterThanOrEqual(0.9); expect(pitchOf(id)).toBeLessThanOrEqual(1.1); }
    const up = (control: Control) => many({ control, tool: 'metal', id: 'horn', up: true }, 1)[0];
    expect([...parts(up('button'))]).toEqual(['back']); expect(up('knob')).toEqual([]); expect(up('glass')).toEqual([]);
  });
  it('comes at once', () => { for (const control of CONTROLS) for (const p of many({ control, tool: 'finger', id: 'a' })) { expect(Math.min(...p.map((b) => b.at))).toBe(0); expect(Math.max(...p.map((b) => b.at))).toBeLessThan(0.07); } });
  it('comes from a file that is there, small, and long enough for all its pieces', () => {
    expect(existsSync(`public/${TICK_FILE}`)).toBe(true); expect(statSync(`public/${TICK_FILE}`).size).toBeLessThan(150_000);
    const b = readFileSync(`public/${TICK_FILE}`), at = b.indexOf('mvhd'), seconds = b.readUInt32BE(at + 20) / b.readUInt32BE(at + 16);
    let end = 0;
    for (const [from, long] of Object.values(TICKS).flat()) { expect(from).toBeGreaterThan(end); expect(long).toBeGreaterThan(0.03); end = from + long; }
    expect(end).toBeLessThan(seconds);
    const told = readFileSync('README.md', 'utf8');
    for (const [id, by] of TICK_FROM) { expect(told).toContain(`https://freesound.org/s/${id}/`); expect(told).toContain(by); }
  });
});

describe('playing it', () => {
  afterEach(() => vi.unstubAllGlobals());
  function stage(ok: boolean) {
    const started: number[] = [], plain: boolean[] = [], node = () => ({ gain: { value: 1 }, playbackRate: { value: 1 }, connect(n: unknown) { return n; }, start(t: number) { started.push(t); } });
    const ctx = { currentTime: 1, createGain: node, createBufferSource: node, decodeAudioData: () => Promise.resolve({}) };
    vi.stubGlobal('fetch', () => Promise.resolve({ ok, arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) }));
    return { started, plain, sound: new TickSound(ctx as never, node() as never, (up) => plain.push(up)) };
  }
  it('plays the pieces, or a plain tick where the file cannot be had', async () => {
    const good = stage(true); await new Promise((r) => setTimeout(r));
    good.sound.play({ control: 'button', tool: 'metal', id: 'horn' }); expect(good.started.length).toBe(2); expect(good.plain).toEqual([]);
    const bad = stage(false); await new Promise((r) => setTimeout(r));
    bad.sound.play({ control: 'button', tool: 'metal', id: 'horn', up: true }); expect(bad.started).toEqual([]); expect(bad.plain).toEqual([true]);
  });
});
