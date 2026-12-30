import { describe, expect, it } from 'vitest';
import { noted, type Note } from '../src/blackbox';

describe('what is noted when something goes wrong', () => {
  const add = (notes: Note[], what: string, i: number, where?: string) => noted(notes, what, `t${i}`, { where, after: i });
  it('counts the same thing instead of filling up with it', () => {
    let notes: Note[] = add([], 'first', 0);
    for (let i = 1; i <= 500; i++) notes = add(notes, 'again and again', i, 'in the loop');
    expect(notes.map((n) => [n.what, n.times])).toEqual([['first', 1], ['again and again', 500]]);
    expect(notes[1]).toMatchObject({ at: 't1', last: 't500', after: 1 });
  });
  it('tells the same words from two places apart', () => expect(add(add([], 'x', 1, 'a'), 'x', 2, 'b')).toHaveLength(2));
  it('keeps the newest', () => {
    let notes: Note[] = [];
    for (let i = 0; i < 50; i++) notes = add(notes, `n${i}`, i);
    expect(notes).toHaveLength(20);
    expect(notes.at(-1)!.what).toBe('n49');
  });
});
