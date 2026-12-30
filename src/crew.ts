/** The worker that makes the town (src/world/world.ts). It takes a moment to read its code, so it is called in while the page still fetches the game. */
import workerUrl from 'virtual:town-worker';
import { crewName } from './phone';

let waiting: { worker: Worker; failed?: ErrorEvent } | undefined;

function call(): NonNullable<typeof waiting> {
  const one: NonNullable<typeof waiting> = { worker: new Worker(workerUrl, { type: 'module', name: crewName }) };
  one.worker.onerror = (e) => { one.failed = e; };
  return one;
}
export function callIn(): void { waiting ??= call(); }
/** The one that has been called in, or a new one. If it has failed already, whoever takes it hears of that as soon as they listen. */
export function hire(): Worker {
  const { worker, failed } = waiting ?? call(); waiting = undefined;
  worker.onerror = null;
  if (failed) queueMicrotask(() => worker.onerror?.(failed));
  return worker;
}
