/**
 * Four small red lamps in a column on the round corner at the right of the rear, after photographs of number 103 when new and of 112.
 * While the doors are in use one is lit at a time, from the top down, over and over. How fast they really ran is not known.
 */
import * as THREE from 'three';
import type { Tram } from '../../sim/tram';
import { spun } from '../old/body';
import { at, type Mesher } from '../mesh';
import { NOSE } from './nose';
import { Openers } from './openers';
import { LENGTH, SECTIONS } from './plan';

/** Seconds each of them is lit. */
export const EACH = 0.25;
/** Along the outline of the rear from its middle, to the right for the tram, and their heights, from the top. */
const S = -1, Y = [1.345, 1.225, 1.105, 0.985], R = 0.034, OUT = 0.03;
/** Which of them is lit, 0 the uppermost, after the doors have been in use for so long. */
export const lampAt = (seconds: number): number => Math.floor(seconds / EACH + 1e-6) % Y.length;
/** Released, open or not shut yet. */
export const doorsInUse = (tram: Pick<Tram, 'doorsOpen' | 'doors'>): boolean => tram.doorsOpen || tram.doors > 0;

/** Where they are, z out of the body, in the frame of the rear section. */
const END = at(0, 0, LENGTH - SECTIONS[1].centre, 0, Math.PI);
export const PLACES: readonly THREE.Matrix4[] = Y.map((y) => END.clone().multiply(NOSE.frame(S, y)));
/** The caps as they are unlit. */
export function caps(to: Mesher): void {
  for (const m of PLACES) spun(to, m.clone().multiply(at(0, 0, 0, Math.PI / 2)), [[R + 0.006, 0, '#23272a'], [R + 0.006, 0.006], [R, 0.006, '#8d1a1c'], [R * 0.86, OUT * 0.72], [R * 0.45, OUT], [0, OUT + 0.001]], 10);
}

let shape: THREE.BufferGeometry | undefined, red: THREE.Material | undefined;
/** The one that is lit: a single shape that goes from place to place, and is only drawn while the doors are in use. */
export class DoorLamps {
  readonly lit: THREE.Mesh;
  private seconds = 0;
  /** Those in the buttons at the doors. */
  readonly openers: Openers;
  constructor(sections: readonly THREE.Object3D[], first = false) {
    this.openers = new Openers(sections, first);
    shape ??= new THREE.SphereGeometry(1, 10, 4, 0, 2 * Math.PI, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(R + 0.004, R + 0.004, OUT + 0.005);
    this.lit = new THREE.Mesh(shape, red ??= new THREE.MeshBasicMaterial({ color: '#ff3524', toneMapped: false }));
    this.lit.matrixAutoUpdate = this.lit.visible = false; sections[sections.length - 1].add(this.lit);
  }
  /** `inside` says whether the saloon is drawn. */
  update(tram: Pick<Tram, 'doorsOpen' | 'doors' | 'doorSwitch'>, dt: number, inside = false): void {
    this.openers.update(tram, inside);
    const { lit } = this, on = doorsInUse(tram); this.seconds = on && lit.visible ? this.seconds + dt : 0; lit.visible = on;
    if (on) { lit.matrix.copy(PLACES[lampAt(this.seconds)]).multiply(LIFT); lit.matrixWorldNeedsUpdate = true; }
  }
}
const LIFT = new THREE.Matrix4().makeTranslation(0, 0, 0.004);
