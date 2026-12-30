import type { Models } from '../../district';
import { grinilund, haslum, helgerud, hovik, osteras } from './churches';
import { castle, fornebu } from './houses';
import { diamond, polhogda } from './fornebu';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = {
  'haslum-kirke': haslum, 'hovik-kirke': hovik, 'helgerud-kirke': helgerud, 'osteras-kirke': osteras, 'grinilund-kirke': grinilund, stabekkslottet: castle, 'fornebu-hovedgard': fornebu, polhogda,
  diamanten: diamond,
};
