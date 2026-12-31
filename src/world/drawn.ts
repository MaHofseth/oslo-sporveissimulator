/** Pictures the game draws for itself: brick, windows, signs. */
import * as THREE from 'three';
import { lean } from '../phone';

export type Pen = CanvasRenderingContext2D;
/** A slow one, packed without loss, and unpacked again when it is wanted: the browser does both beside the game. */
interface Pack { file?: Promise<Blob | null>; opening?: boolean; picture?: ImageBitmap | null }
interface Way { draw(): void; empty(): void; pack?: Pack; /** How many dots it has, also while its canvas is empty. */ dots: number }
/** Whether pictures ever rest: only then are the slow ones worth packing. Set by whoever has them rest (`Ahead.places`). */
export const rests = { on: false };
/** How to draw each again, and those the page has let go of. */
const ways = new WeakMap<THREE.Texture, Way>(), gone = new Set<THREE.Texture>();

/**
 * Lets go of a picture once the graphics card has its own copy, as the two together are twice the room. `paint` draws all of it, on a canvas that is empty again.
 * `slow` if one would feel that while driving: such a picture is packed, too, so that it can be brought back without.
 */
export function once<T extends THREE.Texture>(t: T, paint: (c: Pen) => void, slow = false): T {
  const el = t.image as HTMLCanvasElement, { width, height } = el, pack: Pack | undefined = slow && typeof el.toBlob === 'function' ? {} : undefined, way: Way = {
    draw() {
      el.width = width; el.height = height; const c = el.getContext('2d')!, picture = pack?.picture;
      if (picture) { c.drawImage(picture, 0, 0); picture.close(); pack!.picture = undefined; } else paint(c);
    },
    empty() { if (pack && rests.on && !pack.file && el.width) pack.file = new Promise((done) => { el.toBlob(done, 'image/webp', 1); }); el.width = el.height = 0; }, // of this kind, 1 is without loss
    pack, dots: width * height,
  };
  ways.set(t, way); t.onUpdate = () => { way.empty(); gone.add(t); };
  return t;
}
/** Call when the browser gives the graphics card back after taking it away: three.js sends everything again, and these have to be there. */
export function redrawn(): void { const all = [...gone]; gone.clear(); for (const t of all) { ways.get(t)!.draw(); t.needsUpdate = true; } }

/** Those that the graphics card has no copy of either, as whatever wears them is far away (src/ahead.ts). */
const resting = new WeakSet<THREE.Texture>();
/** Has the graphics card let go of its copy as well. The picture is drawn again as soon as anybody asks for it, as three.js does when it is to be seen. */
export function rest(t: THREE.Texture): void {
  t.dispose(); const way = ways.get(t); if (!way || resting.has(t)) return; // what the others are made from is still there
  const { source } = t, el = source.data as HTMLCanvasElement, be = (as: PropertyDescriptor): void => { Object.defineProperty(source, 'data', { configurable: true, enumerable: true, ...as }); };
  way.empty(); gone.delete(t); resting.add(t);
  be({ get: () => { resting.delete(t); be({ value: el, writable: true }); way.draw(); return el; }, set: (value: unknown) => { resting.delete(t); be({ value, writable: true }); } });
}
/** Whether it can be drawn again at once. If not, it is unpacked from now on. */
export function wake(t: THREE.Texture): boolean {
  const pack = resting.has(t) ? ways.get(t)!.pack : undefined; if (!pack?.file || pack.picture) return true;
  if (!pack.opening) {
    pack.opening = true;
    void pack.file.then((file) => file && createImageBitmap(file, { premultiplyAlpha: 'none' })).catch(() => null).then((picture) => { pack.picture = picture; if (!picture) pack.file = undefined; pack.opening = false; });
  }
  return false;
}
/** How many dots a picture has. Asking one that rests for its canvas would draw it. */
export function dotsOf(t: THREE.Texture): number { const way = ways.get(t); if (way) return way.dots; const { width = 0, height = 0, depth = 1 } = (t.image ?? {}) as { width?: number; height?: number; depth?: number }; return width * height * depth; }
/** Whether it takes so long to draw that one would feel it while driving. */
export const slowly = (t: THREE.Texture): boolean => !!ways.get(t)?.pack;
/** Draws it now, if it was let go of altogether. Says whether it had to. */
export function awake(t: THREE.Texture): boolean { return resting.has(t) && !!t.image; }

/** Milliseconds of drawing from which a picture counts as slow. */
const SLOW = 5;
/** From so many dots a picture is kept smaller on a phone. */
const LARGE = 512 * 256;
/** Paints a picture in full on a sheet of its own, and then onto a smaller canvas: whoever paints it need not know. */
const smaller = (w: number, h: number, draw: (c: Pen) => void) => (c: Pen): void => {
  const sheet = document.createElement('canvas'); sheet.width = w; sheet.height = h; draw(sheet.getContext('2d')!);
  c.imageSmoothingQuality = 'high'; c.drawImage(sheet, 0, 0, c.canvas.width, c.canvas.height); sheet.width = sheet.height = 0; // at once, not when the browser gets round to it
};
/** A picture so many points wide and high. */
export function drawn(w: number, h: number, paint: (c: Pen) => void, repeat = false): THREE.CanvasTexture {
  const k = lean && w * h >= LARGE ? lean.paint : 1, draw = k === 1 ? paint : smaller(w, h, paint);
  const el = document.createElement('canvas'), from = performance.now(); el.width = w * k; el.height = h * k; draw(el.getContext('2d')!); const slow = performance.now() - from > SLOW;
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return once(t, draw, slow);
}
/** The same picture for everybody who asks, drawn for the first of them. Nobody may change it. */
export function shared<T>(draw: () => T): () => T { let there: T | undefined; return () => (there ??= draw()); }
