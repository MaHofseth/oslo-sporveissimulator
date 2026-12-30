/**
 * Buildings one knows the west: Vækerø, Ullern, Røa, Hovseter, Holmenkollen and Jar, in place of the map's plain houses.
 * Outlines are OpenStreetMap's, heights Kartverket's laser survey, and what they look like is from photographs.
 *
 * Each stands in a frame of its own: u along the building and v to the left of that, both in metres.
 */
import type { Site } from '../../churches/plan';

export const SITES: readonly Site[] = [
  { id: 'holmenkollen-kapell', x: -3113, z: -5254.15, ux: 0.9895, uz: 0.1442, ground: 353.2, in: [-3113, -5254.1] }, // way 159200193
  { id: 'roa-kirke', x: -4747.6, z: -3464.63, ux: 0.9727, uz: 0.2322, ground: 156.9, in: [-4743.5, -3457] }, // way 150071632
  { id: 'voksen-kirke', x: -4397.71, z: -4287.13, ux: 0.9736, uz: 0.2285, ground: 152.5, in: [-4397.7, -4287.1] }, // way 166788989
  { id: 'vaekero-hydro', x: -4198.9, z: 397.86, ux: 0.3295, uz: -0.9442, ground: 8.6, in: [-4198.9, 397.9] }, // way 80763431
  { id: 'frognerseteren', x: -2824.46, z: -6594.56, ux: 0.9989, uz: -0.0464, ground: 437, in: [-2824.5, -6594.6] }, // way 91313630
  { id: 'kongsseteren', x: -3781.33, z: -6145.77, ux: 0.903, uz: -0.4295, ground: 476.8, in: [-3781.3, -6145.8] }, // way 106331590
  { id: 'vaekero-gard', x: -4084.47, z: 434.37, ux: 0.2304, uz: 0.9731, ground: 10.1, in: [-4084.5, 434.4] }, // way 132005645
  { id: 'lysebu', x: -4040.91, z: -6593.3, ux: 0.7412, uz: 0.6713, ground: 466.3, in: [-4040.9, -6593.3] }, // way 106448242
  { id: 'lysebu-north', x: -4073.99, z: -6508.64, ux: 0.6939, uz: -0.7201, ground: 470.7, in: [-4074, -6508.6] }, // way 106448223
  { id: 'lysebu-east', x: -4062.53, z: -6539.51, ux: 0.6776, uz: -0.7354, ground: 465.5, in: [-4062.5, -6539.5] }, // way 106448217
  { id: 'skoyen-kirke', x: -2272.94, z: -1196.24, ux: 0.9957, uz: 0.0923, ground: 36, in: [-2272.9, -1196.2] }, // way 44660883
  { id: 'skoyen-bells', x: -2250.62, z: -1184.84, ux: 0.0726, uz: -0.9974, ground: 37.8, in: [-2250.6, -1184.8] }, // way 912161162
  { id: 'jar-kirke', x: -6177.35, z: 9.44, ux: 0.892, uz: -0.452, ground: 59, in: [-6193.5, 14.5] }, // way 200498489
  { id: 'hovseter-skole', x: -4097.87, z: -3462.23, ux: 0.55, uz: -0.8352, ground: 143.9, in: [-4097.9, -3462.2] }, // way/133322744
];
/** Spots inside the houses of the map that these take the place of. */
export const OWN: readonly (readonly [number, number])[] = SITES.map((s) => s.in);
