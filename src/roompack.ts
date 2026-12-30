/** How much room there is for each platform, worked out when the game is built: the page and each of its workers would need half a second for it. Runs in vite.config.ts, not in the page. */
import type { NetworkData } from './map';
import { withMetro } from './sim/metrolines';
import { roomsOf, type Rooms } from './world/stops/layout';

export const platformRooms = (net: NetworkData): Rooms => roomsOf(withMetro(net));
