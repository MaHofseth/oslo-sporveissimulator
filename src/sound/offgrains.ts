/**
 * What is in public/sounds/off/off.m4a: a tram that leaves its rails, in pieces, one after another, all with the same peak (0.89), and then two loops. Each piece is
 * mixed out of several free recordings, all CC0, from freesound.org; under the blows and the grinding lies noise between some 40 and 120 Hz, which is the weight.
 */
export const OFF_FILE = 'sounds/off/off.m4a';
/** The sound's number on freesound.org and its maker. */
export const OFF_FROM: readonly (readonly [id: number, by: string])[] = [
  [330425, 'MaximumHarp'],
  [346301, 'PauliusI'],
  [378670, '13FPanská_Tolar_David'],
  [383794, 'deleted_user_7146007'],
  [530209, 'Richard27'],
  [567249, 'iwanPlays'],
  [587443, 'SamsterBirdies'],
  [629649, 'theoratkin'],
  [653294, 'Osvoldon'],
  [668606, 'EricsSoundschmiede'],
  [675850, 'craigsmith'],
  [675911, 'craigsmith'],
  [682644, 'JamGrif'],
  [691986, 'Sadiquecat'],
  [755522, 'zatar'],
  [859154, 'qubodup'],
];
/** Where each piece starts and how long it is, seconds: a bogie that comes down, loose steel, flanges over the head of a rail, and stones that land. */
export const PIECES = {
  blow: [[0.05, 0.72], [0.82, 0.72], [1.59, 0.72], [2.36, 0.72], [3.13, 0.72]],
  clash: [[3.9, 0.62], [4.57, 0.6], [5.22, 0.6], [5.87, 0.55]],
  shriek: [[6.47, 0.7], [7.22, 0.75], [8.02, 0.65]],
  stones: [[8.72, 0.85], [9.62, 0.8], [10.47, 0.85], [11.37, 0.8]],
} satisfies Record<string, [at: number, long: number][]>;
export type Piece = keyof typeof PIECES;
/** The loops, from where on and for how long before they repeat: steel ground along stone, and the body that rattles over it. They go on a little before and after. */
export const LOOPS = { grind: [12.32, 3.4], rattle: [15.97, 2.3] } satisfies Record<string, [at: number, long: number]>;
