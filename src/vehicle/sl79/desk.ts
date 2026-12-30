/**
 * The driver's desk of the SL79, after number 112, one of the first 25 (SL 79/I). Where everything is has been measured in a
 * photograph of its cab, taken from the front door in 2025, and what each button and lamp does is from the drivers' manual
 * (Førerhåndbok SL 79, chapter 6), which gives them the numbers used here. The later trams, 126 to 140, had another desk.
 * One sloping black panel ahead with everything used on the move; to the left a console with the controller; and over the driver
 * the control panel and the panel of faults, whose exact places no photograph shows.
 *
 * What the real tram has not got (autopilot, boost, sound, pause and the like) is on a small box to the right of the desk.
 * The signs are in print.ts, the shapes in cab.ts, and what the switches do in controls.ts and sim/doors.ts.
 */
import * as THREE from 'three';
import type { CabControl, Colour } from '../cab/layout';
import { SITS } from '../../body/seated';
import { at } from '../mesh';
import { plate, put, spot, type DeskPlan, type Item, type Partition, type Plate, type Stick } from '../old/desk';
import { BAR, body, BRAKE, BULB, FOOT, FRONT, furnish, REAR, SELECTOR, shapes, STANDS, TOP } from './cab';
import { BESIDE, MIRROR, NOSE, SCREEN, SILL } from './nose';
import { SIS } from './sis';
import { CEILING, DOORS, FLOOR, SL79, WALL } from './plan';
import { SHADE, cabSide } from './screen';
import { seat } from './seat';
import { air, cap, number, print, speed, volts } from './print';

const door = DOORS[0];
/** Behind the driver a wall from floor to ceiling, without a window or a door. The saloon is seen past it, by the steps, where one gets out (screen.ts). */
export const PARTITION: Partition = { sill: 1.9, top: 2.82, panes: [], hex: SHADE.wall };

/** The panel is measured in millimetres from the middle of its blank plate, to the right and towards the driver: this is where it begins, and its size. */
const FROM = [-443, -35] as const, SIZE = [644, 172] as const;
/** The panels over the driver: three rows of buttons, this many across and this far apart. */
const PITCH = [0.0345, 0.049] as const, OVER = 8;
/** A plate on the front above the windscreen, so far from its middle to the right and up. */
const over = (x: number, y: number, w: number, h: number) => ({ m: FRONT.clone().multiply(at(x, y, 0)), w, h });
const faces = {
  main: plate(0.0185, 1.601, -0.667, 0.7, 0, SIZE[0] / 1000, SIZE[1] / 1000, [0, 0, 1288, 344]),
  /** The block with the controller, and the console behind it. */
  shelf: { ...plate(-0.42, TOP, -0.5425, Math.PI / 2, 0, 0.22, 0.315, [0, 350, 330, 472]), framed: false },
  console: { ...plate(-0.42, TOP - 0.004, -0.11, Math.PI / 2, 0, 0.22, 0.52, [336, 350, 220, 520]), framed: false },
  /** Behind the driver's elbow, where the console ends: the lamps for low sand and the extra heater. */
  rear: { ...plate(-0.42, TOP - 0.004, REAR.z, Math.PI / 2, 0, 0.22, REAR.long, [336, 870, 220, REAR.long * 1000]), framed: false },
  over: plate(0.03, 2.925, -0.47, -0.95, 0, 0.286, 0.156, [562, 350, 572, 312]),
  faults: plate(-0.33, 2.925, -0.42, -0.95, 0.42, 0.25, 0.156, [562, 668, 500, 312]),
  /** The motor selector, on the console ahead of the controller, as the manual says. The photograph does not show it, so it was probably further ahead, behind the corner of the desk; here it is as far ahead as an arm reaches. */
  motor: { ...plate(-0.478, TOP + 0.02, -0.613, Math.PI / 2, 0, 0.052, 0.052, [1120, 986, 140, 140]), framed: false },
  /** On the front above the windscreen, after a film of number 112: the car's number on a strip of pale tape, and under it the sign to the passengers. That front is lower here than the real one, so both are smaller, in the same proportion. */
  number: { ...over(-0.004, 0.0355, 0.23, 0.043), art: [4, 830, 322, 60], framed: false },
  sign: { ...over(0, -0.025, 0.149, 0.063), art: [562, 986, 332, 140], framed: false },
  extra: plate(0.52, 1.468, -0.5, 1.0, -0.95, 0.176, 0.092, [1070, 668, 264, 138]),
} satisfies Record<string, Plate>;

/** What a control that the game has no use for did on the real tram ends like this. */
const IDLE = ' Nothing in the game';
const on = (x: number, y: number): [u: number, v: number] => [(x - FROM[0]) / SIZE[0], (y - FROM[1]) / SIZE[1]];
/** The buttons are all alike, lying or standing, 28 by 18 millimetres. */
const LONG = 0.028, SHORT = 0.0182;
const lying = (id: string, x: number, y: number, colour: Colour, action: string, label: string, more: Partial<Item> = {}): Item => { const [u, v] = on(x, y); return { id, face: 'main', u, v, kind: 'button', colour, action, label, w: LONG, h: SHORT, edge: 0, out: 0.012, ...more }; };
const standing = (id: string, x: number, y: number, colour: Colour, action: string, label: string, more: Partial<Item> = {}): Item => lying(id, x, y, colour, action, label, { w: SHORT, h: LONG, ...more });
const told = { kind: 'lamp' } as const, held = { hold: true } as const;
const knob = (id: string, x: number, y: number, w: number, label: string): Item => { const [u, v] = on(x, y); return { id, face: 'main', u, v, kind: 'switch', action: `cab:${id}`, label, w }; };
const above = (n: number, id: string, colour: Colour, action: string, label: string, more: Partial<Item> = {}): Item => {
  const column = Math.floor((n - 1) / 3), row = (n - 1) % 3, { w, h } = faces.over;
  return { id, face: 'over', u: 0.5 + ((column - (OVER - 1) / 2) * PITCH[0]) / w, v: 0.5 + ((row - 1) * PITCH[1]) / h, kind: 'button', colour, action, label, w: 0.022, h: 0.034, out: 0.007, ...more };
};
/** The lamps for faults, three rows of seven, numbered downwards. */
const fault = (n: number, label: string): Item => ({ id: `fault${n}`, face: 'faults', u: (0.0215 + Math.floor((n - 1) / 3) * 0.0345) / faces.faults.w, v: (0.029 + ((n - 1) % 3) * 0.049) / faces.faults.h, kind: 'lamp', colour: 'maroon', action: `cab:fault${n}`, label: `${n} ${label}`, w: 0.026, h: 0.036, out: 0.003 });
/** The six lamps for low sand, two for each bogie, and the two buttons behind them. */
const sand = (n: number): Item => ({ id: `lowSand${n}`, face: 'rear', u: (REAR.sand[0] + (n % 2 ? -0.0085 : 0.0085) + 0.53) / faces.rear.w, v: 0.5 + (REAR.sand[1] + (Math.floor((n - 1) / 2) - 1) * 0.0145 + 0.003 - REAR.z) / REAR.long, kind: 'lamp', colour: 'red', action: `cab:lowSand${n}`, label: `Lavt sandnivå, ${'ALB'[Math.floor((n - 1) / 2)]}-boggi ${n % 2 ? 'venstre' : 'høyre'}: about a tenth of the sand is left in that box. Dark, as the sand never runs out here`, w: 0.0115, h: 0.0115, edge: 0, out: 0.002 });
const extra = (n: 1 | 2): Item => ({ id: `extraHeat${n}`, face: 'rear', u: (REAR.heat[0] + (n - 1.5) * 0.05 + 0.53) / faces.rear.w, v: 0.5 + (REAR.heat[1] - REAR.z) / REAR.long, kind: 'button', colour: 'yellow', action: `cab:extraHeat${n}`, label: `Tilleggsvarme førerrom ${n}: extra heat in the cab`, w: 0.026, h: 0.026, edge: 0, out: 0.008 });
const SHAKEN = 'lit after the tram has been off its rails. Take the main breaker out and in (5 and 4 over the driver) to clear it';
const own = (id: string, u: number, v: number, colour: Colour, name: string) => put('extra', id, u, v, colour, { name, w: 0.019, h: 0.019 });

/** 25, the door handle: forward, in the middle and back. */
const HANDLE: Stick['ways'] = [
  { action: 'doors:mode:off', label: 'Dørhendel frem: the doors are shut, and none opens (I)' },
  { action: 'doors:mode:asked', label: 'Dørhendel midt: the doors are released, and passengers open the ones they want at the stop (I, K)' },
  { action: 'doors:mode:all', label: 'Dørhendel bak: released with the pram function, so all doors open and stay open (K)' },
];
const zone = (action: string, label: string, m: THREE.Matrix4, half: readonly [number, number, number], hold = false): CabControl & { m: THREE.Matrix4; half: THREE.Vector3 } => ({ action, label, ...(hold && { hold }), m, half: new THREE.Vector3(...half) });
const main = (x: number, y: number, out: number) => spot(faces.main, ...on(x, y), out);

/** On the left pillar: the SIS, and over it the radio in its holder. */
const PILLAR = at(-0.445, 1.752, -0.56, 0, 0.66).multiply(at(0, 0, 0, -0.1)), RADIO = PILLAR.clone().multiply(at(0.002, 0.095, 0.002));

export const DESK: DeskPlan = {
  sits: SITS.sl79, nose: NOSE, eye: SL79.eye, floor: FLOOR, ledge: 1.5, ceiling: CEILING, back: 2.13, right: WALL.end, partition: PARTITION, beside: cabSide, bareWall: true,
  panes: [{ s: [-SCREEN.s, SCREEN.s], y: SCREEN.y }, { s: [-BESIDE.s[1], -BESIDE.s[0]], y: BESIDE.y }, { s: [NOSE.round(door.d - door.leaf), NOSE.round(door.d + door.leaf)], y: [SILL, 2.74], open: true }],
  // Two, hinged under the middle and the right edge of the glass; they sweep to the left, side by side.
  wipers: [{ s: 0, y: 1.5, near: 0.32, far: 0.96 }, { s: 0.78, y: 1.5, near: 0.32, far: 0.96 }], swing: [-1.36, 0.06], mirrors: MIRROR,
  faces,
  items: [
    // Along the top four lamps, the last of them a button, and below them the knob and the two instruments.
    lying('dead', -395, -4, 'maroon', 'cab:dead', '1 Strømløs vogn: lit while there is no power from the wire', told),
    lying('converter', -356, -4, 'maroon', 'cab:converter', '2 Omformer ute: lit while the converter stands still, which feeds lamps, fans and battery', told),
    lying('breaker', -317, -4, 'maroon', 'cab:breaker', '3 Automatbryter ute: lit while the main breaker is out', told),
    lying('power', -278, -4, 'maroon', 'cab:power', '4 Senke strømavtaker: takes the pantograph down, or up again'),
    knob('roofFan', -372, 39, 0, '5 Takvifte: turns up the fan in the roof'),
    // Along the bottom.
    lying('door5', -395, 108, 'black', 'cab:door5', '8 Dør 5: opened the door on the left at the back, for stops on that side.' + IDLE),
    lying('light', -356, 108, 'blue', 'cab:light', '9 Førerplassbelysning: cab light'),
    lying('foldLeft', -316, 108, 'white', 'cab:fold:left', '10 Venstre speil ut: compressed air holds the left mirror out; without it a spring folds it in'),
    lying('pointsLeft', -277, 108, 'orange', 'ArrowLeft', '11 Vekselomlegger: sets the points ahead to the left (←)'),
    lying('turnLeft', -228, 109, 'blue', 'cab:turn:left', '12 Retningslys venstre: indicators left. Together with 13 they are the hazard lights'),
    lying('turnRight', -181, 109, 'blue', 'cab:turn:right', '13 Retningslys høyre: indicators right. Together with 12 they are the hazard lights'),
    // The two columns beside the speedometer.
    lying('warn', -132, -5, 'maroon', 'cab:warn', '14 Feilvarsel: flashes when something is wrong. Press it to show that you have seen it'),
    lying('tcu', -132, 23.6, 'white', 'cab:tcu', '15 Glir / slurer: flashes when the wheels slide or spin', told),
    lying('spare16', -132, 52.5, 'yellow', 'cab:spare16', '16 Ikke i bruk: not in use', told),
    lying('release', -132, 81.4, 'red', 'release', '17 Holdebrems: lit while the holding brake is on. Hold it down to let the tram roll', held),
    lying('pointsRight', -132, 109.6, 'orange', 'ArrowRight', '18 Vekselomlegger: sets the points ahead to the right (→)'),
    lying('stop', -68, -5, 'yellow', 'cab:stop', '19 Avstigningssignal: somebody wants to get off', told),
    lying('pram', -68, 23.6, 'yellow', 'cab:pram', '20 Barnevognsignal: somebody with a pram wants off', told),
    lying('shut', -68, 52.5, 'maroon', 'doors:close', '21 Tvangslukker: closes every door'),
    lying('ready', -68, 81.4, 'green', 'creep', '22 Klarsignal: lit when every door is shut. Hold it down, with power on, to move at no more than 5 km/h with the doors open', held),
    lying('released', -68, 109.6, 'yellow', 'cab:released', '23 Dører frigitt: lit while the doors are released', told),
    standing('senior', -101, 6, 'white', 'cab:senior', '37 Eldrefunksjon dør 4: kept the rear door open longer for old people.' + IDLE),
    // By the door handle: the radio and the speakers.
    standing('spare26', 13, 61.5, 'black', 'cab:spare26', '26 Ikke i bruk: not in use'),
    standing('radio', 42, 61.5, 'white', 'cab:radio', '27 Radio ut på nettet: talk to the control centre', held),
    standing('spare28', -18, 104.8, 'black', 'cab:spare28', '28 Ikke i bruk: not in use'),
    standing('pa', 11, 104.8, 'white', 'announce', '29 Innvendig høyttaler: announces the next stop'),
    standing('outside', 40, 104.8, 'white', 'announce:out', '30 Utvendig høyttaler: tells those outside which line this is and where it goes'),
    // To the right the lights and the front door, and below them two big switches.
    standing('steps', 86, 2, 'blue', 'cab:steps', '31 Vekslelys: light over the counter. It comes on by itself with the front door'),
    standing('flash', 115, 2, 'blue', 'cab:flash', '32 Fjernlys: lit with the high beam. Hold it down to flash the headlights', held),
    standing('door1', 155.5, 2, 'yellow', 'doors:1', '33 Dør 1: opens the front door by itself, and shuts it again'),
    standing('force', 184.4, 2, 'red', 'doors:open', '34 Tvangsåpne dørene 1-4: opens the doors'),
    knob('lights', 101, 74.5, 0.048, '35 Frontlys: headlights off, low or high beam'),
    knob('wiper', 165, 76.7, 0.056, '36 Viskere: wipers off, interval, slow, fast'),
    // The control panel over the driver.
    above(1, 'armUp', 'white', 'cab:armUp', '1 Heve strømavtaker: raised the pantograph. Here button 4 on the desk does both'),
    above(2, 'armDown', 'yellow', 'cab:armDown', '2 Senke strømavtaker: lit while the pantograph is up. Here button 4 on the desk does both'),
    above(3, 'wire', 'white', 'cab:wire', '3 Linjespenning: lit while there is power in the wire', told),
    above(4, 'breakerIn', 'white', 'breaker:in', '4 Automat inn: puts the main breaker in, and the motors have power'),
    above(5, 'breakerOut', 'yellow', 'breaker:out', '5 Automat ut: takes the main breaker out: no power to the motors. Lit while it is in'),
    above(6, 'spare6', 'white', 'cab:spare6', '6 Ikke merket: no sign on it'),
    above(7, 'converterIn', 'white', 'cab:converterIn', '7 Omformer inn: started the converter. It starts by itself here'),
    above(8, 'converterOut', 'yellow', 'cab:converterOut', '8 Omformer ut: stopped the converter. Lit while it runs'),
    above(9, 'halfFan', 'white', 'cab:halfFan', '9 Vifte 1/2: ran the fans in the saloon at half speed'),
    above(10, 'fan', 'blue', 'cab:fan', '10 Varme kne og fot: heats the cab. Lit while it is off'),
    above(11, 'warmth', 'blue', 'cab:warmth', '11 Kupévarme: heats the saloon. Lit while it is off'),
    above(12, 'halfLight', 'white', 'cab:halfLight', '12 Kupélys 1/2: put out every other lamp in the saloon. Here button 15 turns the light down'),
    above(13, 'warmSteps', 'blue', 'cab:warmSteps', '13 Varme sandrør og stigtrinn: keeps snow and ice off the steps and the pipes for the sand'),
    above(14, 'defrost', 'blue', 'cab:defrost', '14 Varme ruter og speil: heats the windscreen and the mirrors'),
    above(15, 'saloon', 'blue', 'cab:saloon', '15 Kupélys: light in the saloon'),
    above(16, 'spare16b', 'white', 'cab:spare16b', '16 Ikke i bruk: not in use'), above(17, 'spare17', 'white', 'cab:spare17', '17 Ikke i bruk: not in use'),
    above(18, 'rearDesk', 'white', 'cab:rearDesk', '18 Åpne R-pult: opened the desk at the back. Not in use'),
    above(19, 'spare19', 'white', 'cab:spare19', '19 Ikke i bruk: not in use'), above(20, 'cutOut', 'white', 'cab:cutOut', '20 Frakopling: not in use'),
    above(21, 'guard', 'white', 'cab:guard', '21 Heve redningsskjerm: raised the tray in front of the wheels after it had dropped.' + IDLE),
    above(22, 'doorSignal', 'yellow', 'cab:doorSignal', '22 Dørsignal utkoplet: let the tram run without the ready signal. Sealed'),
    above(23, 'recorder', 'white', 'cab:recorder', '23 Fartskriver utkoplet: cut out the speed recorder. Sealed'),
    above(24, 'foldRight', 'white', 'cab:fold:right', '24 Høyre speil: folds the right mirror in, or out again'),
    // The faults. Those that say nothing here never happen in the game.
    ...['Motorovervåker I: ' + SHAKEN, 'Glidebeskyttelse defekt', 'Bremsefeil 1', 'Motorovervåker II: ' + SHAKEN, 'Ikke i bruk', 'Bremsefeil 2', 'Elektronikk spenning', 'Startsperre: lit when the controller asks for power while a door is open', 'Bremsefeil 3', 'Mekanisk brems nødutløst', 'Ikke i bruk',
      'Redningsskjerm: lit while the tram is off its rails, as the tray ahead of the wheels has dropped', 'Mekanisk brems nødutløst, A-boggi', 'Skinnebrems defekt', 'Koblingskontaktor: lit while the main breaker is out', 'Mekanisk brems nødutløst, L-boggi', 'Nettkondensator: lit while there is no current from the wire', 'Ikke i bruk', 'Mekanisk brems nødutløst, B-boggi', 'Ikke i bruk', 'Viftefeil']
      .map((label, i) => fault(i + 1, label.includes(':') || label === 'Ikke i bruk' ? label : `${label}: dark, as this never fails here`)),
    ...[1, 2, 3, 4, 5, 6].map(sand), extra(1), extra(2),
    { id: 'motors', face: 'motor', u: 0.5, v: 0.5, kind: 'switch', action: 'cab:motors', label: 'Motorvelgerbryter: 0, motor 1, motor 2 or both (1–2).' + IDLE, w: 0.034 },
    // Not on the real tram.
    own('auto', 0.13, 0.25, 'blue', 'AUTO'), own('boost', 0.38, 0.25, 'orange', 'BOOST'), own('shutdown', 0.63, 0.25, 'black', 'PAUSE'), own('camera', 0.88, 0.25, 'black', 'KAMERA'),
    own('sound', 0.13, 0.72, 'white', 'LYD'), own('test', 0.38, 0.72, 'white', 'TEST'), own('dim', 0.63, 0.72, 'black', 'DIMMER'), own('bellFast', 0.88, 0.72, 'yellow', 'KLOKKE'),
  ],
  gauges: [
    { show: 'volt', look: 'dial', face: 'main', ...at2(-303, 51), w: 0.06, h: 0.06, draw: volts }, { show: 'speed', look: 'dial', face: 'main', ...at2(-214.5, 32.5), w: 0.082, h: 0.082, draw: speed },
    { show: 'press', look: 'dial', face: 'console', u: 0.24, v: 0.795, w: 0.07, h: 0.07, round: true, draw: air },
  ],
  sticks: [{ id: 'doors', face: 'main', ...at2(-22, 67.5), tall: 0.1, boot: '#a39f90', ways: HANDLE, keeps: 'doors' }],
  // The controller: a short steel lever with a black ball, in a silver dome.
  pivot: new THREE.Vector3(BULB.x, TOP - 0.02, BULB.z), knob: { r: 0.0245, reach: 0.105 }, neutral: { face: 'shelf', u: 0.93, v: (BULB.z + 0.7) / 0.315 }, stop: { face: 'shelf', u: 0.309, v: 0.476, r: 0.015 },
  screen: SIS,
  added: { m: PILLAR, w: 0.15, h: 0.094, case: [0.03, 0.026] },
  zones: [
    zone('KeyR', 'Retningsvelger: 0, I, F ahead, B back. Here it changes ends (R)', at(SELECTOR.x + 0.015, TOP + 0.045, SELECTOR.z - 0.028), [0.032, 0.036, 0.045]),
    zone('cab:lock', 'Kontrollerlås: the key is turned across, so the controller is open', at(-0.35, TOP + 0.012, -0.625), [0.015, 0.012, 0.015]),
    zone('horn', 'Togfløyte: horn, sounds while held (H)', main(120, BAR.y, 0.012), [0.035, 0.02, 0.02], true),
    zone('cab:dead man', "Dødmannsknapp: the dead man's button at the end of the hand rail." + IDLE, main(-78, BAR.y, 0.012), [0.022, 0.02, 0.02]),
    zone('cab:mic', '38 Mikrofon for radio: where the driver speaks to the control centre', main(-106, -25, 0.004), [0.009, 0.006, 0.004]),
    zone('cab:handheld', 'Håndholdt radio: the radio in its holder, for the control centre. 27 on the desk is its talk button', RADIO, [0.09, 0.03, 0.01]),
    zone('cab:washer', '36 Spylere: washes the windscreen', main(165, 113, 0.006), [0.03, 0.0065, 0.006], true),
    zone('Space', 'Sikkerhetsbrems: pull it back for the emergency brake (Space)', at(BRAKE.x, BRAKE.y, BRAKE.z), [0.024, 0.024, 0.024]),
    zone('cab:blind', 'Solskjerm: sun blind down or up', at(-0.3, 2.83, -0.8), [0.16, 0.022, 0.04]),
    ...FOOT.map(({ action, label, hold, x, z, w }) => zone(action, label, at(x, FLOOR + 0.06, z), [w / 2, 0.035, 0.06], hold)),
  ],
  stands: STANDS, seat, body, furnish, print, cap, shapes,
  page: { size: [1344, 1760], caps: { y: 1140, size: 64 } }, number,
  colours: { panel: '#20262b', plastic: '#17191b', lining: '#4a5156', low: '#7c878d', ceiling: '#dcdcd4', frame: '#6f777c', seat: '#9d1f2c', cushion: '#6e6763', stripe: '#b3202f', knob: '#0e0f10', floor: '#5b5850', ink: '#d9dcda' },
  bright: 2.2, arms: '#dfe3e4', button: [LONG, SHORT], rocks: false, scale: 80,
};
function at2(x: number, y: number): { u: number; v: number } { const [u, v] = on(x, y); return { u, v }; }
