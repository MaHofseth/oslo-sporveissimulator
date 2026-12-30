import type { Models } from '../../district';
import { boilers, east, kitchen, pavilion, tower, walk } from './houses';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = {
  'gaustad-tower': tower, 'gaustad-7': east, 'gaustad-9': boilers, 'gaustad-27': kitchen,
  'gaustad-1': (s) => pavilion(s, { u0: -21, u1: 22.9, v0: -6.4, v1: 4.6, eaves: 9.8, ridge: 14.5, side: -1, turrets: [[-19.9, 3.2], [-19.9, -4.9]], bay: [-7.7, 9.4, 8.2] }),
  'gaustad-2': (s) => pavilion(s, { u0: -23, u1: 21, v0: -6.3, v1: 4.8, eaves: 9.8, ridge: 14.5, side: 1, turrets: [[19.9, 3.3], [19.9, -4.9]], bay: [-9.5, 7.6, 8.3] }),
  'gaustad-3': (s) => pavilion(s, { u0: -21.1, u1: 23, v0: -8.3, v1: 3.2, eaves: 10.6, ridge: 15.8, side: -1, turrets: [[-20.1, 2], [-20.1, -6.7]], wing: [-11.3, 3.2, 10.1] }),
  'gaustad-5': (s) => pavilion(s, { u0: -22.9, u1: 21, v0: -8.4, v1: 3.3, eaves: 10.6, ridge: 15.7, side: 1, turrets: [[19.9, 1.9], [19.9, -6.8]], wing: [-3.4, 11.1, 10.1] }),
  'gaustad-6': (s) => pavilion(s, { u0: -25.1, u1: 18.9, v0: -8.2, v1: 3, eaves: 9.6, ridge: 14.7, side: -1, turrets: [[-24, 1.8], [-24, -6.8]], wing: [-17.6, -3.1, 9.7], low: [18.9, 27.2, 5, 7.2] }),
  'gaustad-8': (s) => pavilion(s, { u0: -19.1, u1: 25, v0: -7.5, v1: 3.7, eaves: 9.5, ridge: 14.7, side: 1, turrets: [[23.8, 2.5], [23.8, -6]], wing: [5.1, 15.1, 9.3], low: [-26.9, -19.1, 6.8, 9.4] }),
  'gaustad-walk-1': (s) => walk(s, 18.5, 3.2, 4.8), 'gaustad-walk-2': (s) => walk(s, 18.4, 2.8, 4.3), 'gaustad-walk-3': (s) => walk(s, 17.2, 2.7, 4.2), 'gaustad-walk-6': (s) => walk(s, 17.5, 2.3, 3.6), 'gaustad-walk-8': (s) => walk(s, 17.4, 2.4, 3.8),
};
