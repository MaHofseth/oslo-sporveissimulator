/**
 * What is in public/sounds/crash/crash.m4a: short pieces of free recordings, one after another, all with the same peak (0.89).
 * All of them are CC0, from freesound.org. `slam` begins with a real one: a Peugeot 406 that hits a Ford Ka.
 */
export const CRASH_FILE = 'sounds/crash/crash.m4a';
/** The sound's number on freesound.org and its maker. */
export const CRASH_FROM: readonly (readonly [id: number, by: string])[] = [
  [78483, '1sticky8'],
  [340495, 'mickyman5000'],
  [340539, 'mickyman5000'],
  [346301, 'PauliusI'],
  [346694, 'deleted_user_2104797'],
  [383794, 'deleted_user_7146007'],
  [419115, 'NeoSpica'],
  [419116, 'NeoSpica'],
  [423289, 'ninjaotter'],
  [453764, 'kyles'],
  [504626, 'leonelmail'],
  [523063, 'magnuswaker'],
  [534161, 'bouncyballblue'],
  [534632, 'HullMusic'],
  [587442, 'SamsterBirdies'],
  [587928, 'thecommondanger'],
  [669726, 'vestibule-door'],
  [675475, 'craigsmith'],
  [675911, 'craigsmith'],
  [707010, 'MioMeg'],
  [806649, 'rosshutton'],
  [843340, 'loganzsound'],
];
/** Where each piece starts and how long it is, seconds. */
export const GRAINS = {
  thump: [[0.05, 0.339], [0.439, 0.356], [0.846, 0.34], [1.236, 0.339], [1.625, 0.34], [2.015, 0.3], [2.365, 0.298]],
  slam: [[2.712, 0.938], [3.7, 0.6], [4.35, 0.5], [4.9, 0.55], [5.5, 0.55], [6.1, 0.55], [6.7, 0.6]],
  crumple: [[7.35, 0.42], [7.82, 0.6], [8.47, 0.4], [8.92, 0.45], [9.42, 0.42], [9.89, 0.36], [10.3, 0.5], [10.85, 0.45], [11.35, 0.45], [11.85, 0.35], [12.25, 0.2], [12.5, 0.4]],
  glass: [[12.95, 0.5], [13.5, 0.5], [14.05, 0.6], [14.7, 0.5], [15.25, 0.5]],
  scrape: [[15.8, 0.968], [16.818, 0.749], [17.617, 0.8], [18.467, 0.7], [19.217, 0.6], [19.867, 0.598]],
  bang: [[20.515, 0.4], [20.965, 0.36], [21.375, 0.4], [21.825, 0.6], [22.475, 0.7], [23.225, 0.24]],
  frame: [[23.515, 0.24], [23.805, 0.3], [24.155, 0.4], [24.605, 0.4], [25.055, 0.22], [25.325, 0.22], [25.595, 0.3], [25.945, 0.3], [26.295, 0.25], [26.595, 0.4]],
  rattle: [[27.045, 0.7], [27.795, 0.8], [28.645, 0.7], [29.395, 0.6], [30.045, 0.55], [30.645, 0.5]],
  bell: [[31.195, 0.6], [31.845, 0.7], [32.594, 0.55], [33.194, 0.35]],
  soft: [[33.594, 0.3], [33.944, 0.3], [34.294, 0.197]],
} satisfies Record<string, [at: number, long: number][]>;
export type Part = keyof typeof GRAINS;
