import { mission } from './chapels';
import { kilen } from './chapels';
import { tent } from './tent';
import { college } from './college';
import { storoyaGrendesenter } from './storoya';
import { osterasSenter } from './osteras';
import { henieOnstad } from './henieonstad';
import { telenorSquare } from './telenor';
import { telenorSouth } from './telenor';
import { telenorNorth } from './telenor';
import { clocktower, hospital } from './hospital';
import type { Models } from '../../district';
import { grinilund, haslum, helgerud, hovik, osteras } from './churches';
import { castle, fornebu } from './houses';
import { arena } from './arena';
import { equinor } from './equinor';
import { stabekk } from './stabekk';
import { jarhall } from './jarhall';
import { nadderud, ringstabekk } from './schools';
import { diamond, polhogda } from './fornebu';
import { folkhigh } from './folk';
/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = { 'haslum-kirke': haslum, 'hovik-kirke': hovik, 'helgerud-kirke': helgerud, 'osteras-kirke': osteras, 'grinilund-kirke': grinilund, stabekkslottet: castle, 'fornebu-hovedgard': fornebu,
  polhogda, diamanten: diamond, nadderudhallen: nadderud, 'ringstabekk-skole': ringstabekk, 'fornebu-arena': arena, equinor, 'stabekk-stasjon': stabekk, 'jar-isforum': jarhall,
  'oslofjord-folkehogskole': folkhigh, 'baerum-sykehus': hospital, 'baerum-sykehus-gamle': clocktower, 'telenor-north': telenorNorth, 'telenor-south': telenorSouth, 'telenor-square': telenorSquare, 'henie-onstad': henieOnstad, 'osteras-senter': osterasSenter, 'storoya': storoyaGrendesenter, 'hlt-stabekk': college, 'mariakirken-stabekk': tent, 'kilentunet': kilen, 'misjonskirken-baerum': mission };
