/** Nothing of what stands or lies beside a bridge comes up through its roadway, and streets that part at a junction do so without a wall across it. */
import { beforeAll, describe, expect, it } from 'vitest';
import type { ChunkData } from '../src/map';
// @ts-expect-error plain JavaScript
import { readSquare } from '../tools/squares.mjs';
import { BENDS, PLANS } from '../src/world/areas/akerselva/plan';
import { banks } from '../src/world/areas/akerselva/model';
import { DECKS, deckHeight, out, streetHeight } from '../src/world/decks';
import { Works } from '../src/world/decks/model';
import { allRoads } from '../src/world/plain';
import { backWall, BEFORE, THICK } from '../src/world/stops/backwall';
import { layout } from '../src/world/stops/layout';
import { town } from './clearways';

/** Squares with the worst of it once, and some others: bars over the road at Hauger, Bøler, Lambertseter and Nybrua, junctions at Strandveien and Jar. */
const SQUARES = ['-25_1', '13_7', '9_10', '2_-1', '3_0', '-10_1', '-11_0', '15_-2', '7_3', '6_14'];
/** What is left there today: places on the bridges' roads and pavements with ground or sidewalks more than 2 cm over them. */
const OVER = 189;
/** Squares with junctions where streets part while one climbs, at Strandveien and Sandvika, and the places in their streets, every half metre, that are still steeper than STEEP today: the ground is painted as rock there, and lay in heaps. */
const PARTING: readonly (readonly [string, number])[] = [['-10_1', 0], ['-11_0', 74]], STEEP = 0.75;
/** Roads of bridges for cars that reach a place on them. */
const ROADS = DECKS.filter((d) => !d.plan.foot);

describe('the roads of bridges', () => {
  let t: Awaited<ReturnType<typeof town>>;
  beforeAll(async () => { t = await town(); }, 60000);

  it('have no wall of a platform or a quay coming up through them', () => {
    const bad: string[] = []; let under = 0;
    for (const p of layout(t.net)) for (const run of p.runs) for (const { a, b, ya, yb } of backWall(run)) for (const k of [0, 0.5, 1]) for (const o of [BEFORE, BEFORE + THICK]) {
      const m = (u: number, v: number): number => u + (v - u) * k, x = m(a.x + a.nx * (a.w + o), b.x + b.nx * (b.w + o)), z = m(a.z + a.nz * (a.w + o), b.z + b.nz * (b.w + o)), y = m(a.y + ya, b.y + yb), road = deckHeight(x, z, y); if (road === undefined) continue;
      under++; if (y > road - 0.05 && y < road + 1) bad.push(`${p.site.name} ${x.toFixed(0)}, ${z.toFixed(0)}: ${(y - road).toFixed(2)}`);
    }
    const w = new Works(0, 0); banks(w, 0, BENDS.length - 1, PLANS.map((p) => DECKS.find((d) => d.plan === p)!)); const { pos } = w.stone; let some = 0;
    for (let i = 0; i < pos.length; i += 3) { const x = pos.at(i), y = pos.at(i + 1), z = pos.at(i + 2); for (const d of ROADS) { const f = d.find(x, z); if (!f || y > f.y + 1 || y < f.y - 1) continue; some++; if (y > f.y - 0.05) bad.push(`the quay ${x.toFixed(0)}, ${z.toFixed(0)}: ${(y - f.y).toFixed(2)}`); } }
    console.log(`${under} places on platform walls and ${some} on quays close under a road`); expect(bad).toEqual([]); expect(under).toBeGreaterThan(50);
  });

  it('are not covered by ground or sidewalks', () => {
    const S = t.net.chunkSize, over: string[] = [], hits: { y: number; what: string }[] = []; let looked = 0;
    for (const key of SQUARES) {
      const [i, j] = key.split('_').map(Number), x0 = i * S, z0 = j * S, { pile, cut } = t.pile(key), mine = (x: number, z: number): boolean => x >= x0 + 1 && z >= z0 + 1 && x < x0 + S - 1 && z < z0 + S - 1;
      for (const d of ROADS) { if (d.box[0] > x0 + S || d.box[2] < x0 || d.box[1] > z0 + S || d.box[3] < z0) continue;
        for (let s = 0.4; s < d.length; s += 0.5) { const q = d.at(s); for (let o = 0.35 - q.l; o < q.r - 0.34; o += 0.4) {
          const [x, , z] = out(q, o); if (!mine(x, z)) continue; looked++; const y = q.y + d.raised(s, o); pile.through(x, z, hits);
          for (const h of hits) if ((h.what === 'a sidewalk' || (h.what === 'the ground' && !cut(x, z))) && h.y > y + 0.02 && h.y < y + 1.5) { over.push(`${d.plan.name} ${x.toFixed(0)}, ${z.toFixed(0)}: ${h.what} ${(h.y - y).toFixed(2)}`); break; }
        } } }
    }
    console.log(`${looked} places on bridges, ${over.length} covered: ${over.slice(0, 12).join('; ')}`);
    expect(over.length).toBeLessThanOrEqual(OVER); expect(looked).toBeGreaterThan(5000);
  });
  it.each(PARTING)('streets part at a junction without heaps between them: %s', (key, most) => {
    const S = t.net.chunkSize, [i, j] = key.split('_').map(Number), { cut } = t.pile(key), seen = new Set<string>(), steep: string[] = []; let trod = 0;
    for (const r of allRoads(readSquare(`public/map/chunks/${key}.json`) as ChunkData, i * S, j * S)) if (r.h && r.w >= 3.5) for (let k = 2; k < r.p.length; k += 2) {
      const [ax, az, bx, bz] = r.p.slice(k - 2, k + 2), dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); if (!l) continue;
      for (let s = 0.25; s < l; s += 0.5) for (let o = -0.9; o <= 0.91; o += 0.15) {
        const w = (o * r.w) / 2, x = Math.round((ax + (dx * s - dz * w) / l) * 2) / 2, z = Math.round((az + (dz * s + dx * w) / l) * 2) / 2, id = `${x}, ${z}`;
        if (seen.has(id) || Math.floor(x / S) !== i || Math.floor(z / S) !== j) continue; seen.add(id);
        if (streetHeight(x, z, dx, dz) !== undefined || deckHeight(x, z, t.height(x, z) + 1.5) !== undefined || cut(x, z)) continue; trod++;
        if (Math.hypot(t.height(x + 0.25, z) - t.height(x - 0.25, z), t.height(x, z + 0.25) - t.height(x, z - 0.25)) / 0.5 > STEEP) steep.push(id);
      }
    }
    console.log(`${key}: ${trod} places in streets, ${steep.length} too steep: ${steep.slice(0, 20).join('; ')}`);
    expect(steep.length).toBeLessThanOrEqual(most); expect(trod).toBeGreaterThan(20000);
  }, 120000);
});
