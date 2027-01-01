/**
 * The wall behind a metro platform that holds up a road above it (stations.ts HIGH). It is as high as that road, so where the road goes on over the
 * track on a bridge the wall ends under the bridge's roadway: its coping came up through the asphalt as a pale bar. Plain numbers, no graphics.
 */
import { deckHeight } from '../decks';
import type { Platform, Section } from './layout';

/** Metres: from the platform's back to the wall, how thick it is, how far under the road of a bridge it ends, and how closely the edges of a bridge are looked for. */
export const BEFORE = 0.12, THICK = 0.34;
const UNDER = 0.3, STEP = 0.4;
/** A piece of it from a to b, and how high over the rails its top is at both. */
export interface Piece { a: Section; b: Section; ya: number; yb: number }

const mix = (a: Section, b: Section, t: number): Section => { const m = (u: number, v: number): number => u + (v - u) * t; return { ...a, x: m(a.x, b.x), y: m(a.y, b.y), z: m(a.z, b.z), nx: m(a.nx, b.nx), nz: m(a.nz, b.nz), w: m(a.w, b.w), h: m(a.h, b.h), up: m(a.up!, b.up!) }; };
/** The lowest road of a bridge that its top would reach at a place, over the rails there. */
function road(s: Section): number | undefined {
  let low: number | undefined; const top = s.y + s.h + s.up!;
  for (const o of [BEFORE, BEFORE + THICK]) { const y = deckHeight(s.x + s.nx * (s.w + o), s.z + s.nz * (s.w + o), top); if (y !== undefined && (low === undefined || y - s.y < low)) low = y - s.y; }
  return low;
}
export function backWall(run: Platform['runs'][number]): Piece[] {
  const out: Piece[] = [];
  for (let i = 1; i < run.length; i++) {
    const a = run[i - 1], b = run[i]; if (!a.up || !b.up || a.bare) continue;
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / STEP)), at = Array.from({ length: n + 1 }, (_, k) => (k === 0 ? a : k === n ? b : mix(a, b, k / n))), roads = at.map(road), lid = (k: number): number => Math.min(roads[k] ?? Infinity, roads[k + 1] ?? Infinity) - UNDER;
    // In one piece where no bridge begins or ends, and no more than two where one does.
    for (let from = 0, k = 0; k < n; k++) {
      const over = lid(k) < Infinity; if (k + 1 < n && lid(k + 1) < Infinity === over) continue;
      const p = at[from], q = at[k + 1], under = (s: Section, r: number | undefined, other: number | undefined): number => Math.min(s.h + s.up!, over ? (r ?? other ?? Infinity) - UNDER : Infinity);
      out.push({ a: p, b: q, ya: under(p, roads[from], roads[from + 1]), yb: under(q, roads[k + 1], roads[k]) }); from = k + 1;
    }
  }
  return out;
}
