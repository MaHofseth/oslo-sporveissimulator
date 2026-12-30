import { steam } from './watercure';
import { waterCure } from './watercure';
import { nordbergSkole } from './kringsja';
import { kringsjaSkole } from './kringsja';
import { sportscollege } from './sports';
import type { Models } from '../../district';
import { bakkehaugen, bakkehaugenbells, grefsen, nordberg, tonsen } from './churches';
import { maridalen, ullevalseter } from './forest';
import { bi, grefsenkapell } from './nydalen';
import { woodchapel } from './gravlund';
import { archives } from './archives';
import { lilloseter } from './lilloseter';
import { hammeren, valves } from './hammeren';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = { 'grefsen-kirke': grefsen, 'bakkehaugen-kirke': bakkehaugen, 'bakkehaugen-klokker': bakkehaugenbells, 'tonsen-kirke': tonsen, 'nordberg-kirke': nordberg, 'maridalen-kirke': maridalen, ullevalseter, 'bi-nydalen': bi, 'grefsen-kapell': grefsenkapell,
  'nordre-gravlund-kapell': woodchapel,
  nasjonalarkivet: archives, hammeren, 'hammeren-valves': valves, lilloseter, 'idrettshogskolen': sportscollege, 'kringsja-skole': kringsjaSkole, 'nordberg-skole': nordbergSkole, 'grefsen-bad': waterCure, 'dampen': steam };
