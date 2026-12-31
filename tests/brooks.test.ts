import { describe, expect, it } from 'vitest';
import { brooks } from '../src/world/brooks';

describe('brooks', () => {
  const line = [0, 0, 40, 0], stream = (w: number) => ({ streams: [{ w, p: line }], areas: [] });
  it('stay where the map has them, as wide as there, on even ground', () => {
    const out = brooks(stream(7), () => 3); expect(out).toHaveLength(1); expect(out[0].w).toBe(7); for (let i = 1; i < out[0].p.length; i += 2) expect(out[0].p[i]).toBeCloseTo(0);
  });
  it('lie at the bottom of a valley beside their line, and no wider than that is even', () => {
    // A valley along z = 2 with sides of 1 in 2.
    const out = brooks(stream(7), (_, z) => Math.abs(z - 2) / 2); expect(out).toHaveLength(1); expect(out[0].w).toBeLessThan(2); for (let i = 1; i < out[0].p.length; i += 2) expect(out[0].p[i]).toBeCloseTo(2, 0);
  });
  it('are left alone where the water is an area of the map, too', () => {
    const lake = { t: 'w' as const, p: [-10, -10, 50, -10, 50, 10, -10, 10], o: [] }, out = brooks({ streams: [{ w: 7, p: line }], areas: [lake] }, (_, z) => Math.abs(z - 3) / 2);
    expect(out).toHaveLength(1); expect(out[0].w).toBe(7); expect(Math.max(...out[0].p.filter((_, i) => i % 2))).toBeCloseTo(0);
  });
});
