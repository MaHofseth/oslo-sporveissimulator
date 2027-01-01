/**
 * Lanes and paths that cross a tunnel right behind its mouth. The map's land, one height every 10 m, falls there to the track outside, and the lane with it: down into
 * the tube and up again. Here they have heights of their own over the lid, from where the land is right on the one side to where it is on the other, and bed.ts lays them like
 * the car roads, with the land and whoever walks there. A tube needs some 5.5 m over its rails. One that runs
 * closer than 4 m behind a mouth, as at Helsfyr and Rødtvet, cannot be lifted so: the land beside it would come down over the rails outside. No graphics.
 */
import type { ChunkData } from '../../map';

type Road = Pick<ChunkData['roads'][number], 'w' | 'p'>;
/** Width, and x, z and height of its points. */
const PASSES: readonly (readonly [w: number, at: readonly (readonly [x: number, z: number, y: number])[]])[] = [
  // Tveita, towards Hellerud
  [4, [[6553, 312.2, 153.2], [6548.2, 310.4, 152.1], [6542.9, 306.3, 151.4], [6536.6, 300.6, 151.2], [6531.4, 296.3, 151.1], [6527.4, 292.8, 151.1], [6523.9, 289.2, 151.4]]],
  // Skullerud, towards Mortensrud
  [4, [[6213.7, 6100.7, 128.1], [6220.8, 6098.5, 128.7], [6229.1, 6096.2, 129.7], [6235.8, 6094.2, 130.5], [6242.4, 6092.4, 131.6], [6248.8, 6090.5, 132.3], [6258, 6087.4, 132.3], [6268, 6084, 131.4], [6278.2, 6080.6, 130.4]]],
  // Grorud
  [4, [[8608.8, -4789.3, 189], [8607.5, -4787.2, 188.4], [8605.9, -4783.5, 187.6], [8605, -4775.2, 187.6], [8605.2, -4768.3, 188.3], [8606.4, -4762.7, 189.3]]],
  // Kalbakken
  [4, [[7829.1, -4190.6, 191.6], [7833.4, -4181.8, 190.2], [7835.1, -4177.3, 189.5], [7836.4, -4172.3, 188.7], [7837.1, -4165.7, 187.7], [7837.8, -4160.9, 187.3], [7838.8, -4157.7, 187.3]]],
  // Lindeberg: two lanes and a path that meet over the tubes
  [4, [[8770.1, -1743.9, 162.4], [8777.3, -1750.9, 161.2], [8784.5, -1757.8, 160.4]]], [4, [[8784.5, -1757.8, 160.4], [8782.4, -1760.1, 160.35], [8780.8, -1764.1, 160.2], [8778.5, -1771.5, 159.5], [8776.9, -1777.6, 158.6]]],
  [2.5, [[8784.5, -1757.8, 160.4], [8787, -1756.7, 160.3], [8799.6, -1748.6, 159.2]]],
];
const LANES = PASSES.map(([w, at]) => { let s = 0; return { w, p: at.flatMap(([x, z]) => [x, z]), h: at.flatMap(([x, z, y], i) => { if (i) s += Math.hypot(x - at[i - 1][0], z - at[i - 1][1]); return [Math.round(s * 10), Math.round(y * 100)]; }) }; });

/** Those among the roads of a square of the map, each where the map still has that lane: one with a corner at one of its own. */
export function passes(roads: readonly Road[]): typeof LANES {
  return LANES.filter((l) => roads.some((r) => { if (r.w !== l.w) return false; for (let i = 0; i < r.p.length; i += 2) for (let k = 0; k < l.p.length; k += 2) if (Math.abs(r.p[i] - l.p[k]) < 0.1 && Math.abs(r.p[i + 1] - l.p[k + 1]) < 0.1) return true; return false; }));
}
