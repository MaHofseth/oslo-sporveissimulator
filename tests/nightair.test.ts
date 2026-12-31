import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { TIMES, WEATHER } from '../src/choice';
import { NightAir, panesOf, type Panes } from '../src/nightair';
import { lightOf } from '../src/studio';
import { KINDS, type Kind } from '../src/vehicle/kinds';

const KIND = Object.keys(KINDS) as Kind[], LONG = 1024;
/** How open a side is so many metres back from the nose, seen from right outside the glass. */
const open = (p: Panes, long: number, d: number, side: 0 | 1): number => (p.map.image.data as Uint8Array)[Math.floor(((d + 2) / (long + 4)) * LONG) * 2 + side] / 255;

describe('the light in the air round the menu\'s vehicle', () => {
  it('comes out where each of them has its windows', () => {
    for (const kind of KIND) {
      const { plan } = KINDS[kind], long = plan.sections.at(-1)!.to, p = panesOf(KINDS[kind])!, all = Array.from({ length: 200 }, (_, i) => ((i + 0.5) / 200) * long);
      expect(p.sill, kind).toBeGreaterThan(0.8); expect(p.head, kind).toBeGreaterThan(p.sill + 0.5); expect(p.ceiling, kind).toBeGreaterThan(p.head - 0.3); expect(p.half).toBeGreaterThan(p.lamp);
      for (const side of [0, 1] as const) {
        const share = all.reduce((sum, d) => sum + open(p, long, d, side), 0) / all.length; expect(share, `${kind} ${side}`).toBeGreaterThan(0.25); expect(share, `${kind} ${side}`).toBeLessThan(0.95);
        for (const at of plan.pivots) expect(open(p, long, at, side), `${kind} at ${at}`).toBeLessThan(0.35); // the bellows are shut
      }
    }
  });
  it('is there after dark only, and dust only when nothing falls', () => {
    const air = new NightAir(() => 0.5), p = panesOf(KINDS.sl95), lens = [-0.5, 0.5].map((x) => ({ at: new THREE.Vector3(x, 1, -10), out: new THREE.Vector3(0, 0, -1) }));
    for (const [time] of TIMES) for (const [weather] of WEATHER) {
      const l = lightOf(time, weather), dry = weather === 'clear'; air.fit(20, 2.65, p, lens, 0, l.windows, l.lamps * l.dark, dry);
      expect(air.lit).toBe(time !== 'day'); expect(air.group.children[1].visible).toBe(dry);
      expect(l.aboard.every((v) => (time === 'day' ? v === 1 : v > 1)), time).toBe(true); // and by day the saloon is as it was
    }
  });
});
