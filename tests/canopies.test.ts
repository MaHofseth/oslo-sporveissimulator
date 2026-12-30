/** Roofs on posts in the town away from the lines: the way their sides face, and where the posts stand. */
import { expect, it } from 'vitest';
import { canopies, posts } from '../src/world/canopies';

const at = { height: () => 10, street: () => false, house: () => false }, SQUARE = [100, 200, 112, 200, 112, 208, 100, 208], BACK = [100, 200, 100, 208, 112, 208, 112, 200];

it.each([['one way round', SQUARE], ['the other', BACK]])('is a closed slab whose sides face outwards, drawn %s', (_, p) => {
  const part = canopies([{ h: 4, p }], 0, 0, at)!, v = (i: number) => [part.pos[i * 3], part.pos[i * 3 + 1], part.pos[i * 3 + 2]], n = part.idx!.length / 3; let volume = 0, up = 0;
  for (let t = 0; t < n; t++) { // the slab alone: what lies above its underside
    const [a, b, c] = [0, 1, 2].map((k) => v(part.idx![t * 3 + k])); if (Math.min(a[1], b[1], c[1]) < 13.69) continue;
    volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; if (a[1] > 13.9 && b[1] > 13.9 && c[1] > 13.9) up += ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) / 2;
  }
  expect(volume).toBeCloseTo(12 * 8 * 0.3, 1); expect(up).toBeCloseTo(96, 1);
});
it.each([[SQUARE], [BACK]])('has its posts inside the edge, and none in a street', (p) => {
  const all = posts(p, at); expect(all.length).toBeGreaterThanOrEqual(4); for (const [x, z] of all) { expect(x).toBeGreaterThan(100.3); expect(x).toBeLessThan(111.7); expect(z).toBeGreaterThan(200.3); expect(z).toBeLessThan(207.7); }
  expect(posts(p, { ...at, street: (x) => x < 106 }).every(([x]) => x >= 106)).toBe(true);
});
it('draws nothing where there is none', () => { expect(canopies([], 0, 0, at)).toBeUndefined(); });
