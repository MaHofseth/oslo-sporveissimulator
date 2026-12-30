import { lean } from './phone';
import { startAgain, type Place } from './resume';

/** So many milliseconds the page waits for the graphics to come back before it says anything: mostly they do at once. */
const WAIT = 2000;

/**
 * The browser can take the graphics from a page: when the driver stops, or when too many pages draw at once. Nothing can be drawn then, so the
 * page says so, with a button to reload. If they come back by themselves, as they do in the second case, the message goes and the game goes on.
 */
export function whenLost(canvas: HTMLCanvasElement, gone: (yes: boolean) => void, driving = (): Place | undefined => undefined): void {
  let box: HTMLElement | undefined, timer: ReturnType<typeof setTimeout> | undefined;
  const say = (): void => {
    if (startAgain(driving())) return; // a phone does so by itself
    document.exitPointerLock?.(); // or nobody could get at the button
    box = document.createElement('div'); box.id = 'lost'; box.setAttribute('role', 'alert');
    const text = document.createElement('p'), button = document.createElement('button');
    text.textContent = 'The graphics have stopped. Reload the page to play on.';
    button.type = 'button'; button.textContent = 'Reload'; button.addEventListener('click', () => location.reload());
    box.addEventListener('keydown', (e) => e.stopPropagation()); // Enter is for the button, and not for the tram
    box.append(text, button); document.body.append(box); button.focus();
  };
  let away = false; const wait = (): void => { clearTimeout(timer); if (away && !box) timer = setTimeout(say, WAIT); };
  canvas.addEventListener('webglcontextlost', () => { away = true; gone(true); wait(); });
  // A phone takes them from a page out of sight. Then they come back with the page, and the time counts from there.
  if (lean) document.addEventListener('visibilitychange', () => { if (away && !document.hidden) wait(); });
  canvas.addEventListener('webglcontextrestored', () => { away = false; clearTimeout(timer); box?.remove(); box = undefined; gone(false); });
}
