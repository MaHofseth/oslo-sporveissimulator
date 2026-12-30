/**
 * Known houses in the middle of the town, from Akershus and Vaterland up to Marienlyst and Vinderen, in place of the map's plain houses.
 * Outlines are OpenStreetMap's, heights Kartverket's laser survey, and what they look like is from photographs.
 *
 * Each stands in a frame of its own: u along the building and v to the left of that, both in metres.
 */
import type { Site } from '../../churches/plan';

export const SITES: readonly Site[] = [
  { id: 'spektrum', x: 1486.11, z: 605.56, ux: 0.8696, uz: -0.4937, ground: 4.1, in: [1486.1, 605.6] }, // way 10568134
  { id: 'litteraturhuset', x: 39.35, z: -215.54, ux: 0.6429, uz: -0.7659, ground: 33.5, in: [39.4, -215.5] }, // way 107919316
  { id: 'militaerhospitalet', x: 864.91, z: 1258.17, ux: 0.9, uz: 0.436, ground: 3.7, in: [872.2, 1256.9] }, // way 33610065
  { id: 'radmannsgarden', x: 692.34, z: 919.14, ux: 0.432, uz: -0.9019, ground: 7, in: [685.3, 934.4] }, // way 112506377
  { id: 'anatomigarden', x: 678.39, z: 901.01, ux: 0.893, uz: 0.45, ground: 8, in: [678.4, 901] }, // way 112506369
  { id: 'gamle-radhus', x: 672.92, z: 959.71, ux: 0.9064, uz: 0.4225, ground: 7.5, in: [672.9, 959.7] }, // way 111833905
  { id: 'krigsskolen', x: 967.62, z: 962.5, ux: 0.3969, uz: -0.9179, ground: 5.7, in: [967.6, 962.5] }, // way 112502863
  { id: 'mollergata-19', x: 1114.21, z: 360.03, ux: 0.5677, uz: -0.8233, ground: 15.4, in: [1114.2, 360] }, // way 112207578
  { id: 'observatoriet', x: -564.14, z: 633.27, ux: 0, uz: -1, ground: 23.1, in: [-564.1, 633.3] }, // way 134468457
  { id: 'fjernsynshuset', x: -418.56, z: -1937.13, ux: 0.7613, uz: 0.6484, ground: 65.6, in: [-418.6, -1937.1] }, // way 295397836
  { id: 'dovekirken', x: -83.82, z: -1243.8, ux: 0.8283, uz: -0.5603, ground: 59.7, in: [-83.8, -1243.8] }, // way 114994574
  { id: 'dovekirken-bells', x: -76.05, z: -1226.55, ux: 0.8485, uz: -0.5292, ground: 60.1, in: [-76.1, -1226.6] }, // way 912172227
  { id: 'villa-stenersen', x: -1640.51, z: -2312.78, ux: 0.9228, uz: 0.3852, ground: 83, in: [-1640.5, -2312.8] }, // way 219440002
  { id: 'kunststallen', x: -254.57, z: 260.3, ux: 0.9937, uz: 0.1117, ground: 25.8, in: [-254.6, 260.3] }, // way 132766114
  { id: 'lokomotivverkstedet', x: 1977.16, z: 1604.3, ux: 0.9719, uz: 0.2354, ground: 5.7, in: [1977.2, 1604.3] }, // way 111656120
  { id: 'torggata-bad', x: 1256.26, z: 278.49, ux: 0.7373, uz: 0.6756, ground: 11.3, in: [1256.3, 278.5] }, // way 112233108
  { id: 'briskeby-brannstasjon', x: -630.46, z: -452.74, ux: 0.6586, uz: 0.7525, ground: 46.5, in: [-630.5, -452.7] }, // way 129272040
  { id: 'jodisk-museum', x: 1532.51, z: 240.76, ux: 0.6394, uz: 0.7689, ground: 9.1, in: [1532.5, 240.8] }, // way 112401084
];
/** Spots inside the houses of the map that these take the place of. */
export const OWN: readonly (readonly [number, number])[] = SITES.map((s) => s.in);
