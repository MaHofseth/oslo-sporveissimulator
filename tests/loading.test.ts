/** What happens when a piece of the city fails to load: it is asked for again after a while and not in every picture, and what was built without it is built once more. */
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hurry } from '../src/breath';
import type { ChunkData, NetworkData } from '../src/map';
import { distances } from '../src/reach';
import { KarlJohan } from '../src/world/areas/karljohan';
import { KarlJohansGate } from '../src/world/areas/karljohansgate';
import { Storgata } from '../src/world/areas/storgata';
import { Trondheimsveien } from '../src/world/areas/trondheimsveien';
import { DECKS } from '../src/world/decks';
import type { ChunkResult, Result } from '../src/world/mesh';
import { MetroStructures } from '../src/world/metro/structures';
import { Outlines } from '../src/world/outlines';
import * as platforms from '../src/world/stops/layout';
import { MARK_RANGE } from '../src/world/street/look';
import { town } from '../src/world/structures/town';
import { TOWN } from '../src/world/structures/town/plan';
import { PAUSE, Terrain } from '../src/world/terrain';
import { World } from '../src/world/world';

const hasMap = existsSync('public/map/network.json');
const net: NetworkData = hasMap ? JSON.parse(readFileSync('public/map/network.json', 'utf8')) : undefined!;

/** Chunks that cannot be had now, what has been asked for, and how far the clock has been put on. */
const down = new Set<string>(); let asked: string[] = [], later = 0;
/** What stands in for a chunk's file; without it the real one is read. */
let flat: ((key: string) => ChunkData) | undefined;
const { fetch } = globalThis, clock = performance.now.bind(performance);
beforeEach(() => {
  down.clear(); asked = []; later = 0; flat = undefined;
  const began = clock(); vi.spyOn(performance, 'now').mockImplementation(() => began + later); // stands still but for that, however slow the computer is
  globalThis.fetch = (async (url: string) => {
    const key = /chunks\/(.+)\.json/.exec(url)![1]; asked.push(key);
    if (down.has(key)) return { ok: false, status: 503 };
    return { ok: true, json: async () => flat?.(key) ?? JSON.parse(readFileSync(`public/map/chunks/${key}.json`, 'utf8')) };
  }) as unknown as typeof globalThis.fetch;
});
afterEach(() => { globalThis.fetch = fetch; vi.restoreAllMocks(); vi.unstubAllGlobals(); });
/** Lets everything that has been begun come to its end. */
const settled = async (): Promise<void> => { for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0)); };

describe('a chunk that fails to load', () => {
  const land = (): Terrain => { flat = (key) => ({ terrain: { n: 2, h: Array(9).fill(key === '1_0' ? 5000 : 1000) } }) as unknown as ChunkData; return new Terrain({ chunkSize: 500, chunks: ['20_0', '21_0', '1_0'] } as unknown as NetworkData, ''); };

  it('is not fetched again until a while later, however often it is asked for', async () => {
    const t = land(); down.add('20_0');
    for (let i = 0; i < 50; i++) await expect(t.load('20_0')).rejects.toThrow('20_0');
    expect(asked).toEqual(['20_0']);
    later = PAUSE - 1000; await expect(t.load('20_0')).rejects.toThrow(); expect(asked).toHaveLength(1);
    down.clear(); later = PAUSE + 1000;
    expect((await t.load('20_0')).h[0]).toBe(10); expect(asked).toHaveLength(2);
  });

  it('starts a mapped cell and its neighbours together, once each', async () => {
    const t = land(), pending = t.around('20_0');
    expect(asked.slice().sort()).toEqual(['20_0', '21_0']);
    expect((await pending).key).toBe('20_0');
    expect(asked).toHaveLength(2);
  });

  it('does not let an evicted request put a revisited cell into backoff', async () => {
    const t = land();
    let reject!: (error: Error) => void;
    vi.spyOn(globalThis, 'fetch').mockImplementationOnce(() => new Promise<Response>((_, fail) => { reject = fail; }));
    const old = t.load('20_0');
    t.forget(0, 0, 1);
    reject(new Error('old'));
    await expect(old).rejects.toThrow('old');
    expect((await t.load('20_0')).key).toBe('20_0');
  });

  it('keeps a newer failure in backoff when the evicted request succeeds', async () => {
    const t = land();
    let resolve!: (response: Response) => void;
    vi.spyOn(globalThis, 'fetch').mockImplementationOnce(() => new Promise<Response>((done) => { resolve = done; }));
    const old = t.load('20_0');
    t.forget(0, 0, 1);
    down.add('20_0');
    await expect(t.load('20_0')).rejects.toThrow('503');
    resolve(Response.json(flat!('20_0')));
    await old;
    down.clear();
    await expect(t.load('20_0')).rejects.toThrow('failed a moment ago');
    expect(asked).toEqual(['20_0']);
  });

  it('is told of by its neighbours until it is there', async () => {
    const t = land(); down.add('21_0');
    expect((await t.around('20_0')).h[0]).toBe(10); expect(t.lacks('20_0')).toEqual(['21_0']);
    down.clear(); await t.around('20_0'); expect(t.lacks('20_0')).toEqual(['21_0']);
    later = PAUSE + 1000; await t.around('20_0'); expect(t.lacks('20_0')).toEqual([]);
  });

  it('is put into the land beyond the map once it is there', async () => {
    const t = land(); down.add('1_0');
    const first = await t.load('2_0'); expect(first.h[0]).toBe(0); expect(t.lacks('2_0')).toEqual(['1_0']);
    down.clear(); expect(await t.load('2_0')).toBe(first);
    later = PAUSE + 1000; const [a, b] = await Promise.all([t.load('2_0'), t.load('2_0')]);
    expect(a.h[0]).toBeCloseTo(50, 1); expect(b).toBe(a); expect(t.lacks('2_0')).toEqual([]);
    expect(t.height(1100, 100)).toBeGreaterThan(40); expect(await t.load('2_0')).toBe(a);
  });
});

describe.skipIf(!hasMap)('a part of town whose ground fails to load', () => {
  it.each([['Karl Johans gate', KarlJohansGate, ['0_0', '0_1', '1_0', '1_1', '2_1']], ['Storgata', Storgata, ['2_0', '2_1']]] as const)('asks for all of it once, and later only for what is missing: %s', async (_, Place, keys) => {
    let built: Terrain | undefined;
    const place = Object.assign(Object.create(Place.prototype), { net, build: (t: Terrain) => { built = t; } }) as { started: boolean; start(): Promise<void> };
    down.add(keys[0]);
    for (let i = 0; i < 30; i++) await place.start();
    expect(place.started).toBe(false); await settled(); expect([...asked].sort()).toEqual([...keys]);
    down.clear(); later = PAUSE + 1000; await place.start();
    expect(place.started).toBe(true); expect(asked.slice(keys.length)).toEqual([keys[0]]); expect([...built!.cells.keys()].sort()).toEqual([...keys]);
  });

  it('puts up the letters over Trondheimsveien late rather than never', async () => {
    const place = new Trondheimsveien(net) as unknown as { group: THREE.Group; start(): Promise<void> };
    vi.stubGlobal('document', { createElement: () => blank() }); for (const k of net.chunks) down.add(k);
    await place.start(); await place.start(); const n = asked.length; expect(new Set(asked).size).toBe(n); expect(place.group.children).toHaveLength(0);
    down.clear(); later = PAUSE + 1000; await place.start(); expect(place.group.children).toHaveLength(1);
  });

  it('gives Karl Johan its paving and statues after all', async () => {
    const drawn: string[] = [];
    const karl = Object.assign(Object.create(KarlJohan.prototype), { net, parts: [], missing: false, weather: 'clear', setWeather: () => {}, draw: () => { drawn.push('a'); return new THREE.Group(); } }) as { missing: boolean; update(c: THREE.Vector3): void; settle(net: NetworkData): Promise<void> };
    vi.stubGlobal('document', { createElement: () => blank() });
    down.add('0_0'); await karl.settle(net); expect(karl.missing).toBe(true);
    for (let i = 0; i < 30; i++) { karl.update(new THREE.Vector3()); await settled(); }
    expect(drawn).toEqual([]); expect([...asked].sort()).toEqual(['-1_0', '0_0', '1_0']);
    down.clear(); later = PAUSE + 1000; karl.update(new THREE.Vector3()); await vi.waitFor(() => expect(drawn.length).toBeGreaterThan(1), 120_000);
    expect(karl.missing).toBe(false); expect(asked).toHaveLength(4);
  });

  it('builds the bridges in town only on ground that is there', async () => {
    const all = town(net), d = DECKS.find((q) => TOWN.includes(q.plan))!, at = new THREE.Vector3((d.box[0] + d.box[2]) / 2, 0, (d.box[1] + d.box[3]) / 2);
    const made = (): number => all.group.children.reduce((n, g) => n + g.children.length, 0);
    for (const k of net.chunks) down.add(k);
    const look = async (n: number): Promise<void> => { for (let i = 0; i < n; i++) { all.update(at); await new Promise((r) => setTimeout(r, 0)); } };
    await look(60); expect(new Set(asked).size).toBe(asked.length);
    // Only those made of nothing but tunnel mouths need no ground.
    const without = made(); down.clear(); later = PAUSE + 1000; await look(300); expect(made()).toBeGreaterThan(without);
  });
});

describe.skipIf(!hasMap)('the structures of the metro', () => {
  it('have all the chunks under them, also the one in the middle of a wide one, and know the land wherever they stand', async () => {
    const metro = new MetroStructures(net) as unknown as { sites: { x: number; z: number; r: number }[]; terrain: Terrain; make(s: object): Promise<void> }, size = net.chunkSize;
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {}), wide = metro.sites.filter((s) => s.r + 15 > size / 2);
    expect(wide.length).toBeGreaterThan(0);
    for (const s of wide) { await metro.make(s); expect(metro.terrain.cells.has(`${Math.floor(s.x / size)}_${Math.floor(s.z / size)}`), `${s.x}, ${s.z}`).toBe(true); }
    expect(warned).not.toHaveBeenCalled();
  });
});

/** A canvas that takes whatever is drawn on it. */
function blank(): object {
  const c: object = new Proxy({}, { get: (_, k) => (k === 'canvas' ? { width: 8, height: 8 } : k === 'createImageData' || k === 'getImageData' ? (...a: number[]) => { const [w, h] = a.slice(-2); return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; } : () => c), set: () => true });
  return { width: 8, height: 8, getContext: () => c, transferToImageBitmap: () => ({ width: 8, close() {} }) };
}

describe.skipIf(!hasMap)('the worker that makes the town', () => {
  it('says what a chunk was made without, and makes it anew once that is there', async () => {
    const posted: Result[] = [], self = { postMessage: (m: Result) => { posted.push(m); }, onmessage: undefined as unknown as (e: { data: object }) => void };
    vi.stubGlobal('self', self); vi.stubGlobal('Path2D', class { moveTo() {} lineTo() {} closePath() {} arc() {} rect() {} addPath() {} }); vi.stubGlobal('OffscreenCanvas', class { constructor() { return blank(); } });
    await import('../src/world/chunk.worker');
    const layout = vi.spyOn(platforms, 'layout');
    let id = 0; const ask = async (type: string, key: string): Promise<Result> => { const n = posted.length; self.onmessage({ data: { type, id: ++id, key, weather: 'clear' } }); await vi.waitFor(() => expect(posted.length).toBe(n + 1), 120_000); return posted[n]; };
    self.onmessage({ data: { type: 'init', net, base: '' } });
    expect(layout).toHaveBeenCalledTimes(1); // tracks and road beds use the same platforms
    const chunk = async (): Promise<ChunkResult> => { const r = await ask('chunk', '1_0'); if (r.kind !== 'chunk') throw new Error(JSON.stringify(r)); return r; };
    const pavement = (r: ChunkResult): number => r.parts.filter((p) => p.mat === 'walk').reduce((n, p) => n + p.part.pos.length, 0);
    down.add('2_0'); const first = await chunk(), again = await chunk();
    expect(first.lacks).toEqual(['2_0']); expect(again.lacks).toEqual(['2_0']);
    expect(await ask('chunk', '2_0')).toMatchObject({ kind: 'error', key: '2_0' });
    down.clear(); later = PAUSE + 1000; const whole = await chunk();
    expect(whole.lacks).toBeUndefined();
    // As if nothing had ever been missing.
    self.onmessage({ data: { type: 'forget', x: 1e6, z: 1e6, beyond: 10 } }); const fresh = await chunk();
    expect(pavement(whole)).toBe(pavement(fresh)); expect(whole.walks.quads).toEqual(fresh.walks.quads); expect(first.walks.quads).not.toEqual(whole.walks.quads);
    self.onmessage({ data: { type: 'init', net: {}, base: '' } }); await settled();
    expect(posted.at(-1)).toMatchObject({ kind: 'broken' });
  }, 300_000);
});

describe('the streamed city', () => {
  type Inside = { receive(r: object): void; stream(hurry?: number): void; wanted(n: number): [string, string][]; ready(x: number, z: number, told?: (share: number) => void, within?: number): Promise<void>; update(c: THREE.Vector3, dt: number): void; dropChunk(key: string): void; chunks: Map<string, { group: THREE.Group; old?: object }>; tiles: Map<string, { weather: string }>; group: THREE.Group; queue: unknown[]; anchor?: object; asked: Map<number, object> };
  const size = 400;
  function city(more: object = {}) {
    const sent: { type: string; x?: number; id?: number; key?: string }[] = [];
    const w = Object.assign(Object.create(World.prototype), {
      size, weather: 'clear', fog: 900, focus: [{ x: 50, z: 50 }], asked: new Map(), failed: new Map(), known: new Set(['0_0', '1_0']), nearTrack: new Set(), elsewhere: new Set(), chunks: new Map(), tiles: new Map(),
      queue: [], bare: [], fresh: [], drawn: [], litter: [], solids: [], group: new THREE.Group(), chosen: new Map(), posts: [], opts: { anisotropy: 1, baseUrl: '' }, materials: {}, last: new THREE.Vector3(), speed: new THREE.Vector2(), forgot: new THREE.Vector2(Infinity, 0),
      homes: new Outlines(), tick: 0, calls: 0, id: 0, pictures: 0, received: 0, send: (m: (typeof sent)[number]) => { sent.push(m); }, ...more,
    }) as Inside;
    return { w, sent };
  }
  const part = () => ({ pos: new Float32Array(9), sphere: [0, 0, 0, 1] });
  const chunk = (key: string, more: object = {}) => ({ kind: 'chunk', id: 1, key, weather: 'clear', n: 1, heights: new Float32Array(4), streets: [], ground: part(), texture: { width: 8, closed: false, close() { this.closed = true; } }, walks: { x: 0, z: 0, n: 1, quads: new Float32Array(0), from: new Uint32Array(2), list: new Uint16Array(0) }, parts: [], forests: [], signals: [], lamps: new Float32Array(0), homes: new Float32Array(0), ...more });
  const again = (w: Inside): boolean => w.wanted(500).some(([kind, key]) => kind === 'chunk' && key === '0_0');

  it('asks once more for a chunk made without its neighbour, when that has come, and keeps the first in the picture until then', () => {
    const { w } = city(), first = chunk('0_0', { lacks: ['1_0'] });
    w.receive(first); w.stream(Infinity); w.tiles.set('0_0', { weather: 'clear' }); const was = w.chunks.get('0_0')!;
    later = PAUSE + 1000; expect(again(w)).toBe(false); // it would be made without it again
    w.receive(chunk('1_0')); w.stream(Infinity); expect(again(w)).toBe(true);
    const whole = chunk('0_0'); w.receive(whole); const now = w.chunks.get('0_0')!;
    expect(now).not.toBe(was); expect(was.group.parent).toBe(w.group); expect(first.texture.closed).toBe(false); expect(w.tiles.get('0_0')!.weather).toBe('lost'); w.tiles.clear();
    const run = (): void => { for (let i = 0; i < 4; i++) w.stream(Infinity); }, ground = now.group.children, mask = (m: number): void => { for (const o of ground) o.layers.mask = m; };
    w.stream(Infinity); mask(0); run(); expect(was.group.parent).toBe(w.group); // the new ground still waits for its shader
    mask(1); run(); expect(was.group.parent).toBeNull(); expect(first.texture.closed).toBe(true); expect(now.group.children).toHaveLength(1); expect(whole.texture.closed).toBe(false);
    expect(again(w)).toBe(false);
    const third = chunk('0_0'); w.receive(third); expect(w.chunks.get('0_0')).toBe(now); expect(third.texture.closed).toBe(true);
  });

  it('leaves nothing of either behind when both are dropped, and waits a while when the neighbour is missing once more', () => {
    const { w } = city(), first = chunk('0_0', { lacks: ['1_0'] }), second = chunk('0_0', { lacks: ['1_0'] });
    w.receive(chunk('1_0')); w.receive(first); w.receive(second); expect(again(w)).toBe(false);
    later = PAUSE + 1000; expect(again(w)).toBe(true);
    w.dropChunk('0_0'); w.stream(Infinity); expect(w.group.children).toHaveLength(1); expect(first.texture.closed && second.texture.closed).toBe(true);
  });

  it.each(['chunk', 'paint'])('does not wait for a failed %s during backoff, and retries after it', async (kind) => {
    const here = { x: 200, z: 200 };
    const { w } = city({ limits: { load: 300 }, focus: [here], nearTrack: new Set(['1_1']) });
    if (kind === 'paint') {
      w.receive(chunk('0_0', { weather: 'rain' }));
      w.stream(Infinity);
      w.asked.clear(); // replace the automatically scheduled repaint with the failed request below
      w.tiles.set('1_1', { weather: 'clear' });
    }
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    w.asked.set(99, { kind, key: '0_0' });
    w.receive({ kind: 'error', id: 99, key: '0_0', message: 'offline' });
    expect(w.wanted(100)).not.toContainEqual([kind, '0_0']);
    const progress: number[] = [];
    await w.ready(here.x, here.z, (n) => progress.push(n));
    expect(progress).toEqual([1]);
    later = PAUSE + 1;
    expect(w.wanted(100)).toContainEqual([kind, '0_0']);
  }, 2000);

  it('waits for as much round a place as it is asked for, and for all in sight if nothing is said', async () => {
    const { w } = city({ limits: { load: 1300 } }), missing = (within?: number) => (w as unknown as { share(p: object, within?: number): number }).share({ x: 0, z: 0 }, within) < 1;
    expect(missing()).toBe(true); expect(missing(250)).toBe(true);
    for (const k of ['0_0', '-1_0', '0_-1', '-1_-1']) w.receive(chunk(k)); w.stream(Infinity);
    expect(missing(100)).toBe(false); expect(missing()).toBe(true);
    await w.ready(0, 0, () => {}, 100);
  }, 2000);

  it('begins a drive once all but what the haze hides is there, at any distance and in any weather, and fetches the rest', () => {
    for (const reach of ['near', 'medium', 'far', 'farthest'] as const) for (const weather of ['clear', 'rain', 'snow'] as const) {
      const far = distances(reach, weather), { w } = city({ reach, weather, limits: far }), { enough } = w as unknown as { enough: number };
      expect(enough).toBeLessThan(far.load - 150); expect(enough).toBeGreaterThanOrEqual(Math.min(1550, far.fog * 0.8)); // four fifths of the haze at least, and what lies beyond is asked for as ever:
      expect(w.wanted(5000).filter(([kind]) => kind === 'chunk').length).toBeGreaterThan(Math.PI * (enough / size) ** 2);
    }
  });
  it('asks for more at once while the player waits for the drive, so that the worker is never without work', () => {
    const asks = () => { const { w, sent } = city({ limits: distances('medium', 'clear') }); w.stream(Infinity); return sent.filter((m) => m.type === 'chunk').length; }, before = asks();
    hurry(true); try { expect(asks()).toBeGreaterThan(before); } finally { hurry(false); } expect(asks()).toBe(before);
  });

  it('has far chunks made without sidewalks and painted lines, which show only from close by, and fetches them before they would', async () => {
    const { w, sent } = city({ limits: distances('medium', 'clear'), focus: [{ x: 10, z: 10 }], materials: { walk: {}, mark: {} } }), mark = { ...part(), mark: new Float32Array(12) };
    const off = (key: string): number => { const [i, j] = key.split('_').map(Number), p = (w as unknown as { focus: { x: number; z: number }[] }).focus[0]; return Math.hypot(Math.max(0, i * size - p.x, p.x - (i + 1) * size), Math.max(0, j * size - p.z, p.z - (j + 1) * size)); };
    const details = (): string[] => w.wanted(5000).flatMap(([kind, key]) => (kind === 'detail' ? [key] : []));
    for (let n = 0; n < 60; n++) { w.asked.clear(); w.stream(Infinity); for (const m of sent.splice(0)) if (m.type === 'chunk') { expect(!!(m as { far?: boolean }).far).toBe(off(m.key!) >= MARK_RANGE + 130); w.receive(chunk(m.key!, { id: m.id })); } }
    const key = '2_0', c = w.chunks.get(key) as unknown as { far?: boolean; mark?: THREE.Object3D; group: THREE.Group }; expect(off(key)).toBeGreaterThan(MARK_RANGE + 130); expect(c.far).toBe(true); expect(details()).toEqual([]);
    Object.assign(w, { focus: [{ x: 300, z: 10 }] }); expect(details()).toContain(key); expect(details().every((k) => off(k) < MARK_RANGE + 130)).toBe(true); expect(off(key)).toBeGreaterThan(MARK_RANGE);
    // Nobody arrives where they are missing.
    const share = (x: number): number => (w as unknown as { share(p: object, within: number): number }).share({ x, z: 10 }, 460);
    expect(share(450)).toBeLessThan(1); for (const k of [...w.chunks.keys()]) w.receive({ kind: 'detail', id: 1, key: k, parts: [{ mat: 'walk', part: part() }, { mat: 'mark', part: mark }] }); w.stream(Infinity); w.stream(Infinity); expect(share(450)).toBe(1);
    expect(c.far).toBe(false); expect(c.mark!.parent).toBe(c.group); expect(details()).toEqual([]);
    const many = c.group.children.length; w.receive({ kind: 'detail', id: 1, key, parts: [{ mat: 'mark', part: mark }] }); w.stream(Infinity); expect(c.group.children).toHaveLength(many); // twice is once
    w.dropChunk(key); w.receive({ kind: 'detail', id: 1, key, parts: [{ mat: 'mark', part: mark }] }); expect(w.chunks.has(key)).toBe(false); // too late
  });

  it('gets the squares a start waits for before the sharp ground further off than it waits for', () => {
    const { w } = city({ limits: distances('medium', 'clear') }); let n = 0; const all = (): string[] => w.wanted(5000).map(([kind, key]) => kind + key);
    for (const key of ['0_0', '1_0', '0_1', '1_1']) w.receive(chunk(key, { id: ++n }));
    const off = (id: string): number => { const [i, j] = id.slice(4).split('_').map(Number); return Math.hypot(Math.max(0, i * 100 - 50, 50 - (i + 1) * 100), Math.max(0, j * 100 - 50, 50 - (j + 1) * 100)); };
    const order = (): { near: number; far: number } => { const l = all(), t = l.map((id, i) => ({ id, i })).filter((e) => e.id.startsWith('tile')); return { near: Math.max(...t.filter((e) => off(e.id) < 150).map((e) => e.i)), far: Math.min(...t.filter((e) => off(e.id) > 150).map((e) => e.i)) }; };
    const sharp = new Set<string>(); for (let i = -4; i < 8; i++) for (let j = -4; j < 8; j++) sharp.add(`${i}_${j}`);
    Object.assign(w, { nearTrack: sharp, known: new Set(['0_0', '1_0', '0_1', '1_1', '-1_0', '2_0']), anchor: { x: 50, z: 50, within: 750 } });
    const waiting = order(), l = all(); expect(waiting.far).toBeLessThan(Infinity); expect(l.indexOf('chunk2_0')).toBeGreaterThan(-1); expect(l.indexOf('chunk2_0')).toBeLessThan(waiting.far); expect(waiting.near).toBeLessThan(waiting.far);
    Object.assign(w, { anchor: { x: 50, z: 50, within: 750, since: 0 } }); expect(all().indexOf('chunk2_0')).toBeGreaterThan(order().far); // nearest first again
  });

  it('lets go of a place it got ready a few seconds after, wherever the camera is, but not while it is still loading', async () => {
    const { w, sent } = city({ share: () => 0 }), eye = new THREE.Vector3(5000, 0, 5000), run = (s: number) => { for (let t = 0; t < s; t += 0.1) w.update(eye, 0.1); };
    void w.ready(0, 0); run(20); expect(w.anchor).toBeDefined(); expect(sent.filter((m) => m.type === 'forget')).toEqual([]);
    Object.assign(w, { share: () => 1 }); await w.ready(0, 0); expect(sent.filter((m) => m.type === 'forget')).toMatchObject([{ x: 0 }]);
    run(2); expect(w.anchor).toBeDefined(); run(4); expect(w.anchor).toBeUndefined();
    expect(sent.filter((m) => m.type === 'forget')).toMatchObject([{ x: 0 }, { x: 5000 }]);
  });

  it('says so when its worker cannot begin, rather than wait for ever', async () => {
    const { w } = city(), before = w.ready(0, 0); w.receive({ kind: 'broken', message: 'no script' });
    await expect(before).rejects.toThrow('no script'); await expect(w.ready(900, 0)).rejects.toThrow('no script');
  });

  it('starts the worker before plotting and remembers a failure while the platforms are being laid out', async () => {
    const sent = vi.fn(), terminate = vi.fn();
    let worker: { onerror?: (e: object) => void };
    vi.stubGlobal('Worker', class { constructor() { worker = this as object; } postMessage = sent; terminate = terminate; });
    vi.stubGlobal('document', { baseURI: 'http://localhost/', createElement: () => blank() });
    const map = { chunkSize: 500, chunks: [], edges: [], nodes: [], stops: [], lines: [], depots: [] } as unknown as NetworkData;
    const opts = { anisotropy: 1, baseUrl: '/' };
    const plot = vi.spyOn(platforms, 'plot').mockImplementationOnce(async () => {
      expect(sent).toHaveBeenCalledWith(expect.objectContaining({ type: 'init', net: map }));
      worker.onerror!({ message: 'early failure' });
    });
    const w = await World.soon(map, opts);
    await expect(w.ready(0, 0)).rejects.toThrow('early failure');
    w.dispose();
    plot.mockRejectedValueOnce(new Error('bad platform'));
    await expect(World.soon(map, opts)).rejects.toThrow('bad platform');
    expect(terminate).toHaveBeenCalledTimes(2);
  });

  it('hears of a worker that did not start', async () => {
    const workers: { onerror?: (e: object) => void }[] = [];
    vi.stubGlobal('Worker', class { constructor() { workers.push(this as object); } postMessage() {} }); vi.stubGlobal('document', { baseURI: 'http://localhost/', createElement: () => blank() });
    const w = new World({ chunkSize: 500, chunks: [], edges: [], nodes: [], stops: [], lines: [], depots: [] } as unknown as NetworkData, { anisotropy: 1, baseUrl: '/' });
    workers[0].onerror!({}); await expect(w.ready(0, 0)).rejects.toThrow('did not start');
  });
});
