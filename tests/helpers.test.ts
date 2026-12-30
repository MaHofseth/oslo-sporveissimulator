/** More hands while somebody waits for a place: who makes what, what happens when one fails, and that they are let go of. */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NetworkData } from '../src/map';

interface Hand { sent: { type: string; id?: number; key?: string }[]; ended: boolean; onmessage?: (e: { data: object }) => void; onerror?: (e: object) => void }
type Inside = { ready(x: number, z: number): Promise<void>; update(c: THREE.Vector3, dt: number): void; stream(hurry?: number): void; chunks: Map<string, object>; asked: Map<number, { key: string }>; helpers?: object[]; share(): number };

describe('the workers that make the town', () => {
  let hands: Hand[], w: Inside, make: (helpers?: number) => Inside;
  /** A canvas that takes whatever is drawn on it. */
  const blank = (): object => { const c: object = new Proxy({}, { get: (_, k) => (k === 'canvas' ? { width: 8, height: 8 } : k === 'createImageData' || k === 'getImageData' ? (...a: number[]) => { const [x, y] = a.slice(-2); return { width: x, height: y, data: new Uint8ClampedArray(x * y * 4) }; } : () => c), set: () => true }); return { width: 8, height: 8, getContext: () => c }; };
  beforeEach(async () => {
    hands = []; vi.resetModules();
    vi.stubGlobal('Worker', class implements Hand { sent: Hand['sent'] = []; ended = false; constructor() { hands.push(this); } postMessage(m: Hand['sent'][number]) { this.sent.push(m); } terminate() { this.ended = true; } });
    const chunks = Array.from({ length: 81 }, (_, i) => `${(i % 9) - 4}_${Math.floor(i / 9) - 4}`), { World } = await import('../src/world/world');
    vi.stubGlobal('document', { baseURI: 'http://localhost/', createElement: blank });
    make = (helpers) => new World({ chunkSize: 500, chunks, edges: [], nodes: [], stops: [], lines: [], depots: [] } as unknown as NetworkData, { anisotropy: 1, baseUrl: '/', helpers }) as unknown as Inside;
    w = make(2);
  });
  afterEach(() => { vi.unstubAllGlobals(); });
  const chunks = (h: Hand): string[] => h.sent.flatMap((m) => (m.type === 'chunk' ? [m.key!] : []));
  const begin = async (): Promise<void> => { void w.ready(0, 0).catch(() => {}); await vi.waitFor(() => expect(w.asked.size).toBeGreaterThan(0), 120_000); };

  it('are one and no more in the game, on any computer or phone, as each takes some hundred megabytes', async () => {
    hands = []; w = make(); await begin(); w.stream(Infinity); expect(hands).toHaveLength(1); expect(chunks(hands[0]).length).toBeGreaterThan(0);
    const main = readFileSync('src/main.ts', 'utf8'), at = main.indexOf('await World.soon('); expect(main.slice(at, main.indexOf(';', at))).not.toContain('helpers');
  });
  it('takes the worker that was called in while the page still loaded, and says so if that one had failed by then', async () => {
    const { callIn } = await import('../src/crew'); hands = []; callIn(); callIn(); expect(hands).toHaveLength(1);
    w = make(); expect(hands).toHaveLength(1); await begin(); expect(chunks(hands[0]).length).toBeGreaterThan(0);
    hands = []; callIn(); hands[0].onerror!({ message: 'no code' }); w = make(); expect(hands).toHaveLength(1);
    await expect(w.ready(0, 0)).rejects.toThrow('no code');
  });
  it('is one until somebody waits for a place, and then they share the squares, each made once', async () => {
    expect(hands).toHaveLength(1);
    await begin(); expect(hands).toHaveLength(3);
    for (const h of hands) { expect(h.sent[0].type).toBe('init'); expect(chunks(h).length).toBeGreaterThan(0); }
    const all = hands.flatMap(chunks); expect(new Set(all).size).toBe(all.length);
  });
  it('asks the others for what one has left undone that fails, and still has a town if all of them do', async () => {
    await begin(); const lost = chunks(hands[1]);
    hands[1].onerror!({}); expect(hands[1].ended).toBe(true);
    hands[2].onmessage!({ data: { kind: 'broken', message: 'no' } }); expect(hands[2].ended).toBe(true); expect(w.helpers).toHaveLength(0);
    expect([...w.asked.values()].some((a) => lost.includes(a.key))).toBe(false);
    w.asked.clear(); w.stream(Infinity); expect(chunks(hands[0])).toEqual(expect.arrayContaining(lost.slice(0, 1)));
  });
  it('lets the others go some time into the drive, but not while a place is still being got ready', async () => {
    await begin(); const run = (s: number): void => { for (let t = 0; t < s; t += 0.5) w.update(new THREE.Vector3(5000, 0, 5000), 0.5); };
    run(60); expect(hands.some((h) => h.ended)).toBe(false);
    w.share = () => 1; await w.ready(0, 0); run(10); expect(hands.some((h) => h.ended)).toBe(false);
    run(40); expect(hands.map((h) => h.ended)).toEqual([false, true, true]);
  });
});

it('knows where a drive with the van begins before there are any trams for it to meet', () => {
  const main = readFileSync('src/main.ts', 'utf8'), outset = main.slice(main.indexOf('const outset ='), main.indexOf('const world = await World.soon'));
  expect(outset).toContain("mode.kind === 'car'"); expect(outset).not.toContain('meetAt'); // that asks the trams, which come later
  expect(outset.indexOf("mode.kind === 'car' ? places.find")).toBeLessThan(outset.indexOf('where(mode)'));
});
