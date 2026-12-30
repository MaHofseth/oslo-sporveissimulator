// How the heights of a square of the map are written in its file: as text, which takes a quarter of the room of the numbers. The game reads it with src/world/heights.ts.
// Each height is what is left when the three before it (west, north, and north-west of it) are known: on even land that is nearly nothing.
import { readFileSync } from 'node:fs';

/** 90 signs that JSON leaves as they are: from # on, without the backslash. */
const SIGNS = Array.from({ length: 92 }, (_, i) => String.fromCharCode(35 + i)).filter((c) => c !== '\\').slice(0, 90), VALUE = new Map(SIGNS.map((c, i) => [c, i]));
const guess = (h, i, w) => { const x = i % w; return x && i >= w ? h[i - 1] + h[i - w] - h[i - w - 1] : x ? h[i - 1] : i >= w ? h[i - w] : 0; };

/** Whole centimetres, row by row, as text. Steps of up to 40 cm take one sign, those of up to 4.4 m two, and all others four. */
export function pack(h, n) {
  const w = n + 1; let s = ''; if (h.length !== w * w) throw new Error(`${h.length} heights, not ${w * w}`);
  for (let i = 0; i < h.length; i++) {
    if (!Number.isInteger(h[i])) throw new Error(`height ${i} is ${h[i]}`);
    const d = h[i] - guess(h, i, w), z = d < 0 ? -2 * d - 1 : 2 * d; if (z >= 90 ** 3) throw new Error(`a step of ${d} cm`);
    s += z < 80 ? SIGNS[z] : z < 890 ? SIGNS[80 + Math.floor((z - 80) / 90)] + SIGNS[(z - 80) % 90] : SIGNS[89] + SIGNS[Math.floor(z / 8100)] + SIGNS[Math.floor(z / 90) % 90] + SIGNS[z % 90];
  }
  return s;
}
/** The same back again. */
export function unpack(s, n) {
  const w = n + 1, h = new Array(w * w); let k = 0;
  for (let i = 0; i < h.length; i++) {
    let z = VALUE.get(s[k++]); if (z === 89) { z = VALUE.get(s[k]) * 8100 + VALUE.get(s[k + 1]) * 90 + VALUE.get(s[k + 2]); k += 3; } else if (z >= 80) z = 80 + (z - 80) * 90 + VALUE.get(s[k++]);
    h[i] = (z & 1 ? -(z + 1) / 2 : z / 2) + guess(h, i, w);
  }
  return h;
}
/** A square as it goes into its file, and as the tools use it, whichever way its heights were written. */
export const packed = (c) => (typeof c.terrain.h === 'string' ? c : { ...c, terrain: { ...c.terrain, h: pack(c.terrain.h, c.terrain.n) } });
export const opened = (c) => { if (typeof c.terrain?.h === 'string') c.terrain.h = unpack(c.terrain.h, c.terrain.n); return c; };
export const readSquare = (file) => opened(JSON.parse(readFileSync(file, 'utf8')));
