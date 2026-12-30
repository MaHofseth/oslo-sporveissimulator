import { MODELS } from '../src/world/areas/districts/fjord/models';
import { OWN, SITES } from '../src/world/areas/districts/fjord/plan';
import { checkPlaces, type Known } from './placekit';

const at = (id: string) => SITES.find((s) => s.id === id)!;
const ALL: Known[] = [
  { site: at('framhuset'), tall: 26.9, laser: [[0, 0, 26], [10, 4, 19], [-10, -8, 11.5], [-24, 0, 14]] },
  { site: at('gjoa'), tall: 19.4, laser: [[0, 0, 19], [10, 4, 12], [-10, -6, 8.5]] },
  { site: at('framhallen'), tall: 17.3, laser: [[0, 0, 16.5], [10, 4, 10], [-10, -6, 6]] },
  { site: at('kon-tiki'), tall: 11.1, laser: [[0, -2, 9], [-10, -8, 6], [8, 14, 6], [14, -17, 4], [-14, -17, 3.3]] },
  { site: at('maritimt'), tall: 10.5, laser: [[15, 6, 7], [-15, -18, 6], [6, -20, 9], [-20, 3, 4]] },
  { site: at('maritimt-fjord'), tall: 12.5, laser: [[-6, -14, 10.5], [-10, 14, 12], [20, 18, 10], [0, 4, 10.7]] },
  { site: at('vikingskipshuset'), tall: 28.6, laser: [[-12, 21, 15], [-12, -21, 15], [-30, 0, 13.5], [18, 0, 14], [-12, 0, 25]] },
  { site: at('vikingtidsmuseet'), tall: 16.2, laser: [[-36, 0, 15], [0, 36, 15], [-28, 0, 12], [0, 28, 13], [0, -36, 14.5]], slack: 1.5 },
  { site: at('oscarshall'), tall: 29.5, laser: [[-8, 0, 17], [7, 0, 7], [0.5, 2, 7], [-3, -5.5, 23.5]], houses: 2 },
  { site: at('villa-grande'), tall: 32.6, laser: [[-12, -15, 19], [-9, -27, 14], [6, 0, 14], [18, 3, 8], [-15, -8, 27.2], [-20, -7, 7.5], [6, 22, 1]] },
  { site: at('bygdoy-kirke'), tall: 15.6, laser: [[-12, 0, 15], [-4, 4, 11], [6, 0, 11], [-8, -4, 9], [16, 3, 5.5]] },
  { site: at('bygdoy-klokker'), tall: 31, laser: [[3.3, 0, 7.2], [1.2, 0, 24.7], [0, -1, 23.4]], slack: 1 },
  { site: at('gol-stavkirke'), tall: 21.2, laser: [[1, 0, 13], [-4, 0, 13], [-2, -4, 5.5], [2, 4, 4], [4, 0, 10]] },
  { site: at('ormoy-kirke'), tall: 24, laser: [[-4, 0, 8.6], [-4, -3, 6], [9, 0, 7], [5, 4, 21]] },
  { site: at('kongen'), tall: 20.6, laser: [[0, 4, 15.5], [-12, 0, 9.4], [8, -2, 12], [0, -9, 9]] },
  { site: at('dronningen'), tall: 23, laser: [[4, 4, 11], [-18, 2, 10.3], [-9, 3, 19.2], [6, -11, 3.2], [21, 4, 7.4]] },
  { site: at('dyna-fyr'), tall: 15, laser: [[-1, 0, 10.5], [5, 0, 7.6], [-1, 3, 8.8]] },
  { site: at('hovedoya-kloster'), tall: 8.3, laser: [[0, 1, 7], [-1, 8, 2], [-0.5, 15, 2.5], [11.5, 10, 2.7], [11, 20, 4.5], [-4, 29, 5], [15.7, 8, 0], [22, 26, 1.4]] },
  { site: at('sjomannskirken'), tall: 13, laser: [[6, 0, 11.4], [9, -4, 8], [9, 6, 6.6], [-8, 3, 11], [-3, 3, 8.9], [-6, -4, 5], [-13, -5, 4]] },
  { site: at('villa-paus'), tall: 13.7, laser: [[0, -4, 13], [0, 3, 12.4], [-4, 3, 11.4], [7, 3, 11.6], [0, -9, 9.9], [0, 9, 9.8], [-7, -6, 11.6]] },
  { site: at('sjoskolen'), tall: 11.5, laser: [[0, -1.5, 8.1], [0, 3, 6], [0, -6, 6], [6, 6, 2.2], [9, -1.5, 8.2]] },
  { site: at('wessels-gate-15'), tall: 17.1, laser: [[0, 1, 13.8], [11, -9, 12.6], [-7, -10, 13.3], [9, 10, 13.8], [2, -8, 14.3], [9, 0, 14], [1, 9, 13], [-10, -5, 14.9], [6, 5, 15.4]] },
  { site: at('stromsborg'), tall: 11.5, laser: [[-5, 0, 10], [0, 0, 10], [6, 0, 10], [9, 1, 10], [-6, -2, 10], [-9.5, 0, 8]] },
  { site: at('sjursoya-silo'), tall: 64, laser: [[0, 16, 56], [17, 3, 56], [4, -20, 50], [-22, 16, 29], [-17, -16, 18], [24, 0, 10]] },
  { site: at('sjursoya-sement'), houses: 2, tall: 57, laser: [[-15, 24, 51], [-7, 12, 30], [12, 13, 28], [4, -2, 12], [30, -14, 31]] },
  { site: at('sjursoya-tanker'), tall: 28.7, laser: [[1.5, 104, 16], [-16.4, 48.3, 28], [-11.8, -77.9, 17]] },
  { site: at('sjursoya-vest'), houses: 0, tall: 91.2, laser: [[45, -48, 53], [103.4, -47, 53], [45, -46, 52]] },
  { site: at('sjursoya-ost'), houses: 0, tall: 30.4, laser: [[64.5, 12.5, 24.5], [-121, 7.5, 25], [113, -51, 23.5]] },
];
checkPlaces('fjord', SITES, MODELS, OWN, ALL);
