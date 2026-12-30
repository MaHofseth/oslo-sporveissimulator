// How the heights and the outlines of a square of the map are written in its file: as text, which takes a quarter to a third of the room of the numbers. The game reads it with src/world/heights.ts.
// Each height is what is left when the three before it (west, north, and north-west of it) are known: on even land that is nearly nothing.
import { readFileSync } from 'node:fs';

/** 90 signs that JSON leaves as they are: from # on, without the backslash. */
const SIGNS = Array.from({ length: 92 }, (_, i) => String.fromCharCode(35 + i)).filter((c) => c !== '\\').slice(0, 90), VALUE = new Map(SIGNS.map((c, i) => [c, i]));
/** A step as signs: one for the `one` smallest (they go 0, -1, 1, -2, ...), two for the next (89 - one) * 90, and four for all others. */
const sign = (d, one) => {
  const z = d < 0 ? -2 * d - 1 : 2 * d, two = z - one; if (z >= 90 ** 3) throw new Error(`a step of ${d}`);
  return two < 0 ? SIGNS[z] : two < (89 - one) * 90 ? SIGNS[one + Math.floor(two / 90)] + SIGNS[two % 90] : SIGNS[89] + SIGNS[Math.floor(z / 8100)] + SIGNS[Math.floor(z / 90) % 90] + SIGNS[z % 90];
};
/** The steps of a text, one after another. */
const reader = (s, one) => {
  let k = 0; const next = () => {
    let z = VALUE.get(s[k++]); if (z === 89) { z = VALUE.get(s[k]) * 8100 + VALUE.get(s[k + 1]) * 90 + VALUE.get(s[k + 2]); k += 3; } else if (z >= one) z = one + (z - one) * 90 + VALUE.get(s[k++]);
    return z & 1 ? -(z + 1) / 2 : z / 2;
  };
  return { next, more: () => k < s.length };
};
const guess = (h, i, w) => { const x = i % w; return x && i >= w ? h[i - 1] + h[i - w] - h[i - w - 1] : x ? h[i - 1] : i >= w ? h[i - w] : 0; };

/** Whole centimetres, row by row, as text. Steps of up to 40 cm take one sign, those of up to 4.4 m two, and all others four. */
export function pack(h, n) {
  const w = n + 1; let s = ''; if (h.length !== w * w) throw new Error(`${h.length} heights, not ${w * w}`);
  for (let i = 0; i < h.length; i++) {
    if (!Number.isInteger(h[i])) throw new Error(`height ${i} is ${h[i]}`);
    s += sign(h[i] - guess(h, i, w), 80);
  }
  return s;
}
/** The same back again. */
export function unpack(s, n) {
  const w = n + 1, h = new Array(w * w), { next } = reader(s, 80);
  for (let i = 0; i < h.length; i++) h[i] = next() + guess(h, i, w);
  return h;
}
/** What has its coordinates (`p`, and the holes in `o`) as text in the file: whole decimetres, each point as the step from the one before it. The first of a list goes on from the last of the list before, and the first of all from 0, 0. */
const SHAPES = ['areas', 'streams', 'buildings', 'roads', 'hedges'], FEW = 68;
/** Each list of coordinates of one of them put through `f`. (`o` of a road is no list: it says one way.) */
const each = (e, f) => ({ ...e, p: f(e.p), ...(Array.isArray(e.o) && { o: e.o.map(f) }) });
/** A list with anything finer than a decimetre stays as numbers, so that nothing is ever moved. */
export function packShapes(c) {
  let x = 0, z = 0; const text = (p) => { if (!Array.isArray(p) || p.length % 2 || p.some((v) => Math.round(v * 10) / 10 !== v)) return p; let s = ''; for (let i = 0; i < p.length; i += 2) { const a = Math.round(p[i] * 10), b = Math.round(p[i + 1] * 10); s += sign(a - x, FEW) + sign(b - z, FEW); x = a; z = b; } return s; };
  return Object.fromEntries(SHAPES.filter((k) => c[k]).map((k) => [k, c[k].map((e) => each(e, text))]));
}
/** The same lists as numbers, in metres. */
export function unpackShapes(c) {
  let x = 0, z = 0; const numbers = (s) => { if (typeof s !== 'string') return s; const p = [], { next, more } = reader(s, FEW); while (more()) { x += next(); z += next(); p.push(x / 10, z / 10); } return p; };
  return Object.fromEntries(SHAPES.filter((k) => c[k]).map((k) => [k, c[k].map((e) => each(e, numbers))]));
}
/** A square as it goes into its file, and as the tools use it, whichever way it was written. */
export const packed = (c) => (typeof c.terrain.h === 'string' ? c : { ...c, terrain: { ...c.terrain, h: pack(c.terrain.h, c.terrain.n) }, ...packShapes(c) });
export const opened = (c) => { if (typeof c.terrain?.h === 'string') { c.terrain.h = unpack(c.terrain.h, c.terrain.n); Object.assign(c, unpackShapes(c)); } return c; };
export const readSquare = (file) => opened(JSON.parse(readFileSync(file, 'utf8')));
