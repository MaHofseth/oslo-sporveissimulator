import { MODELS } from '../src/world/areas/districts/alna/models';
import { OWN, SITES } from '../src/world/areas/districts/alna/plan';
import { checkPlaces, type Known } from './placekit';

const at = (id: string) => SITES.find((s) => s.id === id)!;
const ALL: Known[] = [
  { site: at('haugerud-kirke'), tall: 14.3, laser: [[0, 0, 11], [0, -12, 11], [0, 13, 3.6], [13, 0, 3], [-14, 0, 4], [-9, -12, 14]], slack: 1 },
  { site: at('ellingsrud-kirke'), tall: 10.7, laser: [[0, -4, 10], [0, 2, 8.7], [-16, 10, 5], [18, 8, 6], [0, -8, 7], [0, -14, 4], [8, 0, 3.5]] },
  { site: at('furuset-kirke'), tall: 12.6, laser: [[2, 12, 12], [-6, 12, 9], [-14, 12, 6], [2, 0, 10], [-10, 0, 6], [-4, -10, 7], [6, 12, 5], [10, -18, 5]] },
  { site: at('baitun-nasr'), tall: 25, laser: [[-6, 0, 18], [0, 10, 11.5], [-15, 12, 12], [2, -12, 12], [4, 26, 10], [-15, 26, 5], [18, 27, 5], [15, 0, 0.3]], slack: 0.8 },
  { site: at('furuset-forum'), tall: 13.9, laser: [[0, 18, 13], [0, 9, 13], [-30, 0, 11.3], [-20, -15, 8.6], [0, -26, 7.8], [30, 0, 6], [-10, 26, 4]] },
  { site: at('trosterudvillaen'), tall: 13.5, laser: [[-1, -2, 12], [4, -2, 12], [4, 2, 8.5], [-3, 5, 9.6], [-6, -6, 8.5], [5, -6, 9]], slack: 0.8 },
  { site: at('gurdwara'), tall: 15.5, laser: [[0, 0, 10], [0, 3, 8.4], [1, -10, 9], [-4, -10, 6], [0, 10, 4], [0, 13, 3]] },
  { site: at('ostre-aker-kirke'), tall: 46.6, laser: [[0, 0, 19.8], [6, 0, 14.2], [-6, -6, 14.9], [0.5, 17, 16.6], [3, 17, 14.4], [-9, 16, 7.2], [9, 17, 6.7], [2.5, -20, 30.6], [11, -2, 5.1]] },
  { site: at('ostre-gravlund'), tall: 8.8, laser: [[-5, -6, 8.6], [-5, -19, 4.2], [17, -6, 8.7], [6, -6, 4], [-35, -3, 3.5], [-20, 0, 3.2], [-20, 12, 3.4], [35, 15, 3.6], [0, 10, 4.2], [-14, -10, 4.2], [25, -15, 4.1]] },
  { site: at('alfaset-krematorium'), tall: 5.8, laser: [[-50, 2, 5.3], [-30, 2, 5.7], [-10, 2, 5.1], [10, 2, 4.5], [25, 2, 4.1], [3, -12, 3.6], [10, 12, 3.3], [-8, 12, 3.3]] },
  { site: at('alfaset-kapell'), tall: 11, laser: [[-6, -3.3, 10.6], [-6, -6, 8.2], [-6, 0, 8.2], [-6, -9, 4.5], [-15, -5, 3.8], [-14, -17, 3.1], [10, 15, 3.2], [6, 5, 3]] },
  { site: at('teisen-gard'), tall: 8.2, laser: [[0, 0, 7], [-6, 0, 7], [-6, 2, 6], [0, -2, 5.5], [-4, -3, 4.5], [-3, 3, 5]] },
];
checkPlaces('alna', SITES, MODELS, OWN, ALL);
