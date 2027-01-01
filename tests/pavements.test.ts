/** Every street of the town has a raised pavement along both sides, near the lines and away from them, but where one of a few causes leaves no room for it. */
import { beforeAll, describe, expect, it } from 'vitest';
import { DECKS } from '../src/world/decks';
import { allRoads, streetsOf } from '../src/world/plain';
import { sidewalks, Why, type Edge } from '../src/world/sidewalks';
import { pave } from '../src/world/street/bed';
import { net, terrain, town } from './sidewalks.town';

const SIZE = net.chunkSize;
/** Squares near the lines and away from them, spread over the whole map. */
const FAR = ['22_-8', '-1_-9', '0_-9', '-26_-2', '6_3', '9_11', '-14_-6', '13_-9'], NEAR = ['3_-6', '7_-3', '-10_-1', '-1_-1', '3_-2', '0_0', '2_-5', '6_7', '-5_-4', '8_5'];
/** What may leave a side without one: a house or a wall at the very edge, a track, a stop, the next street, a bank, a bridge of its own, land that is paved by hand. */
const CAUSES = [Why.house, Why.island, Why.platform, Why.depot, Why.rails, Why.hand, Why.crossing, Why.bank, Why.slope, Why.bridge];
/** Metres of a side that may be without one for any other reason: the tip of a corner, or where two strips meet. */
const SHORT = 6;

describe('pavements', () => {
  beforeAll(async () => { for (const key of net.chunks) await terrain.load(key); pave(net, (k) => streetsOf(terrain, k)); }, 60000);

  it('run along both sides of the streets without gaps', async () => {
    const bad: string[] = [], told: string[] = [];
    for (const key of [...NEAR, ...FAR]) {
      expect(net.chunks, key).toContain(key);
      const [i, j] = key.split('_').map(Number), mine = (p: Edge): boolean => p.x >= i * SIZE && p.x < (i + 1) * SIZE && p.z >= j * SIZE && p.z < (j + 1) * SIZE; let all = 0, on = 0;
      sidewalks(key, await town(key), (edge, paves) => {
        let gap = 0, why = new Map<Why, number>();
        const end = (p: Edge): void => { const w = [...why].sort((a, b) => b[1] - a[1])[0]; if (gap > SHORT && w && !CAUSES.includes(w[0])) bad.push(`${key}: ${gap.toFixed(1)} m (${Why[w[0]]}) by ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`); gap = 0; why = new Map(); };
        for (let k = 1; k < edge.length; k++) {
          const a = edge[k - 1], b = edge[k], l = b.s - a.s; if (!mine(a) || !mine(b) || !(paves(a) || paves(b))) { end(a); continue; }
          all += l; if (a.on && b.on) { on += l; end(a); continue; }
          const p = a.on ? b : a; if (p.why === Why.hand) all -= l; gap += l; why.set(p.why, (why.get(p.why) ?? 0) + l);
        }
        if (edge.length) end(edge[edge.length - 1]);
      });
      told.push(`${key} ${(all / 1000).toFixed(1)} km ${((100 * on) / all).toFixed(1)} %`);
      // The least of them is 22_-8, 89 %: narrow streets, at their least width already, with houses on the very edge.
      if (on < all * 0.88) bad.push(`${key}: only ${((100 * on) / all).toFixed(1)} % of ${(all / 1000).toFixed(1)} km`);
    }
    console.log(told.join('\n')); expect(bad).toEqual([]);
  });

  it('are left out by the lines no more often than elsewhere', () => {
    // Of the streets with houses on them: a slip in the map's tool once took all of those near the lines for country roads.
    const sum = { near: [0, 0], far: [0, 0] };
    for (const key of net.chunks) {
      const c = terrain.cells.get(key)!, [i, j] = key.split('_').map(Number); if (!c.data) continue; const mine = new Set(c.data.roads);
      for (const r of allRoads(c.data, i * SIZE, j * SIZE)) if (r.t === 'r' && r.w >= 5) { const s = sum[mine.has(r) ? 'near' : 'far']; for (let k = 3; k < r.p.length; k += 2) { const l = Math.hypot(r.p[k - 1] - r.p[k - 3], r.p[k] - r.p[k - 2]); s[0] += l; if (r.n) s[1] += l; } }
    }
    const part = ([all, none]: number[]): number => none / all; console.log(`without: near ${(100 * part(sum.near)).toFixed(1)} % of ${(sum.near[0] / 1000).toFixed(0)} km, far ${(100 * part(sum.far)).toFixed(1)} % of ${(sum.far[0] / 1000).toFixed(0)} km`);
    expect(sum.near[0]).toBeGreaterThan(5e5); expect(part(sum.near)).toBeLessThan(Math.max(0.15, part(sum.far)));
  });

  it('go over the bridges too, raised as on land, and come down only at ends out on a deck', () => {
    let metres = 0;
    for (const d of DECKS) for (const c of d.curbs) {
      const [a] = c.at[0], [b] = c.at[c.at.length - 1], s = (a + b) / 2, k = d.kerb(c, s)!, way = c.side ? 1 : -1; metres += b - a;
      expect(Math.abs(k.at), d.plan.name).toBeLessThan(d.half(s)[c.side]);
      expect(d.raised(s, k.at - way * 0.05), d.plan.name).toBe(0); // the road
      if (b - a > 4 && !d.gaps[c.side].some(([p, q]) => s > p && s < q) && d.half(s)[c.side] - Math.abs(k.at) > 0.6) { expect(d.raised(s, k.at + way * 0.3), d.plan.name).toBeCloseTo(0.12, 3); const q = d.at(s), side = k.at + way * 0.3; expect(d.surface(q.x - q.dz * side, q.z + q.dx * side)! - q.y, d.plan.name).toBeCloseTo(0.12, 1); }
    }
    console.log(`${(metres / 1000).toFixed(1)} km on bridges`); expect(metres).toBeGreaterThan(15000);
  });
});
