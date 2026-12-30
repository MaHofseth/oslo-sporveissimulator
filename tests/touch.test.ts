/** The lever, the one button and the fingers on a touch screen (src/touch), without a page. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Tram } from '../src/sim/tram';
import { Fingers } from '../src/touch/fingers';
import { CREEPING, DOWN, END, FULL, Hold, placeOf, rests, stepAt, TOP, UP } from '../src/touch/lever';
import { need } from '../src/touch/now';
import { known } from '../src/words';

const UNIT = 15, NEAR = 28;
/** A thumb that comes down at `from` and goes to `to`, px above the middle, as many small moves. Gives the steps it passed. */
function pull(hold: Hold, from: number, to: number): number[] {
  const seen = [hold.step], n = Math.ceil(Math.abs(to - from));
  for (let i = 1; i <= n; i++) { const step = hold.move(from + ((to - from) * i) / n); if (step !== seen.at(-1)) seen.push(step); }
  return seen;
}

describe('the lever', () => {
  it('has a place for every step, in order, with the end well apart', () => {
    const all = Array.from({ length: TOP - END + 1 }, (_, i) => TOP - i), places = all.map(placeOf);
    expect(places).toEqual([...places].sort((a, b) => b - a));
    for (const step of all) expect(stepAt(placeOf(step), step)).toBe(step);
    for (const step of all) expect(stepAt(placeOf(step), 0)).toBe(step);
    expect(placeOf(FULL) - placeOf(END)).toBeGreaterThan(2.5 * (placeOf(-4) - placeOf(-5)));
  });
  it('goes through every step both ways, and never past one', () => {
    const hold = new Hold(0, 0, UNIT, NEAR);
    expect(pull(hold, 0, UP * UNIT)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(pull(hold, UP * UNIT, -DOWN * UNIT)).toEqual([5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6]);
    expect(pull(hold, -DOWN * UNIT, 0)).toEqual([-6, -5, -4, -3, -2, -1, 0]);
  });
  it('does not jump when it is taken by the handle, and comes to a thumb elsewhere', () => {
    for (const off of [-NEAR, -9, 9, NEAR]) expect(new Hold(placeOf(-3) * UNIT + off, -3, UNIT, NEAR).step).toBe(-3);
    expect(new Hold(placeOf(4) * UNIT, -3, UNIT, NEAR).step).toBe(4);
    expect(new Hold(-DOWN * UNIT, 5, UNIT, NEAR).step).toBe(END); // a tap on the red field
  });
  it('sticks at full brake before it goes to the emergency brake, and there before it comes back', () => {
    const hold = new Hold(placeOf(FULL) * UNIT, FULL, UNIT, NEAR), at = placeOf(FULL) * UNIT;
    expect(hold.move(at - 1.9 * UNIT)).toBe(FULL); expect(hold.handle).toBe(placeOf(FULL));
    expect(hold.move(at - 2.1 * UNIT)).toBe(END); expect(hold.handle).toBe(placeOf(END));
    expect(hold.move(at - 1.2 * UNIT)).toBe(END);
    expect(hold.move(at - 0.9 * UNIT)).toBe(FULL);
  });
  it('turns back at once with a thumb that went past an end', () => {
    const hold = new Hold(0, 0, UNIT, NEAR);
    expect(hold.move(900)).toBe(TOP); expect(hold.move(900 - 1.2 * UNIT)).toBe(TOP - 1);
    expect(hold.move(-900)).toBe(END); expect(hold.move(-900 + 2.2 * UNIT)).toBe(FULL);
  });
  it('does not flicker between two steps', () => {
    const between = (placeOf(2) + placeOf(3)) / 2;
    expect(stepAt(between + 0.1, 2)).toBe(2); expect(stepAt(between - 0.1, 3)).toBe(3);
    expect(stepAt(between + 0.3, 2)).toBe(3); expect(stepAt(between - 0.3, 3)).toBe(2);
  });
  it('is never left on power', () => {
    for (let step = 1; step <= TOP; step++) { expect(rests(step, 10)).toBe(1); expect(rests(step, CREEPING / 2)).toBe(-1); }
    for (let step = END; step <= 0; step++) for (const v of [0, 10]) expect(rests(step, v)).toBe(step);
  });
  it('let go of, the tram keeps the speed it has, and after a tap it stands', () => {
    const flat = { end: 1e5, grade: () => 0, curvature: () => 0 } as unknown as ConstructorParameters<typeof Tram>[0];
    const run = (tram: Tram, seconds: number) => { for (let t = 0; t < seconds; t += 1 / 60) tram.step(1 / 60); };
    const tram = new Tram(flat); tram.setNotch(5); run(tram, 6); tram.setNotch(rests(5, tram.v)); run(tram, 3);
    const kept = tram.v; expect(kept).toBeGreaterThan(5); run(tram, 60); expect(Math.abs(tram.v - kept)).toBeLessThan(0.05);
    const tapped = new Tram(flat); tapped.setNotch(5); run(tapped, 0.3); tapped.setNotch(rests(5, tapped.v)); run(tapped, 4); expect(tapped.v).toBe(0);
  });
});

describe('the one button', () => {
  const still = { v: 0, doorsOpen: false, doors: 0, stop: false, stood: 9 };
  it('is what is needed now, and nothing on the way', () => {
    expect(need({ ...still, stop: true })).toBe('open');
    expect(need({ ...still, stop: true, doorsOpen: true, doors: 1 })).toBe('close');
    expect(need(still)).toBe('seat');
    expect(need({ ...still, end: 6 })).toBe('ends'); expect(need({ ...still, end: 6, stop: true })).toBe('open'); expect(need({ ...still, end: 300 })).toBe('seat');
    expect(need({ ...still, v: 8 })).toBeUndefined(); expect(need({ ...still, v: 8, stop: true })).toBeUndefined();
    expect(need({ ...still, stood: 1 })).toBeUndefined(); // a red light
    expect(need({ ...still, v: 2, doorsOpen: true })).toBe('close');
  });
});

describe('the fingers on the picture', () => {
  it('look around with one, and change the distance with two', () => {
    const f = new Fingers();
    expect(f.down(1, 100, 100)).toBe(1); expect(f.move(1, 110, 95)).toEqual({ dx: 10, dy: -5, further: 1 });
    expect(f.down(2, 210, 95)).toBe(2);
    expect(f.move(2, 310, 95)).toEqual({ dx: 0, dy: 0, further: 0.5 }); // spread: nearer
    expect(f.move(1, 210, 95).further).toBe(2);
    f.up(2); expect(f.move(1, 213, 95)).toEqual({ dx: 3, dy: 0, further: 1 }); // no jump
    f.up(1); expect(f.move(1, 0, 0)).toEqual({ dx: 0, dy: 0, further: 1 }); expect(f.count).toBe(0);
  });
});

it('all its words are there in both languages', () => {
  const pad = readFileSync('src/touch/pad.ts', 'utf8'), words = [...pad.matchAll(/word: '([^']+)'|^\s*\['\w+', '([^']+)'|, \['\w+', '([^']+)'|words\('([^']+)'\)|\['\.[\w-]+', '([^']+)'\]/gm)].map((m) => m.slice(1).find(Boolean)!);
  expect(words.length).toBeGreaterThan(18);
  expect(words.filter((w) => !known(w))).toEqual([]);
});
