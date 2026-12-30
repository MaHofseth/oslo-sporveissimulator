import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Sl79Desk } from '../src/vehicle/sl79/controls';
import { DESK } from '../src/vehicle/sl79/desk';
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
    for (const k of DESK.items) if (k.face !== 'over') expect(at(k.id).distanceTo(new THREE.Vector3(0, 1.8, 0.1)), k.id).toBeLessThan(0.9);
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
});
