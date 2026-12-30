import { MODELS } from '../src/world/areas/districts/grorud/models';
import { OWN, SITES } from '../src/world/areas/districts/grorud/plan';
import { checkPlaces, type Known } from './placekit';

const at = (id: string) => SITES.find((s) => s.id === id)!;
const ALL: Known[] = [
  { site: at('grorud-kirke'), tall: 34, laser: [[2, 0, 15], [-2, 8, 12], [2, -8, 15], [-14, 3, 13.5], [-18, 0, 11], [16, 0, 11], [10, -9, 5], [-12, -8, 27]] },
  { site: at('fossum-kirke'), tall: 10.6, laser: [[0, -4, 10], [0, 2, 8.5], [-16, 10, 5], [18, 8, 6], [0, -8, 7], [0, -14, 4]] },
  { site: at('stovner-kirke'), tall: 13, laser: [[2, 12, 12], [-6, 12, 9], [-14, 12, 6], [2, 0, 11], [-10, 0, 6], [-4, -10, 7], [6, 12, 5], [10, -18, 5]] },
  { site: at('romsas-kirke'), tall: 13, laser: [[4, 0, 11.3], [4, 6, 8], [-10, 0, 11], [4, 12, 8], [12, -12, 8], [0, -14, 7.3]], slack: 0.6 },
  { site: at('romsas-klokker'), tall: 12.1, laser: [[0.2, 0.2, 10.5], [-0.8, -0.8, 10], [0.8, -0.6, 10]], houses: 0 },
  { site: at('hoybraten-kirke'), tall: 24.6, laser: [[4, -4, 11], [4, -7, 7.5], [4, -1, 7.7], [-10, 8, 5], [12, 3, 3.5], [-13, -4, 7.5]] },
  { site: at('bredtvet-kirke'), tall: 20.4, laser: [[16, 0, 9.4], [16, -9, 10], [0, -10, 6], [-16, 4, 4], [-16, 12, 3], [28.5, -13, 16.7], [28.5, -15, 17.7]], houses: 2 },
  { site: at('linderud-gard'), tall: 14.6, laser: [[-18, 4, 13], [-10, 0, 11], [-10, 6, 12], [-24, 4, 11], [4, 2, 12.4], [16, -4, 12], [22, -6, 11], [-10, 10, 5.4]] },
  { site: at('rodtvet-kirke'), tall: 12, laser: [[-8, 0, 10.2], [-8, -5, 11.5], [-8, 3, 9.2], [-8, 8, 6.6], [-8, 13, 5.2], [-4, -10, 6.8], [0, -14, 5.1], [13, 6, 7.3], [13, 12, 5.3]] },
  { site: at('grorud-brannstasjon'), tall: 6.3, laser: [[0, 6.5, 6], [0, 2, 4.9], [25, -6, 5], [25, 0, 4.9], [-38, 7, 6], [-30, 0, 4.9]] },
  { site: at('veitvet-skole'), tall: 15.6, laser: [[-40, 28, 13], [0, 24, 13], [24, 20, 13], [-2, 8, 13], [-25, -12, 9], [0, -10, 9], [20, 0, 9], [35, -20, 9]] },
  { site: at('saron-grorud'), tall: 5.2, laser: [[0, -1, 5.5], [9, 4, 4.3], [-9, 3, 4.1], [8, -4, 3.6], [-7, -4, 3.6], [-3, 4, 4.2], [3, 4, 4.3], [-5, 0, 3.9], [3, -4, 3.7]] },
];
checkPlaces('grorud', SITES, MODELS, OWN, ALL);
