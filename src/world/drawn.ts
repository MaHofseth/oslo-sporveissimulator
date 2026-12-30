/** Pictures the game draws for itself: brick, windows, signs. */
import * as THREE from 'three';

export type Pen = CanvasRenderingContext2D;
/** Those let go of, and how each is drawn again. */
const gone = new Map<THREE.Texture, () => void>();

/** Lets go of a picture once the graphics card has its own copy, as the two together are twice the room. `paint` draws all of it, on a canvas that is empty again. */
export function once<T extends THREE.Texture>(t: T, paint: (c: Pen) => void): T {
  const el = t.image as HTMLCanvasElement, { width, height } = el;
  t.onUpdate = () => {
    el.width = el.height = 0;
    gone.set(t, () => { el.width = width; el.height = height; paint(el.getContext('2d')!); t.needsUpdate = true; });
  };
  return t;
}
/** Call when the browser gives the graphics card back after taking it away: three.js sends everything again, and these have to be there. */
export function redrawn(): void { const all = [...gone.values()]; gone.clear(); for (const paint of all) paint(); }

/** A picture so many points wide and high. */
export function drawn(w: number, h: number, draw: (c: Pen) => void, repeat = false): THREE.CanvasTexture {
  const el = document.createElement('canvas'); el.width = w; el.height = h; draw(el.getContext('2d')!);
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return once(t, draw);
}
/** The same picture for everybody who asks, drawn for the first of them. Nobody may change it. */
export function shared<T>(draw: () => T): () => T { let there: T | undefined; return () => (there ??= draw()); }
