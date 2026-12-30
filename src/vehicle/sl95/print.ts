/** What is printed on the SL95's desk: the panels and the shelf, the signs on switches and lamps as the drivers' manual draws them, and the faces of the instruments. */
import type { Tram } from '../../sim/tram';
import type { Rect } from '../cab/layout';
import type { DeskPlan, Item } from '../old/desk';
import { disc, gauge, word } from '../old/print';

type C = CanvasRenderingContext2D;
const path = (c: C, ...p: number[]) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); };
const line = (c: C, ...p: number[]) => { path(c, ...p); c.stroke(); };
const fill = (c: C, ...p: number[]) => { path(c, ...p); c.closePath(); c.fill(); };
const loop = (c: C, ...p: number[]) => { path(c, ...p); c.closePath(); c.stroke(); };
const ring = (c: C, x: number, y: number, r: number, a = 0, b = 7) => { c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
const dot = (c: C, x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const text = (c: C, t: string, y: number, size: number, x = 0) => word(c, t, x, y, size, c.fillStyle as string, 'center', 800, 2);
/** One leaf of a door with its window. */
const leaf = (c: C, x: number, w = 0.42, h = 1.3) => { c.strokeRect(x - w / 2, -h / 2, w, h); c.strokeRect(x - w * 0.28, -h * 0.4, w * 0.56, h * 0.38); };
const doors = (c: C, x = 0, w = 0.42, h = 1.3) => { leaf(c, x - w * 0.56, w, h); leaf(c, x + w * 0.56, w, h); };
const arrow = (c: C, s: number, x = 0, y = 0, k = 1) => fill(c, x + s * 0.7 * k, y, x + s * 0.1 * k, y - 0.42 * k, x + s * 0.1 * k, y - 0.17 * k, x - s * 0.6 * k, y - 0.17 * k, x - s * 0.6 * k, y + 0.17 * k, x + s * 0.1 * k, y + 0.17 * k, x + s * 0.1 * k, y + 0.42 * k);
const lampSign = (c: C, y: number, low: boolean) => { c.beginPath(); c.moveTo(-0.1, y - 0.3); c.bezierCurveTo(-0.75, y - 0.3, -0.75, y + 0.3, -0.1, y + 0.3); c.closePath(); c.stroke(); for (const k of [-0.24, 0, 0.24]) line(c, 0.08, y + k, 0.7, y + k + (low ? 0.14 : 0)); };
const wiper = (c: C, y: number, drops: boolean) => { c.beginPath(); c.moveTo(-0.75, y - 0.12); c.quadraticCurveTo(0, y - 0.5, 0.75, y - 0.12); c.lineTo(0.5, y + 0.3); c.quadraticCurveTo(0, y + 0.08, -0.5, y + 0.3); c.closePath(); c.stroke(); line(c, 0.12, y + 0.2, -0.28, y - 0.24); if (drops) for (const x of [-0.5, 0, 0.5]) dot(c, x, y + 0.48, 0.07); };
const openShut = (c: C) => { for (const s of [-1, 1]) loop(c, s * 0.12, -0.75, s * 0.12, -0.2, s * 0.55, -0.48); line(c, -0.7, 0, 0.7, 0); for (const s of [-1, 1]) loop(c, s * 0.55, 0.2, s * 0.55, 0.75, s * 0.12, 0.48); };
const mirror = (c: C, s: number) => { c.strokeRect(s * 0.3 - 0.2, -0.62, 0.4, 1.0); line(c, -s * 0.75, 0.7, s * 0.7, 0.7); line(c, -s * 0.65, -0.1, -s * 0.1, -0.1); fill(c, s * 0.02, -0.1, -s * 0.25, -0.3, -s * 0.25, 0.1); line(c, s * 0.3, -0.62, s * 0.3, -0.85, -s * 0.2, -0.85); };
const feet = (c: C) => { c.strokeRect(-0.7, -0.5, 1.4, 0.9); for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 0.26, -0.16, 0.15, 0.24, s * 0.2, 0, 7); c.fill(); dot(c, s * 0.2, 0.22, 0.1); } };
const pane = (c: C) => { c.strokeRect(-0.65, -0.5, 1.3, 0.75); for (const x of [-0.4, 0, 0.4]) { line(c, x, 0.32, x, 0.75); fill(c, x - 0.12, 0.5, x + 0.12, 0.5, x, 0.28); } };
const lampOver = (c: C) => { ring(c, 0, -0.25, 0.42); dot(c, 0, -0.25, 0.12); for (const a of [-0.55, -0.2, 0.2, 0.55]) line(c, Math.sin(a) * 0.55, -0.25 + Math.cos(a) * 0.55, Math.sin(a) * 1.15, -0.25 + Math.cos(a) * 1.05); };
const points = (c: C) => { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.1, 0.8); c.quadraticCurveTo(s * 0.12, 0, s * 0.62, -0.7); c.stroke(); } line(c, -0.26, 0.8, -0.26, 0.1, -0.05, -0.7); line(c, 0.26, 0.8, 0.26, 0.1, 0.05, -0.7); };
const pram = (c: C, k = 1) => { c.save(); c.scale(k, k); c.beginPath(); c.moveTo(-0.65, -0.1); c.lineTo(0.55, -0.1); c.quadraticCurveTo(0.5, 0.35, 0, 0.38); c.quadraticCurveTo(-0.5, 0.35, -0.65, -0.1); c.fill(); c.beginPath(); c.moveTo(-0.05, -0.18); c.lineTo(-0.05, -0.7); c.quadraticCurveTo(-0.6, -0.65, -0.65, -0.18); c.fill(); line(c, 0.5, -0.1, 0.72, -0.5, 0.92, -0.5); for (const x of [-0.38, 0.32]) ring(c, x, 0.62, 0.17); c.restore(); };
const speaker = (c: C, s: number, y: number) => { loop(c, -s * 0.5, y - 0.15, -s * 0.15, y - 0.15, s * 0.3, y - 0.36, s * 0.3, y + 0.36, -s * 0.15, y + 0.15, -s * 0.5, y + 0.15); };
const byHand = (n: number) => (c: C) => { c.save(); c.translate(0, -0.38); doors(c, 0, 0.36, 0.8); c.restore(); text(c, String(n), 0.28, 0.42); line(c, -0.7, 0.68, 0.7, 0.68); for (const s of [-1, 1]) fill(c, s * 0.85, 0.68, s * 0.5, 0.5, s * 0.5, 0.86); };

/** On the rockers and the round buttons, in a circle of radius 1. */
const SIGNS: Record<string, (c: C) => void> = {
  test: (c) => { text(c, 'LAMPE', -0.28, 0.56); text(c, 'TEST', 0.32, 0.56); }, foldRight: (c) => mirror(c, 1), foldLeft: (c) => mirror(c, -1),
  head: (c) => { c.beginPath(); c.moveTo(-0.05, -0.5); c.bezierCurveTo(-0.85, -0.5, -0.85, 0.5, -0.05, 0.5); c.closePath(); c.stroke(); for (const y of [-0.4, -0.13, 0.13, 0.4]) line(c, 0.12, y, 0.75, y); },
  light: lampOver, steps: lampOver, defrost: (c) => { c.strokeRect(-0.75, -0.45, 1.5, 0.9); for (const x of [-0.45, -0.15, 0.15, 0.45]) line(c, x, -0.45, x, 0.45); },
  climate: (c) => { ring(c, 0, -0.42, 0.2); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; line(c, Math.cos(a) * 0.29, -0.42 + Math.sin(a) * 0.29, Math.cos(a) * 0.42, -0.42 + Math.sin(a) * 0.42); } line(c, -0.6, 0.12, 0.6, 0.12); for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; line(c, Math.cos(a) * 0.3, 0.55 + Math.sin(a) * 0.3, -Math.cos(a) * 0.3, 0.55 - Math.sin(a) * 0.3); } },
  power: (c) => { line(c, -0.75, -0.55, 0.75, -0.55); line(c, -0.45, -0.3, 0.45, -0.3); loop(c, -0.45, -0.3, -0.8, 0.12, 0, 0.62, 0.8, 0.12, 0.45, -0.3); }, foot: (c) => { feet(c); fill(c, 0, -0.95, 0.2, -0.65, -0.2, -0.65); fill(c, 0, 0.88, 0.2, 0.58, -0.2, 0.58); },
  hazard: (c) => { loop(c, 0, -0.85, 0.5, -0.1, -0.5, -0.1); text(c, 'VARSEL', 0.22, 0.4); text(c, 'LYS', 0.66, 0.4); }, intercom: (c) => { text(c, 'INTER', -0.28, 0.56); text(c, 'COM', 0.32, 0.56); },
  warmMirrors: (c) => { for (const s of [-1, 1]) { c.strokeRect(s * 0.38 - 0.24, -0.5, 0.48, 1.15); path(c); for (let y = -0.35; y <= 0.55; y += 0.1) c.lineTo(s * 0.38 + (Math.round(y * 10) % 2 ? 0.12 : -0.12), y); c.stroke(); line(c, s * 0.38, -0.5, s * 0.38, -0.8); } }, warmFoot: (c) => { feet(c); for (const x of [-0.35, 0, 0.35]) line(c, x, 0.5, x, 0.92); },
  forceLeft: openShut, forceRight: openShut, fan: pane, pointsHere: points, pointsToo: points,
  release: (c) => { line(c, -0.75, -0.15, 0.75, -0.15); c.strokeRect(-0.16, -0.7, 0.32, 1.1); line(c, -0.45, 0.62, 0.45, 0.62); for (const s of [-1, 1]) fill(c, s * 0.7, 0.62, s * 0.35, 0.42, s * 0.35, 0.82); },
  lock: (c) => { c.save(); c.translate(0, -0.3); doors(c, 0, 0.4, 0.95); c.restore(); line(c, 0.7, 0.6, -0.4, 0.6); fill(c, -0.8, 0.6, -0.35, 0.38, -0.35, 0.82); }, door2: byHand(2), door3: byHand(3), door4: byHand(4),
  interval: (c) => { wiper(c, -0.42, false); wiper(c, 0.38, true); }, wiper: (c) => { wiper(c, -0.42, false); wiper(c, 0.38, true); }, outside: (c) => { speaker(c, 1, -0.45); speaker(c, -1, 0.45); }, radio: (c) => { line(c, 0, 0.8, 0, -0.1); line(c, -0.45, -0.75, 0, -0.1, 0.45, -0.75); line(c, 0, -0.1, 0, -0.8); },
  beam: (c) => { lampSign(c, -0.42, false); lampSign(c, 0.42, true); }, pa: (c) => { loop(c, -0.4, -0.6, 0.4, -0.6, 0.72, 0.1, -0.72, 0.1); c.strokeRect(-0.72, 0.22, 1.44, 0.3); }, door1: (c) => { text(c, 'DØR 1', 0.05, 0.62); },
  turnLeft: (c) => arrow(c, -1), turnRight: (c) => arrow(c, 1), doorsLeft: (c) => { arrow(c, -1, 0, 0.2, 0.9); text(c, 'F', -0.5, 0.6); }, doorsRight: (c) => { arrow(c, 1, 0, 0.2, 0.9); text(c, 'F', -0.5, 0.6); },
  dead: (c) => { text(c, '750 V', 0, 0.66); line(c, -0.85, 0.35, 0.85, -0.35); line(c, -0.85, -0.35, 0.85, 0.35); }, doorSignal: (c) => { text(c, 'DØRS.', -0.28, 0.52); text(c, 'UTK.', 0.32, 0.52); }, tcu: (c) => { text(c, 'GLIR-', -0.28, 0.5); text(c, 'SLURER', 0.32, 0.5); },
  wheelchair: (c) => { dot(c, -0.12, -0.72, 0.14); line(c, -0.12, -0.5, -0.05, 0.05, 0.42, 0.05, 0.62, 0.6); ring(c, -0.08, 0.35, 0.42, 0.2, 4.2); }, warn: (c) => { loop(c, 0, -0.8, 0.9, 0.7, -0.9, 0.7); line(c, 0, -0.3, 0, 0.22); dot(c, 0, 0.46, 0.09); },
  brake: (c) => { text(c, 'HOLDE', -0.28, 0.5); text(c, 'BREMS', 0.32, 0.5); }, pointsLit: points, high: (c) => lampSign(c, 0, false), ready: (c) => text(c, 'KLAR', 0, 0.62), stop: (c) => text(c, 'STOPP', 0, 0.58), pram: (c) => pram(c, 0.95), sos: (c) => text(c, 'SOS', 0.04, 1.1),
};
for (const s of ['Left', 'Right']) for (const i of [1, 2, 3, 4]) {
  const single = s === 'Left' ? i === 4 : i === 1; // the front door of either end is a single one
  SIGNS[`open${s}${i}`] = (c) => (single ? leaf(c, 0) : doors(c));
  SIGNS[`out${s}${i}`] = (c) => { if (single) leaf(c, 0); else doors(c); line(c, -0.75, -0.7, 0.75, 0.7); line(c, -0.75, 0.7, 0.75, -0.7); };
}
/** The lamps' glass, dark and lit. */
const RED = ['#8a2838', '#ff3f36'], YELLOW = ['#b7a628', '#fff04c'], WHITE = ['#8d9393', '#ffffff'], BLUE = ['#27509c', '#5a9dff'], OLIVE = ['#5a582c', '#f4ea52'];
const GLASS: Record<string, readonly string[]> = {
  turnLeft: ['#27355f', '#5a9dff'], turnRight: BLUE, high: BLUE, doorsLeft: WHITE, doorsRight: RED, dead: RED, doorSignal: RED, tcu: WHITE, wheelchair: ['#74793a', '#e3ec58'], warn: WHITE, brake: RED, pointsLit: ['#b8541f', '#ff9a3c'], ready: ['#24814a', '#4bff90'], sos: RED,
  openLeft4: OLIVE, openRight4: OLIVE, door1: ['#d29a1c', '#ffc93a'], pointsHere: ['#c9bfae', '#fff6e2'], pointsToo: ['#c4a27c', '#ffe9c8'],
};

export function cap(c: C, [x, y, w]: Rect, k: Item, lit: boolean): boolean {
  const sign = SIGNS[k.id]; if (!sign) return false;
  const put = (at: number, size: number, ink: string, thick = 0.13) => { c.save(); c.translate(0, at); c.scale(size, size); c.strokeStyle = c.fillStyle = ink; c.lineWidth = thick; c.lineJoin = 'round'; sign(c); c.restore(); };
  c.save(); c.beginPath(); c.rect(x, y, w, w); c.clip(); c.translate(x + w / 2, y + w / 2); c.scale(w / 2, w / 2);
  if (k.kind === 'rocker') { // the half that is down lies level and shines in the light of the window; the other one shows its dark side
    const [far, near] = lit ? ['#17191a', '#aab0b0'] : ['#b4baba', '#202324'], g = c.createLinearGradient(0, lit ? 0 : -1, 0, lit ? 1 : 0); g.addColorStop(0, lit ? '#8f9696' : '#c8cdcc'); g.addColorStop(1, lit ? '#c2c7c6' : '#969d9d');
    c.fillStyle = far; c.fillRect(-1, -1, 2, 1); c.fillStyle = near; c.fillRect(-1, 0, 2, 1); c.fillStyle = g; c.fillRect(-1, lit ? 0 : -1, 2, 1);
    c.fillStyle = 'rgb(0 0 0 / .35)'; c.fillRect(-1, -0.03, 2, 0.06);
    if (k.id === 'lock') { c.fillStyle = '#c8281c'; c.fillRect(-0.3, -0.16, 0.6, 0.14); }
    put(-0.5, 0.36, lit ? '#dfe4e3' : '#232728', 0.15);
  } else {
    const [off, on] = GLASS[k.id] ?? YELLOW, hex = lit ? on : off, wide = (k.w ?? 1) > 1.6 * (k.h ?? 1);
    c.fillStyle = hex; c.fillRect(-1, -1, 2, 2);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1.2); g.addColorStop(0, lit ? 'rgb(255 255 255 / .75)' : 'rgb(255 255 255 / .1)'); g.addColorStop(0.6, 'rgb(255 255 255 / 0)'); g.addColorStop(1, lit ? 'rgb(0 0 0 / 0)' : 'rgb(0 0 0 / .3)'); c.fillStyle = g; c.fillRect(-1, -1, 2, 2);
    put(0, wide ? 0.34 : k.round ? 0.62 : 0.72, k.round && k.id !== 'door1' && !lit ? 'rgb(60 50 40 / .45)' : 'rgb(14 14 14 / .85)', 0.12);
  }
  c.restore(); return true;
}

type On = (face: string, u: number, v: number) => [x: number, y: number, px: number];
export function print(on: On, c: C, word1: (t: string, x: number, y: number, size: number, align?: CanvasTextAlign) => void, p: DeskPlan): void {
  /** In a panel's own millimetres from the top left of its box. */
  const mm = (f: string) => { const [x, y, k] = on(f, 0, 0), s = k / 1000; return { s, at: (a: number, b: number): [number, number] => [x + a * s, y + b * s] }; };
  const screw = (f: string, a: number, b: number, bright = true) => { const { s, at } = mm(f), [x, y] = at(a, b); disc(c, x, y + 0.6 * s, 4.6 * s, 'rgb(0 0 0 / .5)'); disc(c, x, y, 4 * s, bright ? '#b9bdbc' : '#0c0d0e'); disc(c, x, y, 1.7 * s, bright ? '#2a2c2d' : '#33383a'); };
  const shade = (f: string, a: string, b: string) => { const { art: [x, y, w, h] } = p.faces[f], g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x, y, w, h); };
  const under = (f: string, a: number, b: number, w: number, h: number) => { const { s, at } = mm(f), [x, y] = at(a, b); c.save(); c.shadowColor = 'rgb(0 0 0 / .75)'; c.shadowBlur = 7; c.shadowOffsetY = 3; c.fillStyle = '#0c0d0e'; c.fillRect(x - (w * s) / 2, y - (h * s) / 2, w * s, h * s); c.restore(); };
  shade('middle', 'rgb(255 255 255 / .03)', 'rgb(0 0 0 / .25)'); shade('left', 'rgb(255 255 255 / .1)', 'rgb(255 255 255 / .02)'); shade('right', 'rgb(255 255 255 / .13)', 'rgb(255 255 255 / .03)');
  // The panels are black plates whose edges are worn bare, each held by a few screws.
  for (const f of ['left', 'right']) { const { s, at } = mm(f); c.beginPath(); for (const [x, y] of p.faces[f].outline!) c.lineTo(...at(x * 1000, y * 1000)); c.closePath(); c.strokeStyle = '#0d0e0f'; c.lineWidth = 7 * s; c.stroke(); c.strokeStyle = '#7f8586'; c.lineWidth = 2.2 * s; c.stroke(); }
  for (const [x, y] of [[487, 50], [386, 239], [25, 240]]) screw('left', x, y);
  for (const [x, y] of [[14, 34], [440, 268]]) screw('right', x, y); screw('right', 116, 268, false);
  for (const [x, y] of [[6, 7], [506, 7], [6, 182], [506, 182], [250, 50], [252, 178]]) screw('middle', x, y, false);
  // The pad for the mirrors, with its four arrows.
  { const { s, at } = mm('left'), [x, y] = at(117, 206); under('left', 117, 206, 54, 54); c.fillStyle = '#1b1d1e'; c.fillRect(x - 26 * s, y - 26 * s, 52 * s, 52 * s); c.strokeStyle = '#3d4244'; c.lineWidth = 1.5; c.strokeRect(x - 24 * s, y - 24 * s, 48 * s, 48 * s); c.strokeStyle = '#aab0b0';
    for (let i = 0; i < 4; i++) { c.save(); c.translate(x, y); c.rotate((i * Math.PI) / 2); path(c, 0, -21 * s, 7 * s, -14 * s, -7 * s, -14 * s); c.closePath(); c.stroke(); c.restore(); } }
  // Shade round the foot of the door handles and the red mushroom.
  for (const [f, x, y, r] of [['left', 303, 226, 24], ['right', 359, 241, 24], ['right', 282, 79, 29]] as const) { const { s, at } = mm(f), [a, b] = at(x, y), g = c.createRadialGradient(a, b, r * 0.6 * s, a, b, r * s); g.addColorStop(0, 'rgb(0 0 0 / .55)'); g.addColorStop(1, 'rgb(0 0 0 / 0)'); c.fillStyle = g; c.fillRect(a - r * s, b - r * s, 2 * r * s, 2 * r * s); }
  under('right', 216, 243, 36, 36);
  // The shelf: a black plate with a white line round it, two slots, and beside the controller's how far it goes.
  { const { s, at } = mm('shelf'), box = (x0: number, z0: number, x1: number, z1: number) => { const [a, b] = at(x0, z0), [d, e] = at(x1, z1); return [a, b, d - a, e - b] as const; }, slot = (x: number, z0: number, z1: number, w: number) => { const q = box(x - w / 2, z0, x + w / 2, z1); c.fillStyle = '#4b5052'; c.beginPath(); c.roundRect(q[0] - 3.4 * s, q[1] - 3.4 * s, q[2] + 6.8 * s, q[3] + 6.8 * s, 9 * s); c.fill(); c.fillStyle = '#030404'; c.beginPath(); c.roundRect(...q, 6 * s); c.fill(); };
    shade('shelf', '#2b2e30', '#1d1f21'); c.strokeStyle = '#a9aeae'; c.lineWidth = 1.6 * s; c.strokeRect(...box(3, 3, 374, 393));
    // From the plate's corner at x -0.640, z -0.607.
    slot(55, 187, 382, 11); slot(275, 127, 332, 13);
    c.strokeStyle = '#d9dddc'; c.lineWidth = 2.4 * s; const L = (...q: number[]) => { c.beginPath(); for (let i = 0; i < q.length; i += 2) c.lineTo(...at(q[i], q[i + 1])); c.stroke(); };
    L(309, 135, 297, 135, 297, 205); L(297, 170, 304, 170); L(297, 250, 297, 322, 309, 322); L(297, 286, 304, 286);
    for (const [t, z] of [['FAREBREMS', 124], ['FART', 153], ['0', 227], ['BREMS', 304], ['FAREBREMS', 334]] as const) word1(t, ...at(t === 'FAREBREMS' ? 296 : 313, z), 8.4 * s, 'left');
    for (const [t, z] of [['F', 200], ['1', 250], ['0', 305], ['B', 368]] as const) word1(t, ...at(38, z), 10 * s);
    for (const [x, z] of [[14, 14], [14, 383], [364, 383]]) screw('shelf', x, z); }
  { const { art: [x, y, w, h] } = p.faces.sill; c.fillStyle = '#7d8386'; c.fillRect(x, y, w, h); }
  // On the pillar.
  { const { art: [x, y, w, h] } = p.faces.name; c.fillStyle = '#3b3f41'; c.fillRect(x, y, w, h); word(c, 'Vogn SL95', x + 14, y + h * 0.5, 30, '#cfd3d2', 'left', 500); }
  for (const f of ['sheet', 'under', 'over']) { // forms to fill in, too small to read
    const { art: [x, y, w, h] } = p.faces[f]; c.fillStyle = '#e4e5e2'; c.fillRect(x, y, w, h); c.strokeStyle = '#8b8f90'; c.lineWidth = 1.4; const rows = f === 'sheet' ? 13 : 9, x0 = x + w * 0.09, x1 = x + w * 0.92;
    for (let i = f === 'sheet' ? 3 : 1; i < rows; i++) { const v = y + (h * i) / rows; line(c, x0, v, x1, v); if (i < rows - 1) for (let j = 0; j < 5; j++) { c.fillStyle = 'rgb(40 42 44 / .5)'; c.fillRect(x0 + 6 + (j * (x1 - x0)) / 5, v + h * 0.03, ((i * 37 + j * 61) % 40) + 16, h * 0.018); } }
    for (let j = 0; j <= 5; j += f === 'sheet' ? 1 : 2.5) line(c, x0 + ((x1 - x0) * j) / 5, y + (h * (f === 'sheet' ? 3 : 1)) / rows, x0 + ((x1 - x0) * j) / 5, y + (h * (rows - 1)) / rows);
    if (f === 'sheet') { word(c, 'Kontroll før kjøring', x0, y + h * 0.09, 15, '#35393b', 'left', 700); c.fillStyle = 'rgb(40 42 44 / .55)'; for (let i = 0; i < 2; i++) c.fillRect(x0, y + h * (0.155 + i * 0.045), w * (0.7 - i * 0.2), 3); }
  }
}

/** The speedometer: 0 to the left and a little down, 100 to the lower right, with a white ring. The limit is marked on the rim, as there is no other place that shows it. */
export function speed(c: C, rect: Rect, tram: Tram, limit: number): void {
  const [x, y, w] = rect, r = w / 2 - 3, cx = x + w / 2, cy = y + w / 2; c.fillStyle = '#0d0e0f'; c.fillRect(x, y, w, w);
  const angle = gauge(c, rect, { to: 100, step: 20, fine: 5, value: tram.kmh, unit: 'km/h', back: '#121415', ink: '#dfe3e1', needle: '#d8c98a', sweep: [Math.PI * 0.95, Math.PI * 2.22] });
  c.strokeStyle = '#c9cdcb'; c.lineWidth = r * 0.02; ring(c, cx, cy, r * 0.975); const a = angle(limit); c.fillStyle = '#ffb000'; c.beginPath(); c.moveTo(cx + Math.cos(a) * r * 0.84, cy + Math.sin(a) * r * 0.84); for (const e of [-0.06, 0.06]) c.lineTo(cx + Math.cos(a + e) * r * 0.97, cy + Math.sin(a + e) * r * 0.97); c.fill();
}
/** A white meter with its needle hinged under a black cover in the lower right corner; the scale goes from the foot on the left up to the right. */
function quarter(c: C, [x, y, w, h]: Rect, to: number, step: number, value: number, unit: string): void {
  c.save(); c.translate(x, y); c.scale(w / 53, h / 43); c.beginPath(); c.rect(0, 0, 53, 43); c.clip(); c.fillStyle = '#eceeea'; c.fillRect(0, 0, 53, 43);
  const cx = 44, cy = 35, r = 33, angle = (v: number) => Math.PI + (Math.max(0, Math.min(to, v)) / to) * (Math.PI / 2); c.strokeStyle = '#1b1d1e'; c.lineWidth = 0.7; ring(c, cx, cy, r, Math.PI, Math.PI * 1.5);
  for (let v = 0; v <= to + 1e-6; v += step / 4) { const q = angle(v), big = Math.abs(v / step - Math.round(v / step)) < 1e-6; c.lineWidth = big ? 0.8 : 0.4; line(c, cx + Math.cos(q) * r, cy + Math.sin(q) * r, cx + Math.cos(q) * (r - (big ? 4 : 2.4)), cy + Math.sin(q) * (r - (big ? 4 : 2.4))); if (big) word(c, String(Math.round(v * 100) / 100), cx + Math.cos(q) * (r - 8), cy + Math.sin(q) * (r - 8) - (v ? 0 : 1.4), 4.2, '#1b1d1e'); }
  word(c, unit, 5, 6, 7, '#1b1d1e', 'left', 700); const a = angle(value); c.strokeStyle = '#1b1d1e'; c.lineWidth = 1.1; line(c, cx, cy, cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
  c.fillStyle = '#dfe1dd'; c.fillRect(34, 27, 19, 16); c.strokeStyle = '#9da2a0'; c.lineWidth = 0.5; c.strokeRect(34, 27, 19, 16); disc(c, 44, 35, 4.4, '#17191a'); c.restore();
}
/** What the motors draw from the wire at 750 V, in kiloamperes, and what lights and heating take. */
export const amperes = (c: C, rect: Rect, tram: Tram): void => quarter(c, rect, 1.5, 0.5, tram.powered ? 0.04 + Math.min(tram.type.maxPower, Math.max(0, tram.effort) * tram.mass * (0.4 + tram.v)) / 750_000 / 0.85 : 0, 'kA');
/** The battery: charged at a little over 26 V while there is power. */
export const volts = (c: C, rect: Rect, tram: Tram): void => quarter(c, rect, 40, 10, tram.powered ? 26.8 : 24.2, 'V');
/** Compressed air, for the mirrors, the springs and the sand: 8 to 10 bar in traffic. */
export const air = (c: C, rect: Rect, tram: Tram): void => { const [x, y, w] = rect; c.fillStyle = '#0d0e0f'; c.fillRect(x, y, w, w); gauge(c, rect, { to: 12, step: 2, fine: 0.5, value: tram.sanding ? 8.4 : 8.9, unit: 'bar', back: '#eef0ec', ink: '#1b1d1e', needle: '#b3261c', sweep: [Math.PI * 0.75, Math.PI * 2.25] }); };
