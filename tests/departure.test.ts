/** The start menu (src/departure.ts): what it works out by itself. The rules of what can be picked are tested in tests/menu.test.ts. */
import { existsSync, readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { bases } from '../src/car/bases';
import { CAR_CONTROLS, CONTROLS, keyRows } from '../src/controls';
import { atCall, Departure, inkOn, contrast, nearBy, PLAIN, plain, SHAPE, skyOf, VIA, wordsOn } from '../src/departure';
import { recall, remember, THEMES, TIMES, WEATHER } from '../src/choice';
import type { NetworkData } from '../src/map';
import { color } from '../src/menumap';
import { board, lineOf, metroLines, modeOf, onMetro, restore, startIndex, take, tramLines } from '../src/pick';
import { withMetro } from '../src/sim/metrolines';
import { VEHICLES } from '../src/livery';
import { carsFor } from '../src/sim/cars';
import { LIFT, lifted, lowered, SIDE, orbit, seenBox, TILT } from '../src/showroom';
import { KINDS } from '../src/vehicle/kinds';
import { haze, palette } from '../src/outing';
import { lightOf } from '../src/studio';
import { known, reword, say, speak } from '../src/words';

const net = withMetro(JSON.parse(readFileSync('public/map/network.json', 'utf8')) as NetworkData), from = bases(net), lines = [...tramLines(net), ...metroLines(net)];
const names = (id: string, dir: number) => lineOf(net, id)!.dirs[dir].stops.map((s) => net.stops[s].name);

it('the words can be read: those on a chosen tile, and the white ones on the ground that no line gives its colour', () => {
  for (const ground of [...lines.map((l) => color(l.id)), PLAIN]) expect(contrast(ground, wordsOn(ground)), ground).toBeGreaterThanOrEqual(4.5);
  for (const [time] of TIMES) for (const [weather] of WEATHER) expect(contrast(skyOf(time, weather), '#ffffff'), `${time} ${weather}`).toBeGreaterThanOrEqual(4.5);
});
it('the words on the stage are white on every line, at every hour', () => { // as on the number of the line
  expect(readFileSync('src/departure.css', 'utf8')).toMatch(/\n  \.top \{[^}]* color: #fff;/); expect(readFileSync('src/departure.ts', 'utf8')).not.toMatch(/\.top'\)!\.style/);
});
it.each([['by day', 0], ['in dark mode', 1]] as const)('the words on the page can be read, %s', (_, which) => {
  const css = readFileSync('src/departure.css', 'utf8'), of = Object.fromEntries([...css.matchAll(/(--[\w-]+): light-dark\((#[0-9a-f]{6}), (#[0-9a-f]{6})\)/g)].map((m) => [m[1].slice(2), m[2 + which]]));
  for (const ground of ['paper', 'sheet', 'hover']) for (const words of ['ink', 'dim', 'soft', 'faint']) expect(contrast(of[words], of[ground]), `${words} on ${ground}`).toBeGreaterThanOrEqual(words === 'faint' && ground === 'hover' ? 4 : 4.5); // the faint ones are never on it
  expect(contrast('#ffffff', of.bar)).toBeGreaterThanOrEqual(4.5);
});
it('dark mode is as the computer has it until something else is chosen, and the page knows before it is drawn', () => {
  const page = readFileSync('index.html', 'utf8'), at = page.indexOf("dataset.theme = JSON.parse(localStorage.getItem('oslo-tram-sim.choice')).theme");
  expect(at).toBeGreaterThan(0); expect(at).toBeLessThan(page.indexOf('rel="stylesheet"'));
  const saved = (theme?: unknown) => { vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ theme }) }); try { return recall(net, from).theme; } finally { vi.unstubAllGlobals(); } };
  expect([undefined, 'blue', 'auto', 'dark', 'light'].map(saved)).toEqual(['auto', 'auto', 'auto', 'dark', 'light']);
  for (const words of ['Dark mode', ...THEMES.map(([, text]) => text)]) expect(known(words), words).toBe(true);
});
it('every vehicle has its picture on the stage in every light and weather, in the shape that the page is laid out by', () => {
  const poses = VEHICLES.flatMap((v) => v.skins.map((s) => s.id as string));
  expect(Object.keys(SHAPE).sort()).toEqual([...poses, 'mx3000-6'].sort());
  for (const [time] of TIMES) for (const [weather] of WEATHER) for (const [id, shape] of Object.entries(SHAPE)) {
    const file = `src/pictures/front/${time}-${weather}/${id}.png`;
    expect(existsSync(file), file).toBe(true);
    const png = readFileSync(file), wide = png.readUInt32BE(16), high = png.readUInt32BE(20);
    expect(wide, file).toBe(time === 'day' && weather === 'clear' ? 1600 : 1200);
    expect(Math.abs(high - wide / shape), `${file}: ${wide} by ${high}`).toBeLessThan(1); // whole pixels
  }
});
it('every paint has its picture', () => {
  for (const { skins } of VEHICLES) for (const { id } of skins) for (const file of [`src/pictures/${id}.png`, `src/pictures/dark/${id}.png`]) expect(existsSync(file), file).toBe(true);
});
it('the pictures for dark mode show the same vehicles as large, and the page fetches one set only', () => {
  const size = (file: string) => { const png = readFileSync(file); return [png.readUInt32BE(16), png.readUInt32BE(20)]; };
  for (const { skins } of VEHICLES) for (const { id } of skins) expect(size(`src/pictures/dark/${id}.png`), id).toEqual(size(`src/pictures/${id}.png`));
  const page = readFileSync('index.html', 'utf8'), sets = [...page.matchAll(/<template>([^]*?)<\/template>/g)].map(([, links]) => [...links.matchAll(/href="\/src\/pictures\/([\w/]+)\.png"/g)].map((m) => m[1]));
  const worn = VEHICLES.map(({ skins }) => skins[0].id as string);
  expect(sets).toEqual([worn, worn.map((id) => `dark/${id}`)]);
  expect(page.replace(/<template>[^]*?<\/template>/g, '')).not.toContain('src/pictures/');
});
it('the pictures of the vehicles are all as long: the front of a tram or a train, or the whole van', () => {
  const van = (5.14 + 2 * SIDE.air) * SIDE.van;
  expect(readFileSync('src/departure.css', 'utf8')).toContain(`aspect-ratio: ${van.toFixed(2)} / ${SIDE.high}`);
  for (const { id } of VEHICLES) if (id !== 'car') expect(KINDS[id].plan.length + SIDE.air, id).toBeGreaterThan(van);
});

it('a vehicle turned all the way round stays on its stage and as large as it was, and never jumps', () => {
  const sizes: [string, number, number, number][] = [['sl18', 34.17, 2.65, 4], ['sl95', 33.12, 2.65, 5.2], ['sl79', 22.18, 2.65, 5.2], ['mx3000', 54.34, 2.65, 4], ['mx3000', 109, 2.65, 4], ['car', 5.14, 2.1, 2.12]];
  for (const [w, h] of [[650, 440], [1100, 240], [1240, 330], [1700, 560]]) for (const [id, long, wide, high] of sizes) {
    const first = id === 'car' ? 0.8 : 0.88, size = { long, wide, high }, seen = (yaw: number) => {
      const { focus, off, x, y } = orbit(id, size, yaw, first, w, h), [left, right, top, low] = seenBox(size, yaw, 0.05)(off).map((v) => v * focus);
      return { left: left - x, right: right - x, top: top - y, low: low - y, off };
    };
    let last = seen(first);
    const own = { ...last }, what = `${id}, ${long} m on ${w} by ${h}`;
    for (let i = 1; i <= 360; i++) {
      const now = seen(first + (i * Math.PI) / 180);
      // The van is short and seen from close by, so its side is a little wider than its first view: a sixteenth of the narrowest stage.
      expect(Math.max(-now.left, now.right), what).toBeLessThanOrEqual((w / 2) * (id === 'car' ? 1.13 : 1)); expect(Math.max(-now.top, now.low), what).toBeLessThanOrEqual(h / 2 + 0.01);
      expect(now.low - now.top, what).toBeLessThan((own.low - own.top) * 1.25);
      expect(Math.abs(now.off / last.off - 1), what).toBeLessThan(0.02); for (const k of ['left', 'right', 'top', 'low'] as const) expect(Math.abs(now[k] - last[k]), what).toBeLessThan(w * 0.02);
      last = now;
    }
  }
});

describe('a vehicle seen from higher up', () => {
  const sizes: [string, number, number, number][] = [['sl18', 34.17, 2.65, 4], ['sl95', 33.12, 2.65, 5.2], ['sl79', 22.18, 2.65, 5.2], ['mx3000', 54.34, 2.65, 4], ['mx3000', 109, 2.65, 4], ['car', 5.14, 2.1, 2.12]], stages = [[650, 440], [1100, 240], [1240, 330], [1700, 560], [390, 210]], round = Array.from({ length: 121 }, (_, i) => (i * Math.PI) / 60);
  /** Its edges on the stage, from the middle of that. The van is the one that turns: the camera stands still. */
  const seen = (id: string, size: { long: number; wide: number; high: number }, turned: number, tilt: number, w: number, h: number) => {
    const first = id === 'car' ? 0.8 : 0.88, { focus, off, x, y } = orbit(id, size, id === 'car' ? first : first + turned, first, w, h, tilt), [left, right, top, low] = seenBox(size, first + turned, tilt)(off).map((v) => v * focus);
    return [left - x, right - x, top - y, low - y];
  };
  it('goes from the kerb to well over the roof, and never under the ground', () => {
    expect(TILT[0]).toBeGreaterThan(0); expect(TILT[1]).toBeGreaterThan(Math.PI / 3); expect(TILT[1]).toBeLessThan(1.25);
  });
  it('goes all the way up with a line, and only a little in free roam', () => {
    let line: number = TILT[0], free: number = TILT[0]; for (let i = 0; i < 300; i++) { line = lifted(line, 0.008, TILT[1]); free = lifted(free, 0.008, LIFT); }
    expect(line).toBe(TILT[1]); expect(free).toBe(LIFT); expect(LIFT).toBeGreaterThan(TILT[0] + 0.05); expect(LIFT).toBeLessThan(0.3); expect(lifted(free, -9, LIFT)).toBe(TILT[0]);
  });
  it('comes down with no jump when free roam is picked, and at once for who wants nothing to move', () => {
    let tilt: number = TILT[1], frames = 0; for (; tilt > LIFT && frames < 300; frames++) { const next = lowered(tilt, LIFT, 1 / 60); expect(next).toBeLessThan(tilt); expect(tilt - next).toBeLessThan(0.08); expect(lifted(next, 0.1, LIFT)).toBe(next); tilt = next; }
    expect(tilt).toBe(LIFT); expect(frames).toBeLessThan(120); expect(lowered(TILT[1], LIFT, Infinity)).toBe(LIFT); expect(lowered(0.1, LIFT, 1)).toBe(0.1); expect(lowered(0.1, LIFT, Infinity)).toBe(0.1);
  });
  it('is all on its stage at every height, however it is turned, and never jumps on the way up or round', () => {
    for (const [w, h] of stages) for (const [id, long, wide, high] of sizes) {
      const size = { long, wide, high }; let below: number[][] | undefined;
      for (let i = 0; i <= 42; i++) {
        const tilt = TILT[0] + ((TILT[1] - TILT[0]) * i) / 42, now = round.map((turned) => seen(id, size, turned, tilt, w, h)), what = `${id}, ${long} m on ${w} by ${h}, ${tilt.toFixed(2)} up`;
        const spare = id === 'car' && tilt < TILT[0] + 0.2 ? 1.15 : 1; // at the kerb the van's side is a little wider than its first view, as in the test above
        for (const [left, right, top, low] of now) { expect(Math.max(-left, right), what).toBeLessThanOrEqual((w / 2) * spare + 0.01); expect(Math.max(-top, low), what).toBeLessThanOrEqual((h / 2) * (id === 'car' ? spare : 1) + 0.01); }
        for (let k = 0; k < 4; k++) for (let j = 1; j < now.length; j++) expect(Math.abs(now[j][k] - now[j - 1][k]), `${what}, turned`).toBeLessThan(w * 0.06); // 3 degrees
        if (below) for (let k = 0; k < 4; k++) for (let j = 0; j < now.length; j++) expect(Math.abs(now[j][k] - below[j][k]), `${what}, lifted`).toBeLessThan(w * 0.06); // a drag of 3 pixels
        below = now;
      }
    }
  });
});

describe('the lines', () => {
  it('say where they go, and that is so', () => {
    expect(Object.keys(VIA).sort()).toEqual(lines.map((l) => l.id).sort());
    for (const { id } of lines) for (const dir of [0, 1]) {
      const on = names(id, dir), at = on.indexOf(VIA[id]);
      expect(at, `${VIA[id]} on line ${id}`).toBeGreaterThan(0);
      expect(at).toBeLessThan(on.length - 1);
    }
    const told = lines.map((l) => [l.dirs[0].from, l.dirs[0].to, VIA[l.id]].join());
    expect(new Set(told).size).toBe(lines.length);
  });
  it('can be read on their own colour', () => {
    const light = (hex: string) => [0.2126, 0.7152, 0.0722].reduce((n, k, i) => { const v = parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255; return n + k * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0);
    for (const { id } of lines) {
      const [a, b] = [light(color(id)), light(inkOn(color(id)))].sort((p, q) => q - p);
      expect((a + 0.05) / (b + 0.05), `line ${id}`).toBeGreaterThan(3.8); // large and bold letters need 3
    }
    expect(inkOn('#ffffff')).toBe('#16181a'); expect(inkOn('#000000')).toBe('#ffffff');
  });
});

describe('where along a line a drive can begin', () => {
  it('is everywhere but the end, and else the nearest stop to it', () => {
    for (const { dirs } of lines) for (const dir of dirs) for (let i = -2; i < dir.stops.length + 2; i++) expect(nearBy(dir, i)).toBe(i < 0 ? 0 : Math.min(i, dir.stops.length - 2));
  });
});

describe('a station a line calls at twice', () => {
  const start = take(net, board(net, restore(net, from, {}), false, 'free'), '5'), dir = lineOf(net, '5')!.dirs[start.tdir], twice = dir.stops.map((s, i) => [net.stops[s].name, i] as const).filter(([n]) => n === 'Majorstuen').map(([, i]) => i);
  const at = (i: number) => modeOf(net, from, { ...start, metro: true, station: net.stops[dir.stops[i]].id });
  it('can be started from either time', () => {
    expect(twice).toHaveLength(2);
    for (const i of twice) expect(atCall(net, at(i), startIndex(net, dir, net.stops[dir.stops[i]].id) === i ? undefined : i)).toMatchObject({ kind: 'line', line: '5', from: i });
  });
  it('and another stop forgets it', () => {
    const mode = at(3);
    expect(atCall(net, mode, twice[1])).toEqual(mode);
    expect(atCall(net, { kind: 'free', depot: 'grefsen' }, 4)).toEqual({ kind: 'free', depot: 'grefsen' });
  });
});

it('finds a name without the Norwegian letters', () => {
  expect(plain('Grønland')).toBe('gronland'); expect(plain('Østerås')).toBe('osteras'); expect(plain('Sæter')).toBe('saeter'); expect(plain('Gaustadalléen')).toBe('gaustadalleen');
  expect(net.stops.every((s) => /^[a-z0-9 .\-/()']+$/.test(plain(s.name)))).toBe(true);
  expect(net.stops.some((s) => onMetro(net, s) && plain(s.name) === 'toyen')).toBe(true);
});

describe('while a drive loads', () => {
  /** Only what is needed of the page: a whole menu cannot be made without one. */
  const closed: string[] = [], shown: [number, string][] = [], dialog = (name: string) => ({ close: () => { closed.push(name); } }), style = { setProperty: () => {}, removeProperty: () => {} };
  const parts = {
    root: { hidden: false, style, querySelector: () => ({ textContent: '' }) }, form: { inert: false }, still: { hidden: true }, choice: { time: 'day' }, leave: () => {}, widen: () => {}, label: () => {},
    find: dialog('stops'), keys: dialog('controls'), prefs: dialog('settings'), about: dialog('about'), bar: { show: (share: number, text: string) => { shown.push([share, text]); } }, busyText: '', loaded: 0, onPage: () => {},
  };
  const menu = Object.assign(Object.create(Departure.prototype), parts) as Departure;
  beforeAll(() => { vi.stubGlobal('matchMedia', () => ({ matches: false })); vi.stubGlobal('document', { body: { style: {} } }); });
  afterAll(() => vi.unstubAllGlobals());
  it('lets nobody change the settings until it is done', () => {
    menu.busy('Loading the streets…'); expect(parts.form.inert).toBe(true);
    menu.busy(); expect(parts.form.inert).toBe(false);
  });
  it('says how far it is, for the next step to go on from there', () => {
    menu.busy('Loading Oslo…', 0.4); expect(shown.at(-1)).toEqual([0.4, 'Loading Oslo…']); expect(menu.loaded).toBe(0.4);
    menu.busy(); expect(menu.loaded).toBe(0);
  });
  it('closes an open dialog before the menu goes, or the page behind could not be clicked', () => {
    menu.hide();
    expect(parts.root.hidden).toBe(true); expect(closed.sort()).toEqual(['about', 'controls', 'settings', 'stops']);
  });
  it('is locked as a whole: all that can be clicked or changed is in the form, but for the dialogs', () => {
    const markup = readFileSync('src/departure.ts', 'utf8'), start = markup.indexOf('return `<form>'), end = markup.indexOf('</form>', start), after = markup.slice(end, markup.indexOf('</dialog>`;', end));
    expect(start).toBeGreaterThan(-1); expect(end).toBeGreaterThan(start);
    for (const part of ['class="set"', 'class="keys"', 'class="credit"', 'class="fleet"', 'class="rail"', 'class="lines"', 'class="strip"', 'class="turn"', 'class="airs"', 'class="map"', 'class="go"']) expect(markup.slice(start, end), part).toContain(part);
    expect(after.split('<dialog')[0]).not.toMatch(/<button|<input|<select/);
  });
});

describe('what players have saved', () => {
  let store: Record<string, string> = {};
  const save = (what: unknown) => { store = { 'oslo-tram-sim.choice': typeof what === 'string' ? what : JSON.stringify(what) }; vi.stubGlobal('localStorage', { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } }); };
  afterEach(() => vi.unstubAllGlobals());
  /** As the menu of two pages wrote it, before there was `call`. */
  const old = { what: '13', dir: 1, depot: 'grefsen', base: 'jernbanetorget', site: net.stops.find((s) => s.name === 'Solli' && !onMetro(net, s))!.id, metro: false, tbane: '5', tdir: 1, both: false, last: '13', weather: 'rain', time: 'evening', graphics: 'light', fov: 80, reach: 'far', tram: 'christmas79', cars: 3, stop: 'Solli' };
  it('by the menu there was before is read', () => {
    save(old);
    const { stop, ...rest } = old, c = recall(net, from);
    expect(c).toMatchObject(rest); expect(c.call).toBeUndefined();
    const mode = modeOf(net, from, c); expect(mode.kind === 'line' && [mode.line, mode.dir, names('13', 1)[mode.from ?? 0]]).toEqual(['13', 1, stop]);
    save({ ...old, what: 'car', both: true }); expect(recall(net, from)).toMatchObject({ what: 'car', last: '13', both: true, tram: 'christmas79' });
    save({ ...old, both: undefined }); expect(recall(net, from)).toMatchObject({ what: 'free', tbane: 'free', last: 'free', weather: 'rain', tram: 'christmas79' }); // from before free roam came first
  });
  it('comes back the same, and damage is no harm', () => {
    save(old); const c = { ...recall(net, from), call: 4 }; remember(net, c); expect(recall(net, from)).toEqual(c);
    for (const bad of ['', '{', 'null', '7', '{"both":1,"fov":"x","cars":"3","time":5,"tram":"car"}']) { save(bad); expect(recall(net, from), bad).toMatchObject({ weather: 'clear', time: 'day', fov: 72, cars: 6, tram: 'standard' }); }
  });
});

it('lists the controls with every key in a box of its own, and driving first', () => {
  for (const car of [false, true]) for (const to of ['en', 'nb'] as const) {
    const rows = keyRows(car, to);
    expect(rows).not.toMatch(/[[\]]/);
    expect(rows.startsWith('<dt><kbd>W</kbd> <kbd>S</kbd></dt>')).toBe(true);
    for (const [, keys] of rows.matchAll(/<dt>(.*?)<\/dt>/g)) expect(keys).toMatch(/^<kbd>[^<]+<\/kbd>( <kbd>[^<]+<\/kbd>)*$/);
  }
  const keysIn = (text: string) => (text.replaceAll('[Mellomrom]', '[Space]').match(/\[[^\]]+\]/g) ?? []).sort();
  for (const [, english, norwegian] of [...CONTROLS, ...CAR_CONTROLS]) expect(keysIn(norwegian), english).toEqual(keysIn(english));
});

it('has Norwegian for the words of the menu, with the names kept', () => {
  const code = ['departure', 'menumap'].map((f) => readFileSync(`src/${f}.ts`, 'utf8')).join('\n'), asked = [...code.matchAll(/say\(([^()]*?)[,)]/g)].flatMap(([, of]) => [...of.replace(/=== '[^']+'/g, '').matchAll(/'([^']+)'/g)].map(([, text]) => text));
  expect(asked.length).toBeGreaterThan(20);
  expect(asked.filter((text) => !known(text))).toEqual([]);
  try {
    speak('nb');
    expect(say('Go: {}, line {} from {}', 'SL18', 12, 'Majorstuen')).toBe('Kjør: SL18, linje 12 fra Majorstuen');
    expect(reword('Line 5 runs three cars: its platforms are short')).toBe('Linje 5 kjører med tre vogner: plattformene er korte');
    expect(reword('Jernbanetorget')).toBe('Jernbanetorget');
    const { cars, note } = carsFor(net, { kind: 'line', line: '12', dir: 0 }, 6);
    expect(cars).toBe(3); expect(reword(note!)).toMatch(/^Tre vogner/);
  } finally { speak('en'); }
  expect(say('Go')).toBe('Go');
});

it('the haze that lies over the ground behind the words as the camera is lifted makes them readable on snow and on everything else, at every hour', () => {
  const over = (a: string, b: string, share: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * share + parseInt(b.slice(i, i + 2), 16) * (1 - share)).toString(16).padStart(2, '0')).join('')}`;
  for (const [time] of TIMES) for (const [weather] of WEATHER) {
    const ground = skyOf(time, weather), { snow } = lightOf(time, weather), { color: veil, dense } = haze(time, weather, ground, snow, true), what = `${time} ${weather}`;
    for (const [name, c] of Object.entries(palette(time, weather, ground, snow))) if (name !== 'cap' || weather === 'snow') expect(contrast(over(veil, c, dense), '#ffffff'), `${name}, ${what}`).toBeGreaterThanOrEqual(name === 'line' || name === 'rail' || name === 'post' ? 3 : 4.5);
    expect(contrast(veil, '#ffffff'), what).toBeGreaterThanOrEqual(4.5); // where it is thinner, at its upper edge, it lies on the sky
    if (weather === 'snow') expect(contrast(over(ground, snow, haze(time, weather, ground, snow, false).dense), '#ffffff'), `${what}, with a line`).toBeGreaterThanOrEqual(4.5);
  }
});

it('thins the haze only with shaded lettering on daylight snow', () => {
  for (const [time] of TIMES) for (const [weather] of WEATHER) for (const land of [true, false]) {
    const ground = skyOf(time, weather), { snow } = lightOf(time, weather);
    const veil = haze(time, weather, ground, snow, land, true), normal = haze(time, weather, ground, snow, land);
    if (time !== 'day' || weather !== 'snow') { expect(veil).toEqual(normal); continue; }
    expect(veil.dense).toBeLessThan(normal.dense);
    for (const c of [snow, ...Object.values(palette(time, weather, ground, snow))]) {
      const over = '#' + [1, 3, 5].map(i => Math.round(parseInt(veil.color.slice(i, i + 2), 16) * veil.dense + parseInt(c.slice(i, i + 2), 16) * (1 - veil.dense)).toString(16).padStart(2, '0')).join('');
      expect(contrast(over, '#ffffff')).toBeGreaterThanOrEqual(3);
    }
  }
});
