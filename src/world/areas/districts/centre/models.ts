import type { Models } from '../../district';
import { literature, spektrum } from './arena';
import { observatory, police, warschool } from './public';
import { bells, deaf, stenersen, television } from './marienlyst';
import { anatomy, councillor, hospital, townhall } from './torv';
import { stable, works } from './works';
import { bath, briskeby, synagogue } from './baths';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = {
  spektrum, litteraturhuset: literature, militaerhospitalet: hospital, radmannsgarden: councillor, anatomigarden: anatomy, 'gamle-radhus': townhall, krigsskolen: warschool, 'mollergata-19': police,
  observatoriet: observatory, fjernsynshuset: television, dovekirken: deaf, 'dovekirken-bells': bells, 'villa-stenersen': stenersen, kunststallen: stable, lokomotivverkstedet: works,
  'torggata-bad': bath, 'briskeby-brannstasjon': briskeby, 'jodisk-museum': synagogue,
};
