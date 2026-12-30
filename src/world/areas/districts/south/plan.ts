/**
 * Buildings one knows the south: Mortensrud, Hauketo, Holmlia, Bjørndal and Klemetsrud, in place of the map's plain houses.
 * Outlines are OpenStreetMap's, heights Kartverket's laser survey, and what they look like is from photographs.
 *
 * Each stands in a frame of its own: u along the building and v to the left of that, both in metres.
 */
import type { Site } from '../../churches/plan';

export const SITES: readonly Site[] = [
  { id: 'mortensrud-kirke', x: 5816.39, z: 7956.92, ux: 0.3355, uz: 0.942, ground: 163.2, in: [5816.4, 7956.9] }, // relation 13642561
  { id: 'nordstrand-kirke', x: 4182.2, z: 6599.72, ux: 0.9606, uz: -0.278, ground: 123.5, in: [4182.2, 6599.7] }, // way 25615934
];
/** Spots inside the houses of the map that these take the place of. */
export const OWN: readonly (readonly [number, number])[] = SITES.map((s) => s.in);
