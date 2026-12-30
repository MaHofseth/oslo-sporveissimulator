/**
 * What the game may take on a phone or a tablet. Their browsers end a page that takes too much memory, without an error and without a word, and what
 * the graphics take counts as well. So such a device gets a frame of its own, by what it is and not by a setting. A computer has none: there all is as it was.
 */
export interface Lean {
  /** 1, or 2 when the last start here ended without a goodbye: then it is lighter still. */
  level: 1 | 2;
  /** Dots a point at most. */
  dots: number;
  /** And while the menu is up: the canvas has no smoothing of its own there, as that takes four times the room, so the dots have to be as small as the screen's. */
  menu: number;
  /** Dots across the picture of the shadows. */
  shade: number;
  /** Dots across the ground of a square, and of the sharp tiles near by. */
  ground: number; tile: number;
  /** Dots across a picture at most, and how many times as fine those of the town are painted. */
  picture: number; paint: number;
  /** How many times as far as on a computer the town is drawn, at every draw distance; and metres beyond that until a square is let go of. */
  reach: number; keep: number;
  /** Squares asked for at a time, also while the player waits. */
  flight: number;
  /** How often something that did not come is asked for once more, before it counts as failed. */
  tries: number;
}
const LEVELS: Record<1 | 2, Omit<Lean, 'level'>> = {
  1: { dots: 1.5, menu: 3, shade: 1024, ground: 512, tile: 512, picture: 1024, paint: 0.5, reach: 0.6, keep: 150, flight: 1, tries: 3 },
  2: { dots: 1, menu: 2, shade: 512, ground: 256, tile: 512, picture: 512, paint: 0.5, reach: 0.45, keep: 100, flight: 1, tries: 3 },
};

/** Whether it is a phone or a tablet: anything with Apple's phone system, where all browsers are Safari inside, or a small screen that is touched. */
export function handheld(agent: string, fingers: number, across: number, coarse: boolean): boolean {
  return /iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && fingers > 1) /* a tablet that says it is a computer */ || (coarse && across <= 600);
}
const here = typeof document !== 'undefined' && typeof screen !== 'undefined' && handheld(navigator.userAgent, navigator.maxTouchPoints, Math.min(screen.width, screen.height), matchMedia('(pointer: coarse)').matches);

/** While the page is open and on top there is a mark. One that is still there when the page is opened means that it was ended from outside. */
const MARK = 'oslo-tram-sim.mark', LIGHTER = 'oslo-tram-sim.lighter';
/** So long it stays lighter after that, in ms. */
const LASTS = 2 * 86_400_000;
const kept = (key: string): string | null => { try { return localStorage.getItem(key); } catch { return null; } };
const keep = (key: string, value?: string): void => { try { if (value === undefined) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* no storage: it is always the first time */ } };

/** What the page was at when it was ended from outside the last time, if it was. */
export const ended: string | undefined = here ? kept(MARK) ?? undefined : undefined;
if (ended !== undefined) keep(LIGHTER, String(Date.now()));
/** What the worker is called on such a device, as it cannot see for itself what it runs on (src/crew.ts). */
const CALLED = 'lean';
const told = typeof document === 'undefined' && typeof self !== 'undefined' && String((self as { name?: string }).name).startsWith(CALLED) ? Number(self.name.slice(CALLED.length)) as 1 | 2 : undefined;
/** The frame for this device, for the page and the worker. None on a computer. */
export const lean: Lean | undefined = told ? { level: told, ...LEVELS[told] } : !here ? undefined : ((level: 1 | 2) => ({ level, ...LEVELS[level] }))(Date.now() - Number(kept(LIGHTER) ?? -Infinity) < LASTS ? 2 : 1);
/** What to call a worker that is to know of it. */
export const crewName = lean && `${CALLED}${lean.level}`;

let at = 'start';
/** What the page is at now, for whoever opens it next. */
export function doing(what: string): void { if (!here) return; at = what; if (!document.hidden) keep(MARK, at); }
if (here) {
  doing(at);
  // Out of sight a page may be ended at any time, and that says nothing about the game.
  document.addEventListener('visibilitychange', () => keep(MARK, document.hidden ? undefined : at));
  addEventListener('pagehide', () => keep(MARK));
  addEventListener('pageshow', () => doing(at));
}
