/**
 * Long work in pieces: the town is put together while the player picks a vehicle, and the page must answer meanwhile. Whoever has much
 * to do calls breathe() between the pieces, and it lets the browser draw and listen once enough time has gone.
 */
/** Milliseconds of work between two breaths: as long as the browser took for the last one, within these, so that half the time goes to the work also where a picture takes long. */
const LEAST = 10, MOST = 100;
let work = LEAST;
const { port1, port2 } = new MessageChannel(), waiting: (() => void)[] = [];
port1.onmessage = () => waiting.shift()?.();
let since = performance.now();

/** A message to oneself comes at once, but after what the browser has to do; a timer would wait a second in a tab that is not on top. */
export async function breathe(): Promise<void> {
  const from = performance.now();
  if (from - since < work) return;
  await new Promise<void>((done) => { waiting.push(done); port2.postMessage(0); });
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
