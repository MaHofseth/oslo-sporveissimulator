/**
 * What is on the van: black all over, with the operator's mark very large across the sliding door and the glass behind it.
 * Measured from a photo of the real one, so sizes and places are right to a few centimetres. The word on the plates is made up.
 */
import * as THREE from 'three';
import { lean } from '../phone';
import { drawn } from '../world/drawn';
import { LEVELS, onEnd, onSide, raised, type Spot } from './body';

export const BLACK = '#111214', AMBER = '#fbaa2c';
const STRAW = '#e6cd6c', SALMON = '#d37a5a', PLATE = '#1f9a63', NUMBER = 'ELEKTRIKK';

/** The mark: two bands that fold round each other to an S. In parts of its height, from its top left corner. */
const BANDS: readonly (readonly [string, readonly number[]])[] = [
  [STRAW, [0.491, 0.618, 0.485, 0.794, 0, 0.497, 0.003, 0.3, 0.188, 0.209, 0.174, 0.397]], [STRAW, [0.391, 0.282, 0.235, 0.176, 0.565, 0, 0.568, 0.197]],
  [SALMON, [0.197, 0.382, 0.203, 0.206, 0.688, 0.503, 0.685, 0.7, 0.5, 0.791, 0.515, 0.603]], [SALMON, [0.297, 0.718, 0.453, 0.824, 0.124, 1, 0.121, 0.803]],
];
function mark(c: CanvasRenderingContext2D, x: number, y: number, high: number): void {
  c.lineJoin = 'round'; c.lineWidth = high * 0.012;
  for (const [color, q] of BANDS) {
    c.fillStyle = c.strokeStyle = color; c.beginPath();
    for (let i = 0; i < q.length; i += 2) c.lineTo(x + q[i] * high, y + q[i + 1] * high);
    c.closePath(); c.fill(); c.stroke();
  }
}

function texture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  if (lean) return drawn(w, h, draw); // half as fine, and not kept in the page
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d')!);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const FONT = '"Helvetica Neue", Arial, sans-serif', W = 2048, H = 1024;
/** Each piece on the sheet: where it is, in pixels, and how large it is on the van, in metres. */
const SHEET = { big: [4, 4, 984, 928, 1.23, 1.16], small: [1008, 4, 228, 316, 0.228, 0.316], name: [1260, 4, 660, 190, 0.44, 0.1267], role: [1008, 340, 1024, 200, 0.832, 0.1625], plate: [1008, 560, 832, 176, 0.52, 0.11] } as const;
type Piece = keyof typeof SHEET;
/** All of it on one sheet, so that it is drawn in one go. */
export const sheet = (): THREE.CanvasTexture => texture(W, H, (c) => {
  const on = (piece: Piece, draw: (w: number, h: number) => void) => { const [x, y, w, h] = SHEET[piece]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); draw(w, h); c.restore(); };
  /** Words from one place, as wide as they are on the van: the letters on another machine may be a little wider. */
  const words = (text: string, x: number, base: number, size: number, wide: number, weight = 500) => { c.font = `${weight} ${size}px ${FONT}`; c.textBaseline = 'alphabetic'; c.save(); c.translate(x, base); c.scale(wide / c.measureText(text).width, 1); c.fillText(text, 0, 0); c.lineWidth = size * 0.018; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle; c.strokeText(text, 0, 0); c.restore(); };
  on('big', () => mark(c, 0.03 * 800, -0.57 * 800, 1.7 * 800));
  on('small', () => mark(c, 6, 6, 304));
  c.fillStyle = '#fff';
  on('name', () => words('sporveien', 24, 122, 140, 610, 600));
  on('role', () => words('Fagleder trikk', 22, 140, 159, 975));
  on('plate', (w, h) => { c.fillStyle = PLATE; c.beginPath(); c.roundRect(0, 0, w, h, 16); c.fill(); c.strokeStyle = '#0c1a13'; c.lineWidth = 5; c.beginPath(); c.roundRect(8, 8, w - 16, h - 16, 11); c.stroke(); c.fillStyle = '#0b1310'; words(NUMBER, 120, 138, 140, 620, 600); });
});

type On = (u: number, y: number) => Spot;
const behind: On = (x, y) => onEnd(x, y, true);
/** A piece as it lies on the body with its left edge at `left` and its lower edge at `low`, for somebody looking at it. `way` is where right is for them. */
function lay(piece: Piece, left: number, low: number, way: 1 | -1, on: On, out: number, size = 1): THREE.BufferGeometry {
  const [px, py, pw, ph, mw, mh] = SHEET[piece], w = mw * size, h = mh * size, n = Math.max(1, Math.ceil(w / (on === behind ? 0.09 : 0.3))), ys = [low, ...LEVELS.filter((y) => y > low + 0.004 && y < low + h - 0.004), low + h];
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], index: number[] = [];
  ys.forEach((y, j) => { for (let i = 0; i <= n; i++) {
    const { p, n: up } = raised(on(left + (way * w * i) / n, y), out);
    pos.push(...p.toArray()); nor.push(...up.toArray()); uv.push((px + (pw * i) / n) / W, 1 - (py + ph * (1 - (y - low) / h)) / H);
    if (i && j) { const d = j * (n + 1) + i, a = d - n - 2; index.push(a, a + 1, d, a, d, d - 1); }
  } });
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}
/** Everything of the livery that is seen from outside. Neither mark nor words are ever mirrored. */
export function decals(): THREE.BufferGeometry[] {
  const out = 0.0055, all: THREE.BufferGeometry[] = [];
  for (const x of [-1, 1] as const) {
    // On the left the front of the van is to the left of whoever looks, on the right it is to their right.
    const on: On = (z, y) => { const q = onSide(z, y); q.p.x *= x; q.n.x *= x; return q; }, put = (piece: Piece, middle: number, low: number) => all.push(lay(piece, middle + (x * SHEET[piece][4]) / 2, low, x < 0 ? 1 : -1, on, out));
    put('big', 0.995, 0.71); put('small', -0.785, 0.68); put('name', -0.745, 0.55); put('role', 1.872, 0.869);
  }
  all.push(lay('small', -0.62, 0.98, 1, behind, out, 0.5), lay('name', -0.49, 1.025, 1, behind, out, 0.72));
  const flat = (z: number, way: 1 | -1): On => (x, y) => ({ p: new THREE.Vector3(x, y, z), n: new THREE.Vector3(0, 0, way) });
  all.push(lay('plate', -0.26, 0.845, 1, flat(2.562, 1), 0), lay('plate', 0.26, 0.475, -1, flat(-2.582, -1), 0));
  return all;
}
/** A soft round glow, for the beacon. */
export const glow = () => texture(64, 64, (c) => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,220,150,.75)'); g.addColorStop(0.5, 'rgba(255,160,40,.2)'); g.addColorStop(1, 'rgba(255,140,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
});
