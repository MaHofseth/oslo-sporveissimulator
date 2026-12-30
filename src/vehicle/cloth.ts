/** What Oslo's trams and metro trains share: the cloth of their seats, with the floor beside it, in one small picture (shade/cabin.ts). */
import { DOTS, PATCH } from '../shade/cabin';

/** A floor strewn with small pale chips, so many of them and so bright, and ribbed cloth with rows of blue squares, `squares` to the picture, and between them pale outlined ones and tiny dots. */
export function weave(squares = 5, chips = 2600, bright = 1): Uint8Array {
  let seed = 11; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, n = DOTS, data = new Uint8Array(n * n * 4), mm = n / (PATCH * 1000);
  for (let i = 0; i < n * n; i++) { const x = i % n, rib = 1 + 0.13 * Math.sin((2 * Math.PI * 128 * x) / n) + 0.16 * (rand() - 0.5); data[i * 4] = 121; data[i * 4 + 1] = 127.5 * rib; data[i * 4 + 3] = 255; }
  const box = (cx: number, cy: number, w: number, h: number, put: (k: number, edge: boolean) => void) => { for (let v = -h; v <= h; v++) for (let u = -w; u <= w; u++) put(((((cy + v) % n) + n) % n) * n + ((((cx + u) % n) + n) % n), Math.abs(u) > w - 1.5 || Math.abs(v) > h - 1.5); };
  for (let k = 0; k < chips; k++) { const r = rand(), w = rand() > 0.75 ? 1 : 0, by = r > 0.3 ? 185 + 70 * rand() : 60 + 25 * rand(); box(Math.floor(rand() * n), Math.floor(rand() * n), w, rand() > 0.6 ? w : 0, (i) => { data[i * 4] = 121 + (by - 121) * bright; }); }
  const cell = n / squares, at0 = (a: number) => Math.round(a * cell);
  for (let y = 0; y < squares; y++) for (let x = 0; x < squares; x++) {
    box(at0(x + 0.25), at0(y + 0.25), Math.round(8.5 * mm), Math.round(8.5 * mm), (i) => { data[i * 4 + 2] = 185; });
    box(at0(x + 0.75), at0(y + 0.75), Math.round(5 * mm), Math.round(6 * mm), (i, edge) => { if (edge) data[i * 4 + 3] = 150; });
    for (const [u, v] of [[0.75, 0.25], [0.25, 0.75]]) box(at0(x + u), at0(y + v), 1, 1, (i) => { data[i * 4 + 3] = 185; });
  }
  return data;
}
