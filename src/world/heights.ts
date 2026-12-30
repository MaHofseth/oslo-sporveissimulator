import type { ChunkData } from '../map';

/** The signs of tools/squares.mjs, which writes the heights of a square as text: 35 is #, and the backslash (92) is left out. */
const value = (s: string, k: number): number => { const c = s.charCodeAt(k); return c > 92 ? c - 36 : c - 35; };

/** The heights of a square of the map, whole centimetres row by row, out of that text. Each was written as what is left when those to the west, north and north-west are known. */
export function unpack(s: string, n: number): number[] {
  const w = n + 1, h = new Array<number>(w * w); let k = 0;
  for (let i = 0; i < h.length; i++) {
    let z = value(s, k++); if (z === 89) { z = value(s, k) * 8100 + value(s, k + 1) * 90 + value(s, k + 2); k += 3; } else if (z >= 80) z = 80 + (z - 80) * 90 + value(s, k++);
    const x = i % w, d = z & 1 ? -(z + 1) / 2 : z / 2; h[i] = d + (x && i >= w ? h[i - 1] + h[i - w] - h[i - w - 1] : x ? h[i - 1] : i >= w ? h[i - w] : 0);
  }
  return h;
}
/** A square as it was read from its file, with heights as numbers. Older files have them so already. */
export function opened(data: ChunkData): ChunkData {
  const h = data.terrain.h as number[] | string; if (typeof h === 'string') data.terrain.h = unpack(h, data.terrain.n); return data;
}
