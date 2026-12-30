/** What an explosion may not break: only houses and walls that stand free give way, and never what holds up a street or a track. No graphics here. */
import type { Vector3 } from 'three';
import { buried } from '../land';
import { ceiling, decked } from '../decks';

export interface Lay {
  /** The land at a place, as drawn. */
  height(x: number, z: number): number | undefined;
  /** Metres to the middle of the nearest track, if that is within 4 m. */
  rails(x: number, z: number): number;
}
const NEAR = 2.6, IN = [0.6, 1.6, 2.8], ASIDE = [-2, 0, 2], ROOF = 2.2; // metres: from the middle of a track, into the wall and along it, and how high up a roof is at the least
/** Whether a place that faces `out` belongs to a bridge, a tunnel, a platform, a bank or the ground. */
export function spared(at: Vector3, out: Vector3, { height, rails }: Lay): boolean {
  const { x, y, z } = at, flat = Math.hypot(out.x, out.z), land = height(x + out.x * 0.5, z + out.z * 0.5) ?? height(x, z); if (land === undefined) return true;
  if (buried(x + out.x * 0.5, z + out.z * 0.5, y) || y < land - 0.3 || decked(x, z, 1)) return true; // in a tunnel or a cutting, or a part of a bridge
  const over = ceiling(x + out.x * 1.5, z + out.z * 1.5, y); if (over !== undefined && over - y < 12) return true; // under one
  if (out.y > 0.5) return y < land + ROOF || rails(x, z) < NEAR + 1;
  if (out.y < -0.5 || flat < 0.3) return true;
  const nx = out.x / flat, nz = out.z / flat;
  for (const d of IN) for (const s of ASIDE) { const px = x - nx * d + nz * s, pz = z - nz * d - nx * s; if (rails(px, pz) < NEAR) return true; if (!s && (height(px, pz) ?? -Infinity) > y - 0.2) return true; } // a track goes over or through it, or there is only earth behind
  return false;
}
