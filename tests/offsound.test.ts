import { existsSync, readFileSync, statSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Loose } from '../src/car/loose';
import { IDLE, type Ground } from '../src/car/physics';
import { Train } from '../src/car/train';
import { onStreet, underfoot } from '../src/car/underfoot';
import { LOOPS, OFF_FILE, OFF_FROM, PIECES, type Piece } from '../src/sound/offgrains';
import { Offs, OffSound, type Bit, type Floor, type Leaving } from '../src/sound/offrails';
import { MX3000 } from '../src/vehicle/mx3000/plan';
import { SL18 } from '../src/vehicle/plan';

const dice = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const DROPS = [0.75, 0.89, 1.03], off = (kmh: number, floor: Floor = 'stone', drops: readonly number[] = DROPS): Leaving => ({ fast: kmh / 3.6, drops, floor });
const many = (l: Leaving, n = 100) => { const o = new Offs(dice(5)); return Array.from({ length: n }, () => o.leave(l)); }, falls = (hard: number, floor: Floor = 'stone', n = 100) => { const o = new Offs(dice(6)); return Array.from({ length: n }, () => o.land({ hard, floor })); };
const has = (p: Bit[], part: Piece) => p.filter((b) => b.part === part), mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, loud = (l: Bit[][]) => mean(l.map((p) => Math.sqrt(p.reduce((s, b) => s + b.level ** 2, 0))));
/** The blows after the one that wrenches it off. */
const blows = (p: Bit[]) => has(p, 'blow').slice(1).map((b) => b.at);

describe('leaving the rails', () => {
  it('is never the same twice, and no piece comes twice in a row', () => {
    for (const plans of [many(off(5)), many(off(60)), falls(2), falls(9)]) {
      expect(new Set(plans.map((p) => JSON.stringify(p))).size).toBe(plans.length); const last = new Map<Piece, number>();
      for (const b of plans.flat()) { expect(PIECES[b.part][b.n]).toBeDefined(); expect(b.n).not.toBe(last.get(b.part)); last.set(b.part, b.n); expect(b.at).toBeGreaterThanOrEqual(0); }
    }
  });
  it('is a blow at once, and then one for each bogie as that comes down, further apart when it is slow', () => {
    for (const p of many(off(60))) { expect(has(p, 'blow')[0].at).toBe(0); blows(p).forEach((at, i) => expect(Math.abs(at - DROPS[i])).toBeLessThan(0.03)); expect(blows(p)).toHaveLength(3); }
    const span = (kmh: number) => mean(many(off(kmh)).map((p) => blows(p)[2] - blows(p)[0])); expect(span(5)).toBeGreaterThan(span(30)); expect(span(30)).toBeGreaterThan(span(60)); expect(span(5)).toBeLessThan(0.6); // still with the picture
  });
  it('is gentle at walking pace and wild at 60 km/h, where the flanges cry and stones fly', () => {
    expect(loud(many(off(60)))).toBeGreaterThan(loud(many(off(5))) * 1.8); expect(loud(many(off(30)))).toBeGreaterThan(loud(many(off(5))) * 1.2);
    for (const p of many(off(0))) expect(has(p, 'shriek')).toEqual([]);
    expect(many(off(60)).every((p) => has(p, 'shriek').length === 2 && has(p, 'stones').length >= 2)).toBe(true);
    expect(loud(many(off(150)))).toBeCloseTo(loud(many(off(60.2))), 1); // and no wilder than that
  });
  it('has less steel and stone in it on grass than in the street, and most stones on a railway', () => {
    const of = (f: Floor, part: Piece) => mean(many(off(50, f)).map((p) => has(p, part).filter((b) => b.at > 0).reduce((s, b) => s + b.level, 0)));
    expect(of('grass', 'clash')).toBeLessThan(of('stone', 'clash') * 0.7); expect(of('grass', 'stones')).toBeLessThan(of('asphalt', 'stones')); expect(of('asphalt', 'stones')).toBeLessThan(of('stone', 'stones')); expect(of('ballast', 'stones')).toBeGreaterThan(of('stone', 'stones'));
  });
  it('takes a few voices only, however long the train', () => {
    for (const drops of [DROPS, Array.from({ length: 12 }, (_, i) => 0.7 + i * 0.07)]) for (const p of many(off(60, 'stone', drops))) {
      const ends = p.map((b) => b.at + PIECES[b.part][b.n][1] / b.rate); for (const b of p) expect(p.filter((o, i) => o.at <= b.at && ends[i] > b.at).length).toBeLessThanOrEqual(11);
      expect(has(p, 'blow').length).toBeLessThanOrEqual(6); expect(Math.max(...p.map((b) => b.level))).toBeLessThan(1);
    }
  });
  it('comes down after a jump by how hard, and once more if that was hard', () => {
    expect(loud(falls(9))).toBeGreaterThan(loud(falls(4)) * 1.4); expect(loud(falls(4))).toBeGreaterThan(loud(falls(1.5)) * 1.4); expect(loud(falls(30))).toBeCloseTo(loud(falls(9)), 1);
    expect(falls(2).every((p) => has(p, 'blow').length === 1)).toBe(true); expect(falls(8).every((p) => has(p, 'blow').length === 2)).toBe(true); expect(loud(falls(6, 'grass'))).toBeLessThan(loud(falls(6)));
  });
  it('comes down when the picture does', () => {
    const flat: Ground = { height: () => 0, touch: () => undefined }, from = (back: number) => ({ x: 0, y: 0, z: back, dx: 0, dz: -1 });
    for (const [l, plan] of [[new Loose(flat, from, 8, 'clear', SL18), SL18], [new Train(flat, from, 8, 'clear', MX3000), MX3000]] as const) {
      expect(l.drops).toHaveLength(plan.axles.length); const down: number[] = [];
      for (let t = 0; t < 2; t += 1 / 120) { l.step(1 / 120, IDLE); plan.axles.forEach(([, d], i) => { if (l.pose(d).y > 0.06) down[i] = t; }); }
      l.drops.forEach((at, i) => expect(Math.abs(at - down[i])).toBeLessThan(0.12));
    }
  });
});

describe('what lies under it', () => {
  const street = [{ w: 8, p: [2000, -3000, 2100, -3000] }];
  it('is setts between the rails of a street, asphalt beside them, stones under a railway and grass out of town', () => {
    expect(onStreet(street, 2050, -3003)).toBe(true); expect(onStreet(street, 2050, -3005)).toBe(false); expect(onStreet([], 0, 0)).toBe(false);
    expect(underfoot(2050, -3001, street, 0.5, true)).toBe('stone'); expect(underfoot(2050, -3001, street, 0.5)).toBe('asphalt');
    expect(underfoot(2050, -3050, street, 0.5, true)).toBe('ballast'); expect(underfoot(2050, -3050, street, 0.5)).toBe('grass'); expect(underfoot(900, 500, [], 1)).toBe('stone');
    expect(underfoot(105, -2350, street, 1, true)).toBe('grass'); // the lawn along the tracks
  });
});

describe('the pieces', () => {
  it('are there, small, long enough, and credited', () => {
    expect(existsSync(`public/${OFF_FILE}`)).toBe(true); expect(statSync(`public/${OFF_FILE}`).size).toBeLessThan(160_000);
    const b = readFileSync(`public/${OFF_FILE}`), at = b.indexOf('mvhd'), seconds = b.readUInt32BE(at + 20) / b.readUInt32BE(at + 16); let end = 0;
    for (const [from, long] of [...Object.values(PIECES).flat(), ...Object.values(LOOPS)]) { expect(from).toBeGreaterThan(end); expect(long).toBeGreaterThan(0.1); end = from + long; }
    expect(end + 0.05).toBeLessThan(seconds); const told = readFileSync('README.md', 'utf8');
    for (const [id, by] of OFF_FROM) { expect(told).toContain(`https://freesound.org/s/${id}/`); expect(told).toContain(by.startsWith('deleted') ? 'a maker who has left' : by); }
  });
});

describe('playing it', () => {
  afterEach(() => vi.unstubAllGlobals());
  function stage(ok = true) {
    const started: { to: unknown; loop?: boolean; stopped?: boolean }[] = [], plain: number[] = [], param = (value = 0) => ({ value, setTargetAtTime(v: number) { this.value = v; } });
    const node = (kind: string) => ({ kind, gain: param(1), frequency: param(), Q: param(), playbackRate: param(1), loop: false, stopped: false, to: undefined as unknown, connect(n: unknown) { this.to = n; return n; }, start() { started.push(this); }, stop() { this.stopped = true; } });
    const ctx = { currentTime: 1, createGain: () => node('gain'), createBiquadFilter: () => node('filter'), createBufferSource: () => node('source'), decodeAudioData: () => Promise.resolve({}) };
    vi.stubGlobal('fetch', () => Promise.resolve({ ok, arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) }));
    const sound = new OffSound(ctx as never, node('crashes') as never, node('body') as never, (l) => plain.push(l)), loops = () => started.filter((s) => s.loop && !s.stopped).length;
    const slide = (v: number, seconds: number) => { for (let t = 0; t < seconds; t += 1 / 60) { ctx.currentTime += 1 / 60; sound.slide(v, 'stone'); } };
    return { ctx, started, plain, sound, loops, slide };
  }
  it('grinds from when it has come down until it lies still, and has no loop running else', async () => {
    const { sound, loops, slide, started } = stage(); await new Promise((r) => setTimeout(r)); expect(sound.ready).toBe(true);
    slide(0, 1); expect(started).toEqual([]);
    sound.leave(off(40), false); slide(11, 0.6); expect(loops()).toBe(0); slide(11, 1); expect(loops()).toBe(2); slide(0, 0.3); expect(loops()).toBe(2); slide(0, 0.5); expect(loops()).toBe(0); slide(5, 0.1); expect(loops()).toBe(2);
  });
  it('is duller in the cab, and there is the plain sound where the file cannot be had', async () => {
    const { sound, started } = stage(); await new Promise((r) => setTimeout(r)); const way = () => new Set(started.splice(0).map((s) => (s.to as { to: { kind: string } }).to.kind));
    sound.land({ hard: 6, level: 1, floor: 'stone' }, true); expect(way()).toEqual(new Set(['filter'])); sound.land({ hard: 6, level: 1, floor: 'stone' }, false); expect(way()).toEqual(new Set(['gain']));
    const bad = stage(false); await new Promise((r) => setTimeout(r)); bad.sound.leave(off(40), false); bad.sound.land({ hard: 6, level: 0.5, floor: 'stone' }, false); bad.slide(9, 2); expect(bad.plain).toHaveLength(2); expect(bad.started).toEqual([]); expect(bad.sound.ready).toBe(false);
  });
});

it('gives the tram a heavier blow at speed, with rubble or metal from what it hits', () => {
  for (const what of ['wall', 'railing', 'vehicle'] as const) {
    const o = new Offs(dice(3)), slow = o.hit(what, 2), fast = o.hit(what, 14);
    expect(fast.map(b => b.part)).toEqual(['blow', what === 'wall' ? 'stones' : 'clash']);
    expect(fast[0].level).toBeGreaterThan(slow[0].level);
    expect(fast[0].rate).toBeLessThan(slow[0].rate);
  }
});
