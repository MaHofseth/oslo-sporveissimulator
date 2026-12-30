import { MODELS } from '../src/world/areas/districts/oldtown/models';
import { OWN, SITES } from '../src/world/areas/districts/oldtown/plan';
import { checkPlaces, type Known } from './placekit';

const at = (id: string) => SITES.find((s) => s.id === id)!;
const ALL: Known[] = [
  { site: at('asylet'), tall: 10.6, laser: [[-10.8, 0, 9.1], [-14, 0, 7.5], [5, 8.5, 8.9], [5, 11, 7.8], [-10.8, 8.5, 9.2]] },
  { site: at('saxegarden'), tall: 16, laser: [[0, 0, 14.3], [0, 3, 11.2], [0, -5, 10.2], [-8.5, 0, 12.6], [8.5, 0, 12], [8.5, 3, 11.1]] },
  { site: at('bispegarden'), tall: 22.5, laser: [[0, 12, 15.2], [0, 7, 12.8], [0, 17, 10.8], [-2, 0, 13.5], [3, 0, 10.4], [6, 0, 9.3], [5, -14, 11.9], [5, -16, 10.3], [-2, -14, 12.7], [-10.5, -3.6, 19.9], [-9.5, -3.6, 20.4], [-12.4, -6.2, 14.1]] },
  { site: at('kampen-menighetshus'), tall: 13.8, laser: [[0, 1.7, 12.2], [0, 5, 9.2], [0, -3, 7.8], [0, 8, 7.2], [-9.5, 1.6, 8.8], [-5, -7, 4.8], [9, 1.7, 12.2]] },
  { site: at('gamlebyen-kapell'), tall: 18.2, laser: [[2, -2, 13.5], [1.5, -1.5, 13.4], [1, -6, 10.5], [1, 5, 10.8], [4.5, 6, 9.9], [-8, 0.4, 6.8], [-8, 4, 5], [9, 0.4, 6.4], [9, -3, 6.1]] },
  { site: at('valerengen-prestegard'), tall: 11.8, laser: [[0, 10, 10.1], [0, 6, 8.5], [0, 14, 9.1], [0, 0, 8.3], [-4, 0, 6.7], [4, -1, 5.4], [-7, 3, 4.2], [-5.5, -3, 7.2], [4, -10, 8.4], [7, -10, 8.3], [-3, -10, 5.2], [4, -14, 5.1], [0, -14, 4.8], [7, -7, 6.2]] },
  { site: at('ostre-frikirke'), tall: 22.9, laser: [[-7, -8, 16.4], [0, -2, 12], [10, -2, 12], [0, -9, 8.1], [0, 5, 7.8], [-12, -2, 9.8], [-14, -3, 8.4], [0, 8, 4.2], [-4, 8, 7.2], [3, 10, 3.3]] },
];
checkPlaces('oldtown', SITES, MODELS, OWN, ALL);
