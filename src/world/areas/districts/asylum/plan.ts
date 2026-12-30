/** Where the houses of the old Gaustad asylum stand: pavilions of brick on both sides of a house with a tower, tied together by covered walks. */
import type { Site } from '../../churches/plan';

export const SITES: readonly Site[] = [
  { id: 'gaustad-tower', x: -485.03, z: -3453.21, ux: 0.1234, uz: 0.9924, ground: 121.2, in: [-485, -3453.2] }, // way 185765285
  { id: 'gaustad-1', x: -523.66, z: -3399.43, ux: 0.9915, uz: -0.1298, ground: 120.2, in: [-523.7, -3399.4] }, // way 43222620
  { id: 'gaustad-2', x: -434.08, z: -3410.83, ux: 0.9919, uz: -0.1269, ground: 120.2, in: [-434.1, -3410.8] }, // way 43222621
  { id: 'gaustad-3', x: -530.02, z: -3448.90, ux: 0.9911, uz: -0.1331, ground: 121.0, in: [-530, -3448.9] }, // way 185765286
  { id: 'gaustad-5', x: -440.48, z: -3460.36, ux: 0.9922, uz: -0.1247, ground: 121.2, in: [-440.5, -3460.4] }, // way 43222622
  { id: 'gaustad-6', x: -532.03, z: -3494.30, ux: 0.9916, uz: -0.1295, ground: 122.2, in: [-532, -3494.3] }, // way 43222624
  { id: 'gaustad-8', x: -450.17, z: -3504.07, ux: 0.9920, uz: -0.1264, ground: 122.3, in: [-450.2, -3504.1] }, // way 43222614
  { id: 'gaustad-7', x: -491.80, z: -3503.09, ux: 0.1290, uz: 0.9916, ground: 123.2, in: [-491.8, -3503.1] }, // way 43222623
  { id: 'gaustad-9', x: -501.65, z: -3565.54, ux: 0.1284, uz: 0.9917, ground: 124.6, in: [-501.7, -3565.5] }, // way 43222616
  { id: 'gaustad-27', x: -467.14, z: -3477.32, ux: 0.1345, uz: 0.9909, ground: 122.0, in: [-465.1, -3487.7] }, // way 637948498
  { id: 'gaustad-walk-1', x: -506.06, z: -3425.00, ux: 0.1279, uz: 0.9918, ground: 120.4, in: [-506.1, -3425] }, // way 67712566
  { id: 'gaustad-walk-2', x: -457.58, z: -3431.23, ux: 0.1245, uz: 0.9922, ground: 121.1, in: [-457.6, -3431.2] }, // way 637948468
  { id: 'gaustad-walk-3', x: -512.13, z: -3471.84, ux: 0.1304, uz: 0.9915, ground: 122.4, in: [-512.1, -3471.8] }, // way 637948499
  { id: 'gaustad-walk-6', x: -517.96, z: -3516.55, ux: 0.1318, uz: 0.9913, ground: 124.1, in: [-518, -3516.6] }, // way 1023060141
  { id: 'gaustad-walk-8', x: -469.73, z: -3522.78, ux: 0.1307, uz: 0.9914, ground: 123.9, in: [-469.7, -3522.8] }, // way 637948496
];
/** Spots inside the houses of the map that these take the place of. */
export const OWN: readonly (readonly [number, number])[] = [...SITES.map((s) => s.in), [-511, -3565.4], [-482.8, -3435.2], [-508.8, -3495.0], [-472.7, -3499.2], [-502.3, -3581.1]]; // and the chimney, and the tower
