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
  it('have no dead man, and nothing on the button for door 5', () => {
    for (const k of [...DESK.items, ...(DESK.zones ?? [])].filter((k) => /d[øo]dmann|dead man/i.test(k.label))) expect(k.action, k.label).toMatch(/^cab:/);
    expect(item('door5').action).toMatch(/^cab:/); expect(item('door1').action).toBe('doors:1'); expect(item('ready').action).toBe('creep');
  });
});
