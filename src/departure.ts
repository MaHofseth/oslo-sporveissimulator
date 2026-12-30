/**
 * The start menu, on one page: the vehicle on the colour of its line, the vehicles down the left side, the lines, and the stops of the line
 * to start at. Free roam has a map of both networks in place of the lines and the stops. The rules of what
 * a pick leads to are in src/pick.ts. Its look, src/departure.css, comes with index.html, which has the frame of it up before this is here. The vehicle is drawn live on the canvas behind .stage (src/showroom.ts).
 */
import { hurry } from './breath';
import { bases, type Base } from './car/bases';
import { DARK, recall, remember, THEMES, TIMES, VIEW, WEATHER, type Choice, type Fresh, type Theme, type Time } from './choice';
import { keyRows } from './controls';
import { GRAPHICS, PIXELATED, type Graphics, type Pixelated } from './frames';
import { nameOf, VEHICLES, vehicleOf, type Choosable, type Livery } from './livery';
import type { LineData, NetworkData } from './map';
import { color, esc, METRO_BASES, NetworkMap, type View } from './menumap';
import { anyOf, board, CLOSED, lineOf, metroLines, metroLineOf, metroOf, modeOf, onMetro, pickAny, pickStop, railOf, siteOf, startIndex, take, tramLine, tramLines, turn, type CarShift, type Start } from './pick';
import { numberOf } from './oldlines';
import { Bar } from './progress';
import { REACHES, type Reach } from './reach';
import { carsFor, type Cars } from './sim/cars';
import { Network } from './sim/network';
import type { Weather } from './sim/tram';
import { places, type Place, type Platform } from './sim/travel';
import type { Mode } from './sim/types';
import { language, reword, say, speak, written } from './words';

const FONT = '"Schibsted Grotesk", "Avenir Next", "Segoe UI", sans-serif';
/** What everything stands on when no line gives it a colour. */
/** The ground when no line gives it its colour: dark enough for the white words on it. */
export const PLAIN = '#2b78be';
/** The sky of free roam in rain and snow: overcast, with clouds on it (`cloud` in src/outing.ts). */
const GREY = '#6b7680';
const INK = '#16181a';
/** Every paint from the side, nose to the right, 40 pixels a metre (the van 72). ARCHITECTURE.md says how they are made. */
const PICTURES = import.meta.glob<string>(['./pictures/*.png', './pictures/dark/*.png'], { eager: true, query: '?url', import: 'default' });
const NIGHT = '(prefers-color-scheme: dark)';
/** Whether the page is dark: as chosen in Settings, or else as the computer has it. */
const isDark = (): boolean => { const { theme } = document.documentElement.dataset; return theme === 'dark' || theme !== 'light' && matchMedia(NIGHT).matches; };
const pictureOf = (id: string): string => PICTURES[`./pictures/${isDark() ? 'dark/' : ''}${id}.png`];
/** A vehicle from the side. On a dark page its windows and what is black on it are lighter; only the pictures in use are fetched. */
export const sideOf = (id: string, more = ''): string => `<img data-side="${id}" src="${pictureOf(id)}" alt="" draggable="false"${more}>`;
/** All those on the page, when it has turned dark or light. */
function repaint(): void { for (const img of document.querySelectorAll<HTMLImageElement>('img[data-side]')) { const src = pictureOf(img.dataset.side!); if (img.getAttribute('src') !== src) img.src = src; } }
/** Every paint as it stands on the stage in every light and weather, in place of the model until that is built, and how much wider than high each of these pictures is. */
const FRONTS = import.meta.glob<string>('./pictures/front/*/*.png', { eager: true, query: '?url', import: 'default' });
export const SHAPE: Record<string, number> = { standard: 3.034, christmas: 3.034, sl95: 2.993, sl79: 2.288, original79: 2.288, christmas79: 2.288, mx3000: 4.743, 'mx3000-6': 6.04, car: 1.687 };
/** What the light does to the colour the vehicle stands on: what it is mixed with, and how much. The vehicle itself is lit by src/studio.ts. */
export const LIGHT: Record<Time | Weather, [red: number, green: number, blue: number, share: number]> = { day: [0, 0, 0, 0], evening: [74, 30, 52, 0.26], night: [8, 13, 32, 0.74], clear: [0, 0, 0, 0], rain: [24, 34, 44, 0.16], snow: [40, 56, 74, 0.12] };
/** A colour in that light. */
export function lit(color: string, time: Time, weather: Weather): string {
  let c = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  for (const [r, g, b, share] of [LIGHT[time], LIGHT[weather]]) c = c.map((v, i) => v + ([r, g, b][i] - v) * share);
  return `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}
/** A clear evening's sky at its highest; below it are the colours of the sunset (`DUSK` in src/outing.ts). */
const LATE = '#2f3f7e';
/** The sky where no line gives it its colour. */
export const skyOf = (time: Time, weather: Weather): string => time === 'evening' && weather === 'clear' ? LATE : lit(weather === 'clear' ? PLAIN : GREY, time, weather);
/** Pictures of the weather. A dry night has a moon. */
const ARM = 'M12 2v20M9 3.5l3 3 3-3M9 20.5l3-3 3 3';
const SKIES: Record<Weather, string> = {
  clear: '<g class="sun"><circle cx="12" cy="12" r="4.2"/><path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3M4.8 4.8l2.1 2.1M17.1 17.1l2.1 2.1M4.8 19.2l2.1-2.1M17.1 6.9l2.1-2.1"/></g><path class="moon" d="M20.5 14.6A8.8 8.8 0 0 1 9.4 3.5a8.8 8.8 0 1 0 11.1 11.1Z"/>',
  rain: '<path d="M7 14.5a4.2 4.2 0 0 1 .2-8.4 5.6 5.6 0 0 1 10.6 1.5 3.5 3.5 0 0 1-.4 6.9ZM8.2 18l-1.4 3.6M13 18l-1.4 3.6M17.8 18l-1.4 3.6"/>',
  snow: `<path d="${ARM}"/><path d="${ARM}" transform="rotate(60 12 12)"/><path d="${ARM}" transform="rotate(120 12 12)"/>`,
};
const sky = (w: Weather, text: string) => `<svg viewBox="0 0 24 24" role="img" aria-label="${text}">${SKIES[w]}</svg>`;
/** Beside what opens a list. */
const MORE = '<svg class="more" viewBox="0 0 12 12" aria-hidden="true"><path d="m2.5 4.5 3.5 3.5 3.5-3.5"/></svg>';
/** Up, round and back down. */
const TURN = '<path d="M7 20.5V9.8a5 5 0 0 1 10 0v8M12.6 13.6l4.4 4.4 4.4-4.4"/>';
/** The start button: away along the line, in its colour. */
const GO = () => `<b>${say('Go')}</b><i></i><svg viewBox="0 0 24 40" aria-hidden="true"><path d="M0 0h9l15 20L9 40H0l15-20Z"/></svg>`;
/** What tells a line from the others between the same ends. */
export const VIA: Record<string, string> = { 11: 'Briskeby', 12: 'Aker brygge', 13: 'Skøyen', 15: 'Nationaltheatret', 17: 'Carl Berners plass', 18: 'Birkelunden', 19: 'Bogstadveien', 1: 'Holmenkollen', 2: 'Røa', 3: 'Jar', 4: 'Nydalen', 5: 'Majorstuen' };
/** What there is to drive on: the lines of a network, the old lines where their tracks are, or all of it. */
type Rail = View | 'old';
const RAILS: [Rail, string][] = [['tram', 'Tram lines'], ['old', 'Old lines'], ['metro', 'Metro lines'], ['both', 'Free roam']];
const CARS: [Cars, string][] = [[6, '6 cars'], [3, '3 cars']];
/** The strip: how far apart the stops are at least, how wide the dot of the chosen one is (`u.at` in the style sheet), and the room for the last name. */
const GAP = 22, DOT = 18, TAIL = 98;

const listed = (names: string[]) => (names.length < 2 ? names.join() : say('{} or {}', names.slice(0, -1).join(', '), names.at(-1)!));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** For finding a name without the letters that not every keyboard has. */
export const plain = (s: string) => s.toLowerCase().replace(/ø/g, 'o').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** White on a line's colour where that can be read, or else dark. */
export function inkOn(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) > 3.9 ? '#ffffff' : INK;
}

/** The same, for small words, always clear enough to read. Those on the stage are white on every line (departure.css). */
export const wordsOn = (hex: string): string => [inkOn(hex), '#ffffff', INK, '#000000'].find((c) => contrast(c, hex) >= 4.5) ?? '#000000';
export function contrast(a: string, b: string): number {
  const [x, y] = [a, b].map((hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })).map(([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
  return Math.max(x / y, y / x);
}

type Dir = LineData['dirs'][number];
/** The nearest stop to `i` where a drive can begin: any but the last. */
export const nearBy = (dir: Dir, i: number): number => Math.max(0, Math.min(dir.stops.length - 2, i));
/** Line 5 calls at some stations twice: `call` says which time, as a place in the line's stops. It counts only while it is the stop chosen. */
export function atCall(net: NetworkData, mode: Mode | CarShift, call: number | undefined): Mode | CarShift {
  if (mode.kind !== 'line' || call === undefined) return mode;
  const { stops } = lineOf(net, mode.line)!.dirs[mode.dir], name = (i: number) => net.stops[stops[i]]?.name;
  return call < stops.length - 1 && name(call) === name(mode.from ?? 0) ? { ...mode, from: call } : mode;
}

export class Departure {
  onStart: (mode: Mode | CarShift, weather: Weather, tram: Livery, cars: Cars) => void = () => {};
  /** These fire on every change and when the menu opens. */
  onWeather: (w: Weather) => void = () => {};
  onTime: (dark: number) => void = () => {};
  onGraphics: (g: Graphics) => void = () => {};
  onPixels: (p: Pixelated) => void = () => {};
  onView: (fov: number) => void = () => {};
  /** How far the world is drawn. */
  onReach: (r: Reach) => void = () => {};
  /** Another vehicle stands in the showroom. */
  onVehicle: (id: Choosable, cars: Cars) => void = () => {};
  /** The camera in the showroom is let go of, or put back. */
  onFree: (free: boolean) => void = () => {};
  /** The vehicle is on show, or has left as a drive is being loaded. */
  onPage: (page: 'vehicle' | 'drive', dark: number) => void = () => {};
  /** Fires when anything about where or what to drive is picked, and when the menu opens. */
  onChoice: (mode: Mode | CarShift) => void = () => {};
  readonly fresh: Fresh = { covered: false, onGround: () => {}, onMood: () => {}, onSign: () => {}, onRoam: () => {}, onStill: () => {}, seen: (id, cars) => { if (`${id}${cars}` === this.seen || (id !== 'mx3000' && id === this.vehicle)) { this.stage.classList.toggle('swift', performance.now() - this.since < 250); this.stage.classList.add('live'); } } };

  readonly stage: HTMLElement;
  /** How far the loading on the start button is, 0 to 1. */
  loaded = 0;
  private readonly root: HTMLElement;
  private readonly form: HTMLFormElement;
  private readonly go: HTMLButtonElement;
  private readonly strip: HTMLElement;
  private readonly slide: HTMLElement;
  private readonly where: HTMLElement;
  private readonly still: HTMLCanvasElement;
  private readonly find: HTMLDialogElement;
  private readonly keys: HTMLDialogElement;
  private readonly prefs: HTMLDialogElement;
  private readonly about: HTMLDialogElement;
  private readonly map: NetworkMap;
  private readonly bases: Base[];
  private readonly stops: Place[];
  private readonly stations: Place[];
  private readonly choice: Choice;
  /** The paint each vehicle was last seen in, for coming back to it. */
  private readonly worn = new Map<string, Choosable>();
  private readonly bar = new Bar();
  /** The line each network was last on, for coming back to it. */
  private readonly were: { tram?: string; old?: string; metro?: string } = {};
  private busyText = '';
  /** The vehicle has left the stage: a drive is being loaded. */
  private away = false;
  private free = false;
  private seen = '';
  /** When it was put there. */
  private since = 0;
  /** Which of the calls at a stop was chosen, by line, way and stop: line 5 calls at some stations twice. */
  private readonly calls = new Map<string, number>();
  /** The pictures for the stage that have been asked for. */
  private readonly coming = new Map<string, Promise<void>>();

  /** `old`: the map has the old tracks too. */
  constructor(private readonly net: NetworkData, private readonly old = false) {
    this.root = document.getElementById('depart') ?? document.body.appendChild(Object.assign(document.createElement('main'), { id: 'depart', hidden: true }));
    this.bases = bases(net);
    const network = new Network(net);
    this.stops = places(network, (s) => !onMetro(net, s)).filter((p) => !p.depot);
    this.stations = places(network, (s) => onMetro(net, s)).filter((p) => !p.depot);
    this.choice = recall(net, this.bases); Object.assign(this.choice, this.settled(this.choice));
    if (this.choice.call !== undefined) this.calls.set(this.here, this.choice.call);
    const credits = document.getElementById('credits'); // in index.html, for whoever reads that
    this.root.innerHTML = this.markup();
    const get = <T extends Element>(of: string) => this.root.querySelector<T & HTMLElement>(of)!;
    this.form = get<HTMLFormElement>('form'); this.go = get<HTMLButtonElement>('.go'); this.strip = get('.strip'); this.slide = get('.slide'); this.where = get('.where');
    this.stage = get('.stage'); this.still = get<HTMLCanvasElement>('.still'); this.find = get<HTMLDialogElement>('.find'); this.keys = get<HTMLDialogElement>('.key-list'); this.prefs = get<HTMLDialogElement>('.prefs'); this.about = get<HTMLDialogElement>('.about');
    if (credits) { credits.hidden = false; this.about.append(credits); }
    this.map = new NetworkMap(net, this.stops, this.stations, this.bases, get('.map'), FONT);
    this.words = written(this.root);
    this.listen();
    this.worded();
    void this.fetchRest();
  }

  // --- what the game asks of it ---

  get choosing(): boolean { return !this.root.hidden && !this.away && !this.root.classList.contains('over'); }
  /** The tram or train that stands there, or that waits while the van does. */
  get wears(): { tram: Livery; cars: Cars } { return { tram: this.choice.tram, cars: this.train().cars }; }
  get streets() { return { mode: this.mode(), weather: this.choice.weather, reach: this.choice.reach }; }

  show(): void {
    this.root.hidden = false; this.root.scrollTop = 0;
    this.refresh(false);
    this.tell();
    this.root.classList.add('calm'); this.go.focus({ preventScroll: true }); // Enter or one click repeats the last drive. No frame around it until a key is used
  }
  hide(): void {
    for (const d of [this.find, this.keys, this.prefs, this.about]) d.close();
    this.widen(false); this.root.hidden = true; document.body.style.background = '';
  }
  tell(): void {
    const c = this.choice;
    this.onWeather(c.weather); this.onTime(DARK[c.time]); this.onGraphics(c.graphics); this.onPixels(c.pixels); this.onView(c.fov); this.onReach(c.reach);
    this.onChoice(this.mode());
    this.onFree(this.free);
    this.onPage(this.away ? 'drive' : 'vehicle', DARK[c.time]);
    this.fresh.onMood(c.time, c.weather); this.exhibit(); this.onVehicle(this.vehicle, this.train().cars); // for whoever has just begun to listen
  }
  fetchMap(): void { this.map.fetch(); }

  /** Locks the page and puts a message and a bar on the start button while a drive is being loaded. The vehicle stays where it is. Call without text to unlock. */
  busy(text = '', share = 0): void {
    const was = this.busyText;
    text = reword(text);
    this.busyText = text; hurry(!!text); this.loaded = text ? share : 0; this.form.inert = !!text;
    if (text) this.bar.show(share, text);
    const told = text ? `${text} ${Math.floor(share * 4) * 25} %` : '', status = this.root.querySelector('.told')!; // the button is out of reach meanwhile, also for who listens to the page
    if (status.textContent !== told) status.textContent = told;
    if (text && !was) this.leave();
    if (!text && was) { this.away = false; this.still.hidden = true; this.still.width = this.still.height = 0; this.onPage('vehicle', DARK[this.choice.time]); }
    if (!text !== !was) this.label();
  }
  /** The canvas is wanted for the town: a picture of the vehicle takes its place. */
  private leave(): void {
    this.widen(false); this.find.close();
    this.still.hidden = !this.stage.classList.contains('live'); // if it has not been drawn yet, its picture from the stage goes instead
    if (!this.still.hidden) this.fresh.onStill(this.still);
    this.fly(false);
    this.away = true; this.root.scrollTop = 0;
    this.onPage('drive', DARK[this.choice.time]);
  }

  // --- the choice ---

  /** The colour of the line, or paper, in the light there is. */
  private get ground(): string { const { time, weather } = this.choice; return this.line ? lit(color(this.line.id), time, weather) : skyOf(time, weather); }
  /** The picture of the vehicle chosen, with as many cars as it has. */
  private get pose(): string { return this.vehicle === 'mx3000' && this.train().cars === 6 ? 'mx3000-6' : this.vehicle; }
  private get vehicle(): Choosable { return this.choice.what === 'car' ? 'car' : this.choice.tram; }
  private get metro(): boolean { return metroOf(this.net, this.choice); }
  private get line(): LineData | undefined { const { net, choice } = this; return this.metro ? metroLineOf(net, choice) : tramLine(net, choice.what); }
  private get dir(): Dir | undefined { return this.line?.dirs[this.metro ? this.choice.tdir : this.choice.dir]; }
  private mode(): Mode | CarShift { return atCall(this.net, modeOf(this.net, this.bases, this.choice), this.choice.call); }
  /** The stop along the line the drive starts from. */
  private get from(): number { const m = this.mode(); return m.kind === 'line' ? m.from ?? 0 : 0; }
  /** The lines of one network, or no line: then the map has all there is. */
  private get view(): View { return !this.line ? 'both' : this.metro ? 'metro' : 'tram'; }
  private get rail(): Rail { return this.line?.old ? 'old' : this.view; }
  /** The cars the train will have, and why, if not as many as asked for. */
  private train(): { cars: Cars; note?: string } { const m = this.mode(); return this.vehicle === 'mx3000' && m.kind !== 'car' ? carsFor(this.net, m, this.choice.cars) : { cars: 3 }; }

  /** How many cars the player would like the MX3000 to have. */
  get cars(): Cars { return this.choice.cars; }
  /** The settings alone, over a drive that is paused. */
  adjust(): void {
    const { root, prefs } = this;
    root.classList.add('over'); root.hidden = false; this.settings();
    prefs.showModal(); prefs.scrollTop = 0;
    prefs.addEventListener('close', () => { root.classList.remove('over'); root.hidden = true; document.body.style.background = ''; }, { once: true });
  }
  /** Chosen with a key during the drive: kept, and shown in the settings, as if chosen there. */
  setPixels(p: Pixelated): void { this.onPixels(this.choice.pixels = p); this.save(); this.settings(); }
  /** `call` is the place along the line, where it calls at the stop twice; null is the first time. Without it, it stays what it last was there. */
  private pick(to: Start, call?: number | null): void {
    Object.assign(this.choice, this.settled(to));
    if (call != null) this.calls.set(this.here, call); else if (call === null) this.calls.delete(this.here);
    this.choice.call = this.calls.get(this.here); this.save(); this.refresh(true);
  }
  /** The line, the way and the stop. */
  private get here(): string { const { metro, choice: c } = this; return [this.line?.id, metro ? c.tdir : c.dir, metro ? c.station : c.site].join(); }
  /** Without a line one roams, on either network. */
  private settled(to: Start): Start {
    if (to.what === 'car') return to;
    const metro = metroOf(this.net, to), line = metro ? metroLineOf(this.net, to) : tramLine(this.net, to.what);
    if (line) this.were[metro ? 'metro' : line.old ? 'old' : 'tram'] = line.id;
    return line ? { ...to, both: false } : { ...to, what: 'free', tbane: 'free', both: true };
  }
  /** On a line of the network it is on: the one it has, or was last on there, or the first that runs. */
  private lined(to: Start, old = false): Start {
    const { net } = this, metro = metroOf(net, to), id = this.were[metro ? 'metro' : old ? 'old' : 'tram'] ?? (metro ? metroLines(net) : tramLines(net)).find((l) => !l.old === !old && !CLOSED.includes(l.id))?.id;
    const on = metro ? metroLineOf(net, to) : tramLine(net, to.what);
    return (on && (metro || !on.old === !old)) || !id ? to : take(net, to, id);
  }
  private save(): void { remember(this.net, this.choice); }

  /** Another vehicle opens on its own rails, another paint keeps them. What a tram was to do is kept while the van is looked at. */
  private takeOut(id: Choosable): void {
    const c = this.choice, was = vehicleOf(this.vehicle).id, to = vehicleOf(id).id;
    if (c.what !== 'car') c.last = c.what;
    if (id !== 'car') c.tram = id;
    const next = { ...board(this.net, c, id === 'car', c.last), metro: to === was ? c.metro : railOf(to, c.metro) }, roams = c.last === 'free' && c.tbane === 'free';
    this.pick(id === 'car' || roams ? next : this.lined(next));
  }
  /** A stop along the line, by its place in it. */
  private startAt(i: number): void {
    const { net, dir, choice, metro } = this;
    if (!dir) return;
    const at = nearBy(dir, i), site = net.stops[dir.stops[at]].id;
    this.pick({ ...choice, ...(metro ? { station: site } : { site }) }, startIndex(net, dir, site) === at ? null : at);
  }
  private pickNamed(name: string, metro: boolean, line?: string): void {
    const { net } = this, c = line ? take(net, this.choice, line) : this.choice;
    this.pick(anyOf(net, c) ? pickAny(net, c, name, metro) : pickStop(net, c, name));
  }
  private pickHome(id: string): void { this.pick({ ...this.choice, site: undefined, ...(this.choice.what === 'car' ? { base: id } : { what: 'free', metro: false, depot: id as Start['depot'] }) }); }

  private changed({ name, value }: { name: string; value: string }): void {
    const c = this.choice, { net } = this;
    if (name === 'vehicle') return this.takeOut(this.worn.get(value) ?? VEHICLES.find((v) => v.id === value)!.skins[0].id);
    if (name === 'skin') return this.takeOut(value as Choosable);
    if (name === 'cars') { c.cars = Number(value) as Cars; this.save(); return this.refresh(false); }
    if (name === 'rail') {
      if (value === 'both') { // from the stop the line was to start at
        const at = this.dir && net.stops[this.dir.stops[this.from]].id;
        return this.pick({ ...c, what: 'free', tbane: 'free', ...(at === undefined ? {} : this.metro ? { station: at } : { site: at }) });
      }
      return this.pick(this.lined({ ...c, metro: value === 'metro' }, value === 'old'));
    }
    if (name === 'what') return this.pick(take(net, c, value));
    if (name === 'site') return this.pick(this.metro ? { ...c, station: Number(value) } : { ...c, site: Number(value) });
    if (name === 'weather') this.onWeather(c.weather = value as Weather);
    else if (name === 'time') this.onTime(DARK[c.time = value as Time]);
    else if (name === 'graphics') this.onGraphics(c.graphics = value as Graphics);
    else if (name === 'pixels') this.onPixels(c.pixels = value as Pixelated);
    else if (name === 'reach') this.onReach(c.reach = value as Reach);
    else if (name === 'fov') this.onView(c.fov = Number(value));
    else if (name === 'theme') c.theme = value as Theme;
    else return;
    this.save(); this.settings();
  }

  // --- what is clicked ---

  private listen(): void {
    const { root, form, strip } = this, on = (of: string, does: () => void) => root.querySelector(of)!.addEventListener('click', does);
    const heard = (e: Event) => { const t = e.target; if ((t instanceof HTMLInputElement || t instanceof HTMLSelectElement) && t.name) this.changed(t); };
    form.addEventListener('change', heard); this.prefs.addEventListener('change', heard);
    this.prefs.addEventListener('input', (e) => { if ((e.target as HTMLInputElement).name === 'fov') heard(e); }); // while it is dragged
    form.addEventListener('submit', (e) => { e.preventDefault(); if (this.busyText) return; this.save(); this.onStart(this.mode(), this.choice.weather, this.choice.tram, this.choice.cars); });
    root.addEventListener('pointerdown', (e) => { if (!(e.target as Element).closest('.air')) this.open(); });
    root.querySelector('.airs')!.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key !== 'Escape') return; const now = root.querySelector<HTMLElement>('.now[aria-expanded="true"]'); if (now) { e.stopPropagation(); this.open(); now.focus(); } });
    root.querySelector('.airs')!.addEventListener('click', (e) => {
      const b = (e.target as Element).closest('button'), air = b?.closest<HTMLElement>('.air');
      if (!b || !air) return;
      const now = air.querySelector<HTMLElement>('.now')!;
      if (b === now) return this.open(now.ariaExpanded === 'true' ? undefined : air);
      this.open(); now.focus(); this.changed({ name: air.dataset.name === 'paint' ? 'skin' : air.dataset.name!, value: b.value });
    });
    on('.turn', () => this.pick(turn(this.net, this.choice, (1 - (this.metro ? this.choice.tdir : this.choice.dir)) as 0 | 1)));
    on('.past', () => { this.choice.old = !this.old; this.save(); location.reload(); }); // another map: the page begins anew with it
    on('.big', () => this.widen(!this.where.classList.contains('wide')));
    on('.tongue', () => { speak(language() === 'nb' ? 'en' : 'nb'); this.worded(); });
    on('.fly', () => this.fly(!this.free));
    on('.from', () => { const input = this.find.querySelector('input')!; input.value = ''; this.search(); this.find.showModal(); input.focus(); });
    for (const [button, dialog] of [['.set', this.prefs], ['.keys', this.keys], ['.credit', this.about]] as const) on(button, () => { dialog.showModal(); dialog.scrollTop = 0; });
    for (const d of [this.prefs, this.keys, this.about, this.find]) {
      d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); // beside it
      d.querySelector('.shut')!.addEventListener('click', () => d.close());
    }
    matchMedia(NIGHT).addEventListener('change', repaint);
    document.addEventListener('keydown', (e) => { if (root.hidden) return; root.classList.remove('calm'); if (e.key === 'Escape' && !root.querySelector('dialog[open]') && this.where.classList.contains('wide')) { e.preventDefault(); this.widen(false); } });

    const input = this.find.querySelector('input')!;
    input.addEventListener('input', () => this.search());
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); this.find.close(); } else if (e.key === 'Enter') { e.preventDefault(); if (input.value.trim()) this.find.querySelector<HTMLElement>('.name')?.click(); } });
    this.find.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('[data-stop], [data-home]');
      if (!b) return;
      this.find.close();
      if (b.dataset.home) this.pickHome(b.dataset.home); else this.pickNamed(b.dataset.stop!, 'metro' in b.dataset, b.dataset.line);
    });
    this.map.onStop = (name, metro) => this.pickNamed(name, metro);
    this.map.onDepot = (id) => this.pickHome(id);

    // A stop on the line, or its name.
    const stop = (e: MouseEvent) => Math.round((e.clientX - strip.getBoundingClientRect().left - this.left) / this.gap);
    strip.addEventListener('click', (e) => {
      const name = (e.target as Element).closest<HTMLElement>('[data-i]');
      if (!this.dir || (!name && e.clientY - strip.getBoundingClientRect().top > 36)) return; // among the names, but on none
      this.startAt(name ? Number(name.dataset.i) : stop(e));
    });
    strip.addEventListener('input', (e) => {
      if (!this.dir) return;
      this.startAt(Number((e.target as HTMLInputElement).value));
      strip.querySelector('input')?.focus({ preventScroll: true });
    });

    const sized = new ResizeObserver(() => this.fit());
    sized.observe(root); sized.observe(this.slide);
    void document.fonts?.ready.then(() => { this.levelled = 0; this.fit(); if (!root.hidden && !this.line) this.map.show(this.mode(), false, this.view); });
  }

  /** The free camera. Its button (.fly) is hidden for now: take `hidden` off it in markup() to have it back. */
  private fly(free: boolean): void {
    this.free = free;
    this.root.querySelector('.fly')!.setAttribute('aria-pressed', String(free));
    this.root.querySelector<HTMLElement>('.fly-how')!.hidden = !free;
    this.onFree(free);
  }
  /** The map over the whole window, or back in its place. */
  private widen(wide: boolean): void {
    this.where.classList.toggle('wide', wide); this.under(); this.fresh.covered = wide;
    this.root.querySelector('.big')!.textContent = say(wide ? 'Smaller map' : 'Bigger map');
  }

  /** The large map ends where the start button begins. */
  private under(): void { this.where.style.setProperty('--under', `${Math.max(0, this.root.clientHeight - this.go.getBoundingClientRect().top)}px`); }

  // --- drawing ---

  private markup(): string {
    const { net } = this, radio = (name: string, value: string | number, inner: string, attrs = '') => `<label ${attrs}><input type="radio" name="${name}" value="${esc(String(value))}">${inner}</label>`;
    const line = (l: LineData, of: string) => { const c = color(l.id), d = l.dirs[0]; return radio('what', l.id, `<b>${esc(numberOf(l.id))}</b><span><strong><span>${esc(d.from)} –</span> ${esc(d.to)}</strong><small${CLOSED.includes(l.id) ? ' title="Does not run in real life, but can be driven here"' : ''}>${l.old ? l.old.year : VIA[l.id] ? `via ${esc(VIA[l.id])}` : ''}${CLOSED.includes(l.id) ? ' (closed)' : ''}</small></span>`, `data-of="${of}" style="--c:${c};--w:${wordsOn(c)}"`); };
    const fleet = VEHICLES.map(({ id, name, skins }) => `<div data-for="${id}">${radio('vehicle', id, `${skins.map((s, i) => sideOf(s.id, i ? ' fetchpriority="low"' : '')).join('')}<span>${esc(name)}</span>`, 'class="car"')}</div>`).join('');
    const group = (title: string, choices: string) => `<div class="setting" role="radiogroup" aria-label="${title}"><span aria-hidden="true">${title}</span><div class="seg">${choices}</div></div>`;
    const setting = (title: string, name: string, list: [string, string][]) => group(title, list.map(([v, text]) => radio(name, v, `<span>${text}</span>`)).join(''));
    const hours = TIMES.map(([v, text]) => radio('time', v, `<span>${text}</span>`)).join(''), skies = WEATHER.map(([v, text]) => radio('weather', v, sky(v, text), `title="${text}"`)).join('');
    return `<form><div class="page">
      <div class="side"><div class="game"><strong>Oslo<br>Sporveissimulator</strong></div>
        <section class="fleet" role="radiogroup" aria-label="Vehicle">${fleet}</section></div>
      <div class="main"><section class="top"><div class="stage">${Object.keys(SHAPE).map((id) => `<img class="front" data-of="${id}" alt="" draggable="false">`).join('')}</div><canvas class="still" hidden aria-hidden="true"></canvas>
        <div class="airs">${['paint', 'cars', 'time', 'weather'].map((name) => `<div class="air" data-name="${name}"><button type="button" class="now" aria-expanded="false"></button><div class="others" hidden></div></div>`).join('')}</div>
        <header><div class="tools">
          <button type="button" class="fly" aria-pressed="false" hidden>Free camera</button><button type="button" class="set">Settings</button><button type="button" class="keys">Controls</button><button type="button" class="credit">About</button><button type="button" class="tongue"></button></div></header>
        <div class="say"><h1 aria-live="polite"></h1><p><button type="button" class="from under" title="Find a stop"></button><select class="towards" name="site" aria-label="Which way"></select><button type="button" class="turn" title="Turn around" aria-label="Turn around"><svg viewBox="0 0 24 24" aria-hidden="true">${TURN}</svg></button></p></div>
        <p class="fly-how" role="status" hidden>Drag to look, scroll to move nearer. W A S D to fly, Space up, Shift down, W twice to go fast</p></section>
      <div class="plan"><div class="rail" role="radiogroup" aria-label="Lines or free roam">${RAILS.filter(([v]) => (v !== 'metro' || this.stations.length) && (v !== 'old' || net.lines.some((l) => l.old))).map(([v, text]) => radio('rail', v, `<span>${text}</span>`)).join('')}<button type="button" class="past" aria-pressed="${this.old}" title="Oslo’s closed tram tracks, laid beside today’s">Historical tracks</button></div>
      <section class="lines" role="radiogroup" aria-label="Line" style="--n:${Math.max(tramLines(net).filter((l) => !l.old).length, metroLines(net).length)}">${tramLines(net).map((l) => line(l, l.old ? 'old' : 'tram')).join('')}${metroLines(net).map((l) => line(l, 'metro')).join('')}</section>
      <section class="where"><div class="how"><button type="button" class="big">Bigger map</button></div>
        <div class="slide"><div class="strip"></div></div><div class="map" style="--line:var(--ink)"></div></section></div>
      <button class="go"></button></div></div>
    </form><p class="told" role="status"></p>
    <dialog class="sheet prefs" aria-label="Settings"><header><h2>Settings</h2><button type="button" class="shut">Done</button></header>
      ${group('Time', hours)}${group('Weather', skies)}${setting('Graphics', 'graphics', GRAPHICS)}${setting('Filter', 'pixels', PIXELATED)}${setting('Distance', 'reach', REACHES)}${setting('Dark mode', 'theme', THEMES)}
      <div class="setting"><span>View</span><div class="slider"><input type="range" name="fov" min="${VIEW.min}" max="${VIEW.max}" step="1" aria-label="Field of view"><output></output></div></div></dialog>
    <dialog class="sheet key-list" aria-label="Controls"><header><h2>Controls</h2><button type="button" class="shut">Close</button></header><dl></dl></dialog>
    <dialog class="sheet about" aria-label="About"><header><h2>About</h2><button type="button" class="shut">Close</button></header></dialog>
    <dialog class="find" aria-label="Find a stop"><input type="search" placeholder="Find a stop" aria-label="Find a stop" autocomplete="off" spellcheck="false"><div class="found"></div><button type="button" class="shut">Close</button></dialog>`;
  }

  /** Brings the whole page in line with the choice. */
  private refresh(moved: boolean): void {
    const c = this.choice, { net, root, line, dir, metro, view, rail, vehicle } = this, car = c.what === 'car', mode = this.mode(), { id } = vehicleOf(vehicle), all = <T extends HTMLElement>(of: string) => root.querySelectorAll<T>(of), ground = line ? color(line.id) : PLAIN;
    this.worn.set(id, vehicle);
    root.style.setProperty('--line', ground); root.style.setProperty('--on', wordsOn(ground)); root.style.setProperty('--way', line ? ground : '#fff'); // the arrow: the plain ground would not show on the black
    if (!root.hidden) document.body.style.background = this.ground; // under the canvas, for as long as there is nothing on it
    root.querySelector('h1')!.innerHTML = line && dir ? `<span>${esc(numberOf(line.id))}</span> ${esc(dir.to)}` : say(car ? 'On call' : 'Free roam');
    root.querySelector('.from')!.textContent = say('from {}', this.place());
    root.querySelector<HTMLElement>('.turn')!.hidden = !line || line.dirs.length < 2;
    // Which of the platforms to roam from
    const at = mode.kind === 'free' ? mode.site : undefined, platforms = at === undefined ? [] : (metro ? this.stations : this.stops).find((p) => p.name === siteOf(net, at)?.name)?.platforms ?? [], ways = root.querySelector<HTMLSelectElement>('.towards')!;
    const leads = ({ site, towards, lines }: Platform) => `<option value="${site.id}">${esc(towards.length ? say('towards {}', listed(towards)) : say('where {} ends', listed(lines)))}</option>`;
    ways.hidden = platforms.length < 2; ways.innerHTML = platforms.map(leads).join(''); ways.value = String(at ?? '');

    for (const [name, value] of Object.entries({ what: line?.id, rail, vehicle: id })) for (const input of all<HTMLInputElement>(`input[name="${name}"]`)) input.checked = input.value === String(value);
    for (const box of all('.fleet > div')) {
      const own = box.dataset.for!, worn = own === 'mx3000' || own === 'car' ? undefined : this.worn.get(own);
      box.querySelectorAll('img').forEach((p, i) => { p.hidden = worn ? p.dataset.side !== worn : i > 0; });
    }
    root.querySelector<HTMLElement>('.rail')!.hidden = car;
    root.querySelector<HTMLElement>('.lines')!.hidden = !line; if (line) this.list(rail);

    this.where.classList.toggle('mapped', !line); if (line) this.widen(false);
    root.querySelector<HTMLElement>('.how')!.hidden = !!line; this.slide.hidden = !line; root.querySelector<HTMLElement>('.map')!.hidden = !!line;
    if (!line) this.map.show(mode, moved && !reduced(), view);
    this.keys.querySelector('dl')!.innerHTML = keyRows(car, language());
    this.settings(); this.fit(); this.label(); this.exhibit();
    if (moved) this.onChoice(this.mode());
  }

  /** The lines of one network. */
  private list(view: Rail): void { for (const l of this.root.querySelectorAll<HTMLElement>('.lines [data-of]')) l.hidden = l.dataset.of !== view; }
  /** Puts what is written on the page once in the language chosen. */
  private readonly words: () => void;
  /** The whole page in the language chosen. The button has the name of the other one, in that language. */
  private worded(): void {
    const b = this.root.querySelector<HTMLElement>('.tongue')!, norwegian = language() === 'nb';
    this.root.lang = language(); b.textContent = norwegian ? 'English' : 'Norsk'; b.lang = norwegian ? 'en' : 'nb';
    this.words(); this.levelled = 0; // the words take another room
    this.widen(this.where.classList.contains('wide')); this.refresh(false);
  }
  private levelled = 0;
  /** Lines and stops, or the map: as high as the higher of the lists, so that nothing else on the page moves when another is chosen. */
  private level(): void {
    const { root, where, line } = this, plan = root.querySelector<HTMLElement>('.plan')!, rail = root.querySelector<HTMLElement>('.rail')!, lines = root.querySelector<HTMLElement>('.lines')!, now = innerWidth * 1e4 + innerHeight;
    if (now === this.levelled) return;
    this.levelled = now; plan.style.minHeight = lines.style.minHeight = '';
    if (innerWidth < 800) return; // one above the other there: far too much air under the shorter ones
    const car = rail.hidden, wide = where.classList.contains('wide');
    rail.hidden = lines.hidden = false; where.classList.remove('mapped', 'wide');
    const high = Math.max(...(['tram', 'metro', 'old'] as const).map((v) => { this.list(v); return lines.getBoundingClientRect().height; }));
    lines.style.minHeight = `${high}px`; plan.style.minHeight = `${plan.getBoundingClientRect().height}px`;
    rail.hidden = car; lines.hidden = !line; where.classList.toggle('mapped', !line); where.classList.toggle('wide', wide); if (line) this.list(this.rail);
  }

  /** The vehicle on the stage, and what it says and stands on. */
  private exhibit(): void {
    const { line, dir, vehicle } = this, { cars } = this.train(), now = `${vehicle}${cars}`;
    this.fresh.onGround(this.ground);
    this.fresh.onSign(line?.id ?? '', dir?.to ?? 'Ikke i trafikk');
    this.fresh.onRoam(!line);
    if (now === this.seen) return;
    this.front(); this.seen = now; this.since = performance.now(); this.stage.classList.remove('live');
    this.onVehicle(vehicle, cars);
  }

  /** The picture of the vehicle on the stage, in the light there is. One in another light is not shown first, unless it was on the page already. */
  private front(): void {
    const live = this.stage.classList.contains('live');
    for (const img of this.stage.querySelectorAll('img')) {
      const on = img.dataset.of === this.pose;
      if (on && (live || !img.classList.contains('on')) && img.getAttribute('src') !== this.frontOf(img)) img.removeAttribute('src');
      if (on) void this.fetchFront(img, 'high');
      img.classList.toggle('on', on);
    }
  }
  private frontOf(img: HTMLImageElement): string { return FRONTS[`./pictures/front/${this.choice.time}-${this.choice.weather}/${img.dataset.of}.png`]; }
  /** Onto the page only when all of it is there, and still wanted. */
  private async fetchFront(img: HTMLImageElement, fetchPriority: 'high' | 'low'): Promise<void> {
    const src = this.frontOf(img);
    if (img.getAttribute('src') === src) return;
    if (!this.coming.has(src)) this.coming.set(src, Object.assign(new Image(), { fetchPriority, src }).decode());
    try { await this.coming.get(src); } catch { this.coming.delete(src); return; } // the model comes all the same
    if (src === this.frontOf(img) && img.getAttribute('src') !== src) img.src = src;
  }
  /** The other vehicles in this light, once the page has all it needs. In another light they are fetched when they are chosen. */
  private async fetchRest(): Promise<void> {
    if (document.readyState !== 'complete') await new Promise((done) => addEventListener('load', done, { once: true }));
    await this.fetchFront(this.stage.querySelector<HTMLImageElement>('.on')!, 'high');
    for (const img of this.stage.querySelectorAll('img')) void this.fetchFront(img, 'low');
  }

  /** What the vehicle on the stage is seen in: its paint or how many cars it has, the time and the weather. Each opens a list of the others under it. */
  private airs(): void {
    const { root, choice: c, vehicle } = this, { id, skins } = vehicleOf(vehicle), mode = this.mode(), { cars, note } = this.train();
    root.dataset.time = c.time;
    const long = id === 'mx3000' && carsFor(this.net, mode.kind === 'car' ? { kind: 'free', depot: c.depot } : mode, 6).cars === 6, name = (s: { name: string }) => s.name.replace('Original ', '');
    const lists: Record<string, [string, string, string, string][]> = { // what it is, the one chosen, and of each: its value, its name and how it is shown
      paint: [[say('Paint'), vehicle, '', ''], ...(skins.length > 1 ? skins : []).map((s): [string, string, string, string] => [s.id, s.name, name(s), ''])],
      cars: [[say('Cars'), String(cars), '', ''], ...(id === 'mx3000' ? CARS : []).map(([n, text]): [string, string, string, string] => [String(n), reword(n === 6 && !long ? note ?? text : text), say(text), n === 6 && !long ? 'disabled' : ''])],
      time: [[say('Time'), c.time, '', ''], ...TIMES.map(([v, text]): [string, string, string, string] => [v, text, text, ''])],
      weather: [[say('Weather'), c.weather, '', ''], ...WEATHER.map(([v, text]): [string, string, string, string] => [v, say(text), sky(v, say(text)), ''])],
    };
    for (const air of root.querySelectorAll<HTMLElement>('.air')) {
      const [[title, chosen], ...all] = lists[air.dataset.name!], one = all.find(([v]) => v === chosen), now = air.querySelector<HTMLElement>('.now')!, of = JSON.stringify([title, chosen, all]);
      air.hidden = !one;
      if (!one || now.dataset.of === of) continue;
      now.dataset.of = of; now.innerHTML = `${one[2]}${MORE}`; now.title = title; now.setAttribute('aria-label', `${title}: ${one[1]}`);
      air.querySelector('.others')!.innerHTML = all.filter((o) => o !== one).map(([v, text, face, off]) => `<button type="button" value="${v}" title="${esc(text)}" ${off}>${face}</button>`).join('');
    }
  }
  /** Opens one of the two lists, or shuts both. */
  private open(which?: Element | null): void {
    for (const air of this.root.querySelectorAll('.air')) { air.querySelector('.now')!.setAttribute('aria-expanded', String(air === which)); air.querySelector<HTMLElement>('.others')!.hidden = air !== which; }
  }

  private settings(): void {
    const c = this.choice;
    document.documentElement.dataset.theme = c.theme; repaint(); // for departure.css
    if (!this.root.hidden) document.body.style.background = this.ground;
    this.fresh.onGround(this.ground); this.fresh.onMood(c.time, c.weather); this.airs();
    if (!this.stage.classList.contains('live')) this.front();
    for (const name of ['time', 'weather', 'graphics', 'pixels', 'reach', 'theme'] as const) for (const el of this.root.querySelectorAll<HTMLInputElement | HTMLSelectElement>(`[name="${name}"]`)) if (el instanceof HTMLInputElement) el.checked = el.value === c[name]; else el.value = c[name];
    const fov = this.prefs.querySelector<HTMLInputElement>('[name="fov"]')!;
    if (fov.value !== String(c.fov)) fov.value = String(c.fov);
    fov.nextElementSibling!.textContent = `${c.fov}°`;
  }

  /** The name of where the drive starts. */
  private place(): string {
    const { net } = this, mode = this.mode();
    if (mode.kind === 'line') return net.stops[lineOf(net, mode.line)!.dirs[mode.dir].stops[mode.from ?? 0]].name;
    const at = mode.site !== undefined ? siteOf(net, mode.site) : mode.kind === 'car' ? this.bases.find((b) => b.id === mode.from) : net.depots.find((d) => d.id === mode.depot);
    return at?.name ?? say('the depot');
  }

  /** What depends on the size of the window. */
  private fit(): void {
    const { root } = this;
    if (root.hidden || !root.clientWidth) return;
    this.level(); this.under();
    root.classList.toggle('scrolls', root.scrollHeight > root.clientHeight + 4);
    if (root.classList.contains('scrolls')) this.stage.dataset.scrolls = ''; else delete this.stage.dataset.scrolls;
    this.stand();
    if (!this.slide.hidden) this.drawStrip();
  }

  /**
   * Room for the vehicle: under the headline and as wide as the page, or beside it, under the choices at the top, where that lets it be a
   * good deal larger. In a narrow window the style sheet says where.
   */
  private stand(): void {
    const { root, stage } = this, top = root.querySelector<HTMLElement>('.top')!, h1 = root.querySelector('h1')!, say = root.querySelector<HTMLElement>('.say')!, tools = root.querySelector<HTMLElement>('.tools')!;
    const { left, top: up, width, height } = top.getBoundingClientRect(), pad = parseFloat(getComputedStyle(say).paddingLeft), over = tools.getBoundingClientRect(), airs = root.querySelector<HTMLElement>('.airs')!, beside = over.bottom > say.getBoundingClientRect().top + pad / 2;
    h1.style.fontSize = '';
    const least = ((beside ? over.left - left - pad - 24 : width - 2 * pad)) / h1.offsetWidth; // a long name is written smaller, and stays clear of the choices
    if (least < 1) h1.style.fontSize = `${(parseFloat(getComputedStyle(h1).fontSize) * least).toFixed(1)}px`;
    if (root.clientWidth < 1100) { stage.style.inset = ''; return; }
    const text = say.getBoundingClientRect(), shape = SHAPE[this.pose], edge = pad / 2, high = (w: number, h: number) => Math.min(w / shape, h);
    const below = text.bottom - up + 6, right = text.right - left - pad + 24, under = airs.getBoundingClientRect().bottom - up + 8;
    stage.style.inset = high(width - right - edge, height - under) > 1.25 * high(width - 2 * edge, height - below) ? `${under}px ${edge}px 0 ${right}px` : `${below}px ${edge}px 0`;
  }

  private left = 0;
  private gap = GAP;
  private drawStrip(): void {
    const { net, dir, strip, slide, from: at } = this;
    if (!dir) return;
    const n = dir.stops.length, pad = parseFloat(getComputedStyle(this.root).getPropertyValue('--gutter')) || 16;
    this.left = pad + DOT / 2; this.gap = Math.max(GAP, (slide.clientWidth - this.left - TAIL) / (n - 1));
    const x = (i: number) => (this.left + i * this.gap).toFixed(1), names = dir.stops.map((i) => net.stops[i].name), kept = strip.contains(document.activeElement);
    strip.style.width = `${this.left + (n - 1) * this.gap + TAIL - 2}px`;
    strip.innerHTML = `<i class="gone" style="left:${x(0)}px;width:${(at * this.gap).toFixed(1)}px"></i><i class="on" style="left:${x(at)}px;width:${((n - 1 - at) * this.gap).toFixed(1)}px"></i>${
      names.map((name, i) => `<u${i < at ? ' class="off"' : i === at ? ' class="at"' : ''} style="left:${x(i)}px"></u><span data-i="${i}" class="${i < at ? 'off' : i === at ? 'at' : ''}" style="left:${x(i)}px">${esc(name)}</span>`).join('')
    }<input type="range" min="0" max="${n - 2}" value="${at}" aria-label="${say('Start at')}" aria-valuetext="${esc(names[at])}">`;
    if (kept) strip.querySelector('input')!.focus({ preventScroll: true });
    // A long name reaches further down, at the slant of the style sheet: 42 degrees, from 33 px below the top.
    const long = Math.max(...[...strip.querySelectorAll('span')].map((s) => s.offsetWidth)), high = `${Math.max(152, Math.ceil(33 + long * 0.67 + 18))}px`;
    if (long && this.where.style.getPropertyValue('--names') !== high) { this.where.style.setProperty('--names', high); this.under(); this.stand(); }
    const from = this.left + at * this.gap;
    if (strip.offsetWidth > slide.clientWidth && (from - TAIL < slide.scrollLeft || from + TAIL > slide.scrollLeft + slide.clientWidth)) slide.scrollLeft = from - TAIL; // with some of the stops before it
  }

  /** Every stop by name, with the lines one can start on there. */
  private search(): void {
    const { net, view } = this, want = plain(this.find.querySelector('input')!.value.trim()), car = this.choice.what === 'car', rows: { name: string; html: string }[] = [];
    const chips = (name: string, metro: boolean) => car ? '' : (metro ? metroLines(net) : tramLines(net)).filter((l) => l.dirs.some((d) => d.stops.slice(0, -1).some((s) => net.stops[s].name === name)))
      .map((l) => `<button type="button" class="chip" data-stop="${esc(name)}" data-line="${esc(l.id)}"${metro ? ' data-metro' : ''} aria-label="${esc(say('Line {} from {}', l.id, name))}" style="--c:${color(l.id)}">${esc(l.id)}</button>`).join('');
    for (const [list, metro] of [[this.stops, false], [this.stations, true]] as const) if (view === 'both' || (view === 'metro') === metro) {
      for (const { name } of list) rows.push({ name, html: `<button type="button" class="name" data-stop="${esc(name)}"${metro ? ' data-metro' : ''}>${esc(name)}${view === 'both' && metro ? ` <small>${say('metro')}</small>` : ''}</button>${chips(name, metro)}` });
    }
    if (view === 'both') for (const h of car ? this.bases.filter((b) => !this.stops.some((s) => s.name === b.name)) : net.depots) rows.push({ name: h.name, html: `<button type="button" class="name" data-home="${esc(h.id)}">${esc(h.name)}</button>` });
    if (view === 'both') for (const { name, station } of METRO_BASES) if (this.stations.some((s) => s.name === station)) rows.push({ name, html: `<button type="button" class="name" data-stop="${esc(station)}" data-metro>${esc(name)}</button>` });
    const first = (name: string) => Number(plain(name).startsWith(want));
    this.find.querySelector('.found')!.innerHTML = rows.filter((r) => plain(r.name).includes(want)).sort((a, b) => first(b.name) - first(a.name) || a.name.localeCompare(b.name, 'nb')).map((r) => `<div>${r.html}</div>`).join('') || `<p>${say('No stop by that name here.')}</p>`;
  }

  private label(): void {
    this.go.disabled = !!this.busyText;
    if (this.busyText) return this.go.replaceChildren(this.bar.el);
    this.go.innerHTML = GO();
    this.go.setAttribute('aria-label', this.line ? say('Go: {}, line {} from {}', nameOf(this.vehicle), numberOf(this.line.id), this.place()) : say('Go: {} from {}', nameOf(this.vehicle), this.place()));
  }
}
