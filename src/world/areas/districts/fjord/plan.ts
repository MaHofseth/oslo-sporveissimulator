/**
 * Buildings one knows the fjord: Bygdøy, the harbour and the islands, in place of the map's plain houses.
 * Outlines are OpenStreetMap's, heights Kartverket's laser survey, and what they look like is from photographs.
 *
 * Each stands in a frame of its own: u along the building and v to the left of that, both in metres.
 */
import type { Site } from '../../churches/plan';

export const SITES: readonly Site[] = [
  { id: 'framhuset', x: -1594.72, z: 1688.93, ux: 0.8171, uz: -0.5765, ground: 3.3, in: [-1594.7, 1688.9] }, // way 128980495
  { id: 'gjoa', x: -1624.22, z: 1645.58, ux: 0.8164, uz: -0.5775, ground: 3.4, in: [-1624.2, 1645.6] }, // way 360595435
  { id: 'framhallen', x: -1578.04, z: 1709.38, ux: 0.8194, uz: -0.5733, ground: 3.3, in: [-1578, 1709.4] }, // way 128980481
  { id: 'kon-tiki', x: -1680.85, z: 1671.12, ux: 0.8228, uz: -0.5683, ground: 5.3, in: [-1680.9, 1671.1] }, // way 28476403
  { id: 'maritimt', x: -1651.13, z: 1756.72, ux: 0.8173, uz: -0.5763, ground: 4.9, in: [-1651.1, 1756.7] }, // way 140259933
  { id: 'maritimt-fjord', x: -1634.7, z: 1808.97, ux: 0.818, uz: -0.5753, ground: 8.6, in: [-1634.7, 1809] }, // way 605176427
  { id: 'vikingskipshuset', x: -2428.18, z: 1520.63, ux: 0.551, uz: 0.8345, ground: 16.6, in: [-2428.2, 1520.6] }, // way 28475470
  { id: 'vikingtidsmuseet', x: -2488.57, z: 1497.62, ux: 0.9787, uz: -0.2053, ground: 15.5, in: [-2467.9, 1538.8] }, // way 141843953
  { id: 'oscarshall', x: -1997.26, z: 918.75, ux: 0.5859, uz: 0.8104, ground: 27.1, in: [-1997.3, 918.8] }, // way 150542667, and its tower, way 238963104
  { id: 'villa-grande', x: -2790.43, z: 2164.62, ux: 0.4516, uz: -0.8922, ground: 23.1, in: [-2790.4, 2164.6] }, // way 134403997
  { id: 'bygdoy-kirke', x: -2746.43, z: 1374.06, ux: 0.8618, uz: -0.5072, ground: 37.1, in: [-2746.4, 1374.1] }, // way 143896792
  { id: 'bygdoy-klokker', x: -2775.12, z: 1379.89, ux: 0.8616, uz: -0.5076, ground: 37.3, in: [-2775.1, 1379.9] }, // way 143896791
  { id: 'gol-stavkirke', x: -2496.99, z: 1167.73, ux: 0.8335, uz: -0.5525, ground: 33.7, in: [-2497, 1167.7] }, // way 161661199
  { id: 'ormoy-kirke', x: 1920.84, z: 4655.22, ux: 0.6579, uz: -0.7531, ground: 30.4, in: [1920.8, 4655.2] }, // way 134933076
  { id: 'kongen', x: -1449.22, z: 1006.16, ux: 0.5603, uz: 0.8283, ground: 2.2, in: [-1449.2, 1006.2] }, // way 27767764
  { id: 'dronningen', x: -1668.82, z: 1136.6, ux: 0.3461, uz: -0.9382, ground: 2.3, in: [-1668.8, 1136.6] }, // way 71461235
  { id: 'dyna-fyr', x: -2213.58, z: 2632.68, ux: 0.1737, uz: -0.9848, ground: 0, in: [-2213.6, 2632.7] }, // way 464115007
  { id: 'hovedoya-kloster', x: 6.35, z: 2445.66, ux: 0.0512, uz: 0.9987, ground: 15.2, in: [6.3, 2445.7] }, // way 818872886, the tower
  { id: 'sjomannskirken', x: -1968.11, z: 1972.19, ux: 0.7953, uz: -0.6062, ground: 8.4, in: [-1968.1, 1972.2] }, // way 154551161
  { id: 'villa-paus', x: -1872.91, z: 1433.22, ux: 0.7066, uz: -0.7077, ground: 10.7, in: [-1872.9,1433.2] }, // way 1031550762
  { id: 'sjoskolen', x: 559.26, z: 2471.13, ux: 0.8360, uz: -0.5487, ground: 1.8, in: [559.3,2471.1] }, // way 119053770
  { id: 'wessels-gate-15', x: -2393.93, z: 1406.15, ux: 0.8686, uz: -0.4955, ground: 15.1, in: [-2391, 1401.1] }, // way 161661201
  { id: 'stromsborg', x: -3008.3, z: 1394.85, ux: 0.6686, uz: -0.7436, ground: 27.7, in: [-3008.3, 1394.9] }, // way 143415737
  { id: 'sjursoya-silo', x: 1468, z: 3296, ux: 0.8747, uz: -0.4847, ground: 3, in: [1466.5, 3303.3] }, // way/139668684
  { id: 'sjursoya-sement', x: 1575, z: 3262, ux: 0.8747, uz: -0.4847, ground: 3, in: [1562.7, 3248.6] }, // way/139668765
  { id: 'sjursoya-tanker', x: 1715, z: 3340, ux: 1, uz: 0, ground: 3, in: [1731, 3269.7] }, // the tanks, from the laser
  { id: 'sjursoya-vest', x: 1240, z: 3545, ux: 0.989, uz: -0.1479, ground: 3, in: [1240, 3545] }, // cranes and stacks, from the laser
  { id: 'sjursoya-ost', x: 1540, z: 3470, ux: 0.989, uz: -0.1479, ground: 3, in: [1540, 3470] }, // the same
];
/** Spots inside the houses of the map that these take the place of. */
export const OWN: readonly (readonly [number, number])[] = [...SITES.map((s) => s.in), [-2004, 921], [1571.9, 3254.6]];
