/** Between the walls of every open cutting the ground that is drawn is its floor, also in a bend sharper than the cutting is wide: no wedge of the land above is left standing in it. */
import { describe, expect, it } from 'vitest';
import { SITES } from '../src/world/land';

/** How far inside the walls of a cutting is looked, and how much higher than its floor what is drawn may lie. */
const INSIDE = 0.4, MOST = 0.3;
type P = [number, number, number];
const holds = (p: P[], x: number, z: number): boolean => { let plus = false, minus = false; p.forEach((a, i) => { const b = p[(i + 1) % p.length], s = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]); if (s > 1e-6) plus = true; if (s < -1e-6) minus = true; }); return !(plus && minus); };

describe('the ground in cuttings', () => {
  it('is their floor from wall to wall, in every bend', () => {
    const wrong = new Set<string>(); let looked = 0;
    for (const site of SITES) {
      const [x0, z0, x1, z1] = site.box, shapes = new Map<string, P[][]>(), key = (x: number, z: number): string => `${Math.floor(x / 5)},${Math.floor(z / 5)}`;
      site.fine(x0, z0, Math.max(x1 - x0, z1 - z0), (x, z) => site.surface(x, z, 0), (p, floor) => { if (floor) return; const k = key(p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length), l = shapes.get(k); if (l) l.push(p as P[]); else shapes.set(k, [p as P[]]); });
      // Between every two cross-sections of an open cutting: the walls run straight from the one to the other.
      for (const cut of site.cuts) for (const { stations: l } of cut.parts.filter((p) => p.open)) for (let i = 1; i < l.length; i++) for (let t = -1; t <= 1; t += 0.25) for (const f of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        const point = (q: (typeof l)[number]): [number, number] => { const o = t * ((t < 0 ? q.l : q.r) - INSIDE); return [q.x - q.dz * o, q.z + q.dx * o]; }, [ax, az] = point(l[i - 1]), [bx, bz] = point(l[i]), x = ax + (bx - ax) * f, z = az + (bz - az) * f, on = site.floor(x, z); if (!on) continue;
        looked++; if ((shapes.get(key(x, z)) ?? []).some((p) => holds(p, x, z) && Math.max(...p.map((c) => c[2])) > on.y + MOST)) wrong.add(`${cut.plan.name} at ${Math.round(x)}, ${Math.round(z)}`);
      }
    }
    expect(looked).toBeGreaterThan(50_000);
    expect([...wrong]).toEqual([]);
  });
});
