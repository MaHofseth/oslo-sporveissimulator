import type { Models } from '../../district';
import { bakkehaugen, bakkehaugenbells, grefsen, nordberg, tonsen } from './churches';
import { bi, grefsenkapell } from './nydalen';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = {
  'grefsen-kirke': grefsen, 'bakkehaugen-kirke': bakkehaugen, 'bakkehaugen-klokker': bakkehaugenbells, 'tonsen-kirke': tonsen, 'nordberg-kirke': nordberg, 'bi-nydalen': bi,
  'grefsen-kapell': grefsenkapell,
};
