import { describe, expect, it } from 'vitest';
import { contrast, lit, PLAIN } from '../src/departure';
import { along, CLEAR, palette, passed, ROAD, SPAN, type Ride } from '../src/outing';
import { lightOf } from '../src/studio';
import { TIMES, WEATHER } from '../src/choice';

const RIDES: Ride[] = ['tram', 'metro', 'van'];

describe('the landscape of free roam on the start menu', () => {
  it('leaves the words at the top of the page to be read, whatever the time and the weather', () => {
    for (const [time] of TIMES) for (const [weather] of WEATHER) {
      const p = palette(time, weather, lit(PLAIN, time, weather), lightOf(time, weather).snow);
      if (weather === 'snow') { for (const name of ['near', 'far', 'cap'] as const) expect(contrast(p[name], lit(PLAIN, time, weather)), `${name}, ${time}: snow, not grass`).toBeGreaterThan(1.2); continue; } // white, and kept below the words: Outing.place
      for (const name of ['spruce', 'birch', 'near', 'far'] as const) expect(contrast(p[name], '#ffffff'), `${name}, ${time} ${weather}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('is white under snow, and only then', () => {
    for (const [time] of TIMES) { const snow = lightOf(time, 'snow').snow, of = (w: 'clear' | 'snow') => palette(time, w, lit(PLAIN, time, w), snow).land; expect(of('snow')).toBe(snow); expect(of('clear')).not.toBe(snow); }
  });
  it.each(RIDES)('has nothing tall in the way, for the %s', (ride) => {
    const all = along(ride); expect(all.length).toBeGreaterThan(300);
    for (const { x, z, kind } of all) {
      expect(Math.abs(z)).toBeLessThanOrEqual(SPAN / 2);
      if (kind === 'spruce' || kind === 'birch' || kind === 'cabin') expect(Math.abs(x)).toBeGreaterThanOrEqual(CLEAR[ride]);
      if (ride === 'van' && (kind === 'tuft' || kind === 'post')) expect(x < ROAD[0] || x > ROAD[1], `${kind} at ${x}`).toBe(true);
    }
  });
  it('has masts for the trams alone, and posts along the road alone', () => {
    const has = (kind: string) => RIDES.filter((r) => along(r).some((t) => t.kind === kind));
    expect(has('pole')).toEqual(['tram']); expect(has('post')).toEqual(['van']);
  });
  it('goes past from the nose to the tail, and comes again', () => {
    expect(passed(10, 5)).toBeCloseTo(15); // the nose is at -z
    for (const z of [-150, 0, 149]) for (const gone of [0, 3, 1e3, 1e5]) { const at = passed(z, gone); expect(Math.abs(at)).toBeLessThanOrEqual(SPAN / 2); expect(passed(z, gone + SPAN)).toBeCloseTo(at, 4); }
  });
  it('has the van on the right side of the road', () => { const middle = (ROAD[0] + ROAD[1]) / 2; expect(middle).toBeLessThan(-1); });
});
