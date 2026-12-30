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
  { id: 'haukasen-radar', x: 9462.39, z: 1616.83, ux: 0.4986, uz: 0.8668, ground: 356.6, in: [9462.4, 1616.8] }, // way 96884961
  { id: 'nordre-skoyen', x: 5571.57, z: 1221.98, ux: 0.0547, uz: 0.9985, ground: 145.9, in: [5566.4, 1205.8] }, // way 38118703
  { id: 'ostmarksetra', x: 7646.61, z: 3172.85, ux: 0.0201, uz: -0.9998, ground: 213, in: [7646.6, 3172.8] }, // way 70380555
  { id: 'oppsal-kirke', x: 6436.09, z: 2092.84, ux: 1, uz: 0.0057, ground: 188.5, in: [6436.1, 2092.8] }, // way 178994474
  { id: 'oppsal-bells', x: 6419.6, z: 2072.51, ux: 0, uz: 1, ground: 188.1, in: [6419.6, 2072.5] }, // way 1030767937
  { id: 'lambertseter-senter', x: 4625.06, z: 4921.85, ux: 0.3406, uz: 0.9402, ground: 159.8, in: [4625.1, 4921.9] }, // way 116508575
  { id: 'manglerud-senter', x: 4812.59, z: 2344.72, ux: 0.7052, uz: 0.709, ground: 134.5, in: [4812.6, 2344.7] }, // way 24063450
  { id: 'bryn-senter', x: 5225.7, z: 1716.14, ux: 1, uz: 0.0034, ground: 102.9, in: [5225.7, 1716.1] }, // way 24063849
  { id: 'manglerud-ishall', x: 5496.71, z: 2553.66, ux: 0.5118, uz: 0.8591, ground: 146.3, in: [5496.7, 2553.7] }, // way 38886851
  { id: 'boler-samfunnshus', x: 6465.45, z: 3977.37, ux: 0.8911, uz: -0.4539, ground: 154.7, in: [6465.4, 3977.4] }, // way 219678886
  { id: 'boler-bibliotek', x: 6496.03, z: 3995.21, ux: 0.8898, uz: -0.4564, ground: 156.6, in: [6496.0, 3995.2] }, // way 219678885
  { id: 'boler-bad', x: 6457.47, z: 4017.14, ux: 0.8921, uz: -0.4517, ground: 156.6, in: [6457.5, 4017.1] }, // way 219678883
  { id: 'boler-kirke', x: 6273.23, z: 3984.89, ux: 0.5431, uz: -0.8397, ground: 147.9, in: [6276.9, 3966.5] }, // way/157456494
  { id: 'boler-senter', x: 6558.99, z: 3955.14, ux: 0.8913, uz: -0.4533, ground: 156.3, in: [6559.0, 3955.1] }, // way/219678888
  { id: 'sondre-skoyen-kapell', x: 5709.43, z: 1579.89, ux: 0.0077, uz: 1, ground: 140, in: [5709.4, 1579.9] }, // way 575896567
  { id: 'golia-velhus', x: 6070.68, z: 1276.61, ux: 0.0979, uz: 0.9952, ground: 130, in: [6070.7, 1276.6] }, // way 571968320
  { id: 'hellige-nikolai', x: 4865.52, z: 631.32, ux: 0.1939, uz: -0.981, ground: 93.4, in: [4865.5, 631.3] }, // way 158017118
  { id: 'ostmarkskapellet', x: 8540.11, z: 7525.52, ux: 0.1104, uz: -0.9939, ground: 268, in: [8540.1, 7525.5] }, // way 150774519
  { id: 'betlehem', x: 5544.37, z: 4324.27, ux: 0.3237, uz: 0.9462, ground: 126, in: [5544.4, 4324.3] }, // way 140689749
  { id: 'eterfabrikken', x: 6146.78, z: 4164.85, ux: 0.9976, uz: 0.0698, ground: 135.9, in: [6165.5, 4157.7] }, // way 285185070
];
/** Spots inside the houses of the map that these take the place of. */
export const OWN: readonly (readonly [number, number])[] = [...SITES.map((s) => s.in), [6162.4, 4150.8], [6148.2, 4158.8]];
