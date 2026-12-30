import { lean } from './phone';

/** How long it waits before each new try, in ms. */
const WAITS = [400, 1500, 4000];
/** Does something over the network, and once more if that fails, a few times: a phone loses its connection for a moment now and then. On a computer it is done once, as ever. */
export async function again<T>(does: () => Promise<T>, tries = lean?.tries ?? 0): Promise<T> {
  for (let i = 0; ; i++) {
    try { return await does(); } catch (e) { if (i >= tries) throw e; }
    await new Promise((done) => setTimeout(done, WAITS[Math.min(i, WAITS.length - 1)]));
  }
}
