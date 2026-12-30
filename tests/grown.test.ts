/** The room shapes are made in is used again for the next one, so nothing of one may turn up in another. */
import { expect, it } from 'vitest';
import { Grown } from '../src/grown';
import { Builder as Landmark } from '../src/world/landmarks/builder';
import { Builder, type V } from '../src/world/stops/geometry';

const fill = (g: Grown<Float32Array>, n: number, from = 0): void => { for (let i = 0; i < n; i++) g.three(from + i * 3, from + i * 3 + 1, from + i * 3 + 2); };

it('keeps every number, however far it grows, and gives just these', () => {
  const g = new Grown(Float32Array); fill(g, 5000); expect(g.length).toBe(15000);
  const all = g.done(); expect(all).toHaveLength(15000); expect(all.every((v, i) => v === i)).toBe(true); expect(all.buffer.byteLength).toBe(60000);
  const next = new Grown(Float32Array); fill(next, 5000, 7); expect(all[0]).toBe(0); expect(all[14999]).toBe(14999); expect(next.done()[0]).toBe(7);
});
it('can be added to and read after it is done, without changing the shape that was made', () => {
  const g = new Grown(Float32Array); fill(g, 1000); const made = g.done(); expect(g.at(5)).toBe(5); g.two(8, 9);
  const other = new Grown(Float32Array), third = new Grown(Float32Array); fill(other, 1000, 50); fill(third, 1000, 60);
  expect(made).toHaveLength(3000); expect(made.every((v, i) => v === i)).toBe(true);
  const more = g.done(); expect(more).toHaveLength(3002); expect([...more.slice(2998)]).toEqual([2998, 2999, 8, 9]); expect(g.done()).toEqual(more);
});
it('never gives the same room to two at a time, nor to another sort of number', () => {
  const a = new Grown(Float32Array); fill(a, 2000); a.done();
  const b = new Grown(Float32Array), c = new Grown(Float32Array), d = new Grown(Uint32Array); fill(b, 2000, 1); fill(c, 2000, 2); d.three(70000, 1, 2);
  const e = new Grown(Float32Array); fill(e, 1500, 3); expect([b, c, e].map((g) => g.done()[0])).toEqual([1, 2, 3]); expect(d.done()).toEqual(Uint32Array.of(70000, 1, 2));
});
it('takes small numbers for the corners where they are enough', () => {
  const quad = (b: Builder, n: number): void => { for (let i = 0; i < n; i++) b.quad([i, 0, 0], [i + 1, 0, 0], [i + 1, 1, 0], [i, 1, 0], [0, 0, 1], '#ff0000'); }, o: V = [0, 0, 0];
  const one = new Builder(o), two = new Builder(o); quad(one, 1000); quad(two, 20000); const g = one.geometry(), h = two.geometry();
  expect(g.index!.array).toBeInstanceOf(Uint16Array); expect(g.index!.count).toBe(6000); expect(h.index!.array).toBeInstanceOf(Uint32Array); expect(Math.max(...h.index!.array.slice(-6))).toBe(79999);
});
it('gives a landmark the same shape each time it is asked', () => {
  const b = new Landmark(); b.box('stone', [0, 0, 4, 3], 0, 5, '#cccccc'); const one = b.geometry('stone'), two = b.geometry('stone');
  expect(b.has('stone')).toBe(true); expect(two.attributes.position.array).toEqual(one.attributes.position.array); expect(two.index!.array).toEqual(one.index!.array);
});
