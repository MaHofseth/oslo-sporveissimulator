/**
 * The one small picture all the air and water is made from: clouds in red, puddles in green, and how steep little waves
 * are, east and south, in blue and alpha. It repeats without a seam.
 */
import { atOnce, type Pieces } from '../breath';

export const SIZE = 256;
const SEED = 7;

export const weatherMap = (size = SIZE): Uint8Array => atOnce(weather(size));
/** The same in pieces, as the first vehicle waits behind the menu for it. */
export function* weather(size = SIZE): Pieces<Uint8Array> {
  const clouds = level(yield* layers(size, [[4, 1], [8, 0.6], [16, 0.34], [32, 0.2], [64, 0.1]], SEED)); yield;
  const puddles = level(yield* layers(size, [[5, 1], [11, 0.7], [23, 0.3]], SEED + 40)); yield;
  const waves = yield* layers(size, [[5, 1], [9, 0.8], [17, 0.5], [31, 0.28]], SEED + 80), out = new Uint8Array(size * size * 4), steep = size * 0.011;
  for (let y = 0, k = 0; y < size; y++) for (let x = 0; x < size; x++, k += 4) {
    const h = (i: number, j: number) => waves[((y + j + size) % size) * size + ((x + i + size) % size)];
    out[k] = clouds[y * size + x] * 255; out[k + 1] = puddles[y * size + x] * 255;
    out[k + 2] = 127.5 + 127.5 * clamp((h(1, 0) - h(-1, 0)) * steep); out[k + 3] = 127.5 + 127.5 * clamp((h(0, 1) - h(0, -1)) * steep);
  }
  return out;
}

const clamp = (v: number) => Math.max(-1, Math.min(1, v));
/** Waves of chance, each `n` to a side and `weight` strong. */
function* layers(size: number, parts: [number, number][], seed: number): Pieces<Float32Array> {
  const out = new Float32Array(size * size);
  for (const [part, [n, weight]] of parts.entries()) {
    const lean = Float32Array.from({ length: n * n }, (_, i) => hash(i + 1, seed + part) * Math.PI * 2), east = Float64Array.from(lean, Math.cos), south = Float64Array.from(lean, Math.sin);
    for (let y = 0; y < size; y++) {
      const v = (y / size) * n, j = Math.floor(v), b = v - j, t = ease(b), here = (j % n) * n, next = ((j + 1) % n) * n;
      for (let x = 0; x < size; x++) {
        const u = (x / size) * n, i = Math.floor(u), a = u - i, s = ease(a), k = i % n, l = (i + 1) % n;
        const top = (east[here + k] * a + south[here + k] * b) * (1 - s) + (east[here + l] * (a - 1) + south[here + l] * b) * s;
        const low = (east[next + k] * a + south[next + k] * (b - 1)) * (1 - s) + (east[next + l] * (a - 1) + south[next + l] * (b - 1)) * s;
        out[y * size + x] += (top * (1 - t) + low * t) * weight;
      }
      if (y % 128 === 127) yield;
    }
  }
  return out;
}
/** Spread evenly over 0 to 1, so that a threshold of 0.6 always leaves four tenths. */
function level(v: Float32Array): Float32Array {
  // Sorted by their bits, 11 at a time: ten times as fast as sort() with a rule of its own, and the page waits for this.
  const n = v.length, bits = new Uint32Array(Float32Array.from(v, (x) => x + 0).buffer), out = new Float32Array(n); // -0 becomes 0
  for (let i = 0; i < n; i++) bits[i] = bits[i] >>> 31 ? ~bits[i] : bits[i] | 0x80000000; // so that they go up as the numbers do, those below nothing too
  let order = Uint32Array.from({ length: n }, (_, i) => i), next = new Uint32Array(n);
  for (const by of [0, 11, 22]) {
    const from = new Uint32Array(2049);
    for (let i = 0; i < n; i++) from[((bits[i] >>> by) & 2047) + 1]++;
    for (let i = 1; i < 2049; i++) from[i] += from[i - 1];
    for (let i = 0; i < n; i++) { const k = order[i]; next[from[(bits[k] >>> by) & 2047]++] = k; }
    [order, next] = [next, order];
  }
  for (let i = 0; i < n; i++) out[order[i]] = i / (n - 1);
  return out;
}
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const hash = (a: number, b: number) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
