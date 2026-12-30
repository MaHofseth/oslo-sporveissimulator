import { describe, expect, it } from 'vitest';
import { MX3000, MX6, SL79, SL95 } from '../src/sim/drives';
import { TRAM } from '../src/sim/tram';
import { inverters } from '../src/vehicle/sl95/sound';
import { MOST_TONES, voiceOf } from '../src/vehicle/voice';

describe('the sound of the SL95', () => {
  it('changes step as in the film: a quick rise, a second at 2000 Hz, then climbs that drop back', () => {
    // Pitches read off the film, at its main tone.
    for (const [main, hz] of [[218, 885], [305, 1246], [430, 2000], [500, 2000], [650, 2035], [775, 2015], [920, 1910], [980, 2045]]) expect(Math.abs(inverters(main).pitch / hz - 1), `${main} Hz`).toBeLessThan(0.03);
    expect(inverters(475).aside).toBeCloseTo(79, 0);
    let last = 0; const drops: number[] = [];
    for (let m = 60; m < 3000; m++) { const { pitch } = inverters(m); expect(pitch).toBeLessThan(m < 1990 ? 2075 : 3300); if (pitch < last - 50) drops.push(m); last = pitch; }
    expect(drops.length).toBe(6); // from the held tone, and from 6 pulses down to 1
  });
  it('is loudest from its motors as it pulls away, and always has as many tones', () => {
    const { tones, rest } = voiceOf(SL95), n = tones(0, 0).length, main = (v: number, w = 1) => tones(v, w)[0];
    for (let v = 0; v < 23; v += 0.1) for (const w of [-1, 0, 1]) { const all = tones(v, w); expect(all.length).toBe(n); for (const [hz, level] of all) expect(Number.isFinite(hz) && level >= 0 && level < 0.1).toBe(true); }
    expect(rest.hum).toHaveLength(3); expect(n + 3).toBeLessThanOrEqual(MOST_TONES); // the hum has room beside them
    expect(main(2)[0]).toBeCloseTo(300, 0); expect(main(2)[1]).toBeGreaterThan(4 * main(4)[1]); expect(main(2, 0)[1]).toBeLessThan(main(2)[1] / 5);
  });
  it('leaves the others as they are', () => {
    const sum = (d: Parameters<typeof voiceOf>[0]) => { const v = voiceOf(d); expect(v.under).toBeUndefined(); return [v.rest, v.roll, v.deep, ...[[1.5, 1], [6, 1], [6, -1], [14, 0.4], [20, 0]].map(([s, w]) => v.tones(s, w).map(([hz, l]) => [+hz.toFixed(3), +l.toFixed(6)]))]; };
    expect([TRAM, SL79, MX3000, MX6].map(sum)).toMatchSnapshot();
  });
});
