import { step } from './diary';
import { lean } from './phone';

export interface Place { x: number; y?: number; z: number; dx: number; dz: number }
/** Of this tab alone: when it was loaded anew by itself, and whether what was driven is to begin once more. */
const WHEN = 'oslo-tram-sim.again', ON = 'oslo-tram-sim.on';
/** Not more often than this, in ms, or it might go on for ever. */
const APART = 60_000;

/**
 * Loads the page anew on a phone, when it cannot go on by itself: something never came, or the graphics are gone for good. With `drive` the trip chosen last begins
 * again as soon as the town is there, where it was. Says whether it does; on a computer never, and not twice in a short while: then the player is told as ever.
 */
export function startAgain(drive?: Place): boolean {
  if (!lean) return false;
  try {
    if (Date.now() - Number(sessionStorage.getItem(WHEN) ?? 0) < APART) return false;
    sessionStorage.setItem(WHEN, String(Date.now())); if (drive) sessionStorage.setItem(ON, JSON.stringify(drive));
  } catch { return false; } // without storage nobody could tell how often it has been done
  step('loads the page anew'); location.reload();
  return true;
}
/** Where a drive was when the page was loaded anew in the middle of it. */
let spot: Place | undefined;
/** Whether it was. True only once. */
export function carriedOn(): boolean {
  if (!lean) return false;
  try { const { x, y, z, dx, dz } = JSON.parse(sessionStorage.getItem(ON) ?? '{}') as Partial<Place>; sessionStorage.removeItem(ON); if ([x, z, dx, dz].every(Number.isFinite)) spot = { x, y, z, dx, dz } as Place; } catch { /* no storage, or nothing that can be read */ }
  return !!spot;
}
/** The place to go on from, for the first drive after that. */
export function takePlace(): Place | undefined { const at = spot; spot = undefined; return at; }
