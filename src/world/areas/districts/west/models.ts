import { villaSmedbraten } from './smedbraten';
import { tryvannstua } from './tryvann';
import { svendstuenSkole } from './svendstuen';
import type { Models } from '../../district';
import { holmenkollen, roa, voksen } from './churches';
import { jar } from './jar';
import { bogstad } from './bogstad';
import { frognerseteren, kongsseteren } from './dragon';
import { lysebu, lysebueast, lysebunorth, vaekerogard } from './manors';
import { mast, nordmarka, sorkedalen, tryvann } from './hills';
import { vaekero } from './offices';
import { skoyen, skoyenbells } from './skoyen';
import { bestum } from './bestum';
import { hovseter } from './hovseter';
import { tomba } from './tomba';
import { bestun, kilen, mill, rowers } from './water';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = { 'holmenkollen-kapell': holmenkollen, 'roa-kirke': roa, 'voksen-kirke': voksen, 'vaekero-hydro': vaekero, tryvannstarnet: tryvann, 'tryvann-mast': mast, 'sorkedalen-kirke': sorkedalen, nordmarkskapellet: nordmarka, frognerseteren, kongsseteren, 'bogstad-gard': bogstad,
  'vaekero-gard': vaekerogard, lysebu, 'lysebu-north': lysebunorth, 'lysebu-east': lysebueast, 'skoyen-kirke': skoyen, 'skoyen-bells': skoyenbells, 'jar-kirke': jar,
  'bestum-skole': bestum,
  'hovseter-skole': hovseter, 'emanuel-vigeland': tomba,
  'bestun-stasjon': bestun, 'studenters-roklub': rowers, 'lysaker-molle': mill, 'bestumkilen-roklubb': kilen, 'svendstuen-skole': svendstuenSkole, 'tryvannstua': tryvannstua, 'villa-smedbraten': villaSmedbraten };
