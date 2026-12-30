/**
 * Buildings one knows Groruddalen south of the railway: Ulven, Alnabru, Tveita, Haugerud, Furuset and Ellingsrud, in place of the map's plain houses.
 * Outlines are OpenStreetMap's, heights Kartverket's laser survey, and what they look like is from photographs.
 *
 * Each stands in a frame of its own: u along the building and v to the left of that, both in metres.
 */
import type { Site } from '../../churches/plan';

export const SITES: readonly Site[] = [
  { id: 'haugerud-kirke', x: 7260.83, z: -330.62, ux: 0.5152, uz: -0.8571, ground: 173.6, in: [7260.8, -330.6] }, // way 154762904
  { id: 'ellingsrud-kirke', x: 10541.14, z: -2069.92, ux: 0.4806, uz: 0.877, ground: 207.6, in: [10541.1, -2069.9] }, // way 155437573
  { id: 'furuset-kirke', x: 9006.87, z: -2625.61, ux: 0.549, uz: -0.8358, ground: 165.4, in: [9006.9, -2625.6] }, // way 130893646
  { id: 'baitun-nasr', x: 9540.17, z: -2360.85, ux: 0.0046, uz: -1, ground: 160.9, in: [9540.2, -2360.8] }, // way 155330109
  { id: 'furuset-forum', x: 9418.28, z: -2424.13, ux: 1, uz: 0.0084, ground: 158.2, in: [9418.3, -2424.1] }, // way 131269106
  { id: 'trosterudvillaen', x: 7745.88, z: -554.17, ux: 0.2011, uz: 0.9796, ground: 184.4, in: [7745.9, -554.2] }, // way 154544752
  { id: 'gurdwara', x: 5985.35, z: -687.54, ux: 0.9988, uz: 0.0498, ground: 92.2, in: [5985.3, -687.5] }, // way 911477960
  { id: 'ostre-aker-kirke', x: 5146.02, z: -405.41, ux: 0.2262, uz: 0.9741, ground: 121.2, in: [5146, -405.4] }, // way 113442993
  { id: 'lunden-kloster', x: 5624.45, z: -2608.73, ux: 0.9628, uz: 0.2702, ground: 149.8, in: [5606.9, -2606.9] }, // way 52048958
  { id: 'ostre-gravlund', x: 4424.38, z: 423.83, ux: 0.6926, uz: 0.7213, ground: 90.4, in: [4424.4, 423.8] }, // way 158024085
  { id: 'alfaset-krematorium', x: 7323.03, z: -1546.51, ux: 0.3862, uz: -0.9224, ground: 124.6, in: [7323.0, -1546.5] }, // way 48427866
  { id: 'alfaset-kapell', x: 7282.52, z: -1555.67, ux: 0.9234, uz: 0.3839, ground: 124.5, in: [7282.5, -1555.7] }, // way 48421218
  { id: 'teisen-gard', x: 4955.86, z: 457.18, ux: 0.4028, uz: -0.9153, ground: 103.8, in: [4955.9, 457.2] }, // way/70248643
];
/** Spots inside the houses of the map that these take the place of. */
export const OWN: readonly (readonly [number, number])[] = [...SITES.map((s) => s.in), [10539.8, -2043.6]]; // and the bell tower at Ellingsrud, way 1030655453
