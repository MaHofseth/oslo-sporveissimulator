/**
 * Oslo bussterminal and Galleri Oslo over it: where everything stands, in the building's own axes. `u` is metres along it, from the first bay towards
 * Tøyenbekken, `v` metres across it, from its front to the yard towards Schweigaards gate. No graphics: the worker that makes the ground, the van, the walker and
 * the tests ask the same questions as the models. Outlines, platforms and lanes are OpenStreetMap's, numbers those of the national stop register (Entur),
 * heights Kartverket's laser survey, and what is under the roof is read off photographs.
 */
import type { DeckPlan, Spot3 } from '../../decks';

export type Spot2 = readonly [number, number];
const O = [1683.6, 733.4] as const, E = [0.95723, 0.28931] as const;
/** From the building's axes to the map, and back. */
export const at = (u: number, v: number): [x: number, z: number] => [O[0] + u * E[0] - v * E[1], O[1] + u * E[1] + v * E[0]];
export const from = (x: number, z: number): [u: number, v: number] => [(x - O[0]) * E[0] + (z - O[1]) * E[1], (z - O[1]) * E[0] - (x - O[0]) * E[1]];
/** The way `u` runs, on the map. */
export const ALONG = E;

/** Whether it stands at all: not on the map with the old tracks, whose tracks run where it is. Told by whoever has the network (`standing`), first of all terrain.ts. */
export const place = { there: true };
/** The number of its outline among the landmarks of the network. */
const ID = 'os-4757710';
export function standing(net: { landmarks?: readonly { id: string }[] }): void { place.there = (net.landmarks ?? []).some((l) => l.id === ID); }

export const inRing = (p: readonly Spot2[], x: number, z: number): boolean => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };
const spots = (s: string): Spot2[] => s.split(' ').map((q) => q.split(',').map(Number) as unknown as Spot2);
const box = (u0: number, u1: number, v0: number, v1: number): Spot2[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

// ---------- heights ----------
/** The underside of the house over the lanes, and of the store over the yard. The signs there say 4.1 to 4.4 m. */
export const SOFFIT = 7.85, STORE = 7.55;
/** The floor of the storey above, how high a storey is, and the roofs: towards the yard, towards the street, and west of Vaterland. */
export const FIRST = 8.6, STOREY = 3.27, NORTH = 19.95, SOUTH = 23.3, TALL = 30.05;
/** The box all of it lies in, on the map. */
export const BOX = [1500, 690, 1905, 850] as const;
/** How far a platform lies above the lanes. */
export const KERB = 0.16;

// ---------- the bays ----------
/** Buses drive in at a slant with their noses to the hall, and back out. From one bay to the next, how many, and the way in. */
export const PITCH = 6.705, BAYS = 20, WAY = [0.625, 0.7806] as const;
/** The middle of a bay where it goes in under the house, and so many metres further in (or out). */
export const bay = (n: number, into = 0): Spot2 => [(n - 1) * PITCH + WAY[0] * into, WAY[1] * into];
/** The tongue of platform on the right of a bus in bay `n`: its two corners in the yard, and the two where it leaves the platform along the hall. */
export const tongue = (n: number): readonly [Spot2, Spot2, Spot2, Spot2] => { const o = (n - 1) * PITCH; return [[o - 5.98, -1.2], [o - 3.98, -2.7], [o + 1.3, 3.9], [o - 0.7, 5.4]]; };

// ---------- platforms and islands ----------
/** Round the waiting room under Nylandsbrua, from east to west. */
const DRUM = spots('-6.7,1.9 -7.5,-0.7 -10.8,-4.6 -13.1,-7.1 -15.9,-8.9 -18.7,-10 -21.4,-10.7 -25.8,-11 -30.4,-10.3 -33.9,-8.8 -36.1,-7.8 -39.5,-5.4 -41.6,-3.3 -44.2,-0.3');
const wider = (p: readonly Spot2[], by: number): Spot2[] => p.map(([u, v]) => { const a = u + 25.5, b = v - 10.4, l = Math.hypot(a, b); return [u + (a / l) * by, v + (b / l) * by]; });
/** The hall behind its glass: its outline on the ground. */
export const HALL: readonly Spot2[] = [[-86.4, 10.1], ...[...DRUM].reverse().map((p, i): Spot2 => (i ? p : [-44.2, -0.3])), [-6.7, 8.6], [130.8, 8.6], [130.8, 19.3], [-6.7, 19.3], [-42.4, 19.1], [-86.4, 18.9]].flatMap((p, i) => (i === 1 ? [[-44.2, 10.1], p] : [p])) as Spot2[];
/** Platforms, with their kerbs: that along the hall with the tongues, right round it, and the islands. */
export const PLATFORMS: readonly { name: string; ring: readonly Spot2[] }[] = [
  { name: 'A', ring: [...Array.from({ length: BAYS }, (_, i) => { const [a, b, c, d] = tongue(i + 1); return i ? [d, a, b, c] : [[-5.2, 5.6] as Spot2, d, a, b, c]; }).flat(), [133, 5], [133.6, 7], [133.6, 19.6], [132.6, 21.6], [126, 22.4],
    [108.4, 22.2], [107.4, 21.4], [106.4, 24.7], [93.2, 22.1], [86.4, 21.3], [85.6, 24], [72.6, 21.9], [66.9, 21.4], [66.2, 24.6], [52.8, 22], [45.9, 21.4], [45.2, 24.1], [32.1, 21.6], [20, 21.4], [-6.7, 21.6], [-8.1, 22.5], [-41.4, 22.1], [-51.5, 22.4], [-84.7, 21.9], [-88, 20.4], [-88.9, 17.5], [-88.9, 11.5], [-87.4, 8.2], [-84.5, 6.7],
    [-57.5, 6.7], [-52.4, 4.9], [-48.4, 1.2], ...wider(DRUM, 1.4).reverse().slice(1)] },
  { name: 'C2', ring: [[-77.5, 0.8], [-75.9, 2.2], [-62.9, 2], [-61, 0.8], [-62.9, -0.7], [-75.9, -0.6]] },
  { name: 'C3', ring: [[-65.6, -4.4], [-53.6, -4.4], [-51.9, -6], [-52.7, -7.1], [-63, -7.1]] },
  { name: 'street', ring: [[17, 31.2], [104, 31.2], [109, 33.3], [109, 33.7], [12, 33.7], [12, 33.3]] },
];

// ---------- the house ----------
/** What stands on the ground and goes up into it: walls nobody gets through, from the ground to `y1`. */
export const FEET: readonly { name: string; ring: readonly Spot2[]; y1: number }[] = [
  { name: 'west', ring: [[-179.6, 34.8], [-165.7, 19.5], [-138.6, 19.2], [-138.7, 10.8], [-121.3, 10.5], [-122, 19.5], [-123.6, 25.8], [-126, 30.5], [-129.4, 34.9], [-136.3, 35.3], [-170.9, 35.7]], y1: SOFFIT + 0.4 },
  { name: 'east', ring: [[171.6, -39.9], [183.7, -39.8], [183.7, -37], [190.8, -37], [190.8, -39.8], [202.3, -39.8], [202.6, 12.3], [202.2, 20.9], [201.3, 33.3], [202.7, 33.4], [202.5, 40.6], [201.7, 42.5], [200.9, 43.6], [199.9, 44.7], [199, 45.2], [197.8, 45.4], [196.3, 45.6], [194.3, 45.2], [191.2, 44], [182.7, 40], [181.3, 37], [181.2, 33.9], [173.6, 33.7], [170.4, 29.4], [168.4, 23], [167.6, 14], [167.4, 0], [171.6, 0]], y1: SOFFIT + 0.4 },
];
/** The blocks above, from the underside up. The vault of glass lies between the lower one towards the yard and the higher one towards the street. */
export const BLOCKS: readonly { name: string; ring: readonly Spot2[]; y1: number }[] = [
  { name: 'yard west', ring: box(-98.3, -43.4, 0, 10.8), y1: NORTH },
  { name: 'yard east', ring: [[-5.9, 0], [171.6, 0], [171.6, -39.9], [183.7, -39.8], [183.7, -37], [190.8, -37], [190.8, -39.8], [202.3, -39.8], [202.5, 12.3], [197, 12.4], [197, 10.8], [-5.9, 10.8]], y1: NORTH },
  { name: 'tall', ring: [[-179.6, 34.8], [-165.7, 19.5], [-138.6, 19.2], [-93, 20.6], [-93, 32.4], [-95.9, 32.4], [-107.2, 33.2], [-115.5, 33.9], [-130.6, 35], [-136.3, 35.3], [-170.9, 35.7]], y1: TALL },
  { name: 'street west', ring: [[-93, 20.6], [-43.4, 20.6], [-43.4, 32.1], [-84.7, 32.4], [-93, 32.4]], y1: SOUTH },
  { name: 'street east', ring: [[-5.9, 20.6], [197, 20.6], [202.2, 20.9], [201.3, 33.3], [202.7, 33.4], [202.5, 40.6], [201.7, 42.5], [200.9, 43.6], [199.9, 44.7], [199, 45.2], [197.8, 45.4], [196.3, 45.6], [194.3, 45.2], [191.2, 44], [182.7, 40], [181.3, 37], [181.2, 33.9], [153.7, 33.9], [116.5, 33.8], [12.2, 33.2], [-5.9, 33.2]], y1: SOUTH },
];
/** The vault: where it runs, and its line across, from the lower roof up to the higher. */
export const VAULT = { runs: [[-138.6, -43.4], [-5.9, 197]] as const, line: [[10.8, NORTH], [11.2, 21.3], [12, 22.5], [13.2, 23.6], [15, 24.6], [17, 25.4], [19, 26.1], [20.6, 26.6]] as readonly Spot2[] };
/** All of it as seen from below, over the lanes: whoever is in one of these has the underside over them. */
const LIDS: readonly (readonly Spot2[])[] = [[[-121.3, 10.4], [-98.3, 10.4], [-98.3, 0], [-43.4, 0], [-43.4, 32.1], [-84.7, 32.4], [-107.2, 33.2], [-129.4, 34.9]], [[-5.9, 0], [171.6, 0], [171.6, 33.8], [116.5, 33.8], [12.2, 33.2], [-5.9, 33.2]]];
/** The store that stands on columns over the far side of the yard, where buses wait. Towards the yard it is straight, and at its end round. */
export const DEPOT: readonly Spot2[] = [[67, -28.5], [118, -28.6], [123.7, -28.4], [128.5, -28], [131.5, -27.4], [135.1, -26.4], [138.3, -25.1], [140.2, -23.9], [142.6, -21.9], [144.5, -19.4], [145.8, -17.1], [146.6, -15.1], [77.3, -15.5], [75.4, -18.3]], DEPOT_TOP = 14.35;
/** The bridge for people from the storey above over the yard to the store: along `v`, its middle and half its width. */
export const FOOT = { u: 81.6, half: 1.25, v0: -15.5, v1: 0, y: 9.05, top: 11.9 };

/** Pillars: under the edges of the house, clear of the lanes, and under the store. */
const row = (v: number, ...u: number[]): Spot2[] => u.map((q) => [q, v]);
export const PILLARS: readonly { at: Spot2; r: number; high: number }[] = [
  ...row(0.1, ...Array.from({ length: 10 }, (_, j) => 3.3 - PITCH + j * 2 * PITCH), 130.3, 144.6, 158.2), ...row(33, -3.4, 13.4, 26.9, 40.3, 53.7, 67.1, 80.5, 93.9, 107.3, 120.5, 133.6, 147.6, 158.4),
  ...row(0.3, -48.5, -61.9, -75.4, -88.9), ...row(31.9, -47.5, -61, -74.5, -88), ...row(32.6, -101.5, -110), ...row(33.8, -119.6), ...row(11, -98, -110.9, -119), ...row(22, -98, -110.4), ...row(11, 145, 158.3), ...row(21.5, 145.6, 158.5),
].map((p) => ({ at: p as Spot2, r: 0.36, high: SOFFIT })).concat([77.6, 91.1, 104.6, 118.1, 131.6].map((u) => ({ at: [u, -15] as Spot2, r: 0.42, high: 14.9 })));

// ---------- the yard ----------
/** The low curved wall between the yard and the path that comes down from the house to the tunnel under the ramp. */
export const CURVE: readonly Spot2[] = spots('-97.7,-7.8 -97.2,-9.6 -95.6,-12 -92.4,-15.4 -88.2,-17.9 -83,-19.2 -77,-19.6 -73,-19.2 -70.8,-18.3'), CURVE_UP = 1.7;
/** Asphalt from wall to wall: the yard and all that lies under the house. */
export const YARD: readonly Spot2[] = [[-98.3, 33], [-98.3, 0], [-98.8, -3], ...CURVE.slice(0, 7), [-72, -20.5], [-66, -23.5], [-55, -28], [-40, -32], [-12, -32], [6, -27], [16, -25], [40, -27.8], [67, -28.6], [118, -28.7], [131.5, -27.5], [140.2, -24], [145.8, -17.2], [150.5, -8], [151.5, 0], [152, 33.9], [142.8, 34.6], [138, 34.4], [118, 33.9], [12.2, 33.4], [-5.9, 33.4], [-8, 35.5], [-41, 35.2], [-43.4, 32.3], [-84.7, 32.6]];

/** Tall lamps along the far side of the yard. */
export const POSTS: readonly Spot2[] = [[-90.6, -15.6], [-69.2, -20.4], [33, -26.6], [62, -27.9], [148.6, -11.5]];

/** The path from the storey above, on a red bridge over the lane of the buses and then down along the ramp, to the tunnel under it. */
export const PATH: DeckPlan = {
  name: 'Path from Galleri Oslo', foot: true, thick: 0.5, beam: 0.12, half: [1.5, 1.5], rails: ['bars', 'bars'], tint: [150, 24, 20], abut: [false, false], span: [0, 25], solid: [[25, 45]],
  line: ([[-101.6, 10.3, 8.75], [-102, 4.6, 8.75], [-102.1, 0, 8.8], [-101.7, -3.9, 8.5], [-100.4, -8.2, 8], [-98.9, -11.3, 7.6], [-96.8, -14.3, 7.2], [-94.1, -16.9, 6.6], [-90.5, -19.4, 6], [-87.1, -21, 5.4], [-83.6, -22, 4.8], [-80, -22.7, 4.2], [-77.1, -22.8, 3.6]] as const).map(([u, v, y]): Spot3 => { const [x, z] = at(u, v); return [x, z, y]; }),
  piers: [{ s: 16, at: [0], size: 0.3 }],
};

// ---------- the lanes ----------
/** How the buses go: in from the roundabout, along the platforms towards the street, round the west end, out past the bays and back to the roundabout. */
export const ROUND: readonly Spot2[] = spots('133,45 128,42 123.5,39 116.5,33.9 111.5,30.9 106,29.4 95,29.2 38.8,29.2 14,29.1 2,28.4 -8,27.8 -42.3,27.4 -76.3,27.4 -84.6,26.5 -89.2,23.6 -92.4,18.6 -93.4,13 -93.5,4 -93.4,-3 -91.8,-7.8 -87.3,-10.9 -81.1,-13.4 -72,-15.4 -58,-16.2 -13.4,-17 59.2,-18.1 111.9,-18.9 118,-18.4 122.8,-16.2 128.4,-11 133,-5.6 135.4,0 137.2,9.5 138.3,22.2 139.4,27.9 141.6,34');
/** From there round the island in Schweigaards gate, against the clock, and in again: so the same buses come by as long as one stands there. */
export const TURN: readonly Spot2[] = spots('141.6,34 144.6,39 148.5,46.4 151,52.5 157.1,55 163.2,52.5 165.7,46.4 163.2,40.3 157.1,37.8 151,40.3 145.6,44.4 139,46 133,45');
/** Those that stop towards the west end: past C1, C2 and C3. */
export const LOOPS: readonly (readonly Spot2[])[] = [spots('-93.5,9.5 -91.8,6.5 -88,5.1 -66.7,5.1 -62,4.7 -56.5,2.4 -51.2,-2.2 -47,-7.4 -42.6,-13.4 -37,-16.4 -30,-16.7'), spots('-93.4,0 -92.6,-3.6 -88.6,-5 -83.5,-3.6 -78,-2.2 -62,-2.2 -54.5,-2.4 -48.6,-5.4 -45.3,-10.8 -39.6,-15.6 -32,-16.6'), spots('-93.4,-2 -91.6,-6 -88,-8.2 -82,-8.7 -76.2,-8.7 -52,-8.7 -46.5,-11 -41,-15 -34,-16.6')];
/** What else can be driven there: from Vaterland into the yard, out to the street, and along it. */
export const MORE: readonly (readonly Spot2[])[] = [spots('-108.5,6.3 -104,1.8 -100,-1.5 -96.4,-4.7 -91.6,-7.9 -87.3,-10.9'), spots('10.2,27.5 6.4,29.2 3.8,30.8 -0.4,33.6 -4,37'), spots('117.7,35.2 12.3,35.2 0.1,35.8')];
/** The lanes on the map, as lists of x and z, for the small map. */
export const LANES: { w: number; p: number[] }[] = [ROUND, ...LOOPS, ...MORE, ...Array.from({ length: BAYS - 1 }, (_, i) => [bay(i + 1, -20), bay(i + 1, 3)])].map((l) => ({ w: 4, p: l.flatMap(([u, v]) => at(u, v)) }));

// ---------- the ground ----------
/** The ground of the yard and the lanes at points of the map's 10 m grid, in centimetres, from Kartverket's laser survey (dtm1): the map has it up to 1 m too high in the east. By rows of z and from an x on, both in tens of metres. */
const HEIGHTS = `
69: @160 375 377 404 282 317
70: @159 348 346 310 290 278 302
71: @159 368 356 359 347 329 322
72: @159 366 364 368 371 366 @169 326 334
73: @158 344 358 362 367 370 373 @169 309 321 327 332 335 339 @176 348 324
74: @158 325 340 363 366 368 372 @168 375 327 323 311 316 322 327 331 334 330 319 309 305
75: @161 335 340 363 @168 342 324 315 313 318 321 311 316 319 323 322 316 294 307 314 292
76: @168 315 313 310 310 313 312 309 310 316 317 306 290 269 272 283 282 291 282
77: @168 294 291 305 307 309 308 306 308 308 304 293 280 259 259 272 274 277 284
78: @171 273 285 303 303 305 300 289 278 266 258 259 259 257 262 292
79: @171 270 270 270 268 266 280 266 262 256 253 255 258 264 272 275
80: @174 258 245 240 241 235 249 251 249 255 258 265
81: @177 237 221 221 234 232 245 248 261
82: @180 236 226 284 230 228`;
const heights = new Map<number, number>();
for (const r of HEIGHTS.trim().split('\n')) { const [z, list] = r.split(': '); let x = 0; for (const w of list.split(' ')) if (w[0] === '@') x = Number(w.slice(1)); else heights.set(x++ * 1000 + Number(z), Number(w) / 100); }
/** Puts them into the heights of a square of the map whose corner is at (x0, z0). */
export function settle(h: Float32Array, n: number, x0: number, z0: number, size: number): void {
  if (!place.there || size / n !== 10 || x0 > BOX[2] || z0 > BOX[3] || x0 + size < BOX[0] || z0 + size < BOX[1]) return;
  for (let b = 0, k = 0; b <= n; b++) for (let a = 0; a <= n; a++, k++) { const y = heights.get((x0 / 10 + a) * 1000 + z0 / 10 + b); if (y !== undefined) h[k] = y; }
}

// ---------- questions ----------
const far = (x: number, z: number): boolean => x < BOX[0] || x > BOX[2] || z < BOX[1] || z > BOX[3];
/** The underside of the house or the store over a place, if it is under one. */
export function overhead(x: number, z: number): number | undefined {
  if (far(x, z)) return undefined;
  const [u, v] = from(x, z); return inRing(DEPOT, u, v) ? STORE : place.there && LIDS.some((r) => inRing(r, u, v)) ? SOFFIT : undefined;
}
/** In the house, or on ground that is asphalt from wall to wall: nothing grows there and nobody has built. */
export function taken(x: number, z: number): boolean {
  if (far(x, z)) return false;
  const [u, v] = from(x, z); return inRing(DEPOT, u, v) || (place.there && (inRing(YARD, u, v) || LIDS.some((r) => inRing(r, u, v)) || FEET.some((f) => inRing(f.ring, u, v)) || BLOCKS.some((f) => inRing(f.ring, u, v))));
}
/** The pointed islands between the lanes in the east and the street: the yard would cut their sidewalks off in rags, so they lie level with the street. */
export function level(x: number, z: number): boolean { if (!place.there || far(x, z)) return false; const [u, v] = from(x, z); return u > 108 && u < 146 && v > 33 && v < 42.5; }
const boxes = PLATFORMS.map(({ ring }) => [Math.min(...ring.map((p) => p[0])) - 0.4, Math.max(...ring.map((p) => p[0])) + 0.4, Math.min(...ring.map((p) => p[1])) - 0.4, Math.max(...ring.map((p) => p[1])) + 0.4]);
/** How far a platform lies over the ground at a place; with `soft`, as feet and wheels feel it, a little before the kerb already. */
export function raised(x: number, z: number, soft = false): number {
  if (!place.there || far(x, z)) return 0;
  const [u, v] = from(x, z); let best = 0;
  for (const [i, { ring }] of PLATFORMS.entries()) {
    const b = boxes[i]; if (u < b[0] || u > b[1] || v < b[2] || v > b[3]) continue;
    if (inRing(ring, u, v)) return KERB;
    if (soft) for (let k = 0, j = ring.length - 1; k < ring.length; j = k++) { const [a, c] = ring[j], p = ring[k][0] - a, q = ring[k][1] - c, t = Math.max(0, Math.min(1, ((u - a) * p + (v - c) * q) / (p * p + q * q || 1))), d = Math.hypot(a + p * t - u, c + q * t - v); if (d < 0.25) best = Math.max(best, KERB * (1 - d / 0.25)); }
  }
  return best;
}
/** The asphalt on the map, for the picture of the ground. */
export const GROUND: readonly number[] = YARD.flatMap(([u, v]) => at(u, v));
/** The store, which the map has as a house from the ground up: drawn here instead. */
export const OWN: readonly Spot2[] = [at(100, -22)];
