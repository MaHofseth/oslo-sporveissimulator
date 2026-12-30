import type { Models } from '../../district';
import { sjomann } from './cloister';
import { fram, framhall, gjoa, kontiki, maritime, prow, ring, vikingship } from './bygdoy';
import { grande, oscarshall } from './castles';
import { bells, bygdoy, gol } from './churches';
import { dronningen, dyna, kongen } from './sea';
import { paus } from './paus';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = {
  framhuset: fram, gjoa, framhallen: framhall, 'kon-tiki': kontiki, maritimt: maritime, 'maritimt-fjord': prow, vikingskipshuset: vikingship, vikingtidsmuseet: ring, oscarshall, 'villa-grande': grande,
  'bygdoy-kirke': bygdoy, 'bygdoy-klokker': bells, 'gol-stavkirke': gol, kongen, dronningen, 'dyna-fyr': dyna, sjomannskirken: sjomann, 'villa-paus': paus,
};
