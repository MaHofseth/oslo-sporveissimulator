/**
 * What is over the driver of the SL95: the panels under the ceiling. The drivers' manual (Førerhåndbok SL 95, 6.8 to 6.11, 8.1 and 10.2)
 * names their lamps and switches, and photographs in its part on the train protection show three of them; sizes are scaled from a circuit
 * breaker, which is 17.5 mm wide.
 *
 * - To the right over the windscreen, beside the mirror: the fault panel, and the small one for low sand.
 * - High on the wall behind, to the left: a cabinet with a row of circuit breakers, and over it the sealed switches and the train protection.
 * - Over the window to the left: the tram's own switches, for the breakers on the roof, the pantograph, the battery and the test.
 * - In front: the heating of the cab, and the light in the saloon. No picture shows these two groups, so their looks are guessed.
 *
 * What works is in controls.ts. Everything here is in the frame of the cab, and measures on a panel are in millimetres from its top left.
 */
import * as THREE from 'three';
import type { Pieces } from '../../breath';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Faults } from '../../sim/faults';
import type { Rect } from '../cab/layout';
import { at, flat, type Mesher } from '../mesh';
import { spot, type Item, type Plate } from '../old/desk';
import { disc, word } from '../old/print';

type C = CanvasRenderingContext2D;
type P3 = readonly [number, number, number];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), BLACK = '#141516', GREY = '#8f989d', PALE = '#a6aeb2', STEEL = '#c6cac9', CREAM = '#cfcbbd', INK = '#131516';

/** A panel whose foot goes from `a` to `b`, seen from its front, and whose side goes up to `up` from `a`. */
const leans = (a: P3, b: P3, up: P3, art: Rect): Plate => {
  const A = V(...a), x = V(...b).sub(A), y = V(...up).sub(A), w = x.length(), h = y.length(); x.normalize(); y.normalize();
  return { m: new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(A.addScaledVector(x, w / 2).addScaledVector(y, h / 2)), w, h, art, framed: false };
};
/** The cabinet behind, from the window's top to the ceiling: across from `x[0]` by the seat to `x[1]` by the side, and its three edges, each with height and depth. */
const CASE = { x: [-0.305, -0.855], foot: [2.505, 0.8], hinge: [2.665, 0.614], top: [2.738, 0.484] } as const;
const across = (low: readonly [number, number], high: readonly [number, number], art: Rect) => leans([CASE.x[0], ...low], [CASE.x[1], ...low], [CASE.x[0], ...high], art);
/** Hung under the ceiling in front and leaning towards the driver, no lower than the top of the windscreen as they see it. */
const hung = (x: number, z: number, yaw: number, w: number, h: number, art: Rect): Plate => ({ m: at(x, 2.702, z, 0, yaw).multiply(at(0, 0, 0, Math.PI / 4)), w, h, art, framed: false });
const beside = (p: Plate, dx: number, w: number, h: number, art: Rect): Plate => ({ m: p.m.clone().multiply(at(dx, 0, 0)), w, h, art, framed: false });
const FAULT = hung(0.325, -0.77, -0.24, 0.2, 0.1, [830, 1550, 300, 150]), LEFT = leans([-0.765, 2.622, 0.08], [-0.765, 2.622, -0.125], [-0.714, 2.673, 0.08], [0, 1782, 308, 108]);
export const ABOVE = {
  fault: FAULT, sand: beside(FAULT, -0.135, 0.06, 0.072, [1110, 1064, 90, 108]),
  strip: across(CASE.hinge, CASE.top, [0, 1550, 825, 223]), fuses: across(CASE.foot, CASE.hinge, [0, 1064, 1100, 480]),
  master: LEFT, front: beside(hung(-0.12, -0.8, 0.12, 0.2, 0.085, [320, 1782, 300, 128]), 0, 0.2, 0.085, [320, 1782, 300, 128]), rear: beside(LEFT, -0.1355, 0.05, 0.072, [1110, 1180, 75, 108]),
} satisfies Record<string, Plate>;
type Panel = keyof typeof ABOVE;
const on = (f: Panel, x: number, y: number) => ({ face: f, u: x / 1000 / ABOVE[f].w, v: y / 1000 / ABOVE[f].h });

/** The colours of the lamps when they are lit. Unlit all are nearly black, as in the photograph. */
const RED = '#ff4a3a', WHITE = '#fdfdf6', AMBER = '#ffc23a', BLUE = '#5f86ff';
/**
 * The fault panel as the manual draws it: four groups of four rows, by the words on each lamp. `why` is what lights it here: a cause that
 * the game knows, or a breaker or switch of these panels that is out. What has no `why` is never the matter in the game.
 */
interface Told { id: string; says: string[]; hex: string; group: number; row: number; col: 0 | 1 | -1; label: string; quiet?: true }
const T = (id: string, says: string, hex: string, group: number, row: number, col: 0 | 1 | -1, label: string, quiet?: true): Told => ({ id, says: says.split('/'), hex, group, row, col, label, ...(quiet && { quiet }) });
export const TOLD: readonly Told[] = [
  ...[1, 2, 3, 4].map((n) => T(`fBogie${n}`, `BREMSER LØSER/IKKE BOGGI ${n}`, RED, 0, n - 1, -1, `Bremser løser ikke, boggi ${n}: the brakes of bogie ${n} do not let go`)),
  ...[[3, 0, 0], [4, 0, 1], [1, 1, 0], [2, 1, 1]].map(([n, row, col]) => T(`fMotor${n}`, `MOTOR/OVERV./${n}`, WHITE, 1, row, col as 0 | 1, `Motorovervåker ${n}: fault in the motor control of bogie ${n}`)),
  ...[1, 2].map((n) => T(`fElec${n}`, `ELEKTR/${n}`, WHITE, 1, 2, (n - 1) as 0 | 1, `Elektronikkfeil ${n}: fault in computer ${n} that runs the tram`)),
  T('fAuto1', 'AUTOM/1+2', AMBER, 1, 3, 0, 'Automat 1+2: the main breakers are out, or there is no current'), T('fAuto2', 'AUTOM/3+4', AMBER, 1, 3, 1, 'Automat 3+4: the main breakers are out, or there is no current'),
  T('fBrake1', 'BREMSEFEIL 1', RED, 2, 0, -1, 'Bremsefeil 1: fault in the brake control'), T('fBrake2', 'BREMS/2', RED, 2, 1, 0, 'Brems 2: fault in the spring brakes'), T('fLoop', 'NØDBRE/SLØYFE', RED, 2, 1, 1, 'Nødbremssløyfe: the loop of the emergency brake is broken'),
  T('fConv1', 'OMFOR/1', WHITE, 2, 2, 0, 'Omformer 1: converter 1 gives no current'), T('fConv2', 'OMFOR/2', WHITE, 2, 2, 1, 'Omformer 2: converter 2 gives no current'),
  T('fAir', 'LUFTFJ/DEFEKT', WHITE, 2, 3, 0, 'Luftfjæring defekt: too little air in the springs'), T('fElBrake', 'EL/BREMS/FEIL', RED, 2, 3, 1, 'Elektrisk bremsefeil: the electric brake is weak or gone'),
  T('fLow', '600 V', BLUE, 3, 0, 0, '600 V: the tram is set for 600 V', true), T('fHigh', '750 V', BLUE, 3, 0, 1, '750 V: the tram is set for 750 V', true),
  T('fTrack1', 'SKINNE/BREMS/1 - 2', RED, 3, 1, 0, 'Skinnebremsfeil 1-2: the track brakes of bogies 1 and 2 have no current'), T('fTrack2', 'SKINNE/BREMS/3 - 4', RED, 3, 1, 1, 'Skinnebremsfeil 3-4: the track brakes of bogies 3 and 4 have no current'),
  T('fSandHeat', 'SAND/VARME', BLUE, 3, 2, 0, 'Sandvarme: the sand is being heated', true), T('fFootHeat', 'FOT/VARME', BLUE, 3, 2, 1, 'Fotvarme: the footboard is heated', true),
  T('fMirrorHeat', 'SPEIL/VARME', BLUE, 3, 3, 0, 'Speilvarme: the mirrors are heated', true), T('fPaneHeat', 'RUTE/VARME', BLUE, 3, 3, 1, 'Rutevarme: the windows are heated', true),
];
/** What each sandbox at this end is called: left and right, by bogie. */
const SAND = ['V1', 'H1', 'V2', 'H2', 'V4', 'H4'] as const;

/**
 * The circuit breakers from the left, as one stands before them. The first is that of the train protection, as an arrow in the manual
 * shows, and the fourth and the seventh are out in the photograph. The numbers and the names with a number are the manual's; which of the
 * others is where is guessed.
 */
export const FUSES = [
  { id: 'atp', says: 'ATP/HOVEDSIKR.', does: 'the train protection' }, { id: 'conv1', says: '5F01/OMFORMER 1', does: 'converter 1' }, { id: 'conv2', says: '5F02/OMFORMER 2', does: 'converter 2' },
  { id: 'doorSignal', says: '3F27/DØRSIGNAL', does: 'cuts out the door signal when it is in', out: true }, { id: 'track1', says: 'SKINNE-/BREMS 1-2', does: 'track brakes 1 and 2' }, { id: 'track2', says: 'SKINNE-/BREMS 3-4', does: 'track brakes 3 and 4' },
  { id: 'spare', says: 'RESERVE', does: 'not in use', out: true }, { id: 'brakes', says: '7F02/BREMSESTYR.', does: 'the brake control' }, { id: 'heads', says: 'HOVEDLYS', does: 'the headlights' }, { id: 'wipers', says: 'VINDUS-/VISKER', does: 'the wipers' },
  { id: 'cabLight', says: 'FØRERROMS-/LYS', does: 'the light in the cab' }, { id: 'paneHeat', says: 'RUTE-/VARME', does: 'the heating of the windows' }, { id: 'mirrorHeat', says: 'SPEIL-/VARME', does: 'the heating of the mirrors' }, { id: 'footHeat', says: 'FOT-/VARME', does: 'the heating of the footboard' }, { id: 'radio', says: 'RADIO', does: 'the radio' },
] as const satisfies readonly { id: string; says: string; does: string; out?: true }[];
export type Fuse = typeof FUSES[number]['id'];
/** The switches that turn, and which way each points before it is touched, in radians to the right of up. The four sealed ones and the two for the train protection stand in the photographs. */
export const TURNS = {
  loop: { rest: 0, to: 1.57 }, deadman: { rest: 0, to: 1.57 }, brakes: { rest: 0, to: 1.57 }, volts: { rest: 1.57, to: 0 }, unnamed: { rest: 0, to: 1.57 }, atp: { rest: 0.75, to: -0.75 },
} as const;
export type Turn = keyof typeof TURNS;
const SEALED: readonly { id: Turn; x: number; plate: string; ways: string; label: string }[] = [
  { id: 'loop', x: 58, plate: 'NØDBREMSSLØYFE', ways: 'INN/UT', label: 'Nødbremssløyfe inn / ut: sealed at INN. Takes the loop of the emergency brake out' }, { id: 'deadman', x: 123, plate: 'DØDMANN', ways: 'PÅ/AV', label: 'Dødmann på / av: sealed at PÅ. There is no dead man\'s system in the game' },
  { id: 'brakes', x: 189, plate: 'BREMSESTYRING', ways: 'PÅ/AV', label: 'Bremsestyring på / av: sealed at PÅ. Takes the brake control out' }, { id: 'volts', x: 254, plate: 'LINJESPENNING', ways: '600 V/750 V', label: 'Linjespenning 600 - 750 V: sealed at 750 V, for the workshop' },
  { id: 'unnamed', x: 319, plate: '', ways: '', label: 'A switch that is in the photograph but not in the manual' },
];
/** From the left end of the cabinet to its first sealed switch and to its first breaker, and how high they stand. */
const ROW = { sealed: 185, y: 84, first: 256, pitch: 17.5, fuse: 118 } as const;
const item = (f: Panel, id: string, x: number, y: number, kind: Item['kind'], label: string, more: Partial<Item> = {}): Item => ({ id, ...on(f, x, y), kind, action: `cab:${id}`, label, ...more });
const knob = (f: Panel, id: string, x: number, y: number, label: string): Item => item(f, id, x, y, 'switch', label);
const push = (f: Panel, id: string, x: number, y: number, label: string, colour: Item['colour'], w = 0.028): Item => item(f, id, x, y, 'button', label, { colour, round: true, w, h: w });
/** A lamp of the fault panel: its middle, and as wide as one place or two. */
const placed = ({ group, row, col }: Told): [x: number, y: number, w: number] => [34 + group * 44 + (col < 0 ? 0 : col ? 9.1 : -9.1), 27.5 + row * 15, col < 0 ? 0.0358 : 0.0176];
/** Switched on and off with one press, and so on: `cab:` and the id. */
export const ITEMS: readonly Item[] = [
  ...TOLD.map((t) => { const [x, y, w] = placed(t); return item('fault', t.id, x, y, 'lamp', t.label, { colour: 'white', w, h: 0.0145, edge: 0, out: 0.002 }); }),
  ...SAND.map((s, i) => item('sand', `sand${s}`, 30 + (i % 2 ? 9.1 : -9.1), 27 + Math.floor(i / 2) * 15, 'lamp', `Lavt sandnivå ${s}: only a third of the sand is left`, { colour: 'white', w: 0.0176, h: 0.0145, edge: 0, out: 0.002 })),
  ...SEALED.map((s) => knob('strip', `turn:${s.id}`, ROW.sealed + s.x - 38, ROW.y, s.label)),
  knob('strip', 'turn:atp', 86, 68, 'NU1: takes the train protection (ATP) out. The game has none'), push('strip', 'setU7', 122, 68, 'SET U7: tells the train protection that the line has none', 'black'),
  push('strip', 'atpOut', 86, 106, 'ATP utkoblet: lit while the train protection is out', 'red', 0.026),
  ...FUSES.map((f, i) => item('fuses', `fuse:${f.id}`, ROW.first + (i + 0.5) * ROW.pitch, ROW.fuse, 'rocker', `Sikring ${f.says.replace('-/', '').replace('/', ' ')}: ${f.does}`, { colour: 'black', rest: 'out' in f ? -1 : 1, w: 0.0135, h: 0.024, edge: 0 })),
  knob('master', 'automat', 32, 47, 'Automat inn / ut: takes the main breakers out, or in again. Clears old faults'), knob('master', 'arm', 77, 47, 'Strømavtager opp / ned: takes the pantograph down, or up again'),
  push('master', 'battery', 124, 47, 'Utkopling batteri: for when the tram is put away. Lit while the battery is on', 'orange'), push('master', 'startTest', 171, 47, 'Starttest: at a standstill, sands once and flashes all the indicators, until it is pressed again', 'green'),
  item('rear', 'front', 25, 42, 'rocker', 'Kupélys foran: the light in the front of the saloon', { colour: 'black', rest: 1, w: 0.0265, h: 0.043, edge: 0 }),
  knob('front', 'degrees', 38, 49, 'Temperatur: 19 to 25 °C in the cab'), knob('front', 'heating', 100, 49, 'Klimaanlegg førerplass: off, fan, auto low, auto high, by hand'),
  { ...push('front', 'saloon', 163, 49, 'Kupélys: light in the saloon', 'white', 0.026) },
];

/** Which lamps the state of things lights: causes in the game, and what has been switched off or taken out up here. */
export interface Switched { fuse(id: Fuse): boolean; turned(id: Turn): boolean; warm: { foot: boolean; mirrors: boolean; panes: boolean }; frost: boolean }
export function litBy(f: Faults, s: Switched): Record<string, boolean> {
  const hurt = f.derailed || f.shaken, dead = f.noWire || f.breakers, low = s.turned('volts');
  return {
    fMotor1: hurt, fMotor2: hurt, fMotor3: hurt, fMotor4: hurt, fElBrake: hurt, fAir: hurt, fAuto1: dead, fAuto2: dead,
    fConv1: f.noWire || !s.fuse('conv1'), fConv2: f.noWire || !s.fuse('conv2'), fBrake1: !s.fuse('brakes') || s.turned('brakes'), fLoop: f.emergency || s.turned('loop'), fTrack1: !s.fuse('track1'), fTrack2: !s.fuse('track2'),
    fLow: low, fHigh: !low, fSandHeat: s.frost, fFootHeat: s.warm.foot && s.fuse('footHeat'), fMirrorHeat: s.warm.mirrors && s.fuse('mirrorHeat'), fPaneHeat: s.warm.panes && s.fuse('paneHeat'), atpOut: s.turned('atp') || !s.fuse('atp'),
  };
}
/** Those that call for the driver, with the warning lamp on the desk. The blue ones do not, says the manual. */
export const ALARMS = TOLD.filter((t) => !t.quiet).map((t) => t.id);

/** The cabinet and the boxes that the panels are on. Also seen from the saloon and from outside. */
export function cases(to: Mesher): void {
  const [a, b] = CASE.x, { foot, hinge, top } = CASE, p = (x: number, [y, z]: readonly [number, number]) => V(x, y, z), wall = [foot[0] - 0.006, 0.815] as const, over = [2.758, 0.815] as const, ends = [wall, foot, hinge, top, over] as const;
  flat(to, [p(a, foot), p(b, foot), p(b, hinge), p(a, hinge)], GREY, V(0, -1, -1)); flat(to, [p(a, hinge), p(b, hinge), p(b, top), p(a, top)], GREY, V(0, -1, -0.6)); flat(to, [p(a, wall), p(b, wall), p(b, foot), p(a, foot)], '#6d757a', V(0, -1, 0));
  for (const [x, s] of [[a, 1], [b, -1]] as const) flat(to, ends.map((e) => p(x, e)), '#7d868b', V(s, 0, 0));
  to.rod([a, foot[0] + 0.004, foot[1] - 0.004], [b, foot[0] + 0.004, foot[1] - 0.004], 0.009, GREY, 8); // its lower edge is round
  const box = (f: Plate, w: number, h: number, d: number, hex: string, x = 0) => to.add(new RoundedBoxGeometry(w, h, d, 2, 0.003), hex, f.m.clone().multiply(at(x, 0, -d / 2)));
  box(ABOVE.fault, 0.285, 0.112, 0.03, PALE, -0.037); box(ABOVE.front, 0.21, 0.094, 0.03, GREY); box(ABOVE.master, 0.268, 0.08, 0.03, GREY, -0.027);
}
/** The finer things on them: a hinge and a latch, the bodies of the breakers, seals of wire and lead, a buzzer and screws. */
export function* trim(to: Mesher): Pieces<void> {
  const { strip, fuses, fault, sand, master, front, rear } = ABOVE, mm = (f: Plate, x: number, y: number, z = 0) => spot(f, x / 1000 / f.w, y / 1000 / f.h, z);
  const box = (f: Plate, x: number, y: number, w: number, h: number, d: number, hex: string, z = d / 2) => void to.add(new THREE.BoxGeometry(w / 1000, h / 1000, d / 1000), hex, mm(f, x, y, z / 1000));
  const drum = (f: Plate, x: number, y: number, r: number, d: number, hex: string, n = 12, z = 0) => void to.add(new THREE.CylinderGeometry(r / 1000, r / 1000, d / 1000, n).rotateX(Math.PI / 2), hex, mm(f, x, y, (z + d / 2) / 1000));
  const wide = strip.w * 1000, long = FUSES.length * ROW.pitch, mid = ROW.first + long / 2;
  { const a = mm(fuses, 172, 4, 0.002), b = mm(fuses, wide - 6, 4, 0.002), q = (m: THREE.Matrix4) => { const v = V().setFromMatrixPosition(m); return [v.x, v.y, v.z] as [number, number, number]; }; to.rod(q(a), q(b), 0.0036, '#a9a48f', 8); }
  yield;
  // The breakers: one body with a step in it, a red line along the top, and slits between them.
  box(fuses, mid, 138, long, 74, 2.4, CREAM); box(fuses, mid, 121, long, 36, 3.6, CREAM); box(fuses, mid, 105.5, long, 2.6, 0.4, '#b23a34', 3.7);
  for (let i = 0; i <= FUSES.length; i++) { if (i % 6 === 5) yield; box(fuses, ROW.first + i * ROW.pitch, 121, 0.8, 36, 0.4, '#6d6a60', 3.7); box(fuses, ROW.first + i * ROW.pitch, 157, 0.8, 35, 0.4, '#6d6a60', 2.5); }
  yield;
  // The latch of the cover.
  box(fuses, 108, 118, 14, 74, 3, '#24282b'); to.add(new RoundedBoxGeometry(0.011, 0.062, 0.012, 2, 0.004), '#dfe3e3', mm(fuses, 108, 114, 0.011)); drum(fuses, 108, 150, 8, 7, '#17191a', 16);
  for (const s of SEALED) if (s.plate) { // a lead seal on a loop of wire, under the switch
    const x = ROW.sealed + s.x - 38; to.add(new THREE.TorusGeometry(0.0055, 0.0007, 5, 14), '#b9bcb8', mm(strip, x, ROW.y + 22, 0.004)); drum(strip, x + 1, ROW.y + 31, 4, 2.4, '#a3a6a3', 10, 2);
  }
  to.add(new THREE.TorusGeometry(0.006, 0.0022, 8, 20), STEEL, mm(strip, 122, 106, 0.003)); drum(strip, 122, 106, 5, 2, '#1b1d1e', 14); // the buzzer
  yield;
  const screw = (f: Plate, x: number, y: number, r = 3) => drum(f, x, y, r, 1.6, STEEL, 10);
  for (const [f, w, h, e] of [[fault, 200, 100, 6], [sand, 60, 72, 5], [master, 205, 72, 5], [front, 200, 85, 5], [rear, 50, 72, 5]] as const) for (const x of [e, w - e]) for (const y of [e, h - e]) screw(f, x, y, 2.4);
  for (const x of [66, 142]) for (const y of [47, 127]) screw(strip, x, y, 3.8);
  box(fault, 100, 50, 200, 100, 2, BLACK, -1); box(sand, 30, 36, 60, 72, 2, BLACK, -1);
}

/** What is printed on them. */
export function printAbove(c: C): void {
  const put = (f: Panel) => { const { art: [x, y, w, h], w: wide } = ABOVE[f], s = w / (wide * 1000); return { s, x, y, w, h, at: (a: number, b: number) => [x + a * s, y + b * s] as const }; };
  const fill = (f: Panel, hex: string) => { const { x, y, w, h } = put(f), g = c.createLinearGradient(0, y, 0, y + h); c.fillStyle = hex; c.fillRect(x, y, w, h); g.addColorStop(0, 'rgb(255 255 255 / .05)'); g.addColorStop(1, 'rgb(0 0 0 / .1)'); c.fillStyle = g; c.fillRect(x, y, w, h); };
  const box = (f: Panel, a: number, b: number, w: number, h: number, hex: string) => { const { s, at } = put(f); c.fillStyle = hex; c.fillRect(...at(a, b), w * s, h * s); };
  const say = (f: Panel, t: string, a: number, b: number, size: number, hex = '#e4e7e6', max?: number, align: CanvasTextAlign = 'center') => { const { s, at } = put(f); word(c, t, ...at(a, b), size * s, hex, align, 700, max && max * s); };
  /** A small black sign with a light edge, as over each of the switches. */
  const sign = (f: Panel, mid: number, y: number, w: number, title: string, ways = '') => {
    box(f, mid - w / 2 - 0.7, y - 0.7, w + 1.4, 15.4, '#a9aeae'); box(f, mid - w / 2, y, w, 14, '#111314'); say(f, title, mid, ways ? y + 4.6 : y + 7.4, 4.8, undefined, w - 4);
    const [a, b] = ways.split('/'); if (b) { say(f, a, mid - w / 2 + 3, y + 10.4, 4.4, undefined, undefined, 'left'); say(f, b, mid + w / 2 - 3, y + 10.4, 4.4, undefined, undefined, 'right'); }
  };
  fill('fault', '#1a1c1d'); fill('sand', '#1a1c1d'); for (const f of ['strip', 'fuses', 'front', 'master', 'rear'] as const) fill(f, GREY);
  // The groups of lamps lie in thin frames.
  for (let g = 0; g < 4; g++) box('fault', 34 + g * 44 - 19.4, 18.8, 38.8, 62.4, '#3c4144'); box('sand', 10.6, 18.3, 38.8, 47.4, '#3c4144'); say('sand', 'LAVT SANDNIVÅ', 30, 10.5, 5.2, undefined, 44);
  // Over the cabinet: the plate of the train protection, and that of the sealed switches with a line round it.
  box('strip', 58, 39, 92, 96, '#141617'); say('strip', 'NU1', 86, 48.5, 5); say('strip', 'SET U7', 122, 48.5, 5); say('strip', 'ATP UTKOBLET', 86, 125, 4.6, undefined, 40); say('strip', 'SUMMER', 122, 125, 4.6);
  { const { s, at } = put('strip'); c.strokeStyle = 'rgb(20 22 24 / .6)'; c.lineWidth = 1.2; c.strokeRect(...at(160, 36), (ABOVE.strip.w * 1000 - 168) * s, 98 * s); }
  for (const { x, plate, ways } of SEALED) if (plate) sign('strip', ROW.sealed + x - 38, 45, 52, plate, ways);
  // The cover: a seam beside the latch, the opening, and a black strip with a name over every breaker, read from below.
  box('fuses', 172, 0, 1.2, 240, 'rgb(15 17 18 / .8)'); box('fuses', ROW.first - 3, 98, FUSES.length * ROW.pitch + 6, 80, '#0c0d0e'); box('fuses', ROW.first, 52, FUSES.length * ROW.pitch, 43, '#111314');
  FUSES.forEach(({ says }, i) => {
    const { s, at } = put('fuses'), lines = says.split('/'); box('fuses', ROW.first + i * ROW.pitch, 52, 0.5, 43, '#5b6163');
    c.save(); c.translate(...at(ROW.first + (i + 0.5) * ROW.pitch, 73.5)); c.rotate(-Math.PI / 2); lines.forEach((t, k) => word(c, t, 0, (k - (lines.length - 1) / 2) * 6.6 * s, 5.4 * s, '#e4e7e6', 'center', 600, 40 * s)); c.restore();
  });
  sign('master', 32, 10, 42, 'AUTOMAT', 'INN/UT'); sign('master', 77, 10, 42, 'STRØMAVTAGER', 'OPP/NED'); sign('master', 124, 10, 44, 'UTKOPLING BATTERI'); sign('master', 171, 10, 42, 'STARTTEST'); say('rear', 'KUPÉLYS', 25, 9, 5, INK); say('rear', 'FORAN', 25, 15.2, 5, INK);
  say('front', 'TEMP °C', 38, 10, 5.4, INK); say('front', 'KLIMA', 100, 10, 5.4, INK); say('front', 'KUPÉLYS', 163, 10, 5.4, INK);
  const round = (x: number, marks: readonly string[], size: number) => marks.forEach((t, i) => { const a = HEATS[0] + ((HEATS[1] - HEATS[0]) * i) / (marks.length - 1); say('front', t, x + Math.sin(a) * 23, 49 - Math.cos(a) * 21, size, INK); });
  round(38, ['19', '21', '23', '25'], 5); round(100, ['AV', 'VENT', 'MIN', 'MAX', 'MAN'], 4.6);
}
/** How far the two switches for the heating turn from up, to the left and to the right. */
export const HEATS = [-1.3, 1.3] as const;

/** Draws a lamp or a breaker of these panels. */
export function capAbove(c: C, [x, y, w]: Rect, k: Item, lit: boolean): boolean {
  const lamp = TOLD.find((t) => t.id === k.id), sand = k.id.startsWith('sand') && k.kind === 'lamp', fuse = k.id.startsWith('fuse:');
  if (!lamp && !sand && !fuse && k.id !== 'front' && k.id !== 'setU7' && k.id !== 'atpOut') return false;
  c.save(); c.beginPath(); c.rect(x, y, w, w); c.clip(); c.translate(x + w / 2, y + w / 2); c.scale(w / 2, w / 2);
  const all = (hex: string) => { c.fillStyle = hex; c.fillRect(-1, -1, 2, 2); };
  if (lamp || sand) {
    // Only so much of the picture is on the cap (old/shell.ts), as its edge slopes.
    const says = lamp?.says ?? [k.id.slice(4)], hex = lamp?.hex ?? AMBER, wide = 0.94 * (1 - 0.004 / k.w!), tall = (0.94 * (k.h! - 0.004)) / k.w!, step = (1.86 * tall) / Math.max(2, says.length), size = Math.min(step, 0.5);
    all(lit ? hex : '#24282a'); if (lit) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 1.1); g.addColorStop(0, 'rgb(255 255 255 / .55)'); g.addColorStop(1, 'rgb(255 255 255 / 0)'); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); }
    c.strokeStyle = lit ? 'rgb(0 0 0 / .3)' : '#4a5053'; c.lineWidth = 0.05; c.strokeRect(-wide, -tall, 2 * wide, 2 * tall);
    says.forEach((t, i) => word(c, t, 0, (i - (says.length - 1) / 2) * step, size, lit ? '#101112' : '#7b8285', 'center', 800, 1.88 * wide));
  } else if (fuse) { // the black lever, up while it is in, in its slot in the body
    all(CREAM); c.fillStyle = '#8d897c'; c.fillRect(-0.3, -0.6, 0.6, 1.2); c.fillStyle = '#0e0f10'; c.fillRect(-0.3, lit ? -0.04 : -0.6, 0.6, 0.64); c.fillStyle = '#5a5e60'; c.fillRect(-0.3, lit ? 0.5 : -0.6, 0.6, 0.1);
  } else if (k.kind === 'rocker') {
    all('#1b1d1e'); c.fillStyle = '#a9afae'; c.fillRect(-1, lit ? 0 : -1, 2, 1); c.strokeStyle = lit ? '#dfe4e3' : '#232728'; c.lineWidth = 0.06; c.beginPath(); c.arc(0, -0.5, 0.2, 0, 7); c.stroke();
  } else { all(k.id === 'setU7' ? '#1d1f20' : lit ? '#ff5a48' : '#a9332a'); if (k.id === 'setU7') { c.strokeStyle = '#4b5052'; c.lineWidth = 0.05; c.beginPath(); c.arc(0, 0, 0.8, 0, 7); c.stroke(); } else disc(c, -0.25, -0.3, 0.22, 'rgb(255 255 255 / .18)'); }
  c.restore(); return true;
}
