/**
 * Known buildings in Bærum, from Lysaker to Helgerud, in place of the map's plain houses.
 * Outlines are OpenStreetMap's, heights Kartverket's laser survey, and what they look like is from photographs.
 *
 * Each stands in a frame of its own: u along the building and v to the left of that, both in metres.
 */
import type { Site } from '../../churches/plan';

export const SITES: readonly Site[] = [
  { id: 'haslum-kirke', x: -9075.68, z: -589.24, ux: 0.9693, uz: 0.246, ground: 110.3, in: [-9075.7, -589.2] }, // way 35947041
  { id: 'hovik-kirke', x: -8443.71, z: 2163.86, ux: 0.6161, uz: 0.7877, ground: 30.4, in: [-8443.7, 2163.9] }, // way 237600492
  { id: 'helgerud-kirke', x: -12014.22, z: 1796.24, ux: 0.7697, uz: 0.6384, ground: 80.3, in: [-12014.2, 1796.2] }, // way 116690750
  { id: 'osteras-kirke', x: -6766.24, z: -2429.2, ux: 0.9587, uz: 0.2845, ground: 144.7, in: [-6766.2, -2429.2] }, // way 230036879
  { id: 'grinilund-kirke', x: -5883.93, z: -3402.41, ux: 0.0294, uz: -0.9996, ground: 150.1, in: [-5883.9, -3402.4] }, // way 59458870
  { id: 'stabekkslottet', x: -7431.4, z: 261.83, ux: 0.3244, uz: -0.9459, ground: 78.3, in: [-7431.4, 261.8] }, // way 266299670
  { id: 'fornebu-hovedgard', x: -5388.52, z: 1782.45, ux: 0.833, uz: 0.5532, ground: 16.6, in: [-5388.5, 1782.5] }, // way 53159095
  { id: 'polhogda', x: -5204.47, z: 1432.04, ux: 0.1561, uz: -0.9877, ground: 32.9, in: [-5204.5,1432.0] }, // way 290558018
  { id: 'diamanten', x: -5590.06, z: 1345.69, ux: 0.9992, uz: -0.0396, ground: 15.6, in: [-5590.1,1345.7] }, // way 150976400
  { id: 'nadderudhallen', x: -8038.43, z: -338.79, ux: 0.8331, uz: 0.5532, ground: 64.8, in: [-8038.4, -338.8] }, // way 37228735
  { id: 'ringstabekk-skole', x: -7115.85, z: 15.11, ux: 0.6416, uz: -0.7671, ground: 61.5, in: [-7115.9, 15.1] }, // way 108114141
  { id: 'fornebu-arena', x: -5829.99, z: 1721.55, ux: 0.7855, uz: 0.6189, ground: 18.3, in: [-5830, 1721.6] }, // relation 6043043
  { id: 'equinor', x: -5477.33, z: 2518.95, ux: 0.6862, uz: 0.7274, ground: 7.6, in: [-5477.3, 2519] }, // relation 6043335
  { id: 'stabekk-stasjon', x: -6733.04, z: 1117.9, ux: 0.8541, uz: -0.5201, ground: 21.8, in: [-6733, 1117.9] }, // way 181344677
  { id: 'jar-isforum', x: -6137.33, z: 127.99, ux: 0.8663, uz: -0.4995, ground: 47.8, in: [-6137.3, 128] }, // way 40843133
  { id: 'oslofjord-folkehogskole', x: -6898.81, z: 1651.87, ux: 0.9587, uz: 0.2844, ground: 10.3, in: [-6890.2, 1653.9] }, // way 97684977
  { id: 'baerum-sykehus', x: -12161.47, z: 2232.14, ux: 0.9941, uz: -0.1081, ground: 82.8, in: [-12161.5, 2232.1] }, // relation 13828627
  { id: 'baerum-sykehus-gamle', x: -12070.12, z: 2240.05, ux: 0.0726, uz: 0.9974, ground: 76.5, in: [-12070.1, 2240] }, // way/1033416721
  { id: 'telenor-north', x: -5504, z: 2030, ux: 1, uz: 0, ground: 10, in: [-5492.3, 2036.8] }, // way/23652206
  { id: 'telenor-south', x: -5537, z: 2192, ux: 1, uz: 0, ground: 10, in: [-5581, 2202] }, // way/85610489
  { id: 'telenor-square', x: -5547, z: 2113, ux: 1, uz: 0, ground: 13.5, in: [-5574.5, 2128.6] }, // way/68580112
  { id: 'henie-onstad', x: -9783, z: 3318, ux: 1, uz: 0, ground: 10, in: [-9774.1, 3319] }, // way/41801211
  { id: 'osteras-senter', x: -6738.23, z: -2789.31, ux: 0.2717, uz: -0.9624, ground: 161.1, in: [-6742.2, -2775] }, // way/229971808
  { id: 'storoya', x: -6526, z: 2672, ux: 0.2298, uz: 0.9732, ground: 12.5, in: [-6522.9, 2671.7] }, // way/292629831
  { id: 'hlt-stabekk', x: -6906.20, z: 1729.01, ux: 0.0219, uz: -0.9998, ground: 8.8, in: [-6906.2, 1729] }, // way 97684981
  { id: 'mariakirken-stabekk', x: -6525.18, z: 828.88, ux: 0.8764, uz: -0.4815, ground: 30.8, in: [-6525.2, 828.9] }, // way 285631946
  { id: 'kilentunet', x: -5947.29, z: 1302.34, ux: 0.9371, uz: 0.3489, ground: 21.7, in: [-5947.3, 1302.3] }, // way 288818679
  { id: 'misjonskirken-baerum', x: -6317.20, z: 1022.94, ux: 0.5739, uz: 0.8189, ground: 30, in: [-6317.2, 1022.9] }, // way 288816584
];
/** Spots inside the houses of the map that these take the place of. */
export const OWN: readonly (readonly [number, number])[] = [...SITES.map((s) => s.in), [-6162.7, 144.4], [-6885.2, 1679.8], [-6897.4, 1641.0], [-12105.2, 2194.5]];
