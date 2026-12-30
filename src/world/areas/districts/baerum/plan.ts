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
];
/** Spots inside the houses of the map that these take the place of. */
export const OWN: readonly (readonly [number, number])[] = SITES.map((s) => s.in);
