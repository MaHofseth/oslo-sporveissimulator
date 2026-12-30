/**
 * Notes what goes wrong while the game runs, so that a crash can be read about afterwards: errors, lost graphics, long stops, and pages that ended
 * without being closed. It stays in this browser's own storage and is sent nowhere. To read it: localStorage['oslo-tram-sim.report'].
 */
import { step } from './diary';

const STORE = 'oslo-tram-sim.report', OPEN = 'oslo-tram-sim.open';
/** So many different things are kept, the newest last. */
const KEPT = 20;
/** A page on top that has not run for so long, in seconds, stood still. */
const STILL = 5;

export interface Note { what: string; at: string; last: string; times: number; where?: string; after: number; memory?: number; /** What was being driven, the first time. */ doing?: string }

/** The same thing again only counts up: an error in the picture loop comes with every picture. */
export function noted(notes: Note[], what: string, now: string, more: Pick<Note, 'where' | 'after' | 'memory' | 'doing'>): Note[] {
  const again = notes.find((n) => n.what === what && n.where === more.where);
  if (again) return [...notes.filter((n) => n !== again), { ...again, last: now, times: again.times + 1 }];
  return [...notes, { what, at: now, last: now, times: 1, ...more }].slice(-KEPT);
}

function read(): Note[] {
  try { const kept: unknown = JSON.parse(localStorage.getItem(STORE) ?? '[]'); return Array.isArray(kept) ? kept as Note[] : []; } catch { return []; }
}

const used = () => { const m = (performance as { memory?: { usedJSHeapSize: number } }).memory; return m && Math.round(m.usedJSHeapSize / 1e6); };

let waiting = new Map<string, number>(), doing: (() => string) | undefined;
/** Who can say what the player is doing, for the notes. */
export function askWhat(tells: () => string): void { doing = tells; }
const now = (): string | undefined => { try { return doing?.(); } catch { return undefined; } };
/** Writes a thing down, with the time since the page was opened in seconds and the memory in use in MB. The same one at most once a second. */
export function note(what: string, where?: string): void {
  const at = performance.now(), key = `${what}\n${where}`;
  if (at - (waiting.get(key) ?? -Infinity) < 1000) return;
  if (waiting.size > 100) waiting = new Map();
  waiting.set(key, at);
  step(`! ${what}`);
  try { localStorage.setItem(STORE, JSON.stringify(noted(read(), what, new Date().toISOString(), { where, after: Math.round(at / 1000), memory: used(), doing: now() }))); }
  catch { /* no storage: nothing is kept */ }
}

const told = (e: unknown): [string, string?] => (e instanceof Error ? [`${e.name}: ${e.message}`, e.stack?.split('\n').slice(0, 8).join('\n')] : [String(e)]);

let shown = '', since = -Infinity;
/** An error that has been caught, so that the browser does not tell of it by itself. The console gets the same one once a second, too. */
export function fault(e: unknown): void {
  const [what, where] = told(e), at = performance.now(); note(what, where);
  if (what === shown && at - since < 1000) return;
  shown = what; since = at; console.error(e);
}

/** Starts taking notes. Called once, before anything else can go wrong. */
export function watch(): void {
  addEventListener('error', (e) => { if (e.error || e.message) note(...told(e.error ?? e.message)); });
  addEventListener('unhandledrejection', (e) => note(...told(e.reason)));
  // These do not bubble, but are seen on their way down to the canvas.
  document.addEventListener('webglcontextlost', () => note('The graphics were lost'), true);
  document.addEventListener('webglcontextrestored', () => note('The graphics came back'), true);
  try {
    // Of this tab alone, and still there after a reload. A page that is closed or reloaded in the usual way takes it away.
    const before = sessionStorage.getItem(OPEN);
    if (before) note('The page ended without being closed', `last seen ${before}`);
  } catch { /* no storage */ }
  let written = -Infinity, last = performance.now(), hidden = document.hidden;
  const beat = () => {
    const now = performance.now(), stood = (now - last) / 1000;
    if (!hidden && !document.hidden && stood > STILL) note('The page stood still', `${Math.round(stood)} s`);
    last = now; hidden = document.hidden;
    if (now - written < 5000) return;
    written = now;
    try { sessionStorage.setItem(OPEN, `${new Date().toISOString()}, ${used() ?? '?'} MB`); } catch { /* no storage */ }
  };
  beat();
  setInterval(beat, 1000);
  document.addEventListener('visibilitychange', () => { last = performance.now(); hidden = true; });
  addEventListener('pagehide', () => { written = Infinity; try { sessionStorage.removeItem(OPEN); } catch { /* no storage */ } });
  addEventListener('pageshow', () => { written = -Infinity; last = performance.now(); });
}
