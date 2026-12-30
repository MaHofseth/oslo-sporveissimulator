import type { Models } from '../../district';
import { mortensrud } from './churches';
import { nordstrand } from './nordstrand';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = {
  'mortensrud-kirke': mortensrud, 'nordstrand-kirke': nordstrand,
};
