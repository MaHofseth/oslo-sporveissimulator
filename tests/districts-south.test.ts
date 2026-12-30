import { MODELS } from '../src/world/areas/districts/south/models';
import { OWN, SITES } from '../src/world/areas/districts/south/plan';
import { checkPlaces, type Known } from './placekit';

const at = (id: string) => SITES.find((s) => s.id === id)!;
const ALL: Known[] = [
  { site: at('mortensrud-kirke'), tall: 17.4, laser: [[-10, 0, 13], [0, 4, 10], [-20, -6, 9], [-4, 8, 8], [22, 8, 5.5]] },
  { site: at('holmlia-kirke'), tall: 14.5, laser: [[-9, -9, 14], [-14, -4, 11.5], [4, -4, 8], [-4, 12, 6], [14, -4, 6]] },
  { site: at('holmlia-klokker'), tall: 19, laser: [[1, 1, 17], [-1, 0, 17], [1, -1, 17]] },
  { site: at('ljan-kirke'), tall: 26.6, laser: [[0, 0, 12], [-2, 3, 8.5], [9, 0, 10], [9, -7, 5], [15, 0, 7]] },
  { site: at('klemetsrud-kirke'), tall: 25.2, laser: [[0, 5, 11], [-2, 8, 8.5], [7, -6, 5], [11, 5, 8.5]] },
  { site: at('hauketo-kirke'), tall: 13, laser: [[4, 0, 11.3], [4, 6, 8], [-10, 0, 11], [4, 12, 8], [10, -12, 8], [0, -14, 7]] },
  { site: at('bjorndal-kirke'), tall: 7.7, laser: [[0, -3, 3.4], [-5, 0, 3.4], [-4, 3, 3.4]], slack: 1.3 },
  { site: at('nordstrand-kirke'), tall: 22.6, laser: [[-18, 0, 18.2], [-18, 2, 15.8], [-9, 0, 10.3], [-9, 3, 8.5], [6, 0, 13.3], [6, 5, 10], [6, -5, 10], [6, 10, 5.5], [17, 0, 10.7], [17, -9, 5]] },
  { site: at('tauheed-moske'), tall: 13.2, laser: [[8, -1, 12], [10, -1, 10.6], [-5, -1, 10], [-10, 4, 7], [13, 0, 7], [0, -6, 7], [-14, 0, 7], [3, 6.6, 4.3]] },
  { site: at('sns-moske'), tall: 10.3, laser: [[0, 0, 7], [-13, 4, 7], [0, 10, 7], [10, 0, 7], [5, -8, 7], [-9, 8, 10], [12, 7, 7], [2, -10, 7]] },
];
checkPlaces('south', SITES, MODELS, OWN, ALL);
