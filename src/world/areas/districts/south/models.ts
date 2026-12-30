import { crescent } from './crescent';
import type { Models } from '../../district';
import { bjorndal, hauketo, holmlia, holmliabells, klemetsrud, ljan, mortensrud } from './churches';
import { nordstrand } from './nordstrand';
import { tauheed } from './tauheed';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = { 'mortensrud-kirke': mortensrud, 'holmlia-kirke': holmlia, 'holmlia-klokker': holmliabells, 'ljan-kirke': ljan, 'klemetsrud-kirke': klemetsrud, 'hauketo-kirke': hauketo, 'bjorndal-kirke': bjorndal, 'nordstrand-kirke': nordstrand,
  'tauheed-moske': tauheed, 'sns-moske': crescent };
