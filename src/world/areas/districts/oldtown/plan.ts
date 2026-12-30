/** Where the known buildings of Grønland, Gamlebyen and Kampen stand. */
import type { Site } from '../../churches/plan';

export const SITES: readonly Site[] = [
  { id: 'asylet', x: 1925.49, z: 613.03, ux: 0.2744, uz: -0.9616, ground: 2.9, in: [1933.7,626.5] }, // way 111308409
  { id: 'saxegarden', x: 2065.73, z: 1651.21, ux: 0.3459, uz: 0.9383, ground: 9.0, in: [2065.7,1651.2] }, // way 111548117
  { id: 'bispegarden', x: 2324.18, z: 1359.22, ux: 0.2376, uz: -0.9714, ground: 17.2, in: [2324.2,1359.2] }, // way 111546625
  { id: 'kampen-menighetshus', x: 3100.39, z: 716.45, ux: 0.4022, uz: -0.9155, ground: 55.2, in: [3100.4,716.4] }, // way 132155278
  { id: 'gamlebyen-kapell', x: 2444.89, z: 1574.73, ux: 0.9732, uz: 0.2302, ground: 20.9, in: [2444.9,1574.7] }, // way 297183735
  { id: 'valerengen-prestegard', x: 3331.23, z: 1269.55, ux: 0.9870, uz: -0.1608, ground: 55.5, in: [3331.2,1269.6] }, // way 111641647
  { id: 'ostre-frikirke', x: 1929.09, z: 236.38, ux: 0.5854, uz: 0.8107, ground: 8.3, in: [1929.1,236.4] }, // way 113871548
  { id: 'toyenkirken', x: 2240.36, z: 414.57, ux: 0.8119, uz: -0.5838, ground: 10.4, in: [2240.4, 414.6] }, // way/111089628
  { id: 'etiopiske-kirke', x: 2440.25, z: 1772.37, ux: 0.9646, uz: 0.2638, ground: 22.4, in: [2440.3, 1772.4] }, // way 111555049
  { id: 'valerenga-baptistkirke', x: 3041.09, z: 1233.6, ux: 0.9452, uz: 0.3264, ground: 39, in: [3041.1, 1233.6] }, // way 111641714
  { id: 'tawfiiq', x: 2681.19, z: 963.14, ux: 0.7987, uz: 0.6017, ground: 23.7, in: [2681.2, 963.1] }, // way 215789663
];
/** Spots inside the houses of the map that these take the place of. */
export const OWN: readonly (readonly [number, number])[] = [...SITES.map((s) => s.in), [3042.4, 1225.4]]; // and the low house with the Baptists' door, way 111641709
