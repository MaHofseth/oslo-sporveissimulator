/**
 * The front door of a villa or a terrace house, where no list says what there is at street level: two steps, a leaf in its frame and a small roof
 * over it, in the place of one window of the ground floor. Which wall and which window is worked out from where the house stands, so it is always
 * the same. A hand's breadth before the wall, and seen only near by, as shops and doors in streetfront.ts are.
 */
import { rgb, type Mesher, type RGB, type Vec } from '../mesh';
import { BLANK } from './fronts';
import { BOARDED } from './homes';

const PLAIN = 3, TOP = 4;
const LEAF = ['#7a4a32', '#33302e', '#e9e6de', '#2f4a43', '#6b2f2a', '#3b4c5e', '#8a6a48', '#5b5f60'], TRIM = ['#e6e3da', '#e6e3da', '#3a3a3a'];

/** A wall that may have the door: its beginning and direction, out of the house to the left of it, where its ground floor begins and ends, and its windows. */
export interface Step { x: number; z: number; ux: number; uz: number; l: number; bays: number; y0: number; y1: number; c: RGB; layer: number }

/** Draws the door at the window `k` of the wall, where the ground is at `ground`. `n` is a number of the house's own. */
export function porch(out: Mesher, w: Step, k: number, ground: number, n: number): void {
  const pitch = w.l / w.bays, a = k * pitch, mid = a + pitch / 2, nx = w.uz, nz = -w.ux, [left, right] = BOARDED.includes(w.layer) ? [776, 1016] : BLANK[w.layer], trim = rgb(TRIM[n % 3]), leaf = rgb(LEAF[(n >> 2) % LEAF.length]), stone = rgb('#a9a69f');
  // `s` runs along the wall as its corners do, which from outside is from right to left.
  const at = (s: number, y: number, o: number): Vec => [w.x + w.ux * s + nx * o, y, w.z + w.uz * s + nz * o];
  const sheet = (s0: number, s1: number, y0: number, y1: number, o: number, c: RGB, layer = PLAIN, uv?: readonly [number, number, number, number]): void => out.quad(at(s1, y0, o), at(s0, y0, o), at(s0, y1, o), at(s1, y1, o), c, layer, uv);
  const flat = (s0: number, s1: number, y: number, o: number, c: RGB): void => out.quad(at(s1, y, o), at(s0, y, o), at(s0, y, 0), at(s1, y, 0), c, TOP);
  const side = (s: number, y0: number, y1: number, o: number, c: RGB, far: boolean): void => (far ? out.quad(at(s, y0, 0), at(s, y0, o), at(s, y1, o), at(s, y1, 0), c, PLAIN) : out.quad(at(s, y0, o), at(s, y0, 0), at(s, y1, 0), at(s, y1, o), c, PLAIN));
  sheet(a + 0.02, a + pitch - 0.02, w.y0, w.y1, 0.02, w.c, w.layer, [left / 1024, 0.002, right / 1024, 0.998]); // bare wall over the window of the picture
  const sill = Math.max(ground + 0.12, Math.min(ground + 0.45, w.y0)), head = sill + 2.08, half = 0.5, low = ground - 0.3;
  sheet(mid - half - 0.11, mid + half + 0.11, sill, head + 0.11, 0.035, trim); sheet(mid - half, mid + half, sill, head, 0.05, leaf);
  if (n % 3) sheet(mid - 0.27, mid + 0.27, sill + 1.15, sill + 1.85, 0.06, rgb('#3d4a53')); // a small pane
  sheet(mid - 0.8, mid + 0.8, low, sill, 0.95, stone); flat(mid - 0.8, mid + 0.8, sill, 0.95, rgb('#b7b4ad')); side(mid - 0.8, low, sill, 0.95, stone, false); side(mid + 0.8, low, sill, 0.95, stone, true);
  const roof = rgb('#4b4c50'), y = head + 0.24; // its little roof
  sheet(mid - 0.85, mid + 0.85, y, y + 0.14, 0.9, trim); out.quad(at(mid + 0.85, y + 0.14, 0.9), at(mid - 0.85, y + 0.14, 0.9), at(mid - 0.85, y + 0.34, 0), at(mid + 0.85, y + 0.34, 0), roof, TOP); out.quad(at(mid - 0.85, y, 0.9), at(mid + 0.85, y, 0.9), at(mid + 0.85, y, 0), at(mid - 0.85, y, 0), rgb('#8f8d86'), PLAIN);
}
