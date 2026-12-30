import { MODELS } from '../src/world/areas/districts/north/models';
import { OWN, SITES } from '../src/world/areas/districts/north/plan';
import { checkPlaces, type Known } from './placekit';

const at = (id: string) => SITES.find((s) => s.id === id)!;
const ALL: Known[] = [
  { site: at('grefsen-kirke'), tall: 32.6, laser: [[0, 0, 16], [0, 6, 13], [18, 0, 16], [18, 8, 7], [18, -10, 6], [-20, 2, 26], [-14, 4, 25]] },
  { site: at('bakkehaugen-kirke'), tall: 14.8, laser: [[0, -10, 13], [0, -6, 9], [0, -12, 9], [0, -4, 5], [6, 6, 4], [-12.5, -9, 4.8]] },
  { site: at('bakkehaugen-klokker'), tall: 16, laser: [[-3, 0, 16], [-2, 0.3, 16], [2, 0, 3], [3, 0.5, 3]], houses: 0 },
  { site: at('tonsen-kirke'), tall: 27.8, laser: [[0, -8, 11], [0, 0, 9.2], [0, 10, 6], [0, 15, 4], [0, -14, 9.2], [-14.5, -13.6, 20], [16, -8, 4]] },
  { site: at('nordberg-kirke'), tall: 36, laser: [[-15, 0, 14.7], [-20, 6, 9.7], [-10, 6, 9.6], [-7, 2, 7], [-2, -8, 4], [18, -10, 7], [-15, 19, 31.4], [-15, 22, 31.1]], slack: 1.2 },
  { site: at('maridalen-kirke'), tall: 14.9, laser: [[-2, 0, 8.3], [-2, 4, 6.2], [-2, -4, 6.2], [8, 0, 7.3], [7, 5, 4.6]] },
  { site: at('ullevalseter'), tall: 9.8, laser: [[6, 4, 8], [3, 0, 7], [10, 0, 7], [18, -3, 5], [14, 5, 4], [-14, 12, 5], [-14, 8, 3]] },
  { site: at('bi-nydalen'), tall: 31, laser: [[-50, 30, 24], [40, 30, 24], [40, -40, 24], [-10, -20, 30], [0, 0, 29], [-15, 20, 31], [-40, 0, 26], [20, 55, 16.5], [-3, 40, 26]], slack: 0.8 },
  { site: at('grefsen-kapell'), tall: 15.4, laser: [[-2, 0, 10], [-2, 3, 8.5], [0, 7, 6.7], [0, -7, 6.7], [-7, 0, 6], [5, 0, 13.2]] },
  { site: at('nordre-gravlund-kapell'), tall: 10.7, laser: [[0, 6, 8.4], [0, -8, 8.5], [-10, -3.2, 9.6], [10, -3.2, 9.5], [-10, -8, 5.8], [-10, 2, 5.2], [0, 8.5, 4.8], [3.5, 6, 5.4], [10, 0, 7.6]] },
  { site: at('nasjonalarkivet'), tall: 18.5, laser: [[20, 0, 13], [33, -12, 13], [-12, 30, 13], [-20, -12, 9], [-20, -30, 6], [-39, -30, 4], [-9, -38, 4], [-36, 3, 7], [-6, 3, 18]] },
  { site: at('hammeren'), tall: 13.1, laser: [[-16, -2, 9], [0, 0, 9], [12, -4, 9], [6, 5, 8.5], [18, -4, 3], [17, 5, 3.2], [-15, 5, 3]] },
  { site: at('hammeren-valves'), houses: 0, tall: 4.45, laser: [[1, 1, 3], [-1, 0, 3], [1, -1, 2.8]] },
  { site: at('lilloseter'), tall: 9.6, laser: [[0, 3, 8], [-3, 5, 7], [3, 0, 7], [0, -10, 5], [0, -6, 5], [-4, -9, 4], [-7, -2, 3.5], [7, -2, 4], [0, 9, 4]] },
  { site: at('idrettshogskolen'), tall: 16.1, laser: [[-30, 40, 16], [-73, 40, 11.1], [60, 40, 11.2], [25, 38, 13.1], [0, 0, 7.3], [10, -50, 7.6], [55, -55, 6], [45, 18, 4.6]] },
  { site: at('kringsja-skole'), tall: 11.4, laser: [[-28, 18, 8], [8, 2, 8], [24, -14, 8], [36, 2, 10.5], [52, 30, 8.5], [-52, 14, 4.8], [32, -22, 5]] },
  { site: at('nordberg-skole'), tall: 15.1, laser: [[-12, 12, 15], [-27, 0, 12.8], [-15, -12, 8], [3, 3, 9], [24, -6, 9], [30, 0, 12]] },
];
checkPlaces('north', SITES, MODELS, OWN, ALL);
