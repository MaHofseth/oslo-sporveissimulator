import { expect, it } from 'vitest';
import { Filed } from '../src/filed';

const all = (f: Filed, square: number): number[] => { const out: number[] = []; for (let e = f.from(square); e >= 0; e = f.after(e)) out.push(f.thing(e)); return out; };
it('finds what lies in a square, in the order it was filed, however much there is', () => {
  const f = new Filed(), plain = new Map<number, number[]>();
  for (let i = 0; i < 5000; i++) for (const s of [i % 37, (i * 7) % 53 + 100, 2 ** 40]) { f.add(s, i); plain.set(s, [...plain.get(s) ?? [], i]); }
  f.close(); for (const [s, l] of plain) { expect(f.has(s)).toBe(true); expect(all(f, s)).toEqual(l); }
  expect(f.has(99)).toBe(false); expect(all(f, 99)).toEqual([]);
});
