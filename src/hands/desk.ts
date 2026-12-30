/**
 * Which control on a desk does the same as a key, or as a button in the HUD, so that the right hand can be seen to push it. One table for all vehicles: what
 * a desk has not got is left out by whoever asks (`Vehicle.touch`). A key only names its control here: what it does is in main.ts. No graphics.
 */
import { DOOR_MODES, type DoorMode } from '../sim/doors';

/** How the doors are worked now: whether they are open, and where a stick works them, what it is called (`mode` on the SL79, the side on the SL95) and how it stands. */
export interface DoorsNow { open: boolean; stick?: { name: 'mode' | 'left' | 'right'; mode: DoorMode } }

/** By the action of the control. Of several the first that the desk has, and rather one that the driver sees: the SL95 has one button for the points either way. The key of the boost is Shift, whichever of the two. */
const SAME: Readonly<Record<string, readonly string[]>> = {
  KeyB: ['KeyB'], KeyH: ['horn'], KeyZ: ['sand'], KeyR: ['KeyR'], KeyT: ['KeyT'], KeyM: ['KeyM'], Space: ['Space'], Shift: ['boost'], ArrowLeft: ['ArrowLeft', 'points'], ArrowRight: ['ArrowRight', 'points'],
};
/** The keys that open and close the doors, also off the rails, for which some desks have one button both ways as well, and those that move the stick for them a step up or down. */
export const DOORS = /^Key[DO]$/;
const STEPS: Readonly<Record<string, number>> = { KeyI: -1, KeyK: 1 };

/** A step up or down for that stick. */
export const stepped = (mode: DoorMode, by: number): DoorMode => DOOR_MODES[Math.max(0, Math.min(DOOR_MODES.length - 1, DOOR_MODES.indexOf(mode) + by))];

/** The controls that do what this key does now, the best one first. */
export function controlsFor(key: string, { open, stick }: DoorsNow): readonly string[] {
  if (DOORS.test(key)) return [...(stick ? [`doors:${stick.name}:${open ? 'off' : 'all'}`] : []), open ? 'doors:close' : 'doors:open', 'KeyD']; // the lever: up for shut, down for open
  if (key in STEPS) return stick ? [`doors:${stick.name}:${stepped(stick.mode, STEPS[key])}`] : [];
  return SAME[key] ?? [];
}
