import { prisonTower } from './prison';
import { prisonChurch } from './prison';
import { ski } from './ski';
import type { Models } from '../../district';
import { bredtvet, fossum, grorud, hoybraten, romsas, romsasbells, stovner } from './churches';
import { linderud } from './farms';
import { rodtvet } from './rodtvet';
import { fire } from './station';
import { veitvet } from './veitvet';
import { saron } from './saron';
import { lorenskog } from './lorenskog';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = { 'grorud-kirke': grorud, 'fossum-kirke': fossum, 'stovner-kirke': stovner, 'romsas-kirke': romsas, 'romsas-klokker': romsasbells, 'hoybraten-kirke': hoybraten, 'bredtvet-kirke': bredtvet, 'linderud-gard': linderud, 'rodtvet-kirke': rodtvet,
  'grorud-brannstasjon': fire,
  'veitvet-skole': veitvet,
  'saron-grorud': saron, 'lorenskog-stasjon': lorenskog, 'sno': ski, 'fengselskirken': prisonChurch, 'fengselskirken-tower': prisonTower };
