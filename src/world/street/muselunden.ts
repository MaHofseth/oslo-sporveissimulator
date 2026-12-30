/**
 * The hedges on both sides of the tracks from Sinsenkrysset to Grefsen stasjon, past the park Muselunden, which the map lacks: between the rails and Kjelsåsveien
 * to the west, the rails and the cycle path to the east, and behind the platform at Sinsenkrysset. The eastern one, open at the crossings and with the
 * park's trees in it, is in Kartverket's laser heights (hoydedata.no, CC BY 4.0). Those by the stops, about as high as a man's chest and with the masts of the
 * wire in them, are from photographs (Wikimedia Commons, 2008 to 2016). The western one along Kjelsåsveien is as people there know it; its height is a guess.
 * No graphics: gardens.ts draws them like all other hedges.
 */
import type { ChunkData } from '../../map';

type Hedge = NonNullable<ChunkData['hedges']>[number];
/** Middle lines, how high, and half as wide: they stand between a kerb and the rails, and are not moved to make room as those before gardens are. */
export const ALONG: readonly Hedge[] = [
  // West of the rails: in front of the platform towards Sinsen; from the crossing by the lights to the one in the park; behind the platform at Sinsenkrysset.
  { h: 1.3, w: 0.35, p: [2990.7, -2590.11, 2992.73, -2583.21, 2994.86, -2576.32, 2997.07, -2569.49, 2999.29, -2562.67, 3001.51, -2555.86, 3003.73, -2549.06] },
  { h: 1.1, w: 0.28, p: [3014.77, -2511.75, 3016.7, -2504.53, 3018.58, -2497.28, 3020.44, -2490.01, 3022.3, -2482.74, 3024.15, -2475.47, 3025.97, -2468.19, 3027.84, -2460.91, 3029.8, -2453.63, 3031.8, -2446.38, 3033.85, -2439.15, 3035.94, -2431.94, 3038.05, -2424.74, 3040.18, -2417.54, 3042.35, -2410.34, 3044.58, -2403.16, 3046.87, -2395.99, 3049.21, -2388.85, 3051.54, -2381.7, 3053.91, -2374.57, 3056.34, -2367.45, 3058.8, -2360.33, 3061.39, -2353.22, 3064.18, -2346.19, 3067.23, -2339.23] },
  { h: 1.4, w: 0.5, p: [3086.19, -2300.79, 3090.9, -2294.45, 3095.85, -2288.23, 3100.9, -2282.22, 3105.97, -2276.33] },
  // East of them, from Sinsenkrysset on; the last piece is beyond the lights, before the way in to the depot.
  { h: 1.2, w: 0.4, p: [3084.81, -2324.05, 3079.46, -2333.56] },
  { h: 1.2, w: 0.4, p: [3075.48, -2341.49, 3072.37, -2348.23, 3069.5, -2355.04, 3066.85, -2361.94, 3064.35, -2368.96, 3061.91, -2376.01, 3059.5, -2383.08, 3057.12, -2390.15, 3054.79, -2397.25, 3052.49, -2404.35, 3050.24, -2411.45, 3048.03, -2418.6, 3045.88, -2425.74, 3043.79, -2432.89, 3041.74, -2440.08, 3039.69, -2447.27, 3037.67, -2454.46, 3035.73, -2461.65, 3033.86, -2468.87, 3031.92, -2476.09] },
  { h: 1.1, w: 0.25, p: [3031.5, -2477.53, 3029.87, -2483.57, 3028.23, -2489.6] },
  { h: 1.2, w: 0.35, p: [3009.2, -2557.15, 3006.11, -2566.65] },
];
/** The hedge of the flats on the other side of the cycle path, by its first corner: the laser saw it 3 m high for all of its length, where the map says 1.1. */
const TALL = { at: [3039, -2552.5], h: 3, w: 0.7 } as const;
/** Kjelsåsveien lies so close to the rails here that no hedge has room: its eastern kerb gives way by `YIELD`, between corners of its line that are known by their place. */
const KERB: readonly (readonly [x: number, z: number])[] = [[3054.2, -2360.6], [3044.1, -2391.3], [3028.9, -2442.2], [3022.6, -2465.6]], WIDE = 8, YIELD = 0.8;
/** Everything lies in here: x and z, from and to. */
const BOX = [2985, 3110, -2595, -2270] as const;

const is = (p: readonly number[], i: number, [x, z]: readonly [number, number]): boolean => Math.abs(p[i] - x) < 0.3 && Math.abs(p[i + 1] - z) < 0.3;
/** Adds to a square of the map, whose corner is x0, z0, what stands in it or reaches into it. */
export function planted(data: ChunkData, x0: number, z0: number, size: number): void {
  if (x0 > BOX[1] || x0 + size < BOX[0] || z0 > BOX[3] || z0 + size < BOX[2]) return;
  data.hedges = [
    ...(data.hedges ?? []).map((h) => (!h.k && is(h.p, 0, TALL.at) ? { ...h, h: TALL.h, w: TALL.w } : h)),
    ...ALONG.filter(({ p }) => p.some((_, i) => i % 2 === 0 && p[i] > x0 - 10 && p[i] < x0 + size + 10 && p[i + 1] > z0 - 10 && p[i + 1] < z0 + size + 10)).map((h) => ({ ...h, p: [...h.p] })),
  ];
  for (const r of data.roads) {
    if (r.w !== WIDE || !KERB.some((k) => r.p.some((_, i) => i % 2 === 0 && is(r.p, i, k)))) continue;
    r.w = WIDE - YIELD;
    for (let i = 0; i < r.p.length; i += 2) if (KERB.some((k) => is(r.p, i, k))) { r.p[i] -= (YIELD / 2) * 0.957; r.p[i + 1] -= (YIELD / 2) * 0.29; }
  }
}
