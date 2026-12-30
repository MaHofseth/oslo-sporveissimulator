/**
 * Buildings one knows Groruddalen north of the main road: Bjerke, Ammerud, Grorud, Romsås, Stovner and Høybråten, in place of the map's plain houses.
 * Outlines are OpenStreetMap's, heights Kartverket's laser survey, and what they look like is from photographs.
 *
 * Each stands in a frame of its own: u along the building and v to the left of that, both in metres.
 */
import type { Site } from '../../churches/plan';

export const SITES: readonly Site[] = [
  { id: 'grorud-kirke', x: 8760.2, z: -4377.16, ux: 0.9994, uz: -0.0335, ground: 190.1, in: [8760.2, -4377.2] }, // way 108517764
  { id: 'fossum-kirke', x: 11008.55, z: -4923.55, ux: 0.6791, uz: 0.734, ground: 190, in: [11008.5, -4923.5] }, // way 107808300
  { id: 'stovner-kirke', x: 11079.89, z: -4137.8, ux: 0.9994, uz: -0.0339, ground: 191.2, in: [11079.9, -4137.8] }, // way 110100603
  { id: 'romsas-kirke', x: 9080.02, z: -5665.31, ux: 0.9989, uz: 0.047, ground: 285.8, in: [9080, -5665.3] }, // way 45981946
  { id: 'romsas-klokker', x: 9102.26, z: -5695.19, ux: 1, uz: 0.0079, ground: 286.4, in: [9102.3, -5695.2] }, // way 171578778
  { id: 'hoybraten-kirke', x: 10147.65, z: -2877.21, ux: 0.9027, uz: -0.4303, ground: 161.9, in: [10147.6, -2877.2] }, // way 5010839
  { id: 'bredtvet-kirke', x: 7344.4, z: -3161.36, ux: 0.286, uz: 0.9582, ground: 160.9, in: [7344.4, -3161.4] }, // way 50318242
  { id: 'linderud-gard', x: 5917.35, z: -2604.66, ux: 0.9937, uz: -0.112, ground: 165.2, in: [5917.4, -2604.7] }, // way 80871207
  { id: 'rodtvet-kirke', x: 7867.56, z: -4322.31, ux: 0.3516, uz: 0.9362, ground: 204.1, in: [7867.6, -4322.3] }, // way 85238118
  { id: 'grorud-brannstasjon', x: 10265.42, z: -4928.84, ux: 0.9888, uz: 0.1492, ground: 162.7, in: [10265.4, -4928.8] }, // way 52060380
  { id: 'veitvet-skole', x: 7048.57, z: -2586.04, ux: 0.7964, uz: -0.6047, ground: 121.4, in: [7048.6, -2586.0] }, // way 243993364
  { id: 'saron-grorud', x: 8056.83, z: -4650.56, ux: 0.3106, uz: -0.9505, ground: 194.2, in: [8056.8, -4650.6] }, // way 80981920
  { id: 'lorenskog-stasjon', x: 12152.97, z: -2930.96, ux: 0.9151, uz: 0.4032, ground: 160.2, in: [12153, -2931] }, // way 22062343
  { id: 'sno', x: 12713.75, z: -3383.47, ux: 0.7928, uz: -0.6095, ground: 180.7, in: [12713.8, -3383.5] }, // way/738154462
  { id: 'fengselskirken', x: 7372.10, z: -3394.08, ux: 0.9754, uz: 0.2203, ground: 169.7, in: [7372.1, -3394.1] }, // way 1022645724
  { id: 'fengselskirken-tower', x: 7355.07, z: -3392.16, ux: 0.2200, uz: -0.9755, ground: 169.7, in: [7355.1, -3392.2] }, // way 1022645459
];
/** Spots inside the houses of the map that these take the place of. */
export const OWN: readonly (readonly [number, number])[] = [...SITES.map((s) => s.in), [11027.6, -4908], [7339.1, -3133.7]]; // and the bell tower at Fossum, way 1030431447, and the house at the foot of Bredtvet's tower
