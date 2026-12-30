/**
 * Buildings one knows the north: Nydalen, Gaustad, Nordberg, Grefsen and Kjelsås, in place of the map's plain houses.
 * Outlines are OpenStreetMap's, heights Kartverket's laser survey, and what they look like is from photographs.
 *
 * Each stands in a frame of its own: u along the building and v to the left of that, both in metres.
 */
import type { Site } from '../../churches/plan';

export const SITES: readonly Site[] = [
  { id: 'grefsen-kirke', x: 2866.24, z: -3979.12, ux: 1, uz: -0.0042, ground: 182.7, in: [2866.2, -3979.1] }, // way 66136796
  { id: 'bakkehaugen-kirke', x: 1455.75, z: -3392.81, ux: 0.5904, uz: -0.8071, ground: 107.2, in: [1455.8, -3392.8] }, // way 118089563
  { id: 'bakkehaugen-klokker', x: 1441.56, z: -3390.59, ux: 0.8052, uz: 0.593, ground: 107, in: [1441.6, -3390.6] }, // way 511907468
  { id: 'tonsen-kirke', x: 4312.65, z: -2718.83, ux: 0.9999, uz: 0.0162, ground: 168, in: [4312.6, -2718.8] }, // way 81196672
  { id: 'nordberg-kirke', x: 816.17, z: -4957.83, ux: 0.0559, uz: -0.9984, ground: 197.4, in: [796.9, -4948.3] }, // way 150567480
  { id: 'maridalen-kirke', x: 2404.89, z: -9029.67, ux: 0.1285, uz: -0.9917, ground: 162.6, in: [2404.9, -9029.7] }, // way 124204412
  { id: 'ullevalseter', x: -902.18, z: -10125.17, ux: 0.9389, uz: -0.3441, ground: 338.2, in: [-902.2, -10125.2] }, // way 82878839
  { id: 'bi-nydalen', x: 2269.19, z: -3327.9, ux: 0.3394, uz: 0.9406, ground: 99.5, in: [2269.2, -3327.9] }, // way 38316703
  { id: 'grefsen-kapell', x: 2411.64, z: -4107.85, ux: 0.0284, uz: 0.9996, ground: 170.6, in: [2411.6, -4107.9] }, // way 107063803
  { id: 'nordre-gravlund-kapell', x: 1118.92, z: -2131.82, ux: 0.3093, uz: -0.9510, ground: 76.6, in: [1118.9,-2131.8] }, // way 119507587
  { id: 'nasjonalarkivet', x: 423.26, z: -5371.64, ux: 0.0355, uz: 0.9994, ground: 211.4, in: [423.3, -5371.6] }, // way/76780295
  { id: 'hammeren', x: 1230.67, z: -8709.44, ux: 0.2907, uz: 0.9568, ground: 155.2, in: [1227.8, -8719.1] }, // way 101311620
  { id: 'hammeren-valves', x: 1248.82, z: -8661.41, ux: 0.1878, uz: 0.9822, ground: 153.8, in: [1248.8, -8661.4] }, // way 1216582779
  { id: 'lilloseter', x: 7538.22, z: -8844.61, ux: 0.9995, uz: -0.0314, ground: 361.4, in: [7538.2, -8844.6] }, // way 27679638
  { id: 'idrettshogskolen', x: 225.99, z: -5380.54, ux: 0.3626, uz: 0.9319, ground: 192.8, in: [226, -5380.5] }, // way/102951333
  { id: 'kringsja-skole', x: 96, z: -4909, ux: 1, uz: 0, ground: 181, in: [106, -4893.9] }, // way/66966809
  { id: 'nordberg-skole', x: 195.15, z: -4921.08, ux: 0.9974, uz: -0.0723, ground: 181.2, in: [195.2, -4921.1] }, // way/66966810
  { id: 'grefsen-bad', x: 3741.16, z: -3449.68, ux: 0.9489, uz: 0.3156, ground: 167.8, in: [3741.2, -3449.7] }, // way 65000322
  { id: 'dampen', x: 2214.29, z: -3791.69, ux: 0.9057, uz: 0.4239, ground: 117.9, in: [2214.3, -3791.7] }, // way 909023854
];
/** Spots inside the houses of the map that these take the place of. */
export const OWN: readonly (readonly [number, number])[] = [...SITES.map((s) => s.in), [1237.3, -8693.1]]; // and the low rooms at Hammeren
