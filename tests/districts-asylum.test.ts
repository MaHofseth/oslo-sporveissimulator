import { MODELS } from '../src/world/areas/districts/asylum/models';
import { OWN, SITES } from '../src/world/areas/districts/asylum/plan';
import { checkPlaces, type Known } from './placekit';

const at = (id: string) => SITES.find((s) => s.id === id)!;
const ALL: Known[] = [
  { site: at('gaustad-tower'), houses: 2, tall: 46.7, laser: [[-10, 0, 16.5], [-10, 6, 13], [-10, -6, 13], [10, 6, 16], [10, -6, 16], [0, 16, 9], [0, -16, 9], [20, 2, 27]] },
  { site: at('gaustad-1'), tall: 16.1, laser: [[0, 0, 14], [0, -4, 11.5], [12, -2, 14], [2, 6, 11], [-20, 4, 13]] },
  { site: at('gaustad-2'), tall: 16.1, laser: [[0, 0, 14], [0, -4, 12], [-12, -2, 13.5], [-2, 6, 11], [20, 4, 14]] },
  { site: at('gaustad-3'), tall: 17.1, laser: [[10, -2, 15.5], [10, -6, 12.5], [10, 2, 12], [-4, 6, 14], [-4, 2, 15], [-20, 4, 12]] },
  { site: at('gaustad-5'), tall: 17.1, laser: [[-10, -2, 15.3], [-10, -6, 12.5], [-10, 2, 11.5], [4, 6, 14], [4, 2, 15], [20, 4, 13]] },
  { site: at('gaustad-6'), tall: 16, laser: [[0, -2, 14.2], [0, -6, 11.5], [0, 0, 12.5], [-10, 4, 14], [-10, 8, 11.5], [22, -2, 7], [22, 0, 6]] },
  { site: at('gaustad-8'), tall: 16, laser: [[-6, -2, 14.3], [-6, -6, 11], [-6, 2, 11], [10, 4, 13], [-24, -2, 9], [-24, 2, 7]] },
  { site: at('gaustad-7'), tall: 13.7, laser: [[0, 0, 12], [0, 4, 10], [-10, -4, 10], [8, 2, 11]] },
  { site: at('gaustad-9'), houses: 2, tall: 56, laser: [[0, 2, 11.3], [10, -4, 9], [10, 6, 9], [-16, 2, 6], [-16, -4, 3.5]] },
  { site: at('gaustad-27'), tall: 9.1, laser: [[0, -2, 7], [0, -5, 5.5], [8, -2, 7], [-12, 4, 4.2], [14, 5, 4]] },
  { site: at('gaustad-walk-1'), tall: 4.8, laser: [[12, 0, 5], [16, 0, 5], [-16, 0, 5]] },
  { site: at('gaustad-walk-2'), tall: 4.3, laser: [[-12, 0, 4], [-8, 0, 4], [14, 0, 4]] },
  { site: at('gaustad-walk-3'), tall: 4.2, laser: [[0, 0, 4], [10, 0, 4], [-10, 1, 4]] },
  { site: at('gaustad-walk-6'), tall: 3.6, laser: [[-12, 0, 3], [-6, 1, 3], [12, 0, 3]] },
  { site: at('gaustad-walk-8'), tall: 3.8, laser: [[0, 0, 4], [10, -1, 3], [-10, 0, 3.7]] },
];
checkPlaces('asylum', SITES, MODELS, OWN, ALL);
