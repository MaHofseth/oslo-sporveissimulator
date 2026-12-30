import { describe, expect, it } from 'vitest';
import { CarryOn, placed } from '../src/carryon';
import { glide } from '../src/sound/glide';

const DT = 1 / 60;
const game = (...names: string[]) => {
  const used: string[] = [], told: unknown[] = [], carry = new CarryOn(names.map((n) => () => { used.push(n); }), (e) => told.push(e));
  const pictures = (seconds: number, bad: (i: number) => boolean) => { for (let i = 0; i < seconds / DT; i++) { carry.part(() => { if (bad(i)) throw new Error('again'); }); carry.done(DT); } };
  return { used, told, carry, pictures };
};

describe('a picture that goes wrong', () => {
  it('does not stop the next one, nor what else belongs to it', () => {
    const { carry, told, used } = game('rescue'), done: string[] = [];
    expect(carry.part(() => { throw new Error('first'); })).toBe(false); expect(carry.part(() => done.push('second'))).toBe(true); carry.done(DT);
    expect(done).toEqual(['second']); expect(String(told[0])).toContain('first'); expect(used).toEqual([]);
  });
  it('is let pass while it is only a few, as when a house falls', () => { const g = game('rescue'); g.pictures(0.5, () => true); g.pictures(60, (i) => i % 100 === 0); expect(g.used).toEqual([]); });
  it('is put right once if it goes on and on, and more thoroughly if that is no help', () => {
    const g = game('rescue', 'menu'); g.pictures(1.5, () => true); expect(g.used).toEqual(['rescue']); g.pictures(1, () => true); expect(g.used).toEqual(['rescue', 'menu']);
    g.pictures(60, () => true); expect(g.used).toEqual(['rescue', 'menu']); // and then no more, but it still tries
  });
  it('is put right also when only every other one goes wrong, as with two mirrors by turns', () => { const g = game('rescue'); g.pictures(5, (i) => i % 2 === 0); expect(g.used).toEqual(['rescue']); });
  it('counts by the time and not the number, so that a slow computer does not wait longer', () => {
    const g = game('rescue'); for (let i = 0; i < 11; i++) { g.carry.part(() => { throw new Error('slow'); }); g.carry.done(0.1); } expect(g.used).toEqual(['rescue']);
  });
  it('is left alone if it is something the drive can go on without, such as a mirror', () => {
    const { carry, used, told } = game('rescue', 'menu'); for (let i = 0; i < 20 / DT; i++) { carry.part(() => carry.spare(() => { throw new Error('mirror'); })); carry.done(DT); }
    expect(used).toEqual([]); expect(told.length).toBeGreaterThan(0);
  });
  it('is forgotten once all has been well for a while', () => { const g = game('rescue', 'menu'); g.pictures(1.5, () => true); g.pictures(30, () => false); g.pictures(1.5, () => true); expect(g.used).toEqual(['rescue', 'rescue']); });
  it('may go wrong while it is put right, too', () => {
    const told: unknown[] = [], carry = new CarryOn([() => { throw new Error('rescue'); }], (e) => told.push(e));
    expect(() => { for (let i = 0; i < 200; i++) { carry.part(() => { throw new Error('again'); }); carry.done(DT); } }).not.toThrow(); expect(told.map(String)).toContain('Error: rescue');
  });
});
it('nobody goes on from a place that is no number', () => {
  expect(() => placed('tram', 1, 0, -3)).not.toThrow(); expect(() => placed('tram', 1, NaN)).toThrow('tram'); expect(() => placed('van', Infinity)).toThrow('van');
});
it('no sound is asked for that is no number, as the browser would refuse it with an error in every picture', () => {
  const asked: number[] = [], level = { setTargetAtTime: (to: number) => { if (!Number.isFinite(to)) throw new TypeError('non-finite'); asked.push(to); } } as unknown as AudioParam;
  glide(level, 0.5, 0, 0.1); expect(() => glide(level, NaN, 1, 0.1)).not.toThrow(); glide(level, 0.7, 2, 0.1); expect(asked).toEqual([0.5, 0.7]);
});
