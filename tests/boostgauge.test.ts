import { describe, expect, it } from 'vitest';
import { Tram } from '../src/sim/tram';
import { paintLive, type Extras, type Shown } from '../src/vehicle/cab/screens';

/** The words on the screens, with their colours. */
function read(set: Partial<Tram>): Map<string, string> {
  const said = new Map<string, string>(), any: any = new Proxy({} as Record<string, unknown>, { get: (o, k: string) => (k in o ? o[k] : k === 'fillText' ? (t: string) => said.set(t, String(o.fillStyle)) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 9 }) : () => {}), set: (o, k: string, v) => { o[k] = v; return true; } });
  const tram = Object.assign(new Tram({ pose: () => ({ x: 0, y: 0, z: 0, dx: 0, dz: -1 }), grade: () => 0, curvature: () => 0, limit: () => 50, length: 1e4 } as never), { doorsOpen: false, doors: 0 }, set);
  paintLive(any, tram, { limit: 50, doorSide: 1, line: '12', text: 'Kjelsås', fleet: '401' } as Shown, { stopView: false, high: false, indicator: 0, blink: false, pantograph: true, talking: false } as Extras);
  return said;
}

describe('the gauge for the pull in the cab', () => {
  it('turns red and gives up counting in a super boost', () => {
    expect(read({}).has('9000+')).toBe(false); expect(read({}).get('kW')).toBe('#c9d0d6');
    expect(read({ boost: true }).get('9000+')).toBe('#ff4a35'); expect(read({ boost: true }).get('kW')).toBe('#ff4a35');
  });
  it('says nothing of the kind with the doors open or against the super brake, where the boost does nothing', () => {
    expect(read({ boost: true, doorsOpen: true }).has('9000+')).toBe(false); expect(read({ boost: true, superbrake: true }).has('9000+')).toBe(false);
  });
});
