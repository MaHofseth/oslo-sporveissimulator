/**
 * The light in the buttons that passengers open the SL79's doors with, outside and inside: after the drivers' manual it is lit while
 * the driver has released the doors. No photograph found shows it lit, so its colour is a guess. The button on the pole behind the
 * front door is covered and not in use, says the manual, and stays dark.
 */
import * as THREE from 'three';
import type { Tram } from '../../sim/tram';
import { at, Mesher } from '../mesh';
import { BUTTONS, highs, R } from './buttons';
import { DOORS, FLOOR, HALF, SECTIONS, SL79 } from './plan';
import { bent } from './room';

/** The driver has released the doors for passengers to open: not when only the front one was opened from the desk. */
export const released = (tram: Pick<Tram, 'doorsOpen' | 'doorSwitch'>): boolean => tram.doorsOpen && !tram.doorSwitch?.alone;
const LIGHT = '#fff0ae';
/** The poles with a button in use, as inside.ts hangs them there. */
export const POLES = SL79.poles.filter((p) => p.x >= 0.3 && (!bent(p) || p.x > 0) && p.d > DOORS[0].d + DOORS[0].leaf + 0.3);

/** What is lit in one half of the car: the ring in each button outside, and one round the white button on each pole. */
function rings(section: number, first: boolean, inside: boolean): THREE.BufferGeometry {
  const m = new Mesher(), z = (d: number) => d - SECTIONS[section].centre;
  if (inside) { for (const p of POLES) if (p.section === section) for (const g of [1, -1]) m.add(new THREE.RingGeometry(0.0165, 0.0235, 16, 1), LIGHT, at(p.x, FLOOR + 1.18, z(p.d) + g * 0.033, 0, g > 0 ? 0 : Math.PI)); }
  else for (const b of BUTTONS) if (DOORS[b.door].section === section) for (const y of highs(b, first)) m.add(new THREE.RingGeometry(R * 0.34, R * 0.58, 18, 1), LIGHT, at(HALF + 0.0255, y, z(b.d), 0, Math.PI / 2));
  return m.build();
}
const shapes = new Map<string, THREE.BufferGeometry>();
const shape = (section: number, first: boolean, inside: boolean) => { const key = `${section} ${first && !inside} ${inside}`; let g = shapes.get(key); if (!g) shapes.set(key, g = rings(section, first, inside)); return g; };
let glow: THREE.Material | undefined;

export class Openers {
  readonly outer: readonly THREE.Mesh[];
  readonly inner: readonly THREE.Mesh[];
  constructor(sections: readonly THREE.Object3D[], first: boolean) {
    glow ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const each = (inside: boolean) => sections.map((s, i) => { const o = new THREE.Mesh(shape(i, first, inside), glow); o.visible = o.matrixAutoUpdate = false; s.add(o); return o; });
    this.outer = each(false); this.inner = each(true);
  }
  update(tram: Pick<Tram, 'doorsOpen' | 'doorSwitch'>, inside: boolean): void {
    const on = released(tram); for (const o of this.outer) o.visible = on; for (const o of this.inner) o.visible = on && inside;
  }
}
