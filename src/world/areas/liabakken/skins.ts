import * as THREE from 'three';
import { dice } from '../gronland/kit';

/** Pictures that repeat over the walls of the blocks. Without a page, in tests, there are none. */
function drawn(wide: number, high: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const el = document.createElement('canvas'); el.width = wide; el.height = high; draw(el.getContext('2d')!);
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/** The brick of 2019, 2.4 by 1.2 m: grey and brown stones by turns, some nearly white with lime, some dark. */
const TONES = [[178, 161, 145], [166, 146, 129], [192, 177, 162], [152, 136, 123], [205, 194, 180], [140, 122, 108], [184, 163, 142], [171, 159, 149]] as const;
export const brick = (): THREE.Texture | null => drawn(1024, 512, (c) => {
  c.fillStyle = '#b3aca3'; c.fillRect(0, 0, 1024, 512); const N = 10, ROWS = 20, W = 1024 / N, H = 512 / ROWS;
  for (let row = 0; row < ROWS; row++) for (let i = -1; i < N; i++) {
    const n = (i + N) % N, [r, g, b] = TONES[Math.floor(dice(row * 3.1 + 1, n * 7.3) * TONES.length)], k = 0.92 + dice(n * 1.7, row * 2.3) * 0.16, x = i * W + (row % 2) * (W / 2) + dice(row, n) * 3, y = row * H;
    c.fillStyle = `rgb(${r * k},${g * k},${b * k})`; c.fillRect(x + 2, y + 2, W - 4, H - 4); c.fillStyle = 'rgba(255,250,240,.13)'; c.fillRect(x + 2, y + 2, W - 4, 3); c.fillStyle = 'rgba(30,24,18,.16)'; c.fillRect(x + 2, y + H - 6, W - 4, 4);
  }
  for (let i = 0; i < 2600; i++) { c.fillStyle = dice(i, 0.4) > 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(40,34,28,.12)'; c.fillRect(dice(i, 1) * 1024, dice(i, 2) * 512, 5, 3); }
});
/** Boards that lie one over another, 1.2 m square with eight of them, nearly white: the colour is the corners'. */
export const board = (): THREE.Texture | null => drawn(256, 256, (c) => {
  for (let i = 0; i < 8; i++) { const v = 232 + dice(i, 5) * 18, y = i * 32; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(0, y, 256, 32); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, y, 256, 3); c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(0, y + 28, 256, 4); }
  for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(0,0,0,.05)'; c.fillRect(dice(i, 1) * 256, dice(i, 2) * 256, 40, 1); }
});
