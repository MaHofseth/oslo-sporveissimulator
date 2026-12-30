import { MODELS } from '../src/world/areas/districts/ostensjo/models';
import { OWN, SITES } from '../src/world/areas/districts/ostensjo/plan';
import { checkPlaces, type Known } from './placekit';

const at = (id: string) => SITES.find((s) => s.id === id)!;
const ALL: Known[] = [
  { site: at('bekkelaget-kirke'), tall: 28, laser: [[-10, 4, 17], [0, 7, 12], [0, 0, 13], [12, 4, 14], [4, -8, 12.5], [-3, -8, 6.5], [-11, -7, 23], [-13, -9, 20.5]] },
  { site: at('ekeberghallen'), tall: 19, laser: [[4, -12, 19], [4, 6, 14], [4, -30, 11], [-8, 0, 17], [40, -24, 15], [4, 30, 4], [48, 20, 4], [-50, -20, 11]] },
  { site: at('manglerudhallen'), tall: 18.3, laser: [[-20, -12, 18], [-20, 12, 15], [-20, 24, 12], [-20, -30, 16], [40, 0, 17], [40, 30, 9]] },
  { site: at('nordre-skoyen'), tall: 15.2, laser: [[-12, -4, 7], [-16, -4, 5.5], [2, -10, 9.4], [15, -13, 7], [8, -13, 6.6], [-14, 13, 5], [16, -8, 4]] },
  { site: at('ostmarksetra'), tall: 12.4, laser: [[-2, 4, 10.4], [4, 8, 8.6], [-7, 8, 8.5], [-17, -4, 7.2], [-12, -4, 7.2], [14, -8, 8], [12, -12, 6]] },
  { site: at('oppsal-kirke'), tall: 11.5, laser: [[0, 2, 9], [14, 4, 10.8], [-6, 4, 8], [-16, 0, 4.5], [19, -4, 3.5], [0, -10, 3.6]] },
  { site: at('oppsal-bells'), tall: 18.4, laser: [[0, 0, 18.3], [1.4, 0, 18.4], [-1.4, 0, 18.3], [0, 1, 18]], houses: 0 },
];
checkPlaces('ostensjo', SITES, MODELS, OWN, ALL);
