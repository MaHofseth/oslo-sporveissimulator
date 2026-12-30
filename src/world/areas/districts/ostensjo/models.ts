import type { Models } from '../../district';
import { ether } from './ether';
import { bekkelaget } from './churches';
import { nordreskoyen, ostmarksetra } from './farms';
import { ekeberghallen, haukasen, manglerudhallen } from './halls';
import { oppsal, oppsalbells } from './oppsal';
import { bryn, icerink, lambertseter, manglerud } from './centres';
import { bath, community, library } from './boler';
import { church, senter } from './bolerchurch';
import { betlehem, forestchapel } from './chapel';
import { golia, nikolai, skoyenChapel } from './golia';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = { 'bekkelaget-kirke': bekkelaget, ekeberghallen, manglerudhallen, 'haukasen-radar': haukasen, 'nordre-skoyen': nordreskoyen, ostmarksetra, 'oppsal-kirke': oppsal, 'oppsal-bells': oppsalbells,
  'lambertseter-senter': lambertseter,
  'manglerud-senter': manglerud,
  'bryn-senter': bryn, 'manglerud-ishall': icerink,
  'boler-samfunnshus': community, 'boler-bibliotek': library, 'boler-bad': bath,
  'boler-kirke': church, 'boler-senter': senter,
  'sondre-skoyen-kapell': skoyenChapel, 'golia-velhus': golia, 'hellige-nikolai': nikolai,
  ostmarkskapellet: forestchapel, betlehem, eterfabrikken: ether };
