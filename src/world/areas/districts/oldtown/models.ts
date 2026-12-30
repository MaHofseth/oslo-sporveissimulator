import { minaret } from './minaret';
import type { Models } from '../../district';
import { asylet, bishop, parish, saxe } from './houses';
import { freechurch, graveside, vicarage } from './chapels';
import { toyenChurch } from './toyen';
import { baptists, ethiopian } from './brick';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = { asylet, saxegarden: saxe, bispegarden: bishop, 'kampen-menighetshus': parish,
  'ostre-frikirke': freechurch, 'gamlebyen-kapell': graveside, 'valerengen-prestegard': vicarage,
  toyenkirken: toyenChurch,
  'etiopiske-kirke': ethiopian, 'valerenga-baptistkirke': baptists, 'tawfiiq': minaret };
