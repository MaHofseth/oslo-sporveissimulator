import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Sl79Desk } from '../src/vehicle/sl79/controls';
import { DESK } from '../src/vehicle/sl79/desk';
import { SL79 } from '../src/sim/drives';
import { Tram } from '../src/sim/tram';
import type { RailView } from '../src/sim/types';
import type { Shown } from '../src/vehicle/cab/screens';
import { off } from '../src/vehicle/sl79/sis';
import { within } from '../src/vehicle/old/shell';
import { spot } from '../src/vehicle/old/desk';
import { Mesher } from '../src/vehicle/mesh';
import { SITS } from '../src/body/seated';
import { SEAT, seat } from '../src/vehicle/sl79/seat';

const EYE = new THREE.Vector3(0, 2.2, 0), item = (id: string) => DESK.items.find((k) => k.id === id)!;
const at = (id: string) => { const k = item(id); return new THREE.Vector3().setFromMatrixPosition(spot(DESK.faces[k.face], k.u, k.v)); };
const number = (label: string) => Number(/^\d+/.exec(label)?.[0]);

describe('the desk of the SL79', () => {
  it("has every button and lamp of the first version's desk in the drivers' manual, once", () => {
    const on = DESK.items.filter((k) => k.face === 'main').map((k) => number(k.label));
    // 6 and 7 are the two instruments, 24 a blank plate, 25 the door handle, 38 the microphone.
    expect([...on].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, ...Array.from({ length: 16 }, (_, i) => 8 + i), ...Array.from({ length: 12 }, (_, i) => 26 + i)].filter((n) => n < 38));
    expect(DESK.gauges.map((g) => g.show)).toEqual(['volt', 'speed', 'press']);
    expect(DESK.items.filter((k) => k.face === 'over').map((k) => number(k.label))).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));
  });
  it('has them in the order they have in the photograph', () => {
    const x = (...ids: string[]) => ids.map((id) => at(id).x), rising = (v: number[]) => v.every((q, i) => !i || q > v[i - 1]);
    expect(rising(x('dead', 'converter', 'breaker', 'power', 'warn', 'stop', 'steps', 'flash', 'door1', 'force'))).toBe(true);
    expect(rising(x('door5', 'light', 'foldLeft', 'pointsLeft', 'turnLeft', 'turnRight', 'pointsRight', 'released', 'spare28', 'pa', 'outside'))).toBe(true);
    for (const col of [['warn', 'tcu', 'spare16', 'release', 'pointsRight'], ['stop', 'pram', 'shut', 'ready', 'released']]) expect(rising(col.map((id) => -at(id).y)), col.join()).toBe(true);
  });
  it('is within reach of whoever sits there', () => {
    // From the shoulders, 0.4 m under the eyes, to all but the panels under the ceiling, which one gets half up for.
    // What is only a lamp needs no reaching for, but those on the desk itself are among the buttons.
    for (const k of DESK.items) if (k.face === 'main' || (k.face !== 'over' && k.kind !== 'lamp')) expect(at(k.id).distanceTo(new THREE.Vector3(0, 1.8, 0.1)), k.id).toBeLessThan(0.9);
  });
  it('hides nothing of the track beyond 6 m from the nose', () => {
    // The highest edge of the desk, the screen and the lever against a line from the eyes to a rail. The screen is on the pillar.
    const { main, console: _c, ...rest } = DESK.faces, tops = [main, rest.shelf].flatMap((f) => [-1, 1].flatMap((a) => [-1, 1].map((b) => new THREE.Vector3((a * f.w) / 2, (b * f.h) / 2, 0).applyMatrix4(f.m))));
    const nose = within(DESK, 0, 1.5).z - 6, steep = (EYE.y - 0) / -nose;
    for (const p of tops) expect((EYE.y - p.y) / -p.z, `${p.toArray().map((v) => v.toFixed(2))}`).toBeGreaterThan(steep);
  });
  it('says how far off the timetable the tram is as the real screen does, in half minutes', () => {
    expect([0, 20, 31, -65, -275, 150, 9000].map(off)).toEqual(['0', '0', '–½', '+1', '+4½', '–2½', '–60']);
  });
});

describe('the controls of the SL79', () => {
  beforeAll(() => {
    const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => pen), set: () => true });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) });
  });
  afterAll(() => vi.unstubAllGlobals());
  const click = (d: Sl79Desk, action: string) => { d.press(action, true); d.press(action, false); };
  it('flash on one side, on the other, or with both buttons in on both as hazard lights', () => {
    const d = new Sl79Desk(DESK, new THREE.MeshBasicMaterial()), left = 'cab:turn:left', right = 'cab:turn:right';
    const now = () => { for (let i = 0; i < 40; i++) { d.tick(0.05); if (d.turning) return Number(d.turning); } return 0; };
    expect(now()).toBe(0); click(d, left); expect(now()).toBe(-1); click(d, right); expect(now()).toBe(2);
    click(d, left); expect(now()).toBe(1); click(d, right); expect(now()).toBe(0);
  });
  it('fold each mirror in and out again', () => {
    const d = new Sl79Desk(DESK, new THREE.MeshBasicMaterial()); expect(d.folded).toEqual([false, false]);
    click(d, 'cab:fold:left'); expect(d.folded).toEqual([true, false]); click(d, 'cab:fold:right'); expect(d.folded).toEqual([true, true]); click(d, 'cab:fold:left'); expect(d.folded).toEqual([false, true]);
  });
  const flat: RailView = { pose: (s) => ({ x: 0, y: 0, z: -s, dx: 0, dz: -1 }), height: () => 0, grade: () => 0, curvature: () => 0, limit: () => 99, limitOver: () => 99, nextLimit: () => undefined, end: 1e9 };
  /** The lamps of the panel for faults that are lit, and the one that warns of them. */
  const lit = (t: Tram, d = new Sl79Desk(DESK, new THREE.MeshBasicMaterial())) => {
    const on = (d as unknown as { lamps(t: Tram, s: Shown): Record<string, boolean> }).lamps(t, { limit: 50, doorSide: 1, line: '12', text: '', fleet: '112' });
    return Object.keys(on).filter((k) => on[k] && (k === 'warn' || k.startsWith('fault')));
  };
  it('have all 21 lamps for faults, dark while nothing is the matter and also with the doors open at a stop', () => {
    expect(DESK.items.filter((k) => k.face === 'faults').map((k) => [k.id, number(k.label)])).toEqual(Array.from({ length: 21 }, (_, i) => [`fault${i + 1}`, i + 1]));
    const t = new Tram(flat, undefined, SL79); expect(lit(t)).toEqual([]); t.doorsOpen = true; t.step(1); expect(lit(t)).toEqual([]);
  });
  it('light the lamp of what is the matter, and the one that warns until it is over', () => {
    const say = (does: (t: Tram) => void) => { const t = new Tram(flat, undefined, SL79); does(t); return lit(t); };
    expect(say((t) => { t.armUp = false; })).toEqual(['warn', 'fault17']);
    expect(say((t) => t.breakers(true))).toEqual(['warn', 'fault15']);
    expect(say((t) => { t.derailed = t.shaken = true; })).toEqual(['warn', 'fault1', 'fault4', 'fault12']);
    expect(say((t) => { t.shaken = true; })).toEqual(['warn', 'fault1', 'fault4']);
    expect(say((t) => { t.doorsOpen = true; t.setNotch(3); })).toEqual(['warn', 'fault8']);
    expect(say((t) => { t.doorsOpen = t.creeps = true; t.setNotch(3); })).toEqual([]);
    expect(say((t) => { t.emergency = true; })).toEqual(['warn']);
  });
  it('clear the faults by the main breaker, out and in, from the panel over the driver', () => {
    expect(['breakerIn', 'breakerOut'].map((id) => item(id).action)).toEqual(['breaker:in', 'breaker:out']);
    const t = new Tram(flat, undefined, SL79); t.shaken = true; t.breakers(true); t.breakers(false); expect(lit(t)).toEqual([]);
  });
  it('turn the motor selector through its four positions, for nothing', () => {
    const d = new Sl79Desk(DESK, new THREE.MeshBasicMaterial()), t = new Tram(flat, undefined, SL79), now = () => (d as unknown as { turned(): Record<string, number> }).turned().motors, seen = [now()];
    for (let i = 0; i < 4; i++) { click(d, item('motors').action); seen.push(now()); }
    expect(new Set(seen).size).toBe(4); expect(seen[4]).toBe(seen[0]); t.setNotch(5); for (let i = 0; i < 60; i++) t.step(0.05); expect(t.v).toBeGreaterThan(2);
  });
  it("have the lamps for low sand furthest back by the driver's left, one for each box, and behind them the extra heater", () => {
    const sand = DESK.items.filter((k) => k.id.startsWith('lowSand')), left = DESK.items.filter((k) => ['shelf', 'console', 'motor'].includes(k.face)); expect(sand).toHaveLength(6);
    expect(sand.map((k) => /([ALB])-boggi (venstre|høyre)/.exec(k.label)?.slice(1).join(' '))).toEqual(['A venstre', 'A høyre', 'L venstre', 'L høyre', 'B venstre', 'B høyre']);
    for (const k of sand) { expect(k.kind).toBe('lamp'); expect(at(k.id).x).toBeLessThan(-0.4); for (const o of left) expect(at(k.id).z).toBeGreaterThan(at(o.id).z); }
    for (const [i, k] of sand.entries()) if (i % 2) expect(at(k.id).x).toBeGreaterThan(at(sand[i - 1].id).x); // the right-hand one to the right
    const d = new Sl79Desk(DESK, new THREE.MeshBasicMaterial()), t = new Tram(flat, undefined, SL79), on = (id: string) => (d as unknown as { lamps(t: Tram, s: Shown): Record<string, boolean> }).lamps(t, { limit: 50, doorSide: 1, line: '12', text: '', fleet: '112' })[id] ?? false;
    expect(sand.some((k) => on(k.id))).toBe(false);
    for (const id of ['extraHeat1', 'extraHeat2']) { expect(at(id).z).toBeGreaterThan(at('lowSand6').z); expect(on(id)).toBe(false); click(d, item(id).action); expect(on(id)).toBe(true); click(d, item(id).action); expect(on(id)).toBe(false); }
  });
  it('has the tram\'s own number over the windscreen, above the sign to the passengers, both on the front between the glass and the ceiling', () => {
    const said: string[] = [], pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'fillText' ? (t: string) => said.push(t) : () => pen), set: () => true });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) });
    const d = new Sl79Desk(DESK, new THREE.MeshBasicMaterial()), t = new Tram(flat, undefined, SL79), show = (fleet: string) => { said.length = 0; d.update(t, { limit: 50, doorSide: 1, line: '12', text: '', fleet }, false, 0.05); return said.filter((q) => q.startsWith('VOGN')); };
    expect(said).toContain('VOGN NR.'); expect(show('103')).toEqual(['VOGN NR. 103']); expect(show('103')).toEqual([]); expect(show('117')).toEqual(['VOGN NR. 117']);
    const ends = (f: 'number' | 'sign') => { const { m, w, h } = DESK.faces[f]; return [-1, 1].flatMap((y) => [-1, 1].map((x) => new THREE.Vector3((x * w) / 2, (y * h) / 2, 0).applyMatrix4(m))); }, high = (f: 'number' | 'sign') => ends(f).map((p) => p.y);
    expect(Math.min(...high('number'))).toBeGreaterThan(Math.max(...high('sign'))); expect(Math.min(...high('sign'))).toBeGreaterThan(DESK.panes[0].y[1]); expect(Math.max(...high('number'))).toBeLessThan(DESK.ceiling);
  });
  it('have no dead man, and nothing on the button for door 5', () => {
    for (const k of [...DESK.items, ...(DESK.zones ?? [])].filter((k) => /d[øo]dmann|dead man/i.test(k.label))) expect(k.action, k.label).toMatch(/^cab:/);
    expect(item('door5').action).toMatch(/^cab:/); expect(item('door1').action).toBe('doors:1'); expect(item('ready').action).toBe('creep');
  });
  it('has a seat that holds whoever sits in it: under the thighs, behind the back, and clear of the armrest and the wall', () => {
    const to = new Mesher(); seat(to, DESK); const mesh = new THREE.Mesh(to.build(), new THREE.MeshBasicMaterial()), V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    // Only what faces the ray counts, so this also finds a cushion that is inside out.
    const far = (from: THREE.Vector3, way: THREE.Vector3) => new THREE.Raycaster(from, way).intersectObject(mesh)[0]?.distance ?? Infinity;
    const { hip, shoulder, knee } = SITS.sl79;
    for (const x of [-0.13, -0.06, 0.02, 0.1, 0.17]) for (const z of [-0.07, 0, 0.1, 0.2, 0.28]) { const y = 1.7 - far(V(x, 1.7, z), V(0, -1, 0)); expect(y, `${x} ${z}`).toBeGreaterThan(1.46); expect(y, `${x} ${z}`).toBeLessThan(1.53); }
    for (const x of [-0.06, 0.02, 0.1]) { expect(far(V(x, hip[0], hip[1]), V(0, 0, 1)), 'hips').toBeGreaterThan(0.11); expect(far(V(x, hip[0], hip[1]), V(0, 0, 1)), 'hips').toBeLessThan(0.17); expect(far(V(x, shoulder[0], shoulder[1]), V(0, 0, 1)), 'shoulders').toBeGreaterThan(0.12); }
    const { min, max } = new THREE.Box3().setFromObject(mesh);
    expect(min.z).toBeGreaterThan(knee[2] + 0.1); expect(max.z).toBeLessThan(DESK.back - 0.02); expect(min.x).toBeGreaterThan(SEAT.x - 0.26); expect(max.x).toBeLessThan(SEAT.x + 0.26);
  });
});
