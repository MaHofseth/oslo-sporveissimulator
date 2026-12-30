/** What is printed in the SL79's cab: the signs on the buttons as the drivers' manual draws them, in the colours of number 112, the panels, and the faces of the instruments. */
import type { Rect } from '../cab/layout';
import type { Tram } from '../../sim/tram';
import type { DeskPlan, Item } from '../old/desk';
import { disc, word } from '../old/print';
import { danger } from '../cab/screens';
import { REAR } from './cab';

type C = CanvasRenderingContext2D;
const path = (c: C, ...p: number[]) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); };
const line = (c: C, ...p: number[]) => { path(c, ...p); c.stroke(); };
const loop = (c: C, ...p: number[]) => { path(c, ...p); c.closePath(); c.stroke(); };
const ring = (c: C, x: number, y: number, r: number, a = 0, b = 7) => { c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
const text = (c: C, t: string, y: number, size: number, x = 0) => word(c, t, x, y, size, c.fillStyle as string, 'center', 700, 1.75);
const lines = (size: number, ...rows: string[]) => (c: C) => rows.forEach((t, i) => text(c, t, (i - (rows.length - 1) / 2) * size * 1.12 + 0.02, size));

const arrow = (c: C, s: number, x = 0, k = 1) => loop(c, x + s * 0.75 * k, 0, x + s * 0.25 * k, -0.42 * k, x + s * 0.25 * k, -0.2 * k, x - s * 0.7 * k, -0.2 * k, x - s * 0.7 * k, 0.2 * k, x + s * 0.25 * k, 0.2 * k, x + s * 0.25 * k, 0.42 * k);
/** An arrow that turns off to one side, and the word below it. */
const points = (s: number) => (c: C) => { c.save(); c.translate(0, -0.18); c.rotate(-s * 0.42); arrow(c, s, 0, 0.62); c.restore(); text(c, 'VEKSEL', 0.4, 0.36); };
const pantograph = (c: C, y: number, up?: 1 | -1) => { line(c, -0.42, y - 0.3, 0.42, y - 0.3); loop(c, -0.62, y, 0, y - 0.27, 0.62, y, 0, y + 0.27); if (up) { c.save(); c.translate(0, -0.22); c.rotate((up * -Math.PI) / 2); arrow(c, 1, 0, 0.36); c.restore(); } };
const lamp = (sign: string) => (c: C) => { ring(c, 0, -0.14, 0.4); text(c, sign, -0.12, 0.5); line(c, -0.3, 0.2, -0.55, 0.52); line(c, 0.3, 0.2, 0.55, 0.52); line(c, 0, 0.28, 0, 0.56); };
/** The same standing up. */
const tray = (c: C) => { ring(c, 0, -0.2, 0.36); text(c, 'V', -0.18, 0.46); for (const a of [-0.5, -0.17, 0.17, 0.5]) line(c, Math.sin(a) * 0.5, -0.2 + Math.cos(a) * 0.46, Math.sin(a) * 1.05, -0.2 + Math.cos(a) * 1.02); };
const beam = (c: C) => { c.beginPath(); c.moveTo(-0.05, -0.34); c.bezierCurveTo(-0.62, -0.34, -0.62, 0.34, -0.05, 0.34); c.closePath(); c.stroke(); for (const y of [-0.27, -0.09, 0.09, 0.27]) line(c, 0.07, y, 0.56, y); };
const mirror = (c: C) => { c.strokeRect(-0.62, -0.42, 0.42, 0.84); line(c, -0.2, -0.3, 0.6, 0.42, 0.6, -0.42); };
const pram = (c: C) => { c.beginPath(); c.moveTo(-0.5, -0.12); c.lineTo(0.42, -0.12); c.quadraticCurveTo(0.38, 0.26, 0, 0.28); c.quadraticCurveTo(-0.4, 0.26, -0.5, -0.12); c.fill(); c.beginPath(); c.moveTo(-0.05, -0.18); c.lineTo(-0.05, -0.55); c.quadraticCurveTo(-0.46, -0.52, -0.5, -0.18); c.fill(); line(c, 0.4, -0.12, 0.56, -0.42, 0.74, -0.42); for (const x of [-0.3, 0.26]) ring(c, x, 0.42, 0.11); };
const speaker = (c: C, out: boolean) => { if (out) { loop(c, -0.42, -0.16, -0.12, -0.16, 0.3, -0.5, 0.3, 0.5, -0.12, 0.16, -0.42, 0.16); } else { loop(c, -0.2, -0.32, 0.2, -0.32, 0.48, 0.1, -0.48, 0.1); c.strokeRect(-0.48, 0.2, 0.96, 0.24); } };
const aerial = (c: C) => { line(c, 0, 0.6, 0, -0.6); line(c, -0.42, -0.55, 0, -0.05, 0.42, -0.55); };
const old = (c: C) => { disc(c, 0.02, -0.68, 0.12, c.fillStyle as string); line(c, 0.02, -0.52, -0.1, 0, -0.18, 0.62); line(c, -0.1, 0, 0.12, 0.3, 0.12, 0.62); line(c, -0.02, -0.35, 0.3, -0.05); line(c, 0.32, -0.08, 0.32, 0.62); };
const fault = (c: C) => { loop(c, 0, -0.52, 0.52, 0.42, -0.52, 0.42); line(c, 0, -0.18, 0, 0.14); disc(c, 0, 0.27, 0.05, c.strokeStyle as string); };

/** The signs, in a square of 2 by 2 with the middle at 0. A button that lies is 0.65 high to each side, and one that stands as narrow. */
const SIGNS: Record<string, (c: C) => void> = {
  dead: (c) => { text(c, '600 V', 0.02, 0.5); line(c, -0.8, 0.42, 0.8, -0.42); line(c, -0.8, -0.42, 0.8, 0.42); }, converter: lines(0.56, 'OMF'), breaker: lines(0.7, 'A'), power: (c) => pantograph(c, 0.1),
  door5: (c) => { arrow(c, -1, -0.3, 0.6); text(c, 'Å', 0.02, 0.62, 0.45); }, light: lamp('F'), foldLeft: mirror, pointsLeft: points(-1), pointsRight: points(1), turnLeft: (c) => arrow(c, -1), turnRight: (c) => arrow(c, 1),
  warn: fault, tcu: lines(0.42, 'GLIR', 'SLURER'), release: lines(0.4, 'HOLDE-', 'BREMS'), stop: lines(0.5, 'STOPP'), pram, shut: lines(0.74, 'L'), ready: lines(0.5, 'KLAR'), released: (c) => { text(c, 'F', 0.02, 0.62, -0.5); arrow(c, 1, 0.3, 0.6); },
  senior: old, radio: aerial, pa: (c) => speaker(c, false), outside: (c) => speaker(c, true), steps: tray, flash: beam, door1: (c) => { text(c, 'Å', -0.3, 0.62); text(c, 'Dør 1', 0.32, 0.36); }, force: lines(0.72, 'Å'),
  armUp: (c) => { text(c, 'OPP', -0.72, 0.36); pantograph(c, 0.5, 1); }, armDown: (c) => { text(c, 'NED', -0.72, 0.36); pantograph(c, 0.5, -1); }, wire: lines(0.36, '600 V', 'LINJE', 'SPENN'), breakerIn: lines(0.44, 'INN', 'A'), breakerOut: lines(0.44, 'UT', 'A'), converterIn: lines(0.42, 'INN', 'OMF'), converterOut: lines(0.42, 'UT', 'OMF'),
  halfFan: (c) => { ring(c, 0, -0.28, 0.42); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; c.beginPath(); c.moveTo(0, -0.28); c.arc(0, -0.28, 0.42, a - 0.35, a + 0.35); c.fill(); } text(c, 'VIFTE', 0.42, 0.34); text(c, '1/2', 0.78, 0.34); },
  fan: lines(0.36, 'VARME', 'KNE', 'FOT'), warmth: lines(0.36, 'KUPÉ', 'VARME'), halfLight: lines(0.36, 'KUPÉ', '1/2', 'LYS'), warmSteps: lines(0.34, 'VARME', 'SAND', 'STIGTR.'), defrost: lines(0.36, 'VARME', 'RUTER', 'SPEIL'), saloon: lines(0.4, 'KUPÉ', 'LYS'),
  rearDesk: lines(0.36, 'ÅPNE', 'R-PULT'), cutOut: lines(0.34, 'FRA-', 'KOPLING'), doorSignal: lines(0.32, 'DØR-', 'SIGNAL', 'UTKOPLET'), recorder: lines(0.32, 'FART-', 'SKRIVER', 'UTK.'),
  guard: (c) => { c.save(); c.translate(0, -0.45); c.rotate(-Math.PI / 2); arrow(c, 1, 0, 0.42); c.restore(); line(c, -0.45, 0.1, 0.2, 0.42); line(c, -0.5, 0.1, 0.45, 0.1, 0.45, -0.2); c.setLineDash([0.12, 0.09]); line(c, -0.5, 0.55, 0.5, 0.55); c.setLineDash([]); },
  extraHeat1: lines(0.46, 'VARME', '1'), extraHeat2: lines(0.46, 'VARME', '2'),
  foldRight: (c) => { c.strokeRect(0.05, -0.62, 0.36, 0.7); c.strokeRect(-0.48, 0.12, 0.18, 0.5); line(c, -0.3, 0.3, 0.05, -0.2); },
};
/** The glass of the caps, dark and lit. */
const GLASS: Record<string, readonly [dark: string, lit: string]> = {
  maroon: ['#4a1a22', '#ff3a2c'], red: ['#b9332a', '#ff5a40'], orange: ['#cf4a26', '#ff8a4a'], yellow: ['#c9bd3a', '#fff25a'], blue: ['#2c52a0', '#6cabff'], green: ['#2d7f70', '#59ffb0'], white: ['#aeb5bb', '#ffffff'], black: ['#1d2124', '#30363a'],
};
export function cap(c: C, [x, y, w]: Rect, k: Item, lit: boolean): boolean {
  if (k.face === 'extra') return false;
  const [dark, bright] = GLASS[k.colour!], hex = lit && k.colour !== 'black' ? bright : k.id === 'door5' ? '#4e5a66' : dark;
  if (k.id.startsWith('lowSand')) { // a small round diode in the plate
    c.fillStyle = '#23282b'; c.fillRect(x, y, w, w); disc(c, x + w / 2, y + w / 2, w * 0.36, '#0c0e0f'); disc(c, x + w / 2, y + w / 2, w * 0.28, lit ? '#ff3b26' : '#5a1a18'); disc(c, x + w * 0.43, y + w * 0.42, w * 0.09, lit ? '#ffd9c8' : '#8d4a44');
    return true;
  }
  c.save(); c.beginPath(); c.rect(x, y, w, w); c.clip(); c.fillStyle = hex; c.fillRect(x, y, w, w); c.translate(x + w / 2, y + w / 2); c.scale(w / 2, w / 2);
  if (lit && k.colour !== 'black') { const g = c.createRadialGradient(0, 0, 0, 0, 0, 0.9); g.addColorStop(0, 'rgb(255 255 255 / .75)'); g.addColorStop(0.55, 'rgb(255 255 255 / .12)'); g.addColorStop(1, 'rgb(0 0 0 / .12)'); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); }
  c.fillStyle = c.strokeStyle = (k.colour === 'maroon' || k.colour === 'blue' || k.id === 'door5') && !(lit && k.colour === 'blue') ? '#e6e2de' : '#23282b'; c.lineWidth = k.face === 'over' ? 0.06 : 0.075; c.lineJoin = 'round';
  const words = /^fault(\d+)$/.exec(k.id); if (words) FAULTS[Number(words[1]) - 1].forEach((t, i, all) => text(c, t, (i - (all.length - 1) / 2) * 0.34, 0.27)); else SIGNS[k.id]?.(c);
  c.restore();
  return true;
}

const FAULTS = [['MOTOR', 'OVERV. I'], ['GLIDE-', 'BESK.', 'DEFEKT'], ['BREMSE-', 'FEIL 1'], ['MOTOR', 'OVERV. II'], [], ['BREMSE-', 'FEIL 2'], ['ELEK-', 'TRONIKK', 'SPENN'], ['START-', 'SPERRE'], ['BREMSE-', 'FEIL 3'], ['FJÆRKR.', 'BREMS', 'NØDUTL.'], [], ['REDN.-', 'SKJERM'],
  ['NØDUTL.', 'A-BOGGI'], ['SKINNE-', 'BREMS', 'DEFEKT'], ['KOBL.', 'KONT.'], ['NØDUTL.', 'L-BOGGI'], ['NETT-', 'KOND.'], [], ['NØDUTL.', 'B-BOGGI'], [], ['VIFTE-', 'FEIL']];

export const print: DeskPlan['print'] = (on, c, say, p) => {
  const main = p.faces.main, mm = (x: number, y: number) => on('main', (x + 443) / 1000 / main.w, (y + 35) / 1000 / main.h), [, , px] = mm(0, 0), k = px / 1000;
  { // the sheen on the worn paint, the blank plate where the sign box was, and what is left of a torn label
    const wear = (x: number, y: number, r: number, a: number) => { const [X, Y] = mm(x, y), g = c.createRadialGradient(X, Y, 0, X, Y, r * k); g.addColorStop(0, `rgb(120 150 168 / ${a})`); g.addColorStop(1, 'rgb(120 150 168 / 0)'); c.save(); c.beginPath(); c.rect(...main.art); c.clip(); c.fillStyle = g; c.fillRect(X - r * k, Y - r * k, 2 * r * k, 2 * r * k); c.restore(); };
    wear(20, 40, 120, 0.2); wear(120, 40, 110, 0.2); wear(60, 128, 90, 0.16); wear(-60, 128, 70, 0.2); wear(-330, 85, 120, 0.1);
    const [x, y] = mm(-51, -20); c.strokeStyle = '#0a0c0d'; c.lineWidth = 2.4; c.strokeRect(x, y, 102 * k, 40 * k); c.strokeStyle = 'rgb(190 210 220 / .16)'; c.lineWidth = 1; c.strokeRect(x + 2, y + 2, 102 * k, 40 * k);
    c.strokeStyle = 'rgb(200 210 214 / .35)'; line(c, ...[...mm(12, 31).slice(0, 2), ...mm(38, 39).slice(0, 2)]);
    const [a, b] = mm(150, 36); c.fillStyle = 'rgb(150 172 186 / .55)'; c.beginPath(); c.ellipse(a, b, 15 * k, 8 * k, 0.1, 0, 7); c.fill();
  }
  { const [x, y] = mm(-106, -25); c.fillStyle = '#050606'; c.beginPath(); c.ellipse(x, y, 7 * k, 4 * k, 0, 0, 7); c.fill(); c.fillStyle = '#23282b'; for (let i = -2; i <= 2; i++) c.fillRect(x + i * 2.2 * k - 1, y - 2 * k, 2, 4 * k); }
  { // the plates of the two switches: white with a frame, and bare metal
    const plate = (x: number, y: number, w: number, hex: string, words: readonly (readonly [string, number, number, number])[]) => { const [X, Y] = mm(x, y); c.fillStyle = hex; c.fillRect(X - (w / 2) * k, Y - (w / 2) * k, w * k, w * k); for (const [t, dx, dy, size] of words) word(c, t, X + dx * k, Y + dy * k, size * k, '#33383a', 'center', 600); };
    plate(101, 74.5, 50, '#dfe7ea', []); plate(165, 76.7, 58, '#b8b4a8', []);
    const [x, y] = mm(101, 104); word(c, 'FULLT FRONTLYS', x, y, 5 * k, '#aab4b8'); const [u, v] = mm(165, 113); word(c, 'VISKERE  SPYLERE', u, v, 5 * k, '#aab4b8');
  }
  { // the block of the controller: the slot, the scale beside it, and the places of the direction lever
    const f = p.faces.shelf, [ox, oy, q] = on('shelf', 0, 0), at = (x: number, z: number): [number, number] => [ox + (x + 0.53) * q, oy + (z + 0.7) * q]; c.fillStyle = '#17191b'; c.fillRect(...f.art);
    const [x, y] = at(-0.37, -0.48); c.fillStyle = '#050606'; c.fillRect(x - 0.007 * q, y - 0.05 * q, 0.014 * q, 0.1 * q); c.fillStyle = '#e4e7e6'; const m = q / 1000;
    for (const s of [-1, 1]) { path(c, x + 24 * m, y + s * 9 * m, x + 24 * m, y + s * 42 * m, x + 36 * m, y + s * 42 * m); c.closePath(); c.fill(); c.fillRect(x + 24 * m, y + s * 48 * m - 2.5 * m, 12 * m, 5 * m); }
    word(c, 'KJØR', x + 30 * m, y - 60 * m, 9 * m, '#e4e7e6'); word(c, '0', x + 32 * m, y, 10 * m, '#e4e7e6'); word(c, 'BREMS', x + 30 * m, y + 60 * m, 9 * m, '#e4e7e6');
    const [a, b] = at(-0.42, -0.655); for (const [t, dx, dz] of [['0', -34, 2], ['I', -24, -24], ['F', 2, -34], ['B', 28, -24]] as const) word(c, t, a + dx * m, b + dz * m, 11 * m, '#e4e7e6');
  }
  { // the console: two round black openings, and the ring of the air gauge
    const f = p.faces.console, [ox, oy, q] = on('console', 0, 0), at = (x: number, z: number): [number, number] => [ox + (x + 0.53) * q, oy + (z + 0.37) * q]; c.fillStyle = '#17191b'; c.fillRect(...f.art);
    for (const z of [-0.341, -0.265]) { const [x, y] = at(-0.487, z); disc(c, x, y, 0.034 * q, '#2c3134'); disc(c, x, y, 0.03 * q, '#050606'); }
    c.strokeStyle = '#33393c'; c.lineWidth = 2; for (const z of [-0.215, -0.03]) line(c, ...at(-0.53, z), ...at(-0.31, z));
  }
  { // the end of the console: the panel for low sand, with a letter for each bogie, the plate of the extra heater, and the well for a bottle
    const f = p.faces.rear, [ox, oy, q] = on('rear', 0, 0), m = q / 1000, at = (x: number, z: number): [number, number] => [ox + (x + 0.53) * q, oy + (z - REAR.z + REAR.long / 2) * q]; c.fillStyle = '#17191b'; c.fillRect(...f.art);
    const [x, y] = at(...REAR.sand); c.fillStyle = '#23282b'; c.fillRect(x - 25 * m, y - 28 * m, 50 * m, 56 * m); word(c, 'LAVT SANDNIVÅ', x, y - 22.5 * m, 5.6 * m, '#e4e7e6', 'center', 700, 44 * m);
    for (const [i, t] of [...'ALB'].entries()) word(c, t, x - 20 * m, y + ((i - 1) * 14.5 + 3) * m, 6.5 * m, '#e4e7e6', 'center', 700);
    const [a, b] = at(...REAR.heat); c.fillStyle = '#23282b'; c.fillRect(a - 58 * m, b - 23 * m, 116 * m, 46 * m); word(c, 'TILLEGGSVARME', a, b - 18 * m, 5.4 * m, '#c9cfd1', 'center', 600);
    const [u, v] = at(-0.41, REAR.bottle); disc(c, u, v, 36 * m, '#040505');
  }
  { // the plate of the motor selector
    const f = p.faces.motor, [x, y, q] = on('motor', 0.5, 0.5), m = q / 1000; c.fillStyle = '#1b1e20'; c.fillRect(...f.art); c.strokeStyle = '#5d676c'; c.lineWidth = 2; c.strokeRect(f.art[0] + 4, f.art[1] + 4, f.art[2] - 8, f.art[3] - 8);
    for (const [t, dx, dy] of [['0', 0, -21], ['1', 19, -12], ['2', 19, 13], ['1–2', 0, 21.5]] as const) word(c, t, x + dx * m, y + dy * m, 8 * m, '#e4e7e6', 'center', 700);
  }
  { // the sign to the passengers
    const [x, y, w, h] = p.faces.sign.art, k = h / 158, px = (v: number) => x + v * (w / 373); c.fillStyle = '#1b2130'; c.fillRect(x, y, w, h);
    c.save(); c.beginPath(); c.rect(x, y, w, 9 * k); c.clip(); c.fillStyle = '#e9e9e3'; for (let v = -10; v < 373; v += 22.4) { path(c, px(v + 9), y, px(v + 19), y, px(v + 10), y + 9 * k, px(v), y + 9 * k); c.fill(); } c.restore();
    for (const [t, v, size, bold] of [['Vennligst ikke forstyrr', 37, 25, 1], ['føreren under kjøring', 67, 25, 1], ['Please do not disturb the', 94, 21, 0], ['driver while driving', 117, 21, 0]] as const) word(c, t, x + w / 2, y + v * k, size * k, bold ? '#f1f1ea' : '#c3c5c4', 'center', bold ? 600 : 400, w * 0.8);
  }
  number(c, '', p);
  void say;
};

/** The car's number above the windscreen, on its strip of tape: each tram has its own. */
export function number(c: C, fleet: string, p: DeskPlan): void {
  const [x, y, w, h] = p.faces.number.art; c.fillStyle = '#d0d0c8'; c.fillRect(x, y, w, h); // the light front, at the round corners
  c.fillStyle = '#a5a092'; c.beginPath(); c.roundRect(x, y, w, h, h * 0.08); c.fill();
  word(c, `VOGN NR. ${fleet}`.trim(), x + w * 0.055, y + h * 0.53, h * 0.71, '#17181a', 'left', 700, w * 0.89);
}

/** 7: black, with yellow figures for tens of km/h. The limit is marked on the rim, as no screen here shows it. */
export function speed(c: C, [x, y, w]: Rect, tram: Tram, limit: number): void {
  const cx = x + w / 2, cy = y + w / 2, r = w / 2 - 6, angle = (v: number) => Math.PI * (0.78 + (Math.max(0, Math.min(80, v)) / 80) * 1.44), ink = '#e8c93a';
  c.fillStyle = '#0b0c0d'; c.fillRect(x, y, w, w);
  for (let v = 0; v <= 80; v += 2) { const a = angle(v), big = v % 10 === 0; c.strokeStyle = ink; c.lineWidth = big ? 5 : 2; line(c, cx + Math.cos(a) * r * (big ? 0.86 : 0.91), cy + Math.sin(a) * r * (big ? 0.86 : 0.91), cx + Math.cos(a) * r * 0.97, cy + Math.sin(a) * r * 0.97); if (big) word(c, String(v / 10), cx + Math.cos(a) * r * 0.7, cy + Math.sin(a) * r * 0.7, w * 0.105, ink, 'center', 700); }
  word(c, 'km/h', cx, cy + r * 0.72, w * 0.07, ink, 'center', 600); word(c, 'x 10', cx, cy + r * 0.9, w * 0.045, ink);
  c.fillStyle = '#ff8a1c'; { const a = angle(limit); path(c, cx + Math.cos(a) * r * 0.88, cy + Math.sin(a) * r * 0.88, cx + Math.cos(a - 0.05) * r * 1.01, cy + Math.sin(a - 0.05) * r * 1.01, cx + Math.cos(a + 0.05) * r * 1.01, cy + Math.sin(a + 0.05) * r * 1.01); c.fill(); }
  c.fillStyle = '#17191b'; c.fillRect(cx - w * 0.12, cy + r * 0.36, w * 0.24, w * 0.07); word(c, (Math.max(0, tram.s) / 1000).toFixed(1).padStart(6, '0'), cx, cy + r * 0.36 + w * 0.037, w * 0.055, '#e6e8e6', 'center', 600);
  const a = angle(tram.kmh), s = Math.sin(a), k = Math.cos(a); c.fillStyle = '#f4f5f2'; path(c, cx + k * r * 0.86, cy + s * r * 0.86, cx - k * r * 0.12 - s * r * 0.03, cy - s * r * 0.12 + k * r * 0.03, cx - k * r * 0.12 + s * r * 0.03, cy - s * r * 0.12 - k * r * 0.03); c.fill(); disc(c, cx, cy, r * 0.1, '#1b1e20');
}
/** 6: the battery's volts, on a quarter of a circle. */
export function volts(c: C, [x, y, w]: Rect, tram: Tram): void {
  const cx = x + w * 0.84, cy = y + w * 0.82, r = w * 0.7, angle = (v: number) => Math.PI * (1 + Math.max(0, Math.min(40, v)) / 80);
  c.fillStyle = '#0d0e0f'; c.fillRect(x, y, w, w); c.strokeStyle = '#e9ebe8'; c.lineWidth = 2; ring(c, cx, cy, r, Math.PI, Math.PI * 1.5);
  for (let v = 0; v <= 40; v += 5) { const a = angle(v), big = v % 10 === 0; c.lineWidth = big ? 3 : 1.5; line(c, cx + Math.cos(a) * r * (big ? 0.86 : 0.92), cy + Math.sin(a) * r * (big ? 0.86 : 0.92), cx + Math.cos(a) * r, cy + Math.sin(a) * r); if (big) word(c, String(v), cx + Math.cos(a) * r * 0.7, cy + Math.sin(a) * r * 0.7, w * 0.1, '#e9ebe8'); }
  word(c, 'V', x + w * 0.62, y + w * 0.68, w * 0.13, '#e9ebe8');
  const a = angle(tram.powered ? 27.5 - Math.max(0, tram.effort) * 0.8 : 24); c.strokeStyle = '#f4f5f2'; c.lineWidth = 3.4; line(c, cx, cy, cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95); disc(c, cx, cy, w * 0.05, '#2a2e30');
}
/** The double air gauge on the console: black for the main tank, red for what holds the brakes off. */
export function air(c: C, [x, y, w]: Rect, tram: Tram): void {
  const cx = x + w / 2, cy = y + w / 2, r = w / 2 - 3, angle = (v: number) => Math.PI * (0.75 + (v / 12) * 1.5); c.fillStyle = '#111'; c.fillRect(x, y, w, w); disc(c, cx, cy, r, '#e9e8df');
  for (let v = 0; v <= 12; v++) { const a = angle(v), big = v % 2 === 0; c.strokeStyle = '#1b1d1e'; c.lineWidth = big ? 3 : 1.5; line(c, cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82, cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95); if (big) word(c, String(v), cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, w * 0.1, '#1b1d1e'); }
  word(c, 'bar', cx, cy + r * 0.66, w * 0.09, '#1b1d1e');
  const off = !danger(tram) && !(tram.holding ?? tram.v === 0); for (const [v, hex] of [[off ? 7.5 : 0.2, '#c5281c'], [9, '#1b1d1e']] as const) { const a = angle(v); c.strokeStyle = hex; c.lineWidth = 4; line(c, cx, cy, cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86); } disc(c, cx, cy, r * 0.1, '#1b1d1e');
}
