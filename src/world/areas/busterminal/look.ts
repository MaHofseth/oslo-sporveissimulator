/** What the bus terminal is made of: one picture with all its fronts, its glass and its signs, and the materials that wear it. */
import * as THREE from 'three';
import { indoors, insides } from '../../../shade/dark';
import { rooms } from '../../../shade/rooms';
import type { Weather } from '../../../sim/tram';
import { drawn, type Pen } from '../../drawn';
import { Mesher, type RGB, type Vec } from '../../mesh';
import { BAYS, at, type Spot2 } from './plan';

const SIZE = 2048, HIGH = 1664;
type Cell = readonly [x: number, y: number, w: number, h: number];
/** Storeys of the house, 2.7 by 3.27 m each, and whatever else covers a wall. */
const TOP = ['tall', 'tall2', 'tall3', 'small', 'small2', 'small3', 'stone', 'pale', 'plain', 'dusk', 'duskplain', 'slats', 'port', 'coping', 'cream', 'grey'] as const;
export const CELLS = {
  ...Object.fromEntries(TOP.map((n, i) => [n, [i * 128, 0, 128, 160]])) as unknown as Record<(typeof TOP)[number], Cell>,
  store: [0, 160, 256, 256], dark: [256, 160, 256, 256], vault: [512, 160, 128, 256], band: [640, 160, 256, 128], high: [896, 160, 256, 128], wide: [640, 288, 256, 128], tiles: [896, 288, 256, 128], rib: [1152, 160, 128, 256], gate: [1280, 160, 256, 256], drum: [1536, 160, 256, 256], mesh: [1792, 160, 128, 128], grate: [1920, 160, 128, 128], roof: [1792, 288, 128, 128], concrete: [1920, 288, 128, 128],
  door: [0, 416, 192, 384], pane: [192, 416, 384, 384], ceiling: [576, 416, 384, 384], poster: [960, 416, 256, 384], board: [1216, 416, 256, 192], kiosk: [1216, 608, 256, 192], light: [1472, 416, 64, 64], flat: [1536, 416, 64, 64], entrance: [1600, 416, 384, 384],
  name: [0, 800, 1024, 160], galleri: [1024, 800, 640, 160], bus: [1664, 800, 256, 256], inngang: [1024, 960, 384, 128], m41: [1408, 960, 128, 128], m42: [1536, 960, 128, 128], to123: [0, 960, 512, 96], m44: [512, 960, 128, 128], info: [640, 960, 256, 128], hall: [0, 1088, 768, 160], slow: [768, 1088, 192, 256], stop: [960, 1088, 128, 128],
} satisfies Record<string, Cell>;
export type CellName = keyof typeof CELLS;
/** The names of the platforms: A1 to A20 at the bays, B1 to B6 along the street, C1 to C3 in the west. */
export const NAMES: readonly string[] = [...Array.from({ length: BAYS }, (_, i) => `A${i + 1}`), ...[1, 2, 3, 4, 5, 6].map((n) => `B${n}`), 'C1', 'C2', 'C3'];
const SIGN = { x: 0, y: 1408, w: 128, h: 128 };
export type Uv = readonly [number, number, number, number];
/** A part of the picture as texture coordinates, a hair inside its edges; `part` is how much of it from the left and from below. */
export function cell(name: CellName | Cell, [a, b, c, d]: Uv = [0, 0, 1, 1]): Uv { const [x, y, w, h] = typeof name === 'string' ? CELLS[name] : name, e = 1.2, u = (k: number): number => (x + e + (w - 2 * e) * k) / SIZE, v = (k: number): number => 1 - (y + h - e - (h - 2 * e) * k) / HIGH; return [u(a), v(b), u(c), v(d)]; }
export const sign = (name: string): Uv => { const i = NAMES.indexOf(name); return cell([SIGN.x + (i % 16) * SIGN.w, SIGN.y + Math.floor(i / 16) * SIGN.h, SIGN.w, SIGN.h]); };

const some = (i: number): number => { const v = Math.sin(i * 91.7 + 2.3) * 43758.5; return v - Math.floor(v); };
function paint(c: Pen): void {
  const box = (css: string, x: number, y: number, w: number, h: number): void => { c.fillStyle = css; c.fillRect(x, y, w, h); };
  const words = (text: string, x: number, y: number, size: number, css: string, weight = 600, align: CanvasTextAlign = 'center', wide?: number): void => { c.fillStyle = css; c.font = `${weight} ${size}px "DIN Alternate", "Helvetica Neue", Arial, sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(text, x, y, wide); };
  const inside = (name: CellName, f: (x: number, y: number, w: number, h: number) => void): void => { const [x, y, w, h] = CELLS[name]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); f(x, y, w, h); c.restore(); };
  /** Square slabs with dark joints, three across a window's width and four to a storey, each a little lighter or darker. */
  const slabs = (x: number, y: number, w: number, h: number, css: string, joint: string, nx: number, ny: number, seed: number, vary = 0.09): void => {
    box(css, x, y, w, h);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = some(seed + i + j * nx); box(v > 0.5 ? `rgba(255,244,222,${(v - 0.5) * 2 * vary})` : `rgba(70,40,16,${(0.5 - v) * 2 * vary})`, x + (i * w) / nx, y + (j * h) / ny, w / nx, h / ny); }
    for (let i = 0; i < nx; i++) box(joint, x + Math.round((i * w) / nx), y, 2, h); for (let j = 0; j < ny; j++) box(joint, x, y + Math.round((j * h) / ny), w, 2);
  };
  const STONE = '#cfb088', JOINT = 'rgba(96,72,46,.45)', FRAME = '#4c4f52', GLASS = ['#3b4b5c', '#445669', '#33424f'];
  /** A window in its opening: shade under the head, the pane, a frame, and perhaps blinds from above. */
  const pane = (x: number, y: number, w: number, h: number, seed: number, blind = 0, split = false): void => {
    box('#7d7466', x - 3, y - 3, w + 6, h + 6); box(FRAME, x, y, w, h); box(GLASS[Math.floor(some(seed) * 3)], x + 3, y + 5, w - 6, h - 8);
    c.fillStyle = 'rgba(190,212,235,.16)'; c.beginPath(); c.moveTo(x + 3, y + h * 0.62); c.lineTo(x + w * 0.62, y + 5); c.lineTo(x + w - 3, y + 5); c.lineTo(x + w - 3, y + h * 0.2); c.lineTo(x + w * 0.3, y + h - 3); c.lineTo(x + 3, y + h - 3); c.fill();
    if (split) box('#c9ccca', x + w / 2 - 2, y + 4, 4, h - 7);
    if (blind) { box('#6f6d69', x + 2, y + 3, w - 4, h * blind); for (let k = 0; k < h * blind; k += 5) box('rgba(30,28,26,.35)', x + 2, y + 3 + k, w - 4, 1.5); }
    box('rgba(30,20,10,.45)', x, y, w, 4); box('#d8c6a8', x - 4, y + h + 2, w + 8, 3);
  };
  (['tall', 'tall2', 'tall3', 'small', 'small2', 'small3', 'stone'] as const).forEach((n, i) => inside(n, (x, y, w, h) => {
    slabs(x, y, w, h, STONE, JOINT, 3, 4, i * 20);
    if (n.startsWith('tall')) pane(x + 32, y + 27, 64, 92, i, [0, 0.34, 0][i % 3], i !== 1); else if (n.startsWith('small')) pane(x + 32, y + 18, 64, 57, i, [0, 0.45, 1][i % 3]);
  }));
  inside('pale', (x, y, w, h) => { slabs(x, y, w, h, '#d5d6cf', 'rgba(110,112,106,.45)', 6, 8, 160, 0.05); pane(x + 32, y + 18, 64, 57, 7); });
  inside('plain', (x, y, w, h) => slabs(x, y, w, h, '#d5d6cf', 'rgba(110,112,106,.45)', 6, 8, 190, 0.05));
  inside('dusk', (x, y, w, h) => { slabs(x, y, w, h, '#6b6e70', 'rgba(24,26,28,.6)', 3, 4, 230, 0.05); pane(x + 32, y + 18, 64, 57, 8); });
  inside('duskplain', (x, y, w, h) => slabs(x, y, w, h, '#6b6e70', 'rgba(24,26,28,.6)', 3, 4, 250, 0.05));
  inside('slats', (x, y, w, h) => { box('#1f1712', x, y, w, h); for (let i = 0; i < 16; i++) { const v = some(i + 300); box(`rgb(${118 + v * 34},${84 + v * 24},${56 + v * 16})`, x + i * 8 + 1, y, 5, h); } });
  inside('port', (x, y, w, h) => { slabs(x, y, w, h, STONE, JOINT, 3, 4, 270); c.fillStyle = '#8d7a62'; c.beginPath(); c.arc(x + 64, y + 100, 27, 0, 7); c.fill(); c.fillStyle = '#17191c'; c.beginPath(); c.arc(x + 64, y + 100, 23, 0, 7); c.fill(); for (let i = -20; i < 22; i += 5) box('#4a4a48', x + 64 - Math.sqrt(23 * 23 - i * i), y + 100 + i, 2 * Math.sqrt(23 * 23 - i * i), 1.5); });
  inside('coping', (x, y, w, h) => { box('#6d6a64', x, y, w, h); box('#8b877e', x, y + 6, w, h * 0.4); });
  inside('cream', (x, y, w, h) => slabs(x, y, w, h, '#cfc9b4', 'rgba(118,110,88,.42)', 9, 11, 340, 0.05));
  inside('grey', (x, y, w, h) => slabs(x, y, w, h, '#8b8d8f', 'rgba(50,52,55,.5)', 4, 5, 460, 0.06));
  // The store: white panels with a band of louvres, and dark cladding round its end.
  inside('store', (x, y, w, h) => { box('#d9dcdc', x, y, w, h); box('#b9bdbe', x, y, w, 8); for (let j = 0; j < 12; j++) { box('#4a4e51', x, y + 92 + j * 6, w, 5); box('#8b9093', x, y + 92 + j * 6, w, 1.5); } for (let i = 0; i < 4; i++) { box('#8d9294', x + i * 64, y, 2, h); c.fillStyle = 'rgba(90,96,98,.25)'; c.fillRect(x + i * 64 + 2, y + 170, 1.5, h); } });
  inside('dark', (x, y, w, h) => slabs(x, y, w, h, '#454d58', 'rgba(16,20,26,.6)', 5, 9, 500, 0.04));
  inside('vault', (x, y, w, h) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#8b9698'); g.addColorStop(1, '#5a6467'); c.fillStyle = g; c.fillRect(x, y, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) box(`rgba(${some(i + j * 2) > 0.5 ? '235,242,242' : '20,30,32'},.1)`, x + i * 64, y + j * 64, 64, 64); for (let i = 0; i < 2; i++) box('#dfe3e2', x + i * 64, y, i ? 4 : 8, h); for (let j = 0; j < 4; j++) box('#dfe3e2', x, y + j * 64, w, 4); });
  // Bands of windows round the eastern house.
  inside('band', (x, y, w, h) => { box('#9b9d9e', x, y, w, h); for (let i = 0; i < 5; i++) { box('#c4c8c8', x + i * 51.2, y + 40, 51.2, 62); box(GLASS[i % 3], x + i * 51.2 + 2, y + 44, 47, 54); box('rgba(190,212,235,.2)', x + i * 51.2 + 2, y + 44, 47, 14); } box('#d3d6d5', x, y + 104, w, 14); box('#5d6062', x, y + 30, w, 8); });
  inside('high', (x, y, w, h) => { box('#c4c8c8', x, y, w, h); for (let i = 0; i < 4; i++) { box(GLASS[(i + 1) % 3], x + i * 64 + 2, y + 5, 60, h - 14); box('rgba(190,212,235,.16)', x + i * 64 + 2, y + 5, 60, 30); } box('#e3e5e4', x, y + h - 7, w, 7); });
  inside('wide', (x, y, w, h) => { box('#2b2f33', x, y, w, h); for (let i = 0; i < 4; i++) { box(GLASS[i % 3], x + i * 64 + 3, y + 4, 58, h - 8); box('rgba(190,212,235,.14)', x + i * 64 + 3, y + 4, 58, 26); } });
  inside('tiles', (x, y, w, h) => { box('#85857f', x, y, w, h); for (const [q, css] of [[34, '#2f3c86'], [44, '#6a72a6'], [54, '#2f3c86']] as const) box(css, x, y + q, w, 9); for (let i = 0; i < 26; i++) box('rgba(30,30,30,.35)', x + i * 10, y, 1, h); for (let j = 0; j < 13; j++) box('rgba(30,30,30,.35)', x, y + j * 10, w, 1); });
  inside('rib', (x, y, w, h) => { box('#79807f', x, y, w, h); for (let i = 0; i < 16; i++) { box('#949b9a', x + i * 8, y, 4, h); box('#5b6261', x + i * 8 + 6, y, 1.5, h); } });
  inside('gate', (x, y, w, h) => { box('#6d706f', x, y, w, h); for (let j = 0; j < 20; j++) box('rgba(30,32,32,.4)', x, y + j * 13, w, 2); for (let i = 0; i < 4; i++) box('#575a59', x + i * 64, y, 4, h); });
  inside('drum', (x, y, w, h) => { box('#20262b', x, y, w, h); for (let i = 0; i < 4; i++) { box('#2c3740', x + i * 64 + 4, y + 6, 57, h - 12); box('rgba(170,195,215,.1)', x + i * 64 + 4, y + 6, 57, 70); box('#6b7072', x + i * 64, y, 4, h); } box('#6b7072', x, y + 84, w, 4); box('#6b7072', x, y + h - 8, w, 8); });
  c.clearRect(...CELLS.mesh); inside('mesh', (x, y, w, h) => { for (let i = 0; i < 16; i++) { box('#d9d6c9', x + i * 8, y, 2, h); box('#d9d6c9', x, y + i * 8, w, 2); } box('#c4c1b4', x, y, w, 7); });
  inside('grate', (x, y, w, h) => { box('#23272b', x, y, w, h); for (let i = 0; i < 16; i++) box('#4c545b', x + i * 8, y, 2.5, h); for (let j = 0; j < 4; j++) box('#5d666d', x, y + j * 32, w, 3); });
  inside('roof', (x, y, w, h) => { box('#4c4f52', x, y, w, h); for (let i = 0; i < 90; i++) box(`rgba(${some(i) > 0.5 ? '210,210,206' : '20,20,22'},.07)`, x + some(i + 40) * w, y + some(i + 80) * h, 22, 9); for (let i = 0; i < 4; i++) box('rgba(20,20,22,.35)', x + i * 32, y, 1.5, h); });
  inside('concrete', (x, y, w, h) => { box('#b1ada3', x, y, w, h); for (let i = 0; i < 80; i++) box(`rgba(${some(i + 9) > 0.5 ? '235,232,224' : '70,66,58'},.09)`, x + some(i + 140) * w, y + some(i + 180) * h, 30, 5); for (let j = 0; j < 3; j++) box('rgba(60,56,50,.3)', x, y + j * 44, w, 1.5); });
  // The glass of the hall, half clear, in its steel: a door under a plate of steel, and panes beside it.
  const clear = (x: number, y: number, w: number, h: number): void => { c.clearRect(x, y, w, h); box('rgba(120,150,165,.26)', x, y, w, h); box('rgba(225,238,245,.10)', x, y, w, h * 0.25); }, STEEL = '#a7a89f';
  inside('door', (x, y, w, h) => { box(STEEL, x, y, w, h); const g = c.createLinearGradient(x, y, x, y + 110); g.addColorStop(0, '#8f8e80'); g.addColorStop(1, '#c2c1b2'); c.fillStyle = g; c.fillRect(x + 16, y + 6, w - 32, 128); box('#3a3e40', x + 18, y + 138, w - 36, 12); clear(x + 22, y + 152, 70, h - 160); clear(x + 100, y + 152, 70, h - 160); for (let i = 0; i < 10; i++) for (let k = 0; k < 14; k++) box('rgba(20,24,26,.55)', x + 26 + (i % 5) * 13 + (i > 4 ? 78 : 0), y + h - 90 + k * 6, 3, 3); });
  inside('pane', (x, y, w, h) => { box('#d2d3cc', x, y, w, h); for (let i = 0; i < 4; i++) { box('#aeb0a6', x + i * 96 + 6, y + 6, 84, 66); clear(x + i * 96 + 5, y + 80, 86, 206); clear(x + i * 96 + 5, y + 294, 86, h - 302); } });
  inside('ceiling', (x, y, w, h) => { box('#625c54', x, y, w, h); for (let j = 0; j < 8; j++) { const o = (j % 2) * 64; for (let i = -1; i < 4; i++) { const v = some(i + j * 7 + 600); box(`rgba(${v > 0.5 ? '190,172,140' : '20,16,12'},${Math.abs(v - 0.5) * 0.3})`, x + i * 128 + o, y + j * 48, 126, 46); box('#2a2622', x + i * 128 + o, y + j * 48, 2, 48); } box('#2a2622', x, y + j * 48, w, 2.5); } });
  // Inside the hall.
  inside('poster', (x, y, w, h) => { box('#8a4a2a', x, y, w, h); for (let i = 0; i < 9; i++) { c.fillStyle = ['#c86a2a', '#e09a45', '#3a5a52', '#7a2f28'][i % 4]; c.beginPath(); c.ellipse(x + some(i + 700) * w, y + some(i + 720) * h, 70, 110, i, 0, 7); c.fill(); } });
  inside('board', (x, y, w, h) => { box('#0c0f12', x, y, w, h); for (let k = 0; k < 3; k++) { box('#15202b', x + 6 + k * 84, y + 6, 76, h - 12); for (let j = 0; j < 14; j++) for (const [p, l] of [[4, 34], [44, 12], [60, 10]]) box(p === 44 ? '#e8b84a' : '#cfd8dc', x + 6 + k * 84 + p, y + 14 + j * 12, l * (0.6 + 0.4 * some(j + k * 20 + p)), 4); } });
  inside('kiosk', (x, y, w, h) => { box('#2a211c', x, y, w, h); for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) box(['#d8a24a', '#c0562c', '#e9ded0', '#6c8a3c', '#a53a2a'][Math.floor(some(i + j * 12 + 800) * 5)], x + 8 + i * 20, y + 24 + j * 44, 15, 22); for (let j = 0; j < 3; j++) box('#f6e3b8', x, y + 14 + j * 44, w, 4); box('#efece4', x, y + 150, w, h - 150); });
  inside('light', (x, y, w, h) => box('#fff6e2', x, y, w, h)); inside('flat', (x, y, w, h) => box('#ffffff', x, y, w, h));
  inside('entrance', (x, y, w, h) => { box('#b9b5a8', x, y, w, h); for (const q of [18, 268]) { box('#d7dad8', x + q, y + 60, 98, h - 70); box('#5e6a70', x + q + 8, y + 150, 82, 120); } box('#22292e', x + 128, y + 56, 128, h - 60); box('#51616b', x + 136, y + 66, 52, h - 76); box('#51616b', x + 196, y + 66, 52, h - 76); for (const q of [66, 190, 316]) box('#fff3d6', x + q - 14, y + 40, 28, 10); });
  // Signs. Those without a ground of their own are letters to be cut out.
  for (const n of ['name', 'galleri', 'bus', 'inngang', 'm41', 'm42', 'm44', 'to123', 'info', 'hall', 'stop'] as const) c.clearRect(...CELLS[n]);
  inside('name', (x, y, w, h) => words('Oslo bussterminal', x + w / 2, y + h * 0.52, 118, '#f3f1ea', 500, 'center', w - 20));
  inside('galleri', (x, y, _w, h) => { words('GALLERI', x + 8, y + h * 0.54, 132, '#f3f1ea', 800, 'left', 520); c.save(); c.translate(x + 575, y + h * 0.54); c.rotate(-Math.PI / 2); words('OSLO', 0, 0, 46, '#f3f1ea', 700); c.restore(); });
  inside('bus', (x, y) => { c.strokeStyle = '#f3f1ea'; c.lineWidth = 9; c.beginPath(); c.arc(x + 128, y + 128, 119, 0, 7); c.stroke(); c.fillStyle = '#f3f1ea'; c.beginPath(); c.roundRect(x + 52, y + 88, 152, 66, 8); c.fill(); for (let i = 0; i < 4; i++) c.clearRect(x + 62 + i * 35, y + 96, 27, 26); for (const q of [86, 170]) { c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(x + q, y + 156, 21, 0, 7); c.fill(); c.restore(); c.beginPath(); c.arc(x + q, y + 156, 15, 0, 7); c.fill(); } });
  inside('inngang', (x, y, w, h) => { box('#0d0f11', x, y, w, h); words('INNGANG', x + w / 2, y + 50, 58, '#ffffff', 700); words('Oslo bussterminal', x + w / 2, y + 96, 24, '#d6d6d0', 500); });
  for (const [n, t] of [['m41', '4,1'], ['m42', '4,2'], ['m44', '4,4']] as const) inside(n, (x, y) => { c.fillStyle = '#16181a'; c.beginPath(); c.arc(x + 64, y + 64, 62, 0, 7); c.fill(); c.fillStyle = '#f4f3ee'; c.beginPath(); c.arc(x + 64, y + 64, 53, 0, 7); c.fill(); for (const s of [-1, 1]) { c.fillStyle = '#16181a'; c.beginPath(); c.moveTo(x + 46, y + 64 + s * 54); c.lineTo(x + 82, y + 64 + s * 54); c.lineTo(x + 64, y + 64 + s * 34); c.fill(); } words(`${t} m`, x + 64, y + 66, 34, '#16181a', 700, 'center', 92); });
  inside('to123', (x, y, w, h) => { box('#15181b', x, y, w, h); words('TIL PLATTFORM 1-2-3', x + w / 2, y + h / 2 + 2, 44, '#d8d8d2', 600, 'center', w - 24); });
  inside('info', (x, y, w, h) => { box('#101316', x, y, w, h); words('info', x + w / 2, y + h / 2, 70, '#ffffff', 700); });
  inside('hall', (x, y, w, h) => { box('#e9ecea', x, y, w, h); box('#20506a', x + 6, y + 6, w - 12, h - 12); words('Oslo bussterminal', x + w / 2, y + h / 2 + 3, 88, '#ffffff', 500, 'center', w - 60); });
  inside('slow', (x, y, w, h) => { box('#e8e8e2', x, y, w, h); words('KJØR', x + w / 2, y + 60, 62, '#17191b', 800); words('SAKTE', x + w / 2, y + 128, 62, '#17191b', 800, 'center', w - 14); c.fillStyle = '#1f58a8'; c.beginPath(); c.arc(x + w / 2, y + 206, 38, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 10; c.beginPath(); c.moveTo(x + w / 2 + 16, y + 188); c.lineTo(x + w / 2 - 14, y + 222); c.stroke(); });
  inside('stop', (x, y) => { c.fillStyle = '#b3201c'; c.beginPath(); c.arc(x + 64, y + 64, 62, 0, 7); c.fill(); box('#f4f3ee', x + 22, y + 54, 84, 20); });
  NAMES.forEach((n, i) => { const x = SIGN.x + (i % 16) * SIGN.w, y = SIGN.y + Math.floor(i / 16) * SIGN.h; box('#0f1214', x, y, SIGN.w, SIGN.h); words(n, x + 64, y + 68, n.length > 2 ? 62 : 76, '#f0c23c', 700); });
}

export type Skin = 'front' | 'shade' | 'inside' | 'glass' | 'sign' | 'cut' | 'web' | 'lit';
/** The materials: one of each, so that all of a kind is drawn at once. */
export class Look {
  readonly mats: Record<Skin, THREE.MeshStandardMaterial | THREE.MeshBasicMaterial>;
  constructor() {
    const map = drawn(SIZE, HIGH, paint); map.anisotropy = 8;
    const m = (o: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.75, ...o }), glow = { emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.55 };
    this.mats = {
      front: rooms(m({ roughness: 0.62 }), { many: 0.5, strength: 0.4 }),
      /** What the house keeps the sun and most of the sky from. */
      shade: indoors(m({ roughness: 0.9 }), 0.12, 1.25),
      inside: Object.assign(insides(3.8), { map }),
      glass: m({ transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.12, metalness: 0.15 }),
      sign: m(glow), cut: m({ ...glow, emissiveIntensity: 0.75, alphaTest: 0.45, side: THREE.DoubleSide }), web: m({ alphaTest: 0.4, side: THREE.DoubleSide }), lit: new THREE.MeshBasicMaterial({ map, vertexColors: true }),
    };
  }
  setWeather(w: Weather): void { const { front } = this.mats; front.color.setScalar(w === 'rain' ? 0.82 : 1); (front as THREE.MeshStandardMaterial).roughness = w === 'rain' ? 0.42 : 0.62; }
}

export const WHITE: RGB = [255, 255, 255];
/** Shapes by material. */
export type Kit = Record<Skin, Mesher>;
export const kit = (x: number, z: number): Kit => Object.fromEntries((['front', 'shade', 'inside', 'glass', 'sign', 'cut', 'web', 'lit'] as const).map((k) => [k, new Mesher(x, z, true)])) as Kit;

const pt = ([u, v]: Spot2, y: number): Vec => { const [x, z] = at(u, v); return [x, y, z]; };
export { pt };
/** A flat piece of wall between two places in the building's axes, its front to the right of whoever walks from a to b. */
export function sheet(m: Mesher, a: Spot2, b: Spot2, y0: number, y1: number, uv: Uv, c: RGB = WHITE): void { m.quad(pt(a, y0), pt(b, y0), pt(b, y1), pt(a, y1), c, 255, uv); }
/** The same tiled with a cell so many metres wide and high, from the left and from below, cut where it ends. */
export function tiled(m: Mesher, a: Spot2, b: Spot2, y0: number, y1: number, name: CellName, wide: number, high: number, c: RGB = WHITE): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / wide)), w = l / n, part = l < wide * 0.75 ? l / wide : 1, p = (k: number): Spot2 => [a[0] + ((b[0] - a[0]) * k * w) / l, a[1] + ((b[1] - a[1]) * k * w) / l];
  for (let i = 0; i < n; i++) for (let y = y0; y < y1 - 0.01; y += high) { const top = Math.min(y1, y + high); sheet(m, p(i), p(i + 1), y, top, cell(name, [0, 0, part, (top - y) / high]), c); }
}
const area = (p: readonly Spot2[]): number => p.reduce((s, [x, z], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * z; }, 0);
/** An outline in the order in which `sheet` looks outwards. */
export const outward = (p: readonly Spot2[]): Spot2[] => (area(p) > 0 ? [...p].reverse() : [...p]);
/** A floor, a roof or, with `down`, a ceiling over an outline in the building's axes, all in one colour of the picture or laid with a cell every `every` metres. */
export function lid(m: Mesher, ring: readonly Spot2[], y: number | ((u: number, v: number) => number), name: CellName = 'flat', c: RGB = WHITE, down = false): void {
  const h = typeof y === 'number' ? (): number => y : y, uv = cell(name, [0.5, 0.5, 0.5, 0.5]);
  for (const t of THREE.ShapeUtils.triangulateShape(ring.map(([a, b]) => new THREE.Vector2(a, b)), [])) { const [a, b, d] = t.map((i) => ring[i]), up = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) < 0, [p, q] = up !== down ? [b, d] : [d, b]; m.quad(pt(a, h(...a)), pt(p, h(...p)), pt(q, h(...q)), pt(q, h(...q)), c, 255, uv); }
}
/** A block along the building's axes. */
export function block(m: Mesher, u: number, v: number, y: number, w: number, d: number, high: number, name: CellName = 'flat', c: RGB = WHITE): void {
  const p: Spot2[] = [[u - w / 2, v - d / 2], [u + w / 2, v - d / 2], [u + w / 2, v + d / 2], [u - w / 2, v + d / 2]], q = outward(p); q.forEach((a, i) => sheet(m, a, q[(i + 1) % 4], y, y + high, cell(name), c)); lid(m, p, y + high, name, c); lid(m, p, y, name, c, true);
}
/** A round post, dressed in one colour of the picture. */
export function post(m: Mesher, [u, v]: Spot2, y: number, r: number, high: number, c: RGB, sides = 10): void {
  const [x, z] = at(u, v), [s, t] = cell('flat', [0.5, 0.5, 0.5, 0.5]), first = m.count;
  for (let k = 0; k <= sides; k++) { const a = (k / sides) * Math.PI * 2, cx = Math.cos(a), cz = Math.sin(a); m.vertex(x + cx * r, y, z + cz * r, cx, 0, cz, c, 255, s, t); m.vertex(x + cx * r, y + high, z + cz * r, cx, 0, cz, c, 255, s, t); if (k) { const i = first + k * 2; m.idx.three(i - 2, i - 1, i); m.idx.three(i, i - 1, i + 1); } }
}
/** A bar between two places at their heights, three-sided. */
export function bar(m: Mesher, a: Vec, b: Vec, r: number, c: RGB): void {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), s = new THREE.Vector3(0, 1, 0).cross(d); if (s.lengthSq() < 1e-4) s.set(1, 0, 0); s.normalize(); const t = d.clone().cross(s), uv = cell('flat', [0.5, 0.5, 0.5, 0.5]);
  const p = (o: Vec, k: number): Vec => { const w = (k * Math.PI * 2) / 3; return [o[0] + (s.x * Math.cos(w) + t.x * Math.sin(w)) * r, o[1] + (s.y * Math.cos(w) + t.y * Math.sin(w)) * r, o[2] + (s.z * Math.cos(w) + t.z * Math.sin(w)) * r]; };
  for (let k = 0; k < 3; k++) m.quad(p(a, k), p(a, k + 1), p(b, k + 1), p(b, k), c, 255, uv);
}
