/** What the player can get from the menu (src/pause.ts): bicycles, a scooter, the fagleder's van, and cars of their own size and weight, all driven by physics.ts. No graphics here. */
import type { Kind } from '../world/traffic/drivers';
import type { Form } from './coach';
import { CAR, type Build } from './physics';

export type MakeId = 'citybike' | 'bike' | 'scooter' | 'fagleder' | 'small' | 'saloon' | 'estate' | 'suv' | 'taxi' | 'delivery';
export interface Make {
  id: MakeId; /** In English: src/words.ts has the Norwegian. */ name: string; /** What one gets into, after "the". */ short: string; /** As the traffic counts it. */ kind: Kind;
  /** How it drives, for those with a roof, and how it looks, for all of them but the fagleder's van. */ build?: Build; form?: Form;
  /** No engine to be heard. */ electric?: boolean; /** With a sign on the roof. */ taxi?: boolean; /** Its colour, 0 to 1 as in the traffic, where not any will do. */ color?: number;
}

/** From how it looks and what it can do. */
function build({ long, wide, high, axles }: Form, o: Pick<Build, 'accel' | 'power' | 'top' | 'hold' | 'mass'> & Partial<Build>): Build {
  const r = wide / 2 + 0.01, end = long / 2 - r;
  return { length: long, width: wide, height: high, wheelbase: axles[1] - axles[0], track: wide - 0.3, reverse: 30 / 3.6, boostAccel: 14, boostTop: 350 / 3.6, superBrake: 20, yankAt: 40, yank: 0.7, lock: 0.62, hull: { r, at: [-end, 0, end] }, ...o, top: o.top / 3.6 };
}
const FORMS = {
  small: { long: 3.9, wide: 1.74, high: 1.53, axles: [-1.22, 1.28], wheel: 0.31, line: [[-1.95, 0.76], [-1.0, 0.97], [1.86, 1.02], [1.95, 0.95]], sill: 0.22, roof: [-0.18, 1.45], pillars: [0.42, 1.14], lean: 0.13, square: 5 },
  saloon: { long: 4.7, wide: 1.85, high: 1.44, axles: [-1.44, 1.44], wheel: 0.335, line: [[-2.35, 0.72], [-1.08, 0.94], [1.86, 1.0], [2.35, 0.96]], sill: 0.2, roof: [-0.2, 1.1], pillars: [0.38, 1.28], lean: 0.17, square: 5.2 },
  estate: { long: 4.78, wide: 1.83, high: 1.48, axles: [-1.42, 1.38], wheel: 0.325, line: [[-2.39, 0.72], [-0.98, 0.95], [2.26, 1.0], [2.39, 0.92]], sill: 0.21, roof: [-0.12, 1.92], pillars: [0.4, 1.24], lean: 0.14, square: 5.6, grille: true, rails: true },
  suv: { long: 4.65, wide: 1.92, high: 1.67, axles: [-1.4, 1.4], wheel: 0.37, line: [[-2.32, 0.86], [-1.02, 1.08], [2.18, 1.14], [2.32, 1.05]], sill: 0.3, roof: [-0.18, 1.7], pillars: [0.4, 1.26], lean: 0.14, square: 5, rugged: true, rails: true },
  taxi: { long: 4.85, wide: 1.86, high: 1.5, axles: [-1.45, 1.42], wheel: 0.33, line: [[-2.42, 0.72], [-1.0, 0.95], [2.24, 1.01], [2.42, 0.94]], sill: 0.21, roof: [-0.1, 1.85], pillars: [0.42, 1.28], lean: 0.14, square: 5.4 },
  delivery: { long: 5.3, wide: 1.98, high: 2.25, axles: [-1.68, 1.62], wheel: 0.345, line: [[-2.65, 0.92], [-1.72, 1.16], [2.6, 1.2], [2.65, 1.18]], sill: 0.3, roof: [-1.0, 2.54], pillars: [0.12, 1.2], lean: 0.08, square: 7, closed: true, grille: true },
} satisfies Record<string, Form>;

/** In the order of the menu, which is that of the number keys: 1 to 9, and 0 for the tenth. */
export const MAKES: readonly Make[] = [
  { id: 'citybike', name: 'City bike', short: 'bicycle', kind: 'bike' },
  { id: 'bike', name: 'Bicycle', short: 'bicycle', kind: 'bike' },
  { id: 'scooter', name: 'E-scooter', short: 'scooter', kind: 'scooter' },
  { id: 'fagleder', name: 'Fagleder’s van', short: 'van', kind: 'van', build: CAR },
  { id: 'small', name: 'Small car', short: 'car', kind: 'car', electric: true, form: FORMS.small, build: build(FORMS.small, { accel: 4.8, power: 130, top: 150, hold: 0.95, mass: 1350, lock: 0.66 }) },
  { id: 'saloon', name: 'Saloon', short: 'car', kind: 'car', electric: true, form: FORMS.saloon, build: build(FORMS.saloon, { accel: 6.6, power: 260, top: 225, hold: 1.12, mass: 1900 }) },
  { id: 'estate', name: 'Estate car', short: 'car', kind: 'car', form: FORMS.estate, build: build(FORMS.estate, { accel: 4.5, power: 165, top: 215, hold: 1, mass: 1650 }) },
  { id: 'suv', name: 'SUV', short: 'car', kind: 'car', electric: true, form: FORMS.suv, build: build(FORMS.suv, { accel: 5.6, power: 200, top: 190, hold: 0.88, mass: 2150 }) },
  { id: 'taxi', name: 'Taxi', short: 'taxi', kind: 'car', electric: true, taxi: true, form: FORMS.taxi, build: build(FORMS.taxi, { accel: 5, power: 190, top: 200, hold: 0.95, mass: 1850 }) },
  { id: 'delivery', name: 'Delivery van', short: 'van', kind: 'van', color: 0.05, form: FORMS.delivery, build: build(FORMS.delivery, { accel: 3.4, power: 110, top: 165, hold: 0.72, mass: 2300, lock: 0.58 }) },
];
export const makeOf = (id: string): Make | undefined => MAKES.find((m) => m.id === id);
