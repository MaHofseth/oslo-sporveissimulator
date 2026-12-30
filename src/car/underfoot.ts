/** What lies under a place that a tram slides over, as far as it is heard: cheap enough to ask for a few times a second. No graphics. */
import type { Floor } from '../sound/offrails';
import { covers, ZONES, type Kind } from '../world/areas/akershus/ground';
import { lawn } from '../world/street/lawns';
import type { Street } from '../world/traffic/drivers';

const FORT: Record<Kind, Floor> = { grass: 'grass', cobble: 'stone', gravel: 'ballast', asphalt: 'asphalt', rock: 'stone' };
/** Whether one of the streets lies there. */
export function onStreet(streets: readonly Street[], x: number, z: number): boolean {
  return streets.some(({ p, w }) => {
    for (let i = 2; i < p.length; i += 2) {
      const ax = p[i - 2], az = p[i - 1], ux = p[i] - ax, uz = p[i + 1] - az, l = ux * ux + uz * uz, k = l ? Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / l)) : 0;
      if (Math.hypot(ax + ux * k - x, az + uz * k - z) < w / 2) return true;
    }
    return false;
  });
}
/** `town`: how much of a town there is, 0 to 1 (ear.ts). `rails`: it stands on them, which lie in setts in a street and on stones elsewhere. */
export function underfoot(x: number, z: number, streets: readonly Street[], town: number, rails = false): Floor {
  if (lawn(x, z)) return 'grass';
  const fort = ZONES.find((o) => covers(o, x, z)); if (fort) return FORT[fort.kind];
  if (onStreet(streets, x, z)) return rails ? 'stone' : 'asphalt';
  return town > 0.95 ? 'stone' : rails ? 'ballast' : 'grass';
}
