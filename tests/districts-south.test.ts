import { MODELS } from '../src/world/areas/districts/south/models';
import { OWN, SITES } from '../src/world/areas/districts/south/plan';
import { checkPlaces, type Known } from './placekit';

const at = (id: string) => SITES.find((s) => s.id === id)!;
const ALL: Known[] = [
  { site: at('mortensrud-kirke'), tall: 17.4, laser: [[-10, 0, 13], [0, 4, 10], [-20, -6, 9], [-4, 8, 8], [22, 8, 5.5]] },
  { site: at('nordstrand-kirke'), tall: 22.6, laser: [[-18, 0, 18.2], [-18, 2, 15.8], [-9, 0, 10.3], [-9, 3, 8.5], [6, 0, 13.3], [6, 5, 10], [6, -5, 10], [6, 10, 5.5], [17, 0, 10.7], [17, -9, 5]] },
];
checkPlaces('south', SITES, MODELS, OWN, ALL);
