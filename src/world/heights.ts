import type { ChunkData } from '../map';

/** The signs of tools/squares.mjs, which writes the heights and outlines of a square as text: 35 is #, and the backslash (92) is left out. */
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
/** Coordinates as text: whole decimetres, each point as the step from the one before. A list goes on from where the list before it ended, so all of a square are read in one go and in this order. */
export function unpackShapes(data: ChunkData): void {
  let x = 0, z = 0;
  const numbers = (s: number[] | string): number[] => {
    if (typeof s !== 'string') return s; // an older file, or finer than a decimetre
    const p: number[] = []; let k = 0;
    const step = (): number => { let v = value(s, k++); if (v === 89) { v = value(s, k) * 8100 + value(s, k + 1) * 90 + value(s, k + 2); k += 3; } else if (v >= 68) v = 68 + (v - 68) * 90 + value(s, k++); return v & 1 ? -(v + 1) / 2 : v / 2; };
    while (k < s.length) { x += step(); z += step(); p.push(x / 10, z / 10); }
    return p;
  };
  for (const list of [data.areas, data.streams, data.buildings, data.roads, data.hedges] as ({ p: number[]; o?: number[][] | 1 }[] | undefined)[]) for (const e of list ?? []) {
    e.p = numbers(e.p); if (Array.isArray(e.o)) for (let i = 0; i < e.o.length; i++) e.o[i] = numbers(e.o[i]);
  }
}
/** A square as it was read from its file, with heights and outlines as numbers. Older files have them so already. */
export function opened(data: ChunkData): ChunkData {
  const h = data.terrain.h as number[] | string; if (typeof h === 'string') { data.terrain.h = unpack(h, data.terrain.n); unpackShapes(data); } return data;
}
