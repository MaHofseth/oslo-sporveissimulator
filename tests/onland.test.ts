/** What is paved by hand lies on the streets as they are drawn, and not on the map's own land, which may be a metre off (areas/onland.ts). */
import type { BufferGeometry } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { atOnce } from '../src/breath';
import { TINGHUSET } from '../src/world/areas/bislett/tinghuset';
import { paving } from '../src/world/areas/karljohansgate/paving';
import { CARPETS } from '../src/world/areas/karljohan/squares';
import { draping, OnLand, type Patch } from '../src/world/areas/onland';
import { patches } from '../src/world/areas/youngstorget';
import { drawnFor } from '../src/world/ground';
import { streetsOf } from '../src/world/plain';
import { pave } from '../src/world/street/bed';
import { driven } from '../src/world/street/roads';
import { drawn, net, terrain } from './sidewalks.town';

const SIZE = net.chunkSize, KEYS = ['-1_0', '0_0', '0_1', '1_0', '1_1', '2_0', '2_1'];
/** Metres that it may lie over or under the street; where the ground itself is drawn further off the street's height (up to GROSS in street/laid.ts), no more than that. */
const OFF = 0.05, /** And so much it is lifted at Youngstorget. */ LIFT = 0.03;
const on = new OnLand(terrain), street = (x: number, z: number): boolean => (streetsOf(terrain, `${Math.floor(x / SIZE)}_${Math.floor(z / SIZE)}`) ?? []).some((r) => {
  if (r.t !== 'r' || !driven(r)) return false; const { p } = r;
  for (let i = 3; i < p.length; i += 2) { const ax = p[i - 3], az = p[i - 2], ux = p[i - 1] - ax, uz = p[i] - az, l = ux * ux + uz * uz, f = l ? Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / l)) : 0; if (Math.hypot(ax + ux * f - x, az + uz * f - z) < r.w / 2) return true; }
  return false;
});
type Geo = BufferGeometry;
/** The middle of every triangle, and halfway to its corners. */
function* spots(g: Geo): Generator<[number, number, number]> {
  const p = g.getAttribute('position'), ix = g.getIndex()!;
  for (let i = 0; i < ix.count; i += 3) {
    const c = [0, 1, 2].map((k) => { const n = ix.getX(i + k); return [p.getX(n), p.getY(n), p.getZ(n)] as const; }), m = [0, 1, 2].map((k) => (c[0][k] + c[1][k] + c[2][k]) / 3); yield m as [number, number, number];
    for (const q of c) yield [0, 1, 2].map((k) => (m[k] + q[k]) / 2) as [number, number, number];
  }
}

describe('paving laid by hand', () => {
  beforeAll(async () => { for (const k of KEYS) await terrain.around(k); pave(net, (k) => streetsOf(terrain, k)); atOnce(on.begin()); }, 60000);
  const box = ([x0, z0, x1, z1]: readonly [number, number, number, number]): Patch => ({ p: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], css: '#ffffff' });
  const laid: Record<string, () => Geo[]> = {
    'Karl Johans gate': () => Object.values(atOnce(paving(on.faces))),
    'the squares of the palace and the university': () => CARPETS.map((c) => atOnce(draping(on.faces, [box(c)], 1))),
    Tinghuset: () => [atOnce(draping(on.faces, TINGHUSET.paved!, 4))],
    Youngstorget: () => { const { setts, slabs } = patches(); return [atOnce(draping(on.faces, [...setts, ...slabs].map((p): Patch => ({ p: p.map(([x, z]) => [x, z]), css: '#ffffff' })), 3, LIFT))]; },
  };
  for (const [name, make] of Object.entries(laid)) it(`lies on the streets at ${name}`, () => {
    let n = 0, raw = 0, worst = 0, off = 0; const bad: string[] = [], ground = new Map<string, (x: number, z: number) => number>();
    for (const g of make()) for (const [x, y, z] of spots(g)) {
      const k = `${Math.floor(x / SIZE)}_${Math.floor(z / SIZE)}`; let under = ground.get(k); if (!under) ground.set(k, under = drawnFor(terrain, terrain.cells.get(k)!)); off = Math.max(off, Math.abs(y - under(x, z)));
      if (!street(x, z)) continue; const h = drawn(x, z); n++; raw = Math.max(raw, Math.abs(terrain.height(x, z)! - h)); worst = Math.max(worst, Math.abs(y - h));
      const g = under(x, z); if (Math.abs(y - h) > Math.max(OFF, Math.abs(g - h) + 0.001)) bad.push(`${x.toFixed(1)}, ${z.toFixed(1)}: ${(y - h).toFixed(2)}`);
    }
    console.log(`${name}: ${n} places on streets, at most ${worst.toFixed(3)} m off (the map's land ${raw.toFixed(2)}), ${off.toFixed(4)} off the ground as drawn`);
    expect(bad.slice(0, 20)).toEqual([]); expect(off).toBeLessThan(name === 'Youngstorget' ? LIFT + 0.01 : 0.01); // in one plane with it, or it would flicker
    if (name === 'Karl Johans gate') { expect(n).toBeGreaterThan(300); expect(raw).toBeGreaterThan(0.5); }
  });
});
