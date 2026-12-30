/**
 * With ?log in the address the game keeps a short line for each step of loading, for every ten seconds after that, and for whatever goes wrong. The start
 * page then shows the lines of this run and the one before, so that somebody whose phone ends the page can send a picture of them. They stay in this
 * browser's own storage and are sent nowhere. Without ?log nothing is kept, and nothing is counted.
 */
import { ended, lean } from './phone';

const STORE = 'oslo-tram-sim.diary', EVERY = 10_000, MOST = 160;
export const keeping = typeof location !== 'undefined' && typeof document !== 'undefined' && /[?&#]log\b/.test(location.search + location.hash);

/** What the graphics card has been given, in bytes: pictures, shapes, and what is drawn to. */
const held = { pictures: 0, shapes: 0, targets: 0 };
let lines: string[] = [], before: string[] = [], most = 0, asks: (() => string) | undefined;
/** Who can say what the game holds besides, in a few words. */
export function askHeld(tells: () => string): void { asks = tells; }

const mb = (n: number): number => Math.round(n / 1e6);
function holding(): string {
  const v = document.querySelector<HTMLCanvasElement>('#view'), all = held.pictures + held.shapes + held.targets, own = (performance as { memory?: { usedJSHeapSize: number } }).memory;
  most = Math.max(most, all);
  let more = ''; try { more = asks?.() ?? ''; } catch { /* not there yet */ }
  return `gfx ${mb(all)} (pic ${mb(held.pictures)} shp ${mb(held.shapes)} tgt ${mb(held.targets)}) top ${mb(most)}${own ? ` js ${mb(own.usedJSHeapSize)}` : ''}${v ? ` ${v.width}x${v.height}` : ''}${more ? ` ${more}` : ''}`;
}
function write(line: string): void {
  lines.push(line); if (lines.length > MOST) lines.splice(MOST / 2, lines.length - MOST); // how it began and how it ended are what counts
  try { localStorage.setItem(STORE, lines.join('\n')); } catch { /* no storage: only on the page */ }
}
/** A step of loading, or something that has happened. */
export function step(what: string): void {
  if (what.startsWith('Go')) hide(); // the start page goes, too
  if (keeping) write(`${(performance.now() / 1000).toFixed(1)} ${what.slice(0, 160)} | ${holding()}`);
}

/** Counts from what is asked of WebGL, as no browser on a phone says how much memory it uses. */
function count(): void {
  const P = WebGL2RenderingContext.prototype as unknown as Record<string, (...a: number[]) => unknown>, sizes = new WeakMap<object, number>();
  const wrap = (name: string, first: (gl: WebGL2RenderingContext, a: number[]) => void): void => { const was = P[name]; P[name] = function (this: WebGL2RenderingContext, ...a: number[]) { first(this, a); return was.apply(this, a); }; };
  const put = (kind: keyof typeof held, o: object | undefined | null, bytes: number): void => { if (!o) return; held[kind] += bytes - (sizes.get(o) ?? 0); sizes.set(o, bytes); };
  const dot = (format: number): number => ({ 0x8229: 1, 0x822b: 2, 0x81a5: 2, 0x881a: 8, 0x8814: 16, 0x822d: 2, 0x822f: 4 } as Record<number, number>)[format] ?? 4;
  let unit = 0, target: object | undefined; const bound = new Map<string, object>(), buffers = new Map<number, object>(), face = (t: number): number => (t >= 0x8515 && t <= 0x851a ? 0x8513 : t), on = (t: number) => bound.get(`${unit} ${face(t)}`);
  const levels = (w: number, h: number, n: number): number => { let s = 0; for (let i = 0; i < n; i++) s += Math.max(1, w >> i) * Math.max(1, h >> i); return s; };
  wrap('activeTexture', (_, [u]) => { unit = u; });
  wrap('bindTexture', (_, [t, x]) => { bound.set(`${unit} ${t}`, x as unknown as object); });
  wrap('texStorage2D', (_, [t, n, f, w, h]) => put('pictures', on(t), levels(w, h, n) * dot(f) * (t === 0x8513 ? 6 : 1)));
  wrap('texStorage3D', (_, [t, n, f, w, h, d]) => put('pictures', on(t), levels(w, h, n) * d * dot(f)));
  wrap('texImage2D', (_, a) => { if (a.length > 6 && !a[1]) put('pictures', on(a[0]), a[3] * a[4] * dot(a[2])); });
  wrap('deleteTexture', (_, [x]) => put('pictures', x as unknown as object, 0));
  wrap('bindBuffer', (_, [t, b]) => { buffers.set(t, b as unknown as object); });
  wrap('bindVertexArray', () => { buffers.delete(0x8893); });
  wrap('bufferData', (_, [t, d]) => put('shapes', buffers.get(t), typeof d === 'number' ? d : (d as unknown as ArrayBufferView | null)?.byteLength ?? 0));
  wrap('deleteBuffer', (_, [b]) => put('shapes', b as unknown as object, 0));
  wrap('bindRenderbuffer', (_, [, r]) => { target = r as unknown as object; });
  wrap('renderbufferStorage', (_, [, , w, h]) => put('targets', target, w * h * 4));
  wrap('renderbufferStorageMultisample', (_, [, n, , w, h]) => put('targets', target, w * h * 4 * Math.max(1, n)));
  wrap('deleteRenderbuffer', (_, [r]) => put('targets', r as unknown as object, 0));
}

let hide = (): void => {};
/** Over the lower part of the start page, the newest line first, until it is touched or a drive begins. */
function show(): void {
  const box = document.createElement('pre'); box.id = 'diary';
  box.style.cssText = 'position:fixed;inset:auto 0 0;max-height:62vh;overflow:auto;margin:0;padding:6px 8px;z-index:99;background:#101315;color:#dfe5e8;font:9px/1.3 ui-monospace,Menlo,monospace;white-space:pre-wrap;overflow-wrap:anywhere;-webkit-text-size-adjust:100%';
  const paint = (): void => { box.textContent = `Touch to hide. ${lean ? `Phone, level ${lean.level}` : 'Computer'}, ${innerWidth}x${innerHeight} at ${devicePixelRatio}. ${ended === undefined ? 'The last page was closed as usual.' : `The last page was ended from outside at: ${ended}.`}\n--- the run before, last line first ---\n${[...before].reverse().join('\n') || 'none'}\n--- this run ---\n${[...lines].reverse().join('\n')}`; };
  paint(); const timer = setInterval(paint, 2000);
  hide = () => { clearInterval(timer); box.remove(); }; box.addEventListener('click', hide);
  document.body.append(box);
}

/** Begins, if it is asked for. Before anything is drawn, or it would not be counted. */
export function open(): void {
  if (!keeping) return;
  try { before = (localStorage.getItem(STORE) ?? '').split('\n').filter(Boolean); } catch { /* no storage */ }
  try { count(); } catch { /* no WebGL to count */ }
  write(new Date().toString().slice(0, 24)); step(`page opened, build ${/index-([\w-]+)\.js/.exec(document.documentElement.innerHTML)?.[1] ?? '?'}`);
  let pictures = 0, longest = 0, last = performance.now(), since = last;
  const picture = (now: number): void => { pictures++; longest = Math.max(longest, now - last); last = now; requestAnimationFrame(picture); }; requestAnimationFrame(picture);
  setInterval(() => { const now = performance.now(); if (!document.hidden) step(`${(pictures * 1000 / (now - since)).toFixed(0)} a second, longest ${longest.toFixed(0)} ms`); since = now; pictures = longest = 0; }, EVERY);
  document.addEventListener('visibilitychange', () => { step(document.hidden ? 'out of sight' : 'in sight again'); last = performance.now(); });
  addEventListener('pagehide', () => step('page closed'));
  document.addEventListener('webglcontextlost', () => step('GRAPHICS LOST'), true);
  document.addEventListener('webglcontextrestored', () => step('graphics are back'), true);
  show();
}
