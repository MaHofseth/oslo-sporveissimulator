import type { Models } from '../../district';
import { hasle, sagene, salem, sinsen } from './churches';
import { artists, jordal, teknisk, vallhall } from './halls';
import { lovisenberg, music, otium, vigeland } from './museums';
import { botany, farm, geology, palms, zoology } from './toyen';
import { folkebad, garage, stable } from './works';
import { kanon } from './kanonhallen';
import { loren, sisters } from './sisters';
import { margarine } from './margarine';
import { henieRink } from './rink';
import { missionChurch, police } from './police';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = {
  'sagene-kirke': sagene, 'sinsen-kirke': sinsen, 'hasle-kirke': hasle, salemkirken: salem, 'zoologisk-museum': zoology, 'geologisk-museum': geology, 'lids-hus': botany, 'toyen-hovedgard': farm,
  palmehuset: palms, vallhall, 'jordal-amfi': jordal, 'teknisk-museum': teknisk, 'kunstnernes-hus': artists, vigelandmuseet: vigeland, 'villa-otium': otium, musikkhogskolen: music,
  'lovisenberg-kirke': lovisenberg, 'sagene-folkebad': folkebad, trikkestallen: stable, bjolsenhallen: garage, kanonhallen: kanon, sosterhjemmet: sisters, lorenhallen: loren,
  margarinfabrikken: margarine, 'sonja-henie': henieRink, 'majorstuen-politi': police, 'bjolsen-misjonskirke': missionChurch,
};
