/** How long a metro train takes to each stop of its lines, worked out when the game is built: driving them all takes the page a second. Runs in vite.config.ts, not in the page. */
import type { NetworkData } from './map';
import { ownTimes, withMetro, type OwnTimes } from './sim/metrolines';
import { Network } from './sim/network';

export const metroTimes = (net: NetworkData): OwnTimes => ownTimes(new Network(withMetro(net)));
