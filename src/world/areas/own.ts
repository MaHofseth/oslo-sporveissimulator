import { inside } from '../index2d';
import { OWN as AMERIKALINJEN } from './amerikalinjen/plan';
import { OWN as BOGSTAD } from './bogstad/house';
import { OWN as BUSTERMINAL } from './busterminal/plan';
import { OWN as CHURCHES } from './churches/plan';
import { OWN as LIABAKKEN } from './liabakken/plan';
import { OWN as ENERHAUGEN } from './enerhaugen/plan';
import { OWN as FROGNERPARKEN } from './frognerparken/plan';
import { OWN as GRAVLUND } from './gravlund/plan';
import { OWN as GRONLAND } from './gronland/plan';
import { OWN as ROA } from './roa/plan';
import { KOLLEN, OWN as LMWEST } from './lmwest/plan';
import { OWN as STHANSHAUGEN } from './sthanshaugen/plan';
import { OWN as YOUNGSTORGET } from './youngstorget/plan';
import { OWN as LMEAST } from './lmeast/plan';
import { OWN as STWEST } from './stwest/plan';
import { OWN as LIDS } from '../metro/lids';
import { OWN as STOVNER } from './undergrounds/stovner/plan';
import { OWN as STEAST } from './steast/plan';
import { OWN as WEST } from './districts/west/plan';
import { OWN as NORTH } from './districts/north/plan';
import { OWN as GRORUD } from './districts/grorud/plan';
import { OWN as ALNA } from './districts/alna/plan';
import { OWN as OSTENSJO } from './districts/ostensjo/plan';
import { OWN as SOUTH } from './districts/south/plan';
import { OWN as FJORD } from './districts/fjord/plan';
import { OWN as RING } from './districts/ring/plan';
import { OWN as BLINDERN } from './districts/blindern/plan';
import { OWN as CENTRE } from './districts/centre/plan';
import { OWN as BAERUM } from './districts/baerum/plan';
import { OWN as OLDTOWN } from './districts/oldtown/plan';
import { OWN as ASYLUM } from './districts/asylum/plan';
import { SHEDS } from '../stops/stations';

/** Houses of the map that an area draws itself, each known by a spot inside its outline. The chunk worker leaves them out. */
const OWN: readonly (readonly [number, number])[] = [...BOGSTAD, ...BUSTERMINAL, ...STEAST, ...FROGNERPARKEN, ...GRAVLUND, ...GRONLAND, ...ENERHAUGEN, ...CHURCHES, ...LMWEST, ...LIABAKKEN, ...ROA, ...STWEST, ...YOUNGSTORGET, ...AMERIKALINJEN, ...LMEAST, ...LIDS, ...STHANSHAUGEN, ...STOVNER, ...SHEDS, ...WEST, ...NORTH, ...GRORUD, ...ALNA, ...OSTENSJO, ...SOUTH, ...FJORD, ...RING, ...BLINDERN, ...CENTRE, ...BAERUM, ...OLDTOWN, ...ASYLUM];
export const owned = (p: number[]): boolean => OWN.some(([x, z]) => inside(x, z, p));
/** Those of them that nothing stands on as high as the map has it, only stands and steel above the ground, so that it is not dark there as inside a house. */
export const open = (p: readonly number[]): boolean => KOLLEN.in.some(([x, z]) => inside(x, z, p as number[]));
