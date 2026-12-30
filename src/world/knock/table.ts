/** What gives in to a tram, and at what speed. No graphics: the worker notes with it what it draws (things.ts), and knock.ts lets it fly. */
export const enum What { tree, bush, mast, lamp, signal, sign, fence, hedge, bench, bin, board, shelter }

/** `kg`: its weight. `least`: slower than this, in m/s, it stands. `kJ`: what it takes to break it off. `r`: how thick it is where a tram meets it, metres. `solid`: a slow tram stops at it. */
export interface Weight { kg: number; least: number; kJ: number; r: number; metal: boolean; /** What it sounds like (sound/crash.ts), if not as its metal or wood. */ sound?: 'leaves'; solid: boolean; /** The length it weighs that at, metres, if longer ones weigh more. */ per?: number }
/** Trees and bushes are for one of the size its shape is drawn in; others weigh more or less (sized). A fence or hedge is for a piece of it. */
export const WEIGHTS: Readonly<Record<What, Weight>> = {
  [What.tree]: { kg: 900, least: 5, kJ: 160, r: 0.22, metal: false, solid: true },
  [What.bush]: { kg: 40, least: 1.5, kJ: 2, r: 0.5, metal: false, sound: 'leaves', solid: false },
  [What.mast]: { kg: 350, least: 5, kJ: 90, r: 0.11, metal: true, solid: true },
  [What.lamp]: { kg: 120, least: 4.5, kJ: 35, r: 0.1, metal: true, solid: true },
  [What.signal]: { kg: 90, least: 4, kJ: 15, r: 0.1, metal: true, solid: true },
  [What.sign]: { kg: 22, least: 2.5, kJ: 3, r: 0.05, metal: true, solid: true },
  [What.fence]: { kg: 30, least: 3, kJ: 4, r: 0.05, metal: true, solid: true },
  [What.hedge]: { kg: 90, least: 2.5, kJ: 6, r: 0.45, metal: false, sound: 'leaves', solid: true },
  [What.bench]: { kg: 60, least: 2.5, kJ: 4, r: 0.25, metal: false, solid: true, per: 1.8 },
  [What.bin]: { kg: 40, least: 2, kJ: 2, r: 0.2, metal: true, solid: true },
  [What.board]: { kg: 160, least: 3.5, kJ: 15, r: 0.1, metal: true, solid: true },
  [What.shelter]: { kg: 650, least: 5, kJ: 80, r: 0.6, metal: true, solid: true, per: 4 },
};
/** The same for one that is so long. */
export function long(w: Weight, l: number): Weight { const k = w.per ? Math.max(0.6, l / w.per) : 1; return k === 1 ? w : { ...w, kg: w.kg * k, kJ: w.kJ * k }; }
/** The same for a tree of another size: `size` is 1 for the shape as it is drawn. */
export function sized(w: Weight, size: number): Weight { const s = Math.min(3, Math.max(0.02, size)); return { ...w, kg: w.kg * s, kJ: w.kJ * s ** 0.8, least: w.least * Math.min(1.12, Math.max(0.35, s ** (1 / 3))), r: w.r * Math.min(1.3, Math.max(0.5, Math.sqrt(s))) }; }
/** How fast something of `mass` kilos must go to break it, m/s. A tram is so heavy that only `least` counts; a van needs more. */
export const needs = ({ least, kJ }: Weight, mass: number): number => Math.max(least, 1.2 * Math.sqrt((2000 * kJ) / mass));
/** The speed that is left after it: some goes into breaking it, and some into taking it along. */
export const keeps = ({ kg, kJ }: Weight, mass: number, v: number): number => Math.sign(v) * Math.sqrt(Math.max(0, v * v - (2000 * kJ) / mass)) * (mass / (mass + kg * 0.6));
