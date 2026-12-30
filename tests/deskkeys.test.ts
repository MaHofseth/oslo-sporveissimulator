import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Hands } from '../src/hands/index';
import { controlsFor, stepped, type DoorsNow } from '../src/hands/desk';
import type { Pose, RailView } from '../src/sim/types';
import { Tram } from '../src/sim/tram';
import { Vehicle } from '../src/vehicle';
import { EYE_AT } from '../src/vehicle/cab/layout';
import { KINDS, drawnAs, type TramKind } from '../src/vehicle/kinds';

const P = (s: number): Pose => ({ x: 0, y: 0, z: -s, dx: 0, dz: -1 }), DT = 1 / 60;
const flat: RailView = { pose: P, height: () => 0, grade: () => 0, curvature: () => 0, limit: () => 99, limitOver: () => 99, nextLimit: () => undefined, end: 1e9 };
/** A page with nothing on it, for the wheel and the glass. */
function page(): object {
  const el: object = new Proxy(function () { /* nothing */ }, {
    get: (t, k) => (k === 'querySelectorAll' ? () => Array.from({ length: 8 }, () => el) : k === 'width' || k === 'height' ? 1 : k === Symbol.toPrimitive ? () => '' : k === 'prototype' ? (t as { prototype: object }).prototype : el),
    set: () => true, apply: () => el,
  });
  return { createElement: () => el };
}
beforeAll(() => { vi.stubGlobal('document', page()); vi.stubGlobal('addEventListener', () => undefined); vi.stubGlobal('matchMedia', () => ({ matches: false })); });
afterAll(() => vi.unstubAllGlobals());

const SHUT: DoorsNow = { open: false }, OPEN: DoorsNow = { open: true };
const stick = (name: 'mode' | 'left' | 'right', open: boolean): DoorsNow => ({ open, stick: { name, mode: open ? 'asked' : 'off' } });
type Row = readonly [key: string, doors: DoorsNow, control: string | undefined];
const both = (key: string, control: string | undefined): Row => [key, SHUT, control];
/** What each desk has for a key, written out: undefined is a pedal, or nothing at all. */
const PLAIN: readonly Row[] = [['KeyD', SHUT, 'doors:open'], ['KeyD', OPEN, 'doors:close'], ['KeyO', SHUT, 'doors:open'], both('KeyH', 'horn'), both('Space', 'Space'), both('KeyR', 'KeyR')];
const GAME: readonly Row[] = [both('KeyT', 'KeyT'), both('KeyM', 'KeyM'), both('Shift', 'boost')], POINTS: readonly Row[] = [both('ArrowLeft', 'ArrowLeft'), both('ArrowRight', 'ArrowRight')];
const SL79: readonly Row[] = [...PLAIN, ...GAME, ...POINTS, both('KeyB', undefined), both('KeyZ', undefined), ['KeyI', stick('mode', true), 'doors:mode:off'], ['KeyK', stick('mode', true), 'doors:mode:all'], ['KeyD', stick('mode', false), 'doors:mode:all'], ['KeyD', stick('mode', true), 'doors:mode:off'], ['KeyO', stick('mode', false), 'doors:mode:all']];
const MX: readonly Row[] = [...PLAIN, ...GAME, ...POINTS, both('KeyB', 'KeyB'), both('KeyZ', 'sand'), both('KeyI', undefined), both('KeyK', undefined)];
const DESKS: Record<string, readonly [kind: () => TramKind, rows: readonly Row[], rear?: true]> = {
  SL18: [() => KINDS.sl18, MX],
  SL79: [() => KINDS.sl79, SL79], 'SL79 as new': [() => drawnAs('original79'), SL79],
  'SL79 at the back': [() => KINDS.sl79, [...PLAIN, both('KeyB', 'KeyB'), ...['KeyT', 'KeyM', 'Shift', 'ArrowLeft', 'ArrowRight', 'KeyZ'].map((k) => both(k, undefined)), ['KeyI', stick('mode', true), undefined]], true],
  SL95: [() => KINDS.sl95, [
    ...(['left', 'right'] as const).flatMap((s): Row[] => [['KeyD', stick(s, false), `doors:${s}:all`], ['KeyD', stick(s, true), `doors:${s}:off`], ['KeyI', stick(s, true), `doors:${s}:off`], ['KeyK', stick(s, true), `doors:${s}:all`], ['KeyK', stick(s, false), `doors:${s}:asked`]]),
    ...PLAIN.slice(3), ...GAME, both('ArrowLeft', 'points'), both('ArrowRight', 'points'), both('KeyB', undefined), both('KeyZ', undefined),
  ]],
  'MX3000, 3 cars': [() => KINDS.mx3000, MX], 'MX3000, 6 cars': [() => drawnAs('mx3000', 6), MX],
};
function seat(name: string): { vehicle: Vehicle; camera: THREE.PerspectiveCamera } {
  const [kind, , rear] = DESKS[name], k = kind(), vehicle = new Vehicle({ pose: P }, k), tram = new Tram(flat, 'clear', k.drive), camera = new THREE.PerspectiveCamera(62, 1.7, 0.05, 100);
  tram.s = 150; tram.rear = !!rear; vehicle.update(tram, 50, true, DT); vehicle.cab.updateMatrixWorld(true);
  vehicle.cab.localToWorld(camera.position.copy(EYE_AT)); vehicle.cab.getWorldQuaternion(camera.quaternion); camera.updateMatrixWorld(true);
  return { vehicle, camera };
}

describe('the keys and what they are for on the desk', () => {
  it.each(Object.keys(DESKS))('has the right control for every key in the %s, and the hand goes to it', (name) => {
    const { vehicle, camera } = seat(name), SITS = { walked: 0, seat: true, eyes: true }, seen = camera.quaternion.clone(), at = new THREE.Vector3(), m = new THREE.Matrix4(), wrong: string[] = [];
    const host = { notice: () => undefined, sound: () => undefined, fire: () => undefined, changed: () => undefined, greet: () => undefined, named: () => undefined, soak: () => undefined, town: () => ({ feet: { x: 0, y: 0, z: 0 }, height: () => 0, clear: () => true, car: () => Infinity, trams: [] }) };
    const hands = new Hands(host as unknown as ConstructorParameters<typeof Hands>[0]);
    for (const [key, doors, want] of DESKS[name][1]) {
      const found = controlsFor(key, doors).find((a) => vehicle.touch(a)); expect(found, key).toBe(want);
      if (!found) continue;
      const touch = vehicle.touch(found)!; let landed = false, left = false;
      at.setFromMatrixPosition(touch.at(m)); camera.quaternion.copy(seen); camera.updateMatrixWorld(true); camera.lookAt(at); camera.updateMatrixWorld(true);
      hands.press(touch, () => { landed = true; }, () => { left = true; });
      for (let i = 0; i < 90; i++) hands.update(DT, camera, SITS);
      if (!landed || left) wrong.push(`${key} is not held on ${found}`); // for as long as the key is down
      hands.lift(); for (let i = 0; i < 40; i++) hands.update(DT, camera, SITS);
      if (!left || hands.pressing) wrong.push(`${key} never leaves ${found}`);
    }
    expect(wrong).toEqual([]);
  });
  it('knows the one button for the doors both ways, for when the other is out of the picture', () => {
    for (const name of ['SL18', 'MX3000, 3 cars', 'MX3000, 6 cars']) { const { vehicle } = seat(name); for (const doors of [SHUT, OPEN]) expect(controlsFor('KeyD', doors).filter((a) => vehicle.touch(a)), name).toEqual([doors.open ? 'doors:close' : 'doors:open', 'KeyD']); }
  });
  it('leaves alone the keys that no desk has anything for', () => { for (const key of ['KeyW', 'KeyS', 'KeyX', 'ArrowUp', 'ArrowDown', 'KeyV', 'KeyJ', 'KeyC', 'KeyF', 'KeyQ', 'KeyU', 'KeyY', 'KeyG', 'KeyN', 'Digit0', 'Escape', 'toString']) expect(controlsFor(key, OPEN), key).toEqual([]); });
  it('moves the stick for the doors one step, and no further than its ends', () => { expect([stepped('off', -1), stepped('off', 1), stepped('asked', 1), stepped('all', 1), stepped('all', -1)]).toEqual(['off', 'asked', 'all', 'all', 'asked']); });
});

describe('main.ts', () => {
  const main = readFileSync('src/main.ts', 'utf8'), part = (a: string, b: string): string => { const i = main.indexOf(a), j = main.indexOf(b, i); expect(i, a).toBeGreaterThan(-1); expect(j, b).toBeGreaterThan(i); return main.slice(i, j); };
  it('sends the hand along with a key once, however long it is held, and acts in the same moment', () => {
    const pressed = part("addEventListener('keydown', (e) => {\n    if (e.code === 'Space'", '\n  });');
    expect(pressed).toMatch(/if \(!e\.repeat\) handTo\(e\.code, true\);[^}]*act\(e\.code\);/); expect(pressed).toContain('if (!e.repeat) { handTo(e.code, true); horn(true);'); expect(pressed).not.toMatch(/setTimeout|await/);
    expect(part("addEventListener('keyup', (e) => {\n    held", '\n  });')).toContain('letUp(');
  });
  it('has one way to the desk for keys and for the buttons of the HUD, and none on foot or in the van', () => {
    expect(part("for (const nav of ['#buttons'", '\n  });')).toMatch(/handTo\(key\);.*\n\s*act\(key\);/); expect(part('function handTo(', '\n  }')).toContain('if (walker || driving || arrival || passage');
  });
});
