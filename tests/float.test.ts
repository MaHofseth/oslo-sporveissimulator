import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Network } from '../src/sim/network';
import { FLOAT, RailPath } from '../src/sim/railpath';
import type { NetworkData } from '../src/map';
import { frames, lay } from '../src/vehicle/plan';

const data = JSON.parse(readFileSync(new URL('../public/map/network.json', import.meta.url), 'utf8')) as NetworkData, net = new Network(data);
const { path: route } = data.lines.find((l) => l.id === '12')!.dirs[0];

describe('the body of a tram, floating over the rails', () => {
  it('stays where it is on a straight track, a slope and a curve', () => {
    const sum = (of: (by: number) => number) => FLOAT.reduce((a, [by, much]) => a + of(by) * much, 0);
    expect(sum(() => 1)).toBeCloseTo(1, 9); expect(sum((by) => by)).toBeCloseTo(0, 9); expect(sum((by) => by * by)).toBeCloseTo(0, 9);
    expect(Math.abs(sum((by) => 20 * (1 - Math.cos(by / 20))))).toBeLessThan(0.01); // the tightest curves are about 20 m
  });
  it('is never far off the rails', () => {
    const path = new RailPath(net, route[0], 40, route); let side = 0, up = 0;
    for (let s = 10; s < path.end - 10; s += 1.7) { const a = path.pose(s), b = path.ride(s); side = Math.max(side, Math.abs((b.z - a.z) * a.dx - (b.x - a.x) * a.dz)); up = Math.max(up, Math.abs(b.y - a.y)); }
    expect(side).toBeLessThan(0.06); expect(up).toBeLessThan(0.015);
  });
  it('shakes the cab of an SL18 far less than the bare track does', () => {
    const path = new RailPath(net, route[0], 60, route), lies = frames();
    // How much the nose nods from one tenth of a second to the next at 50 km/h, beyond what it was doing already.
    const nods = (how: 'pose' | 'ride') => {
      const p: number[] = []; for (let s = 60; s < 3000; s += 1.39) { lay((back) => path[how](s - back), lies); p.push(lies[0].pitch); }
      return Math.sqrt(p.slice(2).reduce((a, v, i) => a + (v - 2 * p[i + 1] + p[i]) ** 2, 0) / (p.length - 2));
    };
    expect(nods('ride')).toBeLessThan(nods('pose') * 0.25);
  });
});
