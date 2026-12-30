/** What is chosen on the start menu, and remembered from one visit to the next. */
import type { Base } from './car/bases';
import type { Departure } from './departure';
import { GRAPHICS, type Graphics, type Pixelated } from './frames';
import { VEHICLES, type Choosable, type Livery } from './livery';
import type { NetworkData } from './map';
import { restore, siteOf, type Start } from './pick';
import { reachOf, type Reach } from './reach';
import type { Cars } from './sim/cars';
import type { Weather } from './sim/tram';

/** Keeps the game's old name: a new one would lose what players have saved. */
const STORE = 'oslo-tram-sim.choice';
export const WEATHER: [Weather, string][] = [['clear', 'Dry'], ['rain', 'Rain'], ['snow', 'Snow']];
/** How dark it is, as Sky.setTime wants it. */
export const DARK = { day: 0, evening: 0.5, night: 1 } as const;
export type Time = keyof typeof DARK;
/** Dark mode on the start menu: as the computer has it, or always one of them. index.html reads what was saved by itself, so that the page never comes up in the wrong one. */
export type Theme = 'auto' | 'dark' | 'light';
export const THEMES: [Theme, string][] = [['auto', 'Automatic'], ['dark', 'On'], ['light', 'Off']];
/** The hours of the sky's three lights: where its sun stands is about 15:00 and 19:00 in Oslo in May or August, and by 23:00 it is dark. */
export const TIMES: [Time, string][] = [['day', '15:00'], ['evening', '19:00'], ['night', '23:00']];

/** What is picked now. The vehicle is the tram, unless `what` is the car. `last` is what the tram was to do, for coming back to it from the car. */
export interface Choice extends Start { weather: Weather; time: Time; tram: Livery; last: string; graphics: Graphics; pixels: Pixelated; fov: number; reach: Reach; theme: Theme; /** The MX3000 as one unit or two: what the player would like, where six fit. */ cars: Cars; /** The map with the old tracks (src/oldlines.ts). */ old: boolean; /** Which time, where a line calls at the same station twice (atCall in departure.ts). */ call?: number }
/** The cars last chosen, from what was saved with the rest of the choice: six unless it was three, as most of the metro's lines run six. */
export const savedCars = (saved: { cars?: unknown }): Cars => (saved.cars === 3 ? 3 : 6);
/** The field of view the player may choose, in degrees from top to bottom of the cab view; the other views widen or narrow with it. */
export const VIEW = { min: 55, max: 100, normal: 72 } as const;

/** Whether the old tracks were chosen, before there is a map to recall the rest with. */
export function wantsOld(): boolean {
  try { return Object(JSON.parse(localStorage.getItem(STORE) ?? '{}')).old === true; } catch { return false; }
}
export function recall(net: NetworkData, bases: Base[]): Choice {
  let saved: Record<string, unknown> = {};
  try { saved = Object(JSON.parse(localStorage.getItem(STORE) ?? '{}')) as typeof saved; } catch { /* missing or damaged */ }
  // Free roam to begin with, once also for who last drove a line before that was so (their choice has no `both`).
  if (!('both' in saved)) saved = { ...saved, what: saved.what === 'car' ? 'car' : 'free', tbane: 'free', last: 'free' };
  const start = restore(net, bases, saved);
  return {
    ...start,
    last: start.what !== 'car' ? start.what : restore(net, bases, { what: saved.last === 'car' ? 'free' : saved.last }).what,
    weather: WEATHER.find(([w]) => w === saved.weather)?.[0] ?? 'clear',
    time: TIMES.find(([t]) => t === saved.time)?.[0] ?? 'day',
    graphics: GRAPHICS.find(([g]) => g === saved.graphics)?.[0] ?? 'balanced',
    pixels: saved.pixels === 'off' ? 'off' : 'on',
    fov: typeof saved.fov === 'number' && saved.fov >= VIEW.min && saved.fov <= VIEW.max ? Math.round(saved.fov) : VIEW.normal,
    reach: reachOf(saved.reach),
    theme: THEMES.find(([t]) => t === saved.theme)?.[0] ?? 'auto',
    tram: VEHICLES.flatMap((v) => v.skins.map((s) => s.id)).find((id): id is Livery => id !== 'car' && id === saved.tram) ?? 'standard',
    cars: savedCars(saved),
    call: Number.isInteger(saved.call) ? saved.call as number : undefined,
    old: saved.old === true,
  };
}
export function remember(net: NetworkData, c: Choice): void {
  try { localStorage.setItem(STORE, JSON.stringify({ ...c, stop: siteOf(net, c.site)?.name, hall: siteOf(net, c.station)?.name })); } catch { /* private browsing: just not remembered */ }
}

/** What the menu asks of the showroom besides. */
export interface Fresh {
  /** The large map lies over the vehicle, which need not be drawn. */
  covered: boolean;
  /** The colour the vehicle stands on. */
  onGround: (color: string) => void;
  /** The time of day and the weather it stands in. */
  onMood: (time: Time, weather: Weather) => void;
  /** What its signs say. */
  onSign: (line: string, to: string) => void;
  /** Whether one roams, and the landscape is to come out round it. */
  onRoam: (on: boolean) => void;
  /** Wants a picture of the vehicle as it stands, over the whole of a canvas: the real one makes way for the town. */
  onStill: (to: HTMLCanvasElement) => void;
  /** The vehicle itself has been drawn. */
  seen(id: Choosable, cars: Cars): void;
}
/** What the game needs of the start menu. */
export type StartMenu = Pick<Departure, keyof Departure>;
