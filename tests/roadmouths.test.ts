/** The mouths of the streets' tunnels lie in the land: earth over their roofs, no gap between front and slope, and one front for those beside each other. */
import { describe, expect, it } from 'vitest';
import { town } from './clearways';
import { Mesher } from '../src/world/mesh';
import { inside } from '../src/world/index2d';
import { portal, type Front, type Place } from '../src/world/mouths';
import { roofOf, roofs, topOf } from '../src/world/roofs';

const the = town();
/** What is drawn of each: its stone, as points and triangles, and the earth on it. */
const drawn = the.then(({ mouths, place }) => mouths.map((m) => {
  const stone = new Mesher(0, 0), turf = new Mesher(0, 0); let bare: number[] | undefined; const covers: number[][] = [], ok = portal(stone, m, place, turf, (ring, none) => { if (ring) covers.push(ring); bare = none?.ring ?? bare; });
  return { m, ok, stone: stone.part(), earth: turf.part(), bare, covers };
}));
/** Whether a street that is not one of its own lies there on the land over it. */
const over = (place: Place, m: Front) => (x: number, z: number): boolean => (m.of ?? [m]).every((o) => place.ahead!(x, z, o)) && place.height(x, z) > (m.y ?? place.height(m.x - m.dx, m.z - m.dz)) + 1.5;
const name = (m: Front): string => `${m.x.toFixed(0)}, ${m.z.toFixed(0)}`;

describe("the mouths of streets' tunnels", () => {
  it('have one front together where they lie beside each other', async () => {
    const { mouths, place } = await the, off: string[] = []; expect(mouths.filter((m) => m.tubes).length).toBeGreaterThan(8);
    for (const m of mouths) for (const o of mouths) {
      if (m === o || m.dx * o.dx + m.dz * o.dz < 0.9) continue; const f = (o.x - m.x) * m.dx + (o.z - m.z) * m.dz, side = Math.abs((o.z - m.z) * m.dx - (o.x - m.x) * m.dz);
      if (Math.abs(f) < 3 && side < (m.w + o.w) / 2 + 2 && Math.abs(place.height(m.x - m.dx, m.z - m.dz) - place.height(o.x - o.dx, o.z - o.dz)) < 1) off.push(`${name(m)} and ${name(o)}`);
    }
    expect(off).toEqual([]);
  }, 600_000);

  it('have no bare roof wider than a coping', async () => {
    const off: string[] = []; let looked = 0;
    for (const { m, ok, stone, earth, bare } of await drawn) {
      if (!ok || !bare) continue; const { pos, idx } = stone!; let roof = 0; looked++; // the area of all that lies flat behind the front, but for strips no wider than a coping
      for (let t = 0; t < idx!.length; t += 3) {
        const [a, b, c] = [0, 1, 2].map((n) => [0, 1, 2].map((k) => pos[idx![t + n] * 3 + k])), area = Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0])) / 2, long = Math.max(...[[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(p[0] - q[0], p[2] - q[2])));
        if (area > 0.02 && (area * 2) / long > 0.3 && ((a[0] + b[0] + c[0]) / 3 - m.x) * m.dx + ((a[2] + b[2] + c[2]) / 3 - m.z) * m.dz > 1.4) roof += area;
      }
      if (roof > 0.5) off.push(`${name(m)}: ${roof.toFixed(1)} m2`); if (!earth) off.push(`${name(m)}: no earth`);
    }
    expect(looked).toBeGreaterThan(50); expect(off).toEqual([]);
  }, 600_000);

  it('have no gap between the front and the slope, nor beside the roof', async () => {
    const { place } = await the, off: string[] = [];
    for (const { m, ok, stone, earth, bare } of await drawn) {
      if (!ok || !bare || !earth) continue; const top = topOf(roofOf(earth, 0, 0)!), solid = topOf(roofOf(stone, 0, 0)!), out = Math.hypot(bare[2] - bare[0], bare[3] - bare[1]) / 2 - 0.5, [x0, z0] = [(bare[0] + bare[2]) / 2, (bare[1] + bare[3]) / 2], long = Math.hypot(bare[4] - bare[2], bare[5] - bare[3]);
      const at = (a: number, b: number): [number, number] => [x0 + m.dx * a - m.dz * b, z0 + m.dz * a + m.dx * b], wall = (x: number, z: number): boolean => [-0.3, -0.15, 0, 0.15, 0.3].some((d) => solid(x - m.dz * d, z + m.dx * d) !== undefined);
      // Along lines across it: where the earth stops it has come down to the land, or a wall stands there.
      for (let a = 11; a < long - 1; a += 1) for (const s of [-1, 1]) {
        let d = out - 0.2, y = top(...at(a, s * d)); if (y === undefined) continue; while (d < out + 16) { const n = top(...at(a, s * (d + 0.1))); if (n === undefined) break; d += 0.1; y = n; }
        const [x, z] = at(a, s * d), step = y - place.height(x, z); if (step > 0.35 && !wall(...at(a, s * d))) off.push(`${name(m)}: ${step.toFixed(1)} m at ${x.toFixed(0)}, ${z.toFixed(0)}`);
      }
    }
    expect(off).toEqual([]);
  }, 600_000);

  it('have no asphalt of their own streets left on the lid', async () => {
    const { place } = await the, off: string[] = [];
    for (const { m, covers } of await drawn) if (covers.length) for (const o of m.of ?? [m]) {
      let bare = 0; for (let a = 2; a < 5; a += 0.5) for (let b = -o.w / 2 + 1; b < o.w / 2 - 1; b += 0.5) { const x = o.x + o.dx * a - o.dz * b, z = o.z + o.dz * a + o.dx * b; if (place.street(x, z) && !over(place, m)(x, z) && !covers.some((c) => inside(x, z, c))) bare += 0.25; }
      if (bare > 1) off.push(`${name(o)}: ${bare} m2`);
    }
    expect(off).toEqual([]);
  }, 600_000);

  it('leave the streets on top of them their asphalt', async () => {
    const { place } = await the, off: string[] = []; let painted = 0;
    for (const { m, covers, earth } of await drawn) {
      const lid = earth && topOf(roofOf(earth, 0, 0)!); let lost = 0; const top = over(place, m);
      for (let x = m.x - 30; x < m.x + 30; x += 0.5) for (let z = m.z - 30; z < m.z + 30; z += 0.5) if (covers.some((c) => inside(x, z, c))) { painted++; if (place.street(x, z) && top(x, z) && !((lid?.(x, z) ?? -Infinity) > place.height(x, z))) lost += 0.25; } // well within a street that is not one of its own, and not under the earth
      if (lost > 1) off.push(`${name(m)}: ${lost} m2`);
    }
    expect(painted).toBeGreaterThan(1000); expect(off).toEqual([]);
  }, 600_000);

  it('carry whoever walks over them, and nobody in the road before them', async () => {
    const { place } = await the, off: string[] = []; let looked = 0; roofs.open(500);
    for (const { m, ok, earth, bare } of await drawn) {
      if (!ok || !earth || !bare) continue; const [fx, fz] = [(bare[0] + bare[2]) / 2 + m.dx * 9, (bare[1] + bare[3]) / 2 + m.dz * 9]; /* where the front stands, which may be further out than the street's end */ const key = `${Math.floor(m.x / 500)}_${Math.floor(m.z / 500)}`; roofs.add(key, roofOf(earth, 0, 0)); looked++;
      const at = (a: number): [number, number] => [fx + m.dx * a, fz + m.dz * a], road = m.y ?? place.height(...at(-1)), on = (a: number): number => roofs.over(...at(a), place.height(...at(a)));
      if (Math.floor(at(3)[0] / 500) === Math.floor(m.x / 500) && Math.floor(at(3)[1] / 500) === Math.floor(m.z / 500) && on(3) < road + 1.6) off.push(`${name(m)}: ${(on(3) - road).toFixed(1)} m over the road on the roof`);
      if (on(-0.5) > place.height(...at(-0.5)) + 0.01) off.push(`${name(m)}: lifted before the front`);
    }
    roofs.open(500); expect(looked).toBeGreaterThan(50); expect(off).toEqual([]);
  }, 600_000);
});
