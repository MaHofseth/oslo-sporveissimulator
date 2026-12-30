/**
 * Buildings one knows the ring round the inner town: Sagene, Sinsen, Hasle and Vålerenga, and the botanical garden at Tøyen, in place of the map's plain houses.
 * Outlines are OpenStreetMap's, heights Kartverket's laser survey, and what they look like is from photographs.
 *
 * Each stands in a frame of its own: u along the building and v to the left of that, both in metres.
 */
import type { Site } from '../../churches/plan';

export const SITES: readonly Site[] = [
  { id: 'sagene-kirke', x: 1405.66, z: -2131.36, ux: 0.8934, uz: 0.4493, ground: 73.1, in: [1405.7, -2131.4] }, // way 113519280
  { id: 'sinsen-kirke', x: 3326.15, z: -1494.81, ux: 0.9086, uz: -0.4176, ground: 107.4, in: [3326.1, -1494.8] }, // way 110586537
  { id: 'hasle-kirke', x: 3147.14, z: -327.49, ux: 0.7847, uz: -0.6199, ground: 93, in: [3147.1, -327.5] }, // way 103980348
  { id: 'salemkirken', x: 1930.06, z: -1141.69, ux: 0.9952, uz: -0.0979, ground: 37.4, in: [1930.1, -1141.7] }, // way 87655214
  { id: 'zoologisk-museum', x: 2410.34, z: -148.23, ux: 0.0092, uz: 1, ground: 29.6, in: [2410.3, -148.2] }, // way 27011865
  { id: 'geologisk-museum', x: 2479.1, z: -148.79, ux: 0.0058, uz: 1, ground: 32.3, in: [2479.1, -148.8] }, // way 27011866
  { id: 'lids-hus', x: 2486.2, z: 53.26, ux: 0.1237, uz: 0.9923, ground: 30, in: [2486.2, 53.3] }, // way 27011867
  { id: 'toyen-hovedgard', x: 2376.7, z: 55.95, ux: 0.9848, uz: 0.1739, ground: 35.1, in: [2376.7, 56] }, // way 27011869
  { id: 'palmehuset', x: 2426.54, z: 82.05, ux: 0.9783, uz: -0.2074, ground: 31.6, in: [2426.5, 82.1] }, // way 33208853
  { id: 'vallhall', x: 4360.93, z: -218.91, ux: 0.9835, uz: -0.1807, ground: 95.3, in: [4360.9, -218.9] }, // way 50634101
  { id: 'jordal-amfi', x: 3130.25, z: 817.14, ux: 0.4143, uz: -0.9101, ground: 48.4, in: [3130.2, 817.1] }, // way 760875553
  { id: 'teknisk-museum', x: 3095.46, z: -5394.24, ux: 0.8666, uz: -0.4989, ground: 152.4, in: [3095.5, -5394.2] }, // way 54031035
  { id: 'kunstnernes-hus', x: 159, z: -120.84, ux: 0.6364, uz: -0.7713, ground: 31.5, in: [159, -120.8] }, // way 116409744
  { id: 'vigelandmuseet', x: -1563.13, z: -486.97, ux: 0.9665, uz: 0.2566, ground: 33.8, in: [-1563.1, -487] }, // way 30176633
  { id: 'villa-otium', x: -1555.27, z: -304.14, ux: 0.2397, uz: -0.9709, ground: 31.2, in: [-1555.3, -304.1] }, // way 133354731
  { id: 'musikkhogskolen', x: -781.87, z: -1567.45, ux: 0.783, uz: -0.6221, ground: 54.4, in: [-781.9, -1567.4] }, // way 28005791
  { id: 'lovisenberg-kirke', x: 933.08, z: -1552.98, ux: 0.8624, uz: 0.5063, ground: 76.9, in: [933.1, -1553] }, // way 115164463
  { id: 'sagene-folkebad', x: 1751.03, z: -1434.73, ux: 0.7040, uz: -0.7102, ground: 51.8, in: [1751.0, -1434.7] }, // way 113509471
  { id: 'trikkestallen', x: 2233.98, z: -1571.47, ux: 0.3837, uz: -0.9235, ground: 66.4, in: [2234.0, -1571.5] }, // way 72563094
  { id: 'bjolsenhallen', x: 1911.08, z: -2753.42, ux: 0.1042, uz: -0.9946, ground: 92.2, in: [1911.1, -2753.4] }, // way 67522794
  { id: 'kanonhallen', x: 3624.38, z: -1446.61, ux: 0.4901, uz: -0.8717, ground: 111.9, in: [3624.4,-1446.6] }, // way 64605833
];
/** Spots inside the houses of the map that these take the place of. */
export const OWN: readonly (readonly [number, number])[] = SITES.map((s) => s.in);
