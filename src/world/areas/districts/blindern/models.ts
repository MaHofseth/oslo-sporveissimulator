import { rikshospitaletWest } from './rikshospital';
import { rikshospitaletSouth } from './rikshospital';
import { rikshospitalet } from './rikshospital';
import { domus } from './domus';
import type { Models } from '../../district';
import { abel, bjerknes, bugge, frederikke, holter, lie, ottosen, sports, sverdrup } from './campus';
import { bonnevie, east, eika, eng, gate, north, pharmacy, rosseland, smith, students, west } from './early';
import { schjelderup, tallhall, weather } from './gaustad';
import { chemistry, chemistryhall, chemistrylow } from './chemistry';
import { brick, labs, white } from './park';
import { physics } from './physics';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = { 'niels-henrik-abel': abel, 'vilhelm-bjerknes': bjerknes, 'sophus-lie': lie, frederikke, idrettsbygningen: sports, 'kristian-ottosen': ottosen, 'lucy-smith': smith, 'villa-eika': eika, 'georg-sverdrup': sverdrup, 'harriet-holter': holter, 'sophus-bugge': bugge,
  'helga-eng': eng, 'svein-rosseland': rosseland, farmasibygningen: pharmacy, 'kristine-bonnevie': bonnevie, studenthjem: students, 'studenthjem-east': east, 'studenthjem-west': west, 'studenthjem-gate': gate, 'studenthjem-north': north, meteorologisk: weather, tallhall, 'harald-schjelderup': schjelderup,
  kjemibygningen: chemistry, 'kjemibygningen-north': chemistryhall, 'kjemibygningen-low': chemistrylow, fysikkbygningen: physics,
  forskningsparken: labs, 'forskningsparken-white': white, 'forskningsparken-brick': brick, 'domus-medica': domus, 'rikshospitalet': rikshospitalet, 'rikshospitalet-south': rikshospitaletSouth, 'rikshospitalet-west': rikshospitaletWest };
