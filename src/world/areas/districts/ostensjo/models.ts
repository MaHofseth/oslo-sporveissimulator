import type { Models } from '../../district';
import { bekkelaget } from './churches';
import { nordreskoyen, ostmarksetra } from './farms';
import { ekeberghallen, manglerudhallen } from './halls';
import { oppsal, oppsalbells } from './oppsal';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = {
  'bekkelaget-kirke': bekkelaget, ekeberghallen, manglerudhallen, 'nordre-skoyen': nordreskoyen, ostmarksetra, 'oppsal-kirke': oppsal, 'oppsal-bells': oppsalbells,
};
