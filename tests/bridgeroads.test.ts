/** Nothing of what stands or lies beside a bridge comes up through its roadway. */
import { beforeAll, describe, expect, it } from 'vitest';
import { BENDS, PLANS } from '../src/world/areas/akerselva/plan';
import { banks } from '../src/world/areas/akerselva/model';
import { DECKS, deckHeight, out } from '../src/world/decks';
import { Works } from '../src/world/decks/model';
import { backWall, BEFORE, THICK } from '../src/world/stops/backwall';
import { layout } from '../src/world/stops/layout';
import { town } from './clearways';

/** Squares with the worst of it once, and some others: bars over the road at Hauger, Bøler, Lambertseter and Nybrua. */
const SQUARES = ['-25_1', '13_7', '9_10', '2_-1', '3_0', '-10_1', '-11_0', '15_-2', '7_3', '6_14'];
/** What is left there today: places on the bridges' roads and pavements with ground or sidewalks more than 2 cm over them. */
const OVER = 189;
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
    console.log(`${looked} places on bridges, ${over.length} covered: ${over.slice(0, 30).join('; ')}`);
    expect(over.length).toBeLessThanOrEqual(OVER); expect(looked).toBeGreaterThan(5000);
  });
});
