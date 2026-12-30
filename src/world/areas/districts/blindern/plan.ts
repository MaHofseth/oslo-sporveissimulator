/**
 * The university at Blindern, the students' home beside it and the institutes on Gaustad, in place of the map's plain houses.
 * Outlines are OpenStreetMap's, heights Kartverket's laser survey, and what they look like is from photographs.
 *
 * Each stands in a frame of its own: u along the building and v to the left of that, both in metres.
 */
import type { Site } from '../../churches/plan';

export const SITES: readonly Site[] = [
  { id: 'niels-henrik-abel', x: -259.68, z: -2352.12, ux: 0.6195, uz: -0.785, ground: 90, in: [-259.7, -2352.1] }, // way 5011974
  { id: 'vilhelm-bjerknes', x: -256.91, z: -2409.04, ux: 0.7855, uz: 0.6188, ground: 90.7, in: [-256.9, -2409] }, // way 5011980
  { id: 'sophus-lie', x: -304.6, z: -2347.61, ux: 0.6215, uz: -0.7834, ground: 89.9, in: [-304.6, -2347.6] }, // way 5011967
  { id: 'frederikke', x: -370.23, z: -2452.23, ux: 0.6189, uz: -0.7855, ground: 89.2, in: [-370.2, -2452.2] }, // way 5011970
  { id: 'idrettsbygningen', x: -325.21, z: -2494.1, ux: 0.6235, uz: -0.7818, ground: 91.7, in: [-325.2, -2494.1] }, // way 5011972
  { id: 'kristian-ottosen', x: -382.07, z: -2381.95, ux: 0.6188, uz: -0.7855, ground: 89.2, in: [-382.1, -2381.9] }, // way 5011964
  { id: 'lucy-smith', x: -423.72, z: -2401.78, ux: 0.782, uz: 0.6232, ground: 88.5, in: [-423.7, -2401.8] }, // way 5011965
  { id: 'villa-eika', x: -426.16, z: -2342.43, ux: 0.4914, uz: -0.8709, ground: 87.2, in: [-426.2, -2342.4] }, // way 5011962
  { id: 'georg-sverdrup', x: -360.39, z: -2281.91, ux: 0.6192, uz: -0.7852, ground: 84.6, in: [-360.4, -2281.9] }, // relation 12003721
  { id: 'harriet-holter', x: -219.8, z: -2494.24, ux: 0.6164, uz: -0.7874, ground: 91.8, in: [-219.8, -2494.2] }, // way 5012004
  { id: 'sophus-bugge', x: -278.05, z: -2562.36, ux: 0.787, uz: 0.617, ground: 92, in: [-278, -2562.4] }, // way 5012018
  { id: 'helga-eng', x: -499.34, z: -2249.77, ux: 0.6172, uz: -0.7868, ground: 81.8, in: [-499.3, -2249.8] }, // way 5011947
  { id: 'svein-rosseland', x: -567.5, z: -2241.02, ux: 0.6177, uz: -0.7864, ground: 80.8, in: [-567.5, -2241] }, // way 5011954
  { id: 'farmasibygningen', x: -424.79, z: -2191.65, ux: 0.6194, uz: -0.7851, ground: 81, in: [-424.8, -2191.6] }, // relation 9329987
  { id: 'kristine-bonnevie', x: -279.1, z: -2195, ux: 0.6162, uz: -0.7876, ground: 77, in: [-279.1, -2195] }, // relation 1813509
  { id: 'studenthjem', x: -474.4, z: -2505.88, ux: 0.7865, uz: 0.6176, ground: 90.3, in: [-474.4, -2505.9] }, // way 94997464
  { id: 'studenthjem-east', x: -491.87, z: -2455.92, ux: 0.5957, uz: -0.8032, ground: 89.8, in: [-491.9, -2455.9] }, // way 93318053
  { id: 'studenthjem-west', x: -537.39, z: -2491.18, ux: 0.5988, uz: -0.8009, ground: 90.4, in: [-537.4, -2491.2] }, // way 94997461
  { id: 'studenthjem-gate', x: -433.55, z: -2449.68, ux: 0.61, uz: -0.7924, ground: 89.2, in: [-424.2, -2461.5] }, // way 94997463
  { id: 'studenthjem-north', x: -464.27, z: -2538.47, ux: 0.7767, uz: 0.6299, ground: 91.1, in: [-464.3, -2538.5] }, // way 94997465
  { id: 'meteorologisk', x: -417.59, z: -2694.33, ux: 0.784, uz: 0.6208, ground: 95.6, in: [-417.6, -2694.3] }, // way 5012038
  { id: 'tallhall', x: -375.09, z: -2725.64, ux: 0.7791, uz: 0.6269, ground: 95.6, in: [-375.1, -2725.6] }, // way 221612008
  { id: 'harald-schjelderup', x: -825.38, z: -2808.79, ux: 0.0969, uz: -0.9953, ground: 96.3, in: [-825.3, -2828.4] }, // way 94991712
  { id: 'kjemibygningen', x: -525.39, z: -2063.56, ux: 0.6190, uz: -0.7854, ground: 79.7, in: [-525.4, -2063.6] }, // relation 9329984
  { id: 'kjemibygningen-north', x: -611.32, z: -2109.11, ux: 0.6234, uz: -0.7819, ground: 76.2, in: [-611.3, -2109.1] }, // relation 9329983
  { id: 'kjemibygningen-low', x: -650.85, z: -2081.70, ux: 0.6218, uz: -0.7832, ground: 72.2, in: [-650.8, -2081.7] }, // way 670789083
  { id: 'fysikkbygningen', x: -520.67, z: -2146.86, ux: 0.6155, uz: -0.7881, ground: 80.4, in: [-529.6, -2165.7] }, // relation 9329985
  { id: 'forskningsparken', x: -640.24, z: -2634.31, ux: 0.6082, uz: -0.7940, ground: 80.6, in: [-619.8, -2618.3] }, // ways 747877982 and 1023063007
  { id: 'forskningsparken-white', x: -589.75, z: -2654.67, ux: 0.6110, uz: -0.7916, ground: 82.7, in: [-589.7, -2654.7] }, // way 1023061296
  { id: 'forskningsparken-brick', x: -633.70, z: -2687.25, ux: 0.6082, uz: -0.7940, ground: 86.6, in: [-633.7, -2687.3] }, // relation 13698998
  { id: 'domus-medica', x: -698.69, z: -3129.36, ux: 0.7866, uz: 0.6175, ground: 114.1, in: [-698.7, -3129.4] }, // relation/8848405
  { id: 'rikshospitalet', x: -688.66, z: -3477.68, ux: 0.9914, uz: -0.1309, ground: 121.4, in: [-688.7, -3477.7] }, // way/5047659
  { id: 'rikshospitalet-south', x: -712.96, z: -3318.25, ux: 0.1219, uz: 0.9925, ground: 115.3, in: [-730.3, -3336.3] }, // relation/13698996
  { id: 'rikshospitalet-west', x: -783.06, z: -3450.21, ux: 0.9837, uz: 0.1801, ground: 115.3, in: [-827.5, -3346.5] }, // relation/1629001
];
/** Spots inside the houses of the map that these take the place of. */
export const OWN: readonly (readonly [number, number])[] = [...SITES.map((s) => s.in), [-657, -2647.3]]; // and the second laboratory of the science park
