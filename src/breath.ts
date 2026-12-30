/**
 * Long work in pieces: the town is put together while the player picks a vehicle, and the page must answer meanwhile. Whoever has much
 * to do calls breathe() between the pieces, and it lets the browser draw and listen once enough time has gone.
 */
/**
 * Milliseconds of work between two breaths: as long as the browser took for the last one, within these, so that half the time goes to the
 * work also where a picture takes long. While somebody moves the mouse or types, never longer than the least: every picture comes in time.
 * The last piece may go over, so the most is well under the 50 ms in which a click should be answered. Once the player waits for the town,
 * nothing on the page but a bar has to move, and `HURRIED` goes. Before the first vehicle is on the stage nothing moves either: `OPENING`.
 */
const LEAST = 8, MOST = 24, HURRIED = 50, OPENING = 40;
/** So long after the last movement or key nobody is thought to be waiting for the page. */
const HANDS_OFF = 600;
let touched = -Infinity;
if (typeof document !== 'undefined') for (const e of ['pointermove', 'pointerdown', 'keydown', 'wheel']) addEventListener(e, () => { touched = performance.now(); }, { passive: true, capture: true });
/** Whether nobody has touched the page for a moment, so that a longer piece of work is not noticed. */
export const quiet = (): boolean => performance.now() - touched > HANDS_OFF;
let work = LEAST, hurried = false, opening = true;
/** To be told when the first vehicle is on the stage. */
export const opened = (): void => { opening = false; };
/** Whether the player has pressed the start button and only waits: then everything goes to what the drive needs. */
export const hurry = (on: boolean): void => { hurried = on; };
export const hurrying = (): boolean => hurried;
const waiting: (() => void)[] = [];
/** Opened with the first breath: Node would never end while it is open, and the game's build loads this file, too (src/roompack.ts). */
let port: MessagePort | undefined;
function open(): MessagePort { const { port1, port2 } = new MessageChannel(); port1.onmessage = () => waiting.shift()?.(); return port2; }
let since = performance.now();

/** A message to oneself comes at once, but after what the browser has to do; a timer would wait a second in a tab that is not on top. */
export async function breathe(): Promise<void> {
  const from = performance.now();
  if (from - since < (hurried ? HURRIED : opening ? OPENING : quiet() ? work : LEAST)) return;
  await new Promise<void>((done) => { waiting.push(done); (port ??= open()).postMessage(0); });
  since = performance.now();
  work = Math.max(LEAST, Math.min(MOST, since - from));
}
/** Work that pauses with `yield` after each piece, and what comes of it. */
export type Pieces<T> = Generator<void, T>;
/** Works through the pieces, with a breath between them, and tells how many are done. */
export async function calmly<T>(pieces: Pieces<T>, told?: (pieces: number) => void): Promise<T> {
  for (let n = 1; ; n++) { const { done, value } = pieces.next(); if (done) return value; told?.(n); await breathe(); }
}
/** All of it at once, for whoever has the time: the worker, the tests and the pages in dev/. */
export function atOnce<T>(pieces: Pieces<T>): T {
  for (;;) { const { done, value } = pieces.next(); if (done) return value; }
}
/** For what can wait: goes on once `may` says so. */
export async function until(may: () => boolean): Promise<void> { while (!may()) await new Promise((done) => setTimeout(done, 60)); await breathe(); }
