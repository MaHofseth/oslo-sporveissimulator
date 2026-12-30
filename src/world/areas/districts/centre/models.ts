import { filadelfia } from './filadelfia';
import { workshop } from './workshop';
import { tabernacle } from './tabernacle';
import { bend } from './bend';
import { museum } from './museum';
import type { Models } from '../../district';
import { sollandet } from './sollandet';
import { central } from './central';
import { advent, assembly, kurbadet } from './advent';
import { literature, spektrum } from './arena';
import { observatory, police, warschool } from './public';
import { bells, deaf, stenersen, television } from './marienlyst';
import { anatomy, councillor, hospital, townhall } from './torv';
import { stable, works } from './works';
import { bath, briskeby, synagogue } from './baths';
import { chapel, firehouse, margareta } from './hammersborg';
import { blitz, german, vega } from './hausmann';
import { historisk, hydro, redcross } from './offices';
import { annunciation } from './annunciation';
import { ibsen } from './ibsen';
import { american } from './american';
import { cavalry, schoolhouse } from './barracks';
import { fritt, skanska, technical } from './schools';
import { parkveien } from './parkveien';
import { olav } from './olav';
import { konserthus } from './konserthus';
import { nobel } from './nobel';
import { edmund } from './edmund';
import { survey } from './survey';
import { ministry } from './ministry';
import { bank } from './bank';
import { parkveien27, parkveien29, parkveien31 } from './villas';
import { grotten, gymnastics, professor } from './university';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = { spektrum, litteraturhuset: literature, militaerhospitalet: hospital, radmannsgarden: councillor, anatomigarden: anatomy, 'gamle-radhus': townhall, krigsskolen: warschool, 'mollergata-19': police, observatoriet: observatory,
  fjernsynshuset: television, dovekirken: deaf, 'dovekirken-bells': bells, 'villa-stenersen': stenersen, kunststallen: stable, lokomotivverkstedet: works,
  'torggata-bad': bath, 'briskeby-brannstasjon': briskeby, 'jodisk-museum': synagogue,
  brannvakten: firehouse, margaretakyrkan: margareta, 'var-frelser-ortodokse': chapel,
  'vega-scene': vega, blitzhuset: blitz, 'tyske-kirke': german,
  hydrobygget: hydro, 'rode-kors': redcross, 'historisk-museum': historisk,
  'maria-bebudelse': annunciation,
  ibsenmuseet: ibsen,
  'american-lutheran': american,
  kavalerikasernen: cavalry, skolebygningen: schoolhouse, 'tekniske-skole': technical, 'fritt-ord': fritt, skanskahuset: skanska,
  'parkveien-35': parkveien, 'st-olavs-domkirke': olav, konserthuset: konserthus, nobelinstituttet: nobel,
  professorboligen: professor, gymnastikkbygningen: gymnastics, grotten, 'st-edmund': edmund, oppmalingen: survey, finansdepartementet: ministry, 'norges-bank': bank,
  adventkirken: advent, kurbadet, 'mollergata-40': assembly, studenterhjemmet: sollandet, centralkirken: central,
  'parkveien-27': parkveien27, 'parkveien-29': parkveien29, 'parkveien-31': parkveien31, 'edvard-munch-skole': museum, r5: bend, 'tabernaklet': tabernacle, 'verkstedgarden': workshop, 'filadelfia': filadelfia };
