import { spain } from './spain';
import { hospital } from './hospital';
import { college } from './college';
import { redbox } from './portal';
import { portal } from './portal';
import { helsfyr } from './helsfyr';
import { valle } from './valle';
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
import { castle, saints } from './rose';
import { clinic, theology } from './clinic';
import { dominicus, polish, yellow } from './embassy';
import { deaconess, noor, sinsenFarm } from './quiet';
import { lilleborg } from './lilleborg';
import { nobels } from './nobels';
import { laboratory, wards } from './ulleval';
import { library } from './diakon';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = { 'sagene-kirke': sagene, 'sinsen-kirke': sinsen, 'hasle-kirke': hasle, salemkirken: salem, 'zoologisk-museum': zoology, 'geologisk-museum': geology, 'lids-hus': botany, 'toyen-hovedgard': farm, palmehuset: palms, vallhall, 'jordal-amfi': jordal, 'teknisk-museum': teknisk, 'kunstnernes-hus': artists,
  vigelandmuseet: vigeland, 'villa-otium': otium, musikkhogskolen: music, 'lovisenberg-kirke': lovisenberg,
  'sagene-folkebad': folkebad, trikkestallen: stable, bjolsenhallen: garage,
  kanonhallen: kanon,
  sosterhjemmet: sisters, lorenhallen: loren,
  margarinfabrikken: margarine,
  'sonja-henie': henieRink,
  'majorstuen-politi': police, 'bjolsen-misjonskirke': missionChurch,
  'drammensveien-slott': castle, 'jesu-kristi-kirke': saints, 'rode-kors-klinikk': clinic, menighetsfakultetet: theology,
  'polens-ambassade': polish, 'st-dominicus': dominicus, 'drammensveien-102b': yellow, 'nor-moske': noor, diakonissekapellet: deaconess, 'nordre-sinsen': sinsenFarm, 'lilleborg-kirke': lilleborg,
  'nobels-gate-45': nobels,
  laboratoriebygget: laboratory, 'ulleval-museum': wards, 'diakon-library': library, 'intility-arena': valle, 'helsfyr-atrium': helsfyr, 'okern-portal': portal, 'okern-hotell': redbox, 'vid': college, 'diakonhjemmet': hospital, 'spanias-ambassade': spain };
