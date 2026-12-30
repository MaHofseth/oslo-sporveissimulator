import { cement, eastyard, grain, tanks, westyard } from './harbour';
import type { Models } from '../../district';
import { hovedoya, sjomann } from './cloister';
import { fram, framhall, gjoa, kontiki, maritime, prow, ring, vikingship } from './bygdoy';
import { grande, oscarshall } from './castles';
import { bells, bygdoy, gol, ormoy } from './churches';
import { dronningen, dyna, kongen } from './sea';
import { paus } from './paus';
import { seaschool } from './sjoskolen';
import { stromsborg } from './stromsborg';
import { wessels } from './wessels';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = {
  framhuset: fram, gjoa, framhallen: framhall, 'kon-tiki': kontiki, maritimt: maritime, 'maritimt-fjord': prow, vikingskipshuset: vikingship, vikingtidsmuseet: ring,
  oscarshall, 'villa-grande': grande, 'bygdoy-kirke': bygdoy, 'bygdoy-klokker': bells, 'gol-stavkirke': gol, 'ormoy-kirke': ormoy, kongen, dronningen, 'dyna-fyr': dyna, 'hovedoya-kloster': hovedoya, sjomannskirken: sjomann,
  'villa-paus': paus,
  sjoskolen: seaschool,
  'wessels-gate-15': wessels, stromsborg, 'sjursoya-silo': grain, 'sjursoya-sement': cement, 'sjursoya-tanker': tanks, 'sjursoya-vest': westyard, 'sjursoya-ost': eastyard };
