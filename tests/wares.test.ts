/** What lies in a shop's windows goes with the name over them. */
import { describe, expect, it } from 'vitest';
import { GLASS, under, wares } from '../src/world/areas/karljohansgate/textures';
import { NAMES } from '../src/world/areas/frogner/textures';
import { KINDS } from '../src/world/landmarks/builder';

/** The names of the pictures that some windows get. */
const seen = (at: Parameters<typeof under>[0], xs: number[]) => { const pick = under(at); return xs.map((x) => { const c = pick(x); expect(c && KINDS.has(c)).toBeFalsy(); return c && Object.entries(GLASS).find(([, g]) => g.every((v, i) => v === c[i]))![0]; }); };

describe('shop windows', () => {
  it('have bread at a baker, not shoes', () => {
    expect(wares('BAKERI')![0]).toBe('deli'); expect(wares('ÅPENT BAKERI')).toBe(wares('BAKERI')); expect(wares('KAFÉ')![0]).toBe('cafe'); expect(wares('BOKHANDEL')![0]).toBe('books'); expect(wares('SKOMAKER')![0]).toBe('shoes'); expect(wares('BANK')).toBeUndefined();
    const FOOD = ['deli', 'cafe', 'bistro', 'greens', 'shade']; for (const name of NAMES) if (/BAKERI|KAFÉ|RESTAURANT|VINBAR|KOLONIAL/.test(name)) for (const p of wares(name)!) expect(FOOD).toContain(p);
    for (const name of NAMES) if (wares(name)) expect(new Set(wares(name)).size).toBeGreaterThan(1);
  });
  it('take the nearest name that hangs over them, and differ from the one beside them', () => {
    expect(seen([['BAKERI', 4], ['SKOMAKER', 12]], [2.2, 6.6, 10, 14, 30])).toEqual(['deli', 'cafe', 'shoes', 'bags', undefined]);
    expect(seen([['BAKERI', 4], ['KAFÉ', 10], ['BAKERI', 16]], [2, 5, 8, 11, 14, 17])).toEqual(['deli', 'cafe', 'bistro', 'shade', 'deli', 'cafe']);
  });
});
