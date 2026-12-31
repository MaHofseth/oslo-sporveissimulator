/**
 * The driver's desk of the SL95. Where everything is has been measured in a photograph of a real one, taken over the seat's right
 * shoulder, and what each switch and lamp does is from the drivers' manual (Førerhåndbok SL 95, chapter 6), which gives them the
 * numbers used here. Three panels wrap round the seat: to the left one with what is used at a standstill, ahead the lamps, the
 * speedometer and the screen of stops, to the right what is used on the move. To the left also a shelf with the controller.
 *
 * What hangs under the ceiling and on the wall behind is in above.ts.
 * What the real tram has not got (autopilot, boost, sound, pause and the like) is on the box where the ticket machine stood.
 * The signs are in print.ts, the shapes in cab.ts, and what the switches do in controls.ts and sim/doors.ts.
 */
import * as THREE from 'three';
import type { CabControl } from '../cab/layout';
import { SITS } from '../../body/seated';
import { at } from '../mesh';
import { WAYS, plate, put, spot, turn, type DeskPlan, type Item, type Partition, type Plate } from '../old/desk';
import { ABOVE, capAbove, ITEMS as OVERHEAD, printAbove } from './above';
import { AIM, AIMED, body, FOOT, FRAMES, furnish, HANDLE, LEFT, onWall, shapes, SLIDE, STANDS } from './cab';
import { cabSide, FRAME, WINDOW } from './cabwall';
import { ARMS, BESIDE, CORNER, MIRROR, NOSE, SCREEN, SILL } from './nose';
import { CEILING, DOORS, SL95 } from './plan';
import { amperes, air, cap, print, speed, volts } from './print';

const door = DOORS[0], FLOOR = 0.82;
/** Panels are measured in millimetres from a corner of their own, to the right and towards the driver. `from` is where their box begins. */
const FROM = { middle: [0, 0], left: [-5, -26], right: [-44, -21] } as const;
type Panel = keyof typeof FROM;
const outline = (f: Panel, ...points: [number, number][]) => points.map(([x, y]) => [(x - FROM[f][0]) / 1000, (y - FROM[f][1]) / 1000] as const);
const MIDDLE = plate(0, 1.569, -0.8, 0.447, 0, 0.513, 0.189, [0, 0, 692, 255]), LOOSE = { framed: false } as const;
/** The screen of stops stands in a case of its own on the middle panel. */
const STOPS = { x: 365, y: 107, w: 0.159, h: 0.085 };
export const SHELF = 1.6;
const faces = {
  middle: { ...MIDDLE, ...LOOSE },
  left: { ...LEFT, art: [0, 260, 640, 318], ...LOOSE, outline: outline('left', [-5, 227], [40, 168], [84, 107], [140, 68], [180, 46], [220, 27], [258, 10], [296, -2], [337, -10], [377, -14], [415, -13], [443, -9], [475, -1], [497, 6], [505, 12], [506, 22], [501, 32], [388, 227]) },
  right: { ...plate(0.4315, 1.649, -0.693, 1.333, -0.345, 0.46, 0.282, [0, 582, 621, 381]), ...LOOSE, outline: outline('right', [68, 260], [-42, 15], [-36, 7], [-20, -4], [16, -12], [50, -18], [83, -21], [135, -21], [186, -13], [242, 8], [280, 30], [309, 55], [330, 80], [347, 106], [364, 138], [378, 172], [395, 222], [413, 259]) },
  /** The shelf with the controller; the grey plate behind it with the air gauge. */
  shelf: { ...plate(-0.451, SHELF + 0.001, -0.4085, Math.PI / 2, 0, 0.378, 0.397, [700, 0, 491, 516]), ...LOOSE },
  sill: { ...plate(-0.6, SHELF + 0.0005, -0.13, Math.PI / 2, 0, 0.12, 0.12, [1060, 520, 120, 120]), ...LOOSE },
  /** On the pillar beside the driver: the tram's name, and sheets of paper. */
  name: { m: onWall(2.003, -0.563, 0.0165, 0.02), w: 0.205, h: 0.11, art: [700, 520, 224, 120], ...LOOSE },
  sheet: { m: onWall(1.797, -0.571, 0.024, 0.085), w: 0.272, h: 0.18, art: [660, 645, 345, 228], ...LOOSE },
  under: { m: onWall(1.677, -0.593, 0.013, 0.04), w: 0.19, h: 0.12, art: [1036, 645, 224, 142], ...LOOSE },
  over: { m: onWall(2.205, -0.586, 0.024, 0.01), w: 0.148, h: 0.187, art: [1036, 800, 112, 142], ...LOOSE },
  /** Where the ticket machine stood: for what the real tram never had. */
  extra: plate(0.8, 1.575, -0.42, 0.95, -1.08, 0.176, 0.092, [660, 880, 330, 172]),
  ...ABOVE,
} satisfies Record<string, Plate>;

const on = (f: Panel, x: number, y: number): [face: string, u: number, v: number] => [f, (x - FROM[f][0]) / 1000 / faces[f].w, (y - FROM[f][1]) / 1000 / faces[f].h];
type Does = readonly [action: string, label: string, hold?: true];
const does = ([action, label, hold]: Does): CabControl => ({ action, label, ...(hold && { hold }) });
/** A rocker as wide as those on its panel. `rest` is which half is down when it is not in use: 1 the far one, -1 the near one. */
const rocker = (f: 'left' | 'right', id: string, x: number, y: number, rest: 1 | 0 | -1, far: Does, near?: Does): Item => {
  const [face, u, v] = on(f, x, y); return { id, face, u, v, kind: 'rocker', colour: 'black', ...does(far), ...(near && { low: does(near) }), rest, w: f === 'left' ? 0.0275 : 0.026, h: 0.049, edge: 0 };
};
/** The lamps lie two and two in black frames. A wide one takes up both places. */
const CELL = [0.0172, 0.0155] as const, OFF = 9.3;
const told = (id: string, label: string, frame: number, side: -1 | 1 | 0): Item => { const [x, y] = FRAMES[frame], [face, u, v] = on('middle', x + side * OFF, y); return { id, face, u, v, kind: 'lamp', colour: 'white', action: `cab:${id}`, label, w: side ? CELL[0] : 0.0358, h: CELL[1], edge: 0 }; };
const top = (i: number, a: readonly [string, string], b: readonly [string, string]): Item[] => [told(...a, i, -1), told(...b, i, 1)];
/** The doors on each side from the front, as they are numbered in the plan. */
export const SIDES = { left: [1, 3, 4, 6], right: [0, 2, 3, 5] } as const;
const round = (f: 'left' | 'right', id: string, x: number, y: number, w: number, [action, label]: Does): Item => { const [face, u, v] = on(f, x, y); return { id, face, u, v, kind: 'button', colour: 'white', action, label, round: true, w, h: w, out: 0.0045, edge: 0 }; };
const knob = (id: string, x: number, label: string): Item => { const [face, u, v] = on('left', x, 118); return { ...turn(face, id, u, v, 0.027), label, name: undefined }; };
/** The door handle of each side: up, in the middle and down. */
const handle = (side: 'left' | 'right') => { const name = side === 'left' ? 'venstre' : 'høyre'; return [
  { action: `doors:${side}:off`, label: `Dørhendel ${name}, opp: the doors are shut` },
  { action: `doors:${side}:asked`, label: `Dørhendel ${name}, midt: the doors are released, and passengers open the ones they want` },
  { action: `doors:${side}:all`, label: `Dørhendel ${name}, ned: all doors on that side open` },
] as const; };
const own = (id: string, u: number, v: number, colour: Item['colour'] & string, name: string) => put('extra', id, u, v, colour, { name, w: 0.019, h: 0.019 });

/** The wall behind the driver. What it looks like, and the door beside it, is in cabwall.ts. */
export const PARTITION: Partition = { sill: WINDOW.y[0], top: WINDOW.y[1], panes: [WINDOW.behind], hex: FRAME };

export const DESK: DeskPlan = {
  sits: SITS.sl95, nose: NOSE, eye: SL95.eye, floor: FLOOR, ledge: 1.5, ceiling: CEILING + 0.12, back: 2.45, right: 0.52, partition: PARTITION, beside: cabSide,
  panes: [{ s: [-SCREEN.s, SCREEN.s], y: [SCREEN.y[0], CORNER.y[1]] }, { s: [-CORNER.s[1], -CORNER.s[0]], y: CORNER.y }, { s: CORNER.s, y: CORNER.y }, { s: [-BESIDE.s[1], -BESIDE.s[0]], y: BESIDE.y }, { s: [NOSE.round(door.d - door.leaf), NOSE.round(door.d + door.leaf)], y: [SILL, 2.6], open: true }],
  // Two that lie down towards each other, hinged by the lower corners, and swing up and apart.
  wipers: [{ s: -0.726, y: 1.455, near: 0.3, far: 1.08, flip: true }, { s: 0.726, y: 1.455, near: 0.3, far: 1.08 }], swing: [-1.4, 0.04], mirrors: MIRROR, foot: ARMS,
  faces,
  items: [
    // The left panel: a block of twelve, four below it, and two knobs.
    rocker('left', 'test', 281, 36, 1, ['cab:test', 'Lampetest: lights every lamp while held', true]),
    rocker('left', 'foldRight', 309.8, 36, -1, ['cab:fold:right', 'Speil høyre: folds the right mirror in, or out again']),
    rocker('left', 'head', 338.6, 36, 1, ['cab:lights', 'Hovedlys: headlights on or off']),
    rocker('left', 'light', 367.4, 36, -1, ['cab:light', 'Førerplassbelysning: cab light']),
    rocker('left', 'defrost', 396.2, 36, -1, ['cab:defrost', 'Varme i ruter: heats the front and side windows']),
    rocker('left', 'climate', 425, 36, -1, ['cab:climate', 'Klimaanlegg i kupé: ventilation, on, off']),
    rocker('left', 'power', 281, 89, 1, ['cab:power', 'Strømavtager: takes the pantograph down, or up again']),
    rocker('left', 'foot', 309.8, 89, 1, ['cab:foot:up', 'Fotbrett opp: raises the footboard', true], ['cab:foot:down', 'Fotbrett ned: lowers the footboard', true]),
    rocker('left', 'hazard', 338.6, 89, -1, ['cab:hazard', 'Varselblinklys: hazard lights']),
    rocker('left', 'intercom', 367.4, 89, 1, ['cab:intercom', 'Intercom: talk to the cab at the other end', true]),
    rocker('left', 'warmMirrors', 396.2, 89, -1, ['cab:warmMirrors', 'Varme i speil: heats the mirrors outside']),
    rocker('left', 'warmFoot', 425, 89, 1, ['cab:warmFoot', 'Varme i fotbrett: heats the footboard']),
    rocker('left', 'forceLeft', 280, 146, 0, ['doors:left:open', 'Tvangsåpne venstre: opens all doors on the left, and they stay open'], ['doors:left:close', 'Tvangslukke venstre: closes all doors on the left']),
    rocker('left', 'fan', 355, 146, -1, ['cab:fan', 'Defroster: hot air on the windscreen']),
    rocker('left', 'foldLeft', 393, 146, 1, ['cab:fold:left', 'Speil venstre: folds the left mirror in, or out again']),
    knob('dim', 162, 'Lysstyrke: light in the buttons and instruments'),
    knob('sound', 223, 'Høyttalervolum: sound on or off (M)'),
    round('left', 'pointsHere', 356, 199, 0.031, ['points', 'Vekselomlegger: sets the points ahead the other way (←, →)']),
    // The middle one: along the top lamps two and two, below them the doors.
    ...top(0, ['turnLeft', 'Retningslys venstre: lit with the left indicators'], ['doorsLeft', 'Dører venstre side frigitt: lit while the left doors are released']),
    ...top(1, ['dead', 'Strømløst: lit while there is no power from the wire'], ['doorSignal', 'Dørsignal utkoplet: lit while the door signal is cut out, by breaker 3F27 behind you']),
    ...top(2, ['tcu', 'Glir / slurer: flashes when the wheels slip'], ['wheelchair', 'Rullestolsignal: a wheelchair wants off']),
    { ...told('warn', 'Feilvarsel: flashes for a fault, and the panel over the windscreen says which. Press it to show that you have seen it', 3, 0), kind: 'button' },
    ...top(4, ['brake', 'Holdebrems: lit while the holding brake is on'], ['pointsLit', 'Vekselstiller: lit while the points ahead can be set']),
    ...top(5, ['high', 'Fjernlys: lit with the high beam'], ['ready', 'Klarlampe: lit when every door is shut']),
    ...top(6, ['stop', 'Avstigningssignal: somebody wants to get off'], ['pram', 'Barnevognsignal: somebody with a pram wants off']),
    ...top(7, ['doorsRight', 'Dører høyre side frigitt: lit while the right doors are released'], ['turnRight', 'Retningslys høyre: lit with the right indicators']),
    ...[0, 1, 2, 3].flatMap((i) => [told(`openLeft${i + 1}`, `Dørstatus: lit while door ${i + 1} on the left is open`, 8 + i, -1), told(`openRight${i + 1}`, `Dørstatus: lit while door ${i + 1} on the right is open`, 8 + i, 1)]),
    ...[0, 1, 2].flatMap((i) => [told(`outLeft${i + 1}`, `Dørutkopling: lit while door ${i + 1} on the left is out of use`, 12 + i, -1), told(`outRight${i + 2}`, `Dørutkopling: lit while you work door ${i + 2} on the right by hand`, 12 + i, 1)]),
    told('sos', 'SOS: lit while the emergency brake is on', 15, 0),
    // The right one: brake and doors; wipers, speakers and radio; lights, points and doors again.
    rocker('right', 'release', 32.4, 62, 1, ['release', 'Løse holdebrems: lets go of the holding brake while held, so that the tram can roll', true]),
    rocker('right', 'lock', 79.8, 62, 1, ['doors:lock', 'Sikkerhetsbryter: must be on before you can use the doors on the left']),
    ...([[2, 115.3], [3, 150.1], [4, 185.7]] as const).map(([n, x]) => rocker('right', `door${n}`, x, 62, 1, [`doors:${n}:auto`, `Dør ${n}: back to the passengers' own buttons`], [`doors:${n}:work`, `Dør ${n} manuelt: opens or closes this door on the right by itself`])),
    rocker('right', 'interval', 71.9, 127, -1, ['cab:interval', 'Vindusvisker, intervall: long pauses, short pauses, off']),
    rocker('right', 'wiper', 108.2, 127, -1, ['cab:wiper', 'Vindusvisker: slow, fast, off'], ['cab:washer', 'Vindusspyler: washes the windscreen', true]),
    rocker('right', 'outside', 144.6, 127, -1, ['announce:out', 'Utvendig høyttaler: tells those outside which line this is and where it goes']),
    rocker('right', 'forceRight', 180.9, 127, -1, ['doors:right:open', 'Tvangsåpne høyre: opens all doors on the right, and they stay open'], ['doors:right:close', 'Tvangslukke høyre: closes all doors on the right']),
    rocker('right', 'radio', 253.6, 127, 1, ['cab:radio', 'Radio: talk to the control centre', true]),
    rocker('right', 'steps', 290, 127, 1, ['cab:steps', 'Lys over vekslebrett og stigtrinn: light over the counter and the steps']),
    rocker('right', 'beam', 122, 220, -1, ['cab:high', 'Fjernlys: high beam on or off'], ['cab:flash', 'Lyshorn: flashes the headlights', true]),
    round('right', 'pointsToo', 213, 219, 0.03, ['points', 'Vekselomlegger: sets the points ahead the other way (←, →)']),
    rocker('right', 'pa', 256, 217, 1, ['announce', 'Innvendig høyttaler: announces the next stop']),
    { ...round('right', 'door1', 356, 217, 0.03, ['doors:1', 'Dør 1: opens or closes the front door']), colour: 'yellow' },
    // Not on the real tram.
    own('auto', 0.13, 0.25, 'blue', 'AUTO'), own('boost', 0.38, 0.25, 'orange', 'BOOST'), own('shutdown', 0.63, 0.25, 'black', 'PAUSE'), own('camera', 0.88, 0.25, 'black', 'KAMERA'), own('blind', 0.38, 0.72, 'black', 'SOLSKJERM'),
    ...OVERHEAD,
  ],
  gauges: [
    { show: 'speed', look: 'dial', face: 'middle', u: 67.2 / 513, v: 111.6 / 189, w: 0.1, h: 0.1, round: true, draw: speed },
    { show: 'pull', look: 'meter', ...at2('left', 181, 196), w: 0.053, h: 0.043, out: 0.0142, draw: amperes }, { show: 'volt', look: 'meter', ...at2('left', 240, 196), w: 0.053, h: 0.043, out: 0.0142, draw: volts },
    { show: 'press', look: 'dial', face: 'sill', u: 0.5, v: 0.5, w: 0.09, h: 0.09, round: true, draw: air },
  ],
  sticks: [
    { id: 'handleLeft', ...at2('left', 298, 200), tall: 0.07, boot: '#8b8f90', ways: handle('left'), keeps: 'doors', apart: 0.017, foot: 0.0186 }, { id: 'handleRight', ...at2('right', 315, 220), tall: 0.068, boot: '#8b8f90', ways: handle('right'), keeps: 'doors', apart: 0.017, foot: 0.0186 },
    { id: 'turning', ...at2('right', 172, 222), tall: 0.03, boot: '#1a1c1d', ways: WAYS.turn, keeps: 'turn', foot: 0.017 },
  ],
  pivot: new THREE.Vector3(-0.365, SHELF - 0.075, -0.378), knob: { r: 0.0285, reach: 0.167 }, throw: 0.8, neutral: { face: 'shelf', u: 0.93, v: 0.572 }, stop: { ...at2('right', 238, 58), r: 0.0225 },
  added: { m: spot(MIDDLE, STOPS.x / 513, STOPS.y / 189, 0.0315), w: STOPS.w, h: STOPS.h, case: [0.041, 0.02], picture: [512, 274] },
  zones: [
    { action: 'KeyR', label: 'Retningsvelger: change ends (R)', m: at(SLIDE.x, SHELF + 0.03, SLIDE.z), half: new THREE.Vector3(0.02, 0.03, 0.1) },
    { action: 'horn', label: 'Togfløyte: horn, sounds while held (H)', hold: true, m: at(...HANDLE.tip), half: new THREE.Vector3(0.024, 0.024, 0.024) },
    ...AIM.map(([way, x, y]) => ({ action: `cab:aim:${way}`, label: 'Speil: turns the glass of both mirrors while held', hold: true, m: spot(faces.left, ...(on('left', AIMED[0] + x * 17, AIMED[1] + y * 17).slice(1) as [number, number]), 0.008), half: new THREE.Vector3(0.0085, 0.0085, 0.004) })),
    { action: 'cab:alarm', label: 'Overfallsalarm: the alarm button, which was never connected', m: at(-0.255, 1.349, -0.568), half: new THREE.Vector3(0.006, 0.012, 0.012) },
    ...FOOT.map(({ action, label, hold, x, w }) => ({ action, label, ...(hold && { hold }), m: at(x, FLOOR + 0.12, -0.6, 0.32), half: new THREE.Vector3(w / 2, 0.03, 0.075) })),
  ],
  stands: STANDS, body, furnish, shapes,
  print: (...a) => { print(...a); printAbove(a[1]); }, cap: (...a) => capAbove(...a) || cap(...a),
  page: { size: [1280, 2688], caps: { y: 1916, size: 64 } },
  colours: { panel: '#232527', plastic: '#4a4f53', lining: '#5a6063', low: '#4a4f53', ceiling: '#dfe1de', frame: '#2a2d2f', seat: '#33363d', cushion: '#5c5855', stripe: '#6e1018', wide: 0.4, knob: '#141516', floor: '#3b3a38', ink: '#dfe3e3' },
  button: [0.024, 0.024], rocks: false, scale: 100, dusk: 0.75,
};
function at2(f: Panel, x: number, y: number): { face: string; u: number; v: number } { const [face, u, v] = on(f, x, y); return { face, u, v }; }
