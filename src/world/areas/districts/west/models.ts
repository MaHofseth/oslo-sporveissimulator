import type { Models } from '../../district';
import { holmenkollen, roa, voksen } from './churches';
import { jar } from './jar';
import { frognerseteren, kongsseteren } from './dragon';
import { lysebu, lysebueast, lysebunorth, vaekerogard } from './manors';
import { vaekero } from './offices';
import { skoyen, skoyenbells } from './skoyen';
import { hovseter } from './hovseter';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = {
  'holmenkollen-kapell': holmenkollen, 'roa-kirke': roa, 'voksen-kirke': voksen, 'vaekero-hydro': vaekero, frognerseteren, kongsseteren, 'vaekero-gard': vaekerogard, lysebu,
  'lysebu-north': lysebunorth, 'lysebu-east': lysebueast, 'skoyen-kirke': skoyen, 'skoyen-bells': skoyenbells, 'jar-kirke': jar, 'hovseter-skole': hovseter,
};
