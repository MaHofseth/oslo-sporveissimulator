import type { NetworkData } from '../../map';
import type { Area } from '../areas';
import { District } from './district';
import { SITES as WEST } from './districts/west/plan';
import { SITES as NORTH } from './districts/north/plan';
import { SITES as GRORUD } from './districts/grorud/plan';
import { SITES as ALNA } from './districts/alna/plan';
import { SITES as OSTENSJO } from './districts/ostensjo/plan';
import { SITES as SOUTH } from './districts/south/plan';
import { SITES as FJORD } from './districts/fjord/plan';
import { SITES as RING } from './districts/ring/plan';
import { SITES as BLINDERN } from './districts/blindern/plan';
import { SITES as CENTRE } from './districts/centre/plan';
import { SITES as BAERUM } from './districts/baerum/plan';
import { SITES as OLDTOWN } from './districts/oldtown/plan';
import { SITES as ASYLUM } from './districts/asylum/plan';

/** The districts of the town, one by one: where their buildings stand is in `plan.ts` in each folder, how they are made in `models.ts`. */
export const DISTRICTS: readonly ((net: NetworkData) => Area)[] = [
  (net) => new District('west', WEST, () => import('./districts/west/models'), net),
  (net) => new District('north', NORTH, () => import('./districts/north/models'), net),
  (net) => new District('grorud', GRORUD, () => import('./districts/grorud/models'), net),
  (net) => new District('alna', ALNA, () => import('./districts/alna/models'), net),
  (net) => new District('ostensjo', OSTENSJO, () => import('./districts/ostensjo/models'), net),
  (net) => new District('south', SOUTH, () => import('./districts/south/models'), net),
  (net) => new District('fjord', FJORD, () => import('./districts/fjord/models'), net),
  (net) => new District('ring', RING, () => import('./districts/ring/models'), net),
  (net) => new District('blindern', BLINDERN, () => import('./districts/blindern/models'), net),
  (net) => new District('centre', CENTRE, () => import('./districts/centre/models'), net),
  (net) => new District('baerum', BAERUM, () => import('./districts/baerum/models'), net),
  (net) => new District('oldtown', OLDTOWN, () => import('./districts/oldtown/models'), net),
  (net) => new District('asylum', ASYLUM, () => import('./districts/asylum/models'), net),
];
