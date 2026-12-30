/**
 * Buildings one knows the south: Mortensrud, Hauketo, Holmlia, Bjørndal and Klemetsrud, in place of the map's plain houses.
 * Outlines are OpenStreetMap's, heights Kartverket's laser survey, and what they look like is from photographs.
 *
 * Each stands in a frame of its own: u along the building and v to the left of that, both in metres.
 */
import type { Site } from '../../churches/plan';

export const SITES: readonly Site[] = [
  { id: 'mortensrud-kirke', x: 5816.39, z: 7956.92, ux: 0.3355, uz: 0.942, ground: 163.2, in: [5816.4, 7956.9] }, // relation 13642561
  { id: 'holmlia-kirke', x: 3630.91, z: 9191.59, ux: 0.1262, uz: -0.992, ground: 81.9, in: [3630.9, 9191.6] }, // way 133540755
  { id: 'holmlia-klokker', x: 3630.11, z: 9222.44, ux: 0.1128, uz: -0.9936, ground: 83.7, in: [3630.1, 9222.4] }, // way 151082035
  { id: 'ljan-kirke', x: 3156.09, z: 8046.09, ux: 0.8861, uz: -0.4635, ground: 69.7, in: [3156.1, 8046.1] }, // way 182543235
  { id: 'klemetsrud-kirke', x: 6772.34, z: 9795.69, ux: 0.7403, uz: 0.6723, ground: 121.3, in: [6772.3, 9795.7] }, // way 270276930
  { id: 'hauketo-kirke', x: 4439.99, z: 8804.38, ux: -0.8107, uz: 0.5855, ground: 106.9, in: [4440, 8804.4] }, // way 200498487
  { id: 'bjorndal-kirke', x: 6117.09, z: 9893.41, ux: 0.9997, uz: 0.0227, ground: 166.4, in: [6117.1, 9893.4] }, // way 889301400
  { id: 'nordstrand-kirke', x: 4182.2, z: 6599.72, ux: 0.9606, uz: -0.278, ground: 123.5, in: [4182.2, 6599.7] }, // way 25615934
  { id: 'tauheed-moske', x: 4195.05, z: 8551.21, ux: 0.2557, uz: 0.9668, ground: 66.5, in: [4195.1, 8551.2] }, // way 569964076
  { id: 'sns-moske', x: 5538.34, z: 7660.55, ux: 0.6291, uz: 0.7774, ground: 153.6, in: [5538.3, 7660.5] }, // way 566613495
];
/** Spots inside the houses of the map that these take the place of. */
export const OWN: readonly (readonly [number, number])[] = SITES.map((s) => s.in);
