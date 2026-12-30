import { expect, it } from 'vitest';
// @ts-expect-error a tool without types
import { deepWoods } from '../tools/woods.mjs';

const square = (n: number) => ({ buildings: Array(n).fill({}), plain: { h: [] } });
/** 21 by 21 squares of woods, with what is said in some of them. */
const land = (at: Record<string, number>): Map<string, unknown> => new Map(Array.from({ length: 441 }, (_, k) => `${k % 21}_${Math.floor(k / 21)}`).map((k) => [k, square(at[k] ?? 0)]));

it('leaves out only squares more than a kilometre from tracks and houses', () => {
  const out = deepWoods(land({ '10_10': 12 }), 500, new Set(['0_0']), new Set(['20_20'])) as Set<string>;
  for (const k of ['10_10', '12_10', '8_9', '0_0', '2_0', '20_20']) expect(out.has(k), k).toBe(false);
  for (const k of ['13_10', '14_10', '4_0', '19_20', '20_0']) expect(out.has(k), k).toBe(true);
});
it('does not count a lone cabin, and leaves no hole with land all round it', () => {
  expect((deepWoods(land({ '10_10': 2 }), 500, new Set(), new Set()) as Set<string>).size).toBe(441);
  const ring = new Set(Array.from({ length: 21 }, (_, k) => [`${k}_0`, `${k}_20`, `0_${k}`, `20_${k}`]).flat()); expect((deepWoods(land({}), 500, ring, new Set()) as Set<string>).size).toBe(0);
});
