/** What is put together a little at a time behind the start menu comes out exactly as it does all at once, also when two are at it in turns. */
import { readFileSync } from 'node:fs';
import type * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Pieces } from '../src/breath';
import type { NetworkData } from '../src/map';
import { ownTimes, withMetro } from '../src/sim/metrolines';
import { Network } from '../src/sim/network';
import { metroTimes } from '../src/timepack';
import type { Model } from '../src/vehicle/kinds';

const fnv = (a: ArrayBufferView): number => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let h = 2166136261; for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619); return h >>> 0; };
const shape = (g?: THREE.BufferGeometry): string => (g ? [...Object.keys(g.attributes).sort().map((k) => `${k} ${g.attributes[k].count} ${fnv(g.attributes[k].array as Float32Array)}`), g.index ? fnv(g.index.array as Uint32Array) : '-'].join() : 'none');
const print = (m: Model): string[] => [...m.parts.flatMap((p) => [p.paint, p.lit, p.glass, p.signs, p.panes?.geometry].map(shape)), shape(m.bellows), ...m.leaves.flatMap((l) => [shape(l.paint), shape(l.glass)]), shape(m.trim)];
/** Works at all of them in turns, one piece each. */
function inTurns<T>(all: Pieces<T>[]): T[] {
  const out: T[] = [], left = new Set(all.keys());
  while (left.size) for (const i of left) { const { done, value } = all[i].next(); if (done) { out[i] = value; left.delete(i); } }
  return out;
}

describe('the vehicles', () => {
  beforeAll(() => {
    const pen = new Proxy({} as Record<string | symbol, unknown>, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'createImageData' || k === 'getImageData' ? (...a: number[]) => ({ data: new Uint8ClampedArray((a.at(-1) ?? 1) * (a.at(-2) ?? 1) * 4) }) : () => ({ addColorStop: () => {} })), set: () => true });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) });
    vi.stubGlobal('addEventListener', () => {});
  });
  afterAll(() => { vi.unstubAllGlobals(); });

  it('are the same whether each is built at once or all of them in turns', async () => {
    const load = async () => { vi.resetModules(); const { KINDS, MX6_KIND, drawnAs } = await import('../src/vehicle/kinds'); return [KINDS.sl18, KINDS.sl95, KINDS.sl79, drawnAs('original79'), KINDS.mx3000, MX6_KIND]; };
    const once = (await load()).map((k) => print(k.model())), turns = inTurns((await load()).map((k) => k.soon())).map(print);
    expect(turns).toEqual(once);
    expect(new Set(once.map(String)).size).toBeGreaterThan(4); // they do differ from each other
  }, 60000);
  it('are built once for all who ask, and wait while nobody wants them now', async () => {
    vi.resetModules(); const { KINDS, modelSoon } = await import('../src/vehicle/kinds'); let may = false;
    const quiet = modelSoon(KINDS.sl79, () => may); let there = false; void quiet.then(() => { there = true; });
    await new Promise((done) => setTimeout(done, 200)); expect(there).toBe(false);
    may = true; expect(await quiet).toBe(KINDS.sl79.model()); expect(await modelSoon(KINDS.sl79)).toBe(await quiet);
  }, 60000);
});

it('has the metro run as it does when its trains are driven at the start', () => {
  const read = () => JSON.parse(readFileSync('public/map/network.json', 'utf8')) as NetworkData;
  expect(JSON.parse(JSON.stringify(metroTimes(read())))).toEqual(ownTimes(new Network(withMetro(read()))));
}, 60000);
