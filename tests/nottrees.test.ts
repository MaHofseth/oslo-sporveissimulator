/** What the laser saw in ports, yards and under power lines is not planted as trees (tools/nottrees.mjs). */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ChunkData } from '../src/map';
import { canopyOf } from '../src/world/greenery';
// @ts-expect-error: plain JavaScript
import { PORT, SHOPS, YARD, hang, isThing, signs, useOf } from '../tools/nottrees.mjs';

const N = 9, field = (f: (x: number, z: number) => number): Float32Array => Float32Array.from({ length: N * N }, (_, i) => f((i % N) - 4, Math.floor(i / N) - 4));
const look = (f: (x: number, z: number) => number, h: number): { flat: number; thick: number } => signs(field(f), N, 4, 4, h);
const container = look((x, z) => (Math.abs(x) < 2 && Math.abs(z) < 4 ? 5.2 : 0), 5.2), wire = look((x) => (x === 0 ? 14 : 0), 14), crown = look((x, z) => Math.max(0, 9 - 0.45 * (x * x + z * z)), 9);

describe('what is no tree', () => {
  it('is told by a top as flat as a lid, or with nothing beside it', () => {
    expect(container.flat).toBe(15); expect(wire.thick).toBe(3); expect(crown.flat).toBeLessThan(8); expect(crown.thick).toBe(9);
    expect(isThing({ ...container, h: 5.2, use: YARD })).toBe(true); expect(isThing({ ...wire, h: 14, wired: true })).toBe(true);
    for (const use of [0, SHOPS, YARD]) expect(isThing({ ...crown, h: 9, use })).toBe(false);
  });
  it('is only looked for in ports, in yards and under wires, as trees may be flat or thin too', () => {
    expect(isThing({ ...container, h: 5.2 })).toBe(false); expect(isThing({ ...wire, h: 14 })).toBe(false); expect(isThing({ ...crown, h: 9, use: PORT })).toBe(true);
    expect(isThing({ ...crown, h: 4, use: YARD })).toBe(true); expect(isThing({ ...crown, h: 4, use: SHOPS })).toBe(false); expect(isThing({ ...crown, h: 12, wired: true })).toBe(true);
    expect([{ landuse: 'industrial', industrial: 'port' }, { landuse: 'railway' }, { amenity: 'parking' }, { landuse: 'retail' }, { landuse: 'forest' }].map(useOf)).toEqual([PORT, YARD, YARD, SHOPS, 0]);
    expect([22_000, 47_000, 132_000, 300_000, 420_000].map(hang)).toEqual([4, 4, 4, 12, 12]);
  });
  it('does not grow among the containers of Sjursøya', () => {
    let n = 0; for (const [i, j] of [[2, 6], [3, 6], [2, 7], [3, 7]]) { const t = canopyOf(JSON.parse(readFileSync(`public/map/chunks/${i}_${j}.json`, 'utf8')) as ChunkData, i * 500, j * 500, 500).trees; for (let k = 0; k < t.length; k += 4) if (Math.hypot(t[k] - 1500, t[k + 1] - 3480) < 170) n++; }
    expect(n).toBe(0);
  });
});
