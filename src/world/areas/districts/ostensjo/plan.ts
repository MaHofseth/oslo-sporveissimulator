/**
 * Buildings one knows the south-east: Ekeberg, Nordstrand, Manglerud, Østensjø and Bøler, in place of the map's plain houses.
 * Outlines are OpenStreetMap's, heights Kartverket's laser survey, and what they look like is from photographs.
 *
 * Each stands in a frame of its own: u along the building and v to the left of that, both in metres.
 */
import type { Site } from '../../churches/plan';

export const SITES: readonly Site[] = [
  { id: 'bekkelaget-kirke', x: 3371.21, z: 3748.17, ux: 0.0312, uz: 0.9995, ground: 148, in: [3371.2, 3748.2] }, // way 141513850
  { id: 'ekeberghallen', x: 2756.76, z: 2991.01, ux: 0.7157, uz: 0.6984, ground: 138.1, in: [2756.8, 2991] }, // relation 15881472
  { id: 'manglerudhallen', x: 5450.96, z: 2637.73, ux: 0.8982, uz: -0.4396, ground: 146.6, in: [5451, 2637.7] }, // way 176303011
  { id: 'nordre-skoyen', x: 5571.57, z: 1221.98, ux: 0.0547, uz: 0.9985, ground: 145.9, in: [5566.4, 1205.8] }, // way 38118703
  { id: 'ostmarksetra', x: 7646.61, z: 3172.85, ux: 0.0201, uz: -0.9998, ground: 213, in: [7646.6, 3172.8] }, // way 70380555
  { id: 'oppsal-kirke', x: 6436.09, z: 2092.84, ux: 1, uz: 0.0057, ground: 188.5, in: [6436.1, 2092.8] }, // way 178994474
  { id: 'oppsal-bells', x: 6419.6, z: 2072.51, ux: 0, uz: 1, ground: 188.1, in: [6419.6, 2072.5] }, // way 1030767937
];
/** Spots inside the houses of the map that these take the place of. */
export const OWN: readonly (readonly [number, number])[] = SITES.map((s) => s.in);
