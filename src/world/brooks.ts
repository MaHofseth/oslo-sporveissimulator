/**
 * Brooks and small rivers as they are painted on the ground. The map has a line and a width for each, but the land is known every 10 m only, so a line may run a few metres up
 * the bank, and as wide as the map has it the water would climb the slope beside it. Here each keeps to the lowest ground close to its line, and is no wider than that is even. No graphics.
 */
import type { ChunkData } from '../map';
import { inside } from './index2d';

type Brook = NonNullable<ChunkData['streams']>[number];
/** Looked at every so many metres along, and as far as that to either side for lower ground. */
const ALONG = 4, BESIDE = 3, ACROSS = 0.5;
/** So much may the ground rise from the middle of the water to its edge; and how narrow it gets at least, both in metres. */
const RISE = 0.3, LEAST = 1.2;
/** What a metre away from the map's line counts as height: on even ground it stays where it is. */
const STAY = 0.05;

/** The brooks of a square. Where the map has the water as an area, too, nothing is moved. */
export function brooks(data: Pick<ChunkData, 'streams' | 'areas'>, height: (x: number, z: number) => number): Brook[] {
  const wet = data.areas.filter((a) => a.t === 'w'), out: Brook[] = [];
  for (const { w, p } of data.streams ?? []) {
    const at: { x: number; z: number; nx: number; nz: number }[] = [];
    for (let i = 2; i < p.length; i += 2) {
      const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / ALONG)); if (l < 0.01) continue;
      for (let k = at.length ? 1 : 0; k <= n; k++) at.push({ x: p[i - 2] + (dx * k) / n, z: p[i - 1] + (dz * k) / n, nx: -dz / l, nz: dx / l });
    }
    if (at.length < 2) { out.push({ w, p }); continue; }
    const kept = at.map(({ x, z }) => wet.some((a) => inside(x, z, a.p))), reach = BESIDE;
    // How far to the side the ground is lowest, evened out along the brook so that it bends as softly as before.
    const low = at.map(({ x, z, nx, nz }, i) => { if (kept[i]) return 0; let best = 0, least = height(x, z); for (let o = ACROSS; o <= reach; o += ACROSS) for (const s of [o, -o]) { const h = height(x + nx * s, z + nz * s) + o * STAY; if (h < least - 0.01) { least = h; best = s; } } return best; });
    const soft = low.map((_, i) => { if (kept[i]) return 0; let sum = 0, n = 0; for (let k = Math.max(0, i - 2); k <= Math.min(low.length - 1, i + 2); k++) { sum += low[k]; n++; } return sum / n; });
    const wide = at.map(({ x, z, nx, nz }, i) => {
      if (kept[i]) return w; const bed = height(x + nx * soft[i], z + nz * soft[i]);
      const edge = (s: number): number => { let o = 0; while (o < w / 2 && height(x + nx * (soft[i] + s * (o + ACROSS)), z + nz * (soft[i] + s * (o + ACROSS))) < bed + RISE) o += ACROSS; return Math.min(o, w / 2); };
      const a = edge(-1), b = edge(1); soft[i] += (b - a) / 2; return Math.max(Math.min(w, LEAST), a + b);
    });
    const q = at.flatMap(({ x, z, nx, nz }, i) => [x + nx * soft[i], z + nz * soft[i]]);
    // One width for all of it, as the painter lays the banks of each piece over the water of the one before: what three quarters of it have room for.
    out.push({ w: kept.every(Boolean) ? w : Math.min(w, Math.round([...wide].sort((a, b) => a - b)[Math.floor(wide.length / 4)] * 2) / 2), p: q });
  }
  return out;
}
