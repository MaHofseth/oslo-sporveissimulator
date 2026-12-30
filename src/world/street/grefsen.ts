/**
 * The ground at Grefsen stasjon, which the map has as open track in grass: the rails lie in stone setts from the lights at Storoveien to the northern way out of
 * the depot, and in asphalt along the park Muselunden to Sinsenkrysset; the yard of the railway station is asphalt. From photographs (Wikimedia Commons, 2007 to
 * 2016) and outlines in OpenStreetMap. Hedges as in muselunden.ts. No graphics: ground.ts and street/marks.ts draw it.
 */
import type { ChunkData } from '../../map';
import { inside } from '../index2d';

/** The middle of the setts, x and z, and half as wide: over both tracks, and under the edges of the platforms. */
export const SETTS = { p: [2939.8, -2790, 2946.3, -2760, 2952.2, -2740, 2960.5, -2710, 2969.1, -2680, 2977.9, -2650, 2986.1, -2620, 2991.7, -2600, 3001, -2570, 3009.2, -2544], w: 3.6 } as const;
/** A line so far to the west of another that runs from north to south; to the east if less than nothing. */
const west = (p: readonly number[], by: number): number[] => p.flatMap((v, i) => {
  if (i % 2) return []; const a = Math.max(0, i - 2), b = Math.min(p.length - 2, i + 2), dx = p[b] - p[a], dz = p[b + 1] - p[a + 1], l = Math.hypot(dx, dz);
  return [v - (dz * by) / l, p[i + 1] + (dx * by) / l];
});
const ring = (p: readonly number[], w: number): number[] => { const back = west(p, w); return [...west(p, -w), ...Array.from({ length: back.length / 2 }, (_, i) => back.slice(back.length - 2 - i * 2, back.length - i * 2)).flat()]; };
/** At both ways into the depot the setts go on to its yard. */
const GATES = [[2944.6, -2768, 2946.3, -2760, 2952.2, -2740, 2953.9, -2734], [2988.3, -2612, 2991.7, -2600, 3000.4, -2572]].map((p) => ({ p: west(p, -4.35), w: 0.85 }));
/** All setts: lines, and half as wide as they are. */
export const STONES: readonly { p: readonly number[]; w: number }[] = [SETTS, ...GATES];
/** Where rails lie in paving: the setts, and the asphalt round both tracks past the park. */
export const RAILS: readonly number[][] = [
  ring(SETTS.p, SETTS.w),
  [3005.5, -2545.4, 3009.6, -2532.1, 3014.5, -2514.8, 3017.1, -2505.1, 3028.3, -2460.5, 3033.1, -2443.1, 3039.8, -2420, 3044.5, -2404.7, 3050.6, -2385.6, 3057.8, -2364.8, 3062, -2353.5, 3065.9, -2344.2, 3070.2, -2335.1, 3076.8, -2322.6, 3082, -2313.9,
    3087.6, -2305.6, 3094.8, -2295.9, 3101.1, -2288, 3109, -2278.9, 3115, -2282.3, 3104.7, -2294.5, 3098.6, -2302.2, 3093.9, -2308.7, 3088.3, -2316.9, 3083.2, -2325.4, 3077.4, -2335.8, 3072.2, -2346.6, 3068.4, -2355.7, 3064.2, -2366.9, 3056.5, -2389.6,
    3050.3, -2408.6, 3045.1, -2425.8, 3035.8, -2458.5, 3024, -2505.1, 3020.5, -2518.7, 3017.1, -2530.2, 3012.3, -2545.5],
  ...GATES.map(({ p, w }) => ring(p, w)),
];
/** The yard round the station building, from the platform to the wall under the motorway. */
export const YARD: readonly number[] = [2908.5, -2669.1, 2916.1, -2643.3, 2926.6, -2598.3, 2930.2, -2595.1, 2937.7, -2563.5, 2944, -2536, 2948.5, -2535, 2954.5, -2552, 2958.5, -2566, 2956.5, -2590, 2952, -2606, 2944.5, -2609, 2934, -2609, 2925.2, -2642, 2916, -2671];
/** Where people wait for the buses, at the ramp up from Storoveien and on the other side of the motorway. */
export const HALTS: readonly number[][] = [[2997.4, -2551.9, 2999, -2552.3, 3001.1, -2544.6, 3003.4, -2535.1, 3001.4, -2534.8], [2985.7, -2480.4, 2978.6, -2512, 2975.8, -2511.4, 2982.9, -2479.8]];
/** Hedges beyond the platforms: before the parapet towards the motorway, and the bushes at the end of the depot's lawn. */
export const HEDGES: readonly NonNullable<ChunkData['hedges']>[number][] = [
  { h: 1, w: 0.3, p: [2973.19, -2649.21, 2971.28, -2655.98, 2969.32, -2662.74, 2967.33, -2669.47, 2965.31, -2676.23, 2963.33, -2683.12] },
  { h: 1.7, w: 0.7, p: [2976.59, -2672.43, 2974.59, -2679.18, 2972.62, -2685.92] },
];

// Trondheimsveien from the junction at Carl Berners plass to the lawn. The lanes are too far apart to cover the tracks.
const SINSEN = ring([2887.9, -1814.2, 2897, -1832, 2907, -1849.4, 2918, -1866, 2929.9, -1882.2, 2942.4, -1897.9, 2955.2, -1913.3, 2959.3, -1918], 3.5);
const X0 = 2880, X1 = 3120, Z0 = -2800, Z1 = -1810;
/** Whether a tram's track here lies in paving, though no street runs there. */
export const paved = (x: number, z: number): boolean => x > X0 && x < X1 && z > Z0 && z < Z1 && (z > -2000 ? inside(x, z, SINSEN) : RAILS.some((r) => inside(x, z, r)));
/** Whether that is setts and not asphalt. */
export const setts = (x: number, z: number): boolean => x > X0 && x < X1 && z > Z0 && z < Z1 && RAILS.some((r, i) => i !== 1 && inside(x, z, r));

/** Adds to a square of the map, whose corner is x0, z0, what lies in it or reaches into it. */
export function grefsen(data: ChunkData, x0: number, z0: number, size: number): void {
  if (x0 > X1 || x0 + size < X0 || z0 > Z1 || z0 + size < Z0) return;
  const here = (p: readonly number[]): boolean => p.some((x, i) => i % 2 === 0 && x > x0 - 10 && x < x0 + size + 10 && p[i + 1] > z0 - 10 && p[i + 1] < z0 + size + 10);
  const plain = data.plain ?? { c: [], h: [], r: [] };
  data.plain = { ...plain, y: [...(plain.y ?? []), ...[...RAILS, YARD, SINSEN].filter(here).map((p) => { let x = Math.round(x0 * 10), z = Math.round(z0 * 10); return [0, ...p.map((v, i) => { const q = Math.round(v * 10), d = q - (i % 2 ? z : x); if (i % 2) z = q; else x = q; return d; })]; })] };
  data.areas = [...data.areas, ...HALTS.filter(here).map((p) => ({ t: 'p' as const, p: [...p], o: [] }))];
  data.hedges = [...(data.hedges ?? []), ...HEDGES.filter(({ p }) => here(p)).map((h) => ({ ...h, p: [...h.p] }))];
}
