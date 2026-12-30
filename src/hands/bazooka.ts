/** The bazooka: a tube on the right shoulder with a grip under it, and the rocket in it, which is gone when it has been fired until the next one is pushed in from the front. */
import * as THREE from 'three';
import { rocket } from '../world/rockets/model';
import { Shapes } from '../world/traffic/models';
import { RELOAD } from './kit';

/** Metres: how high the tube lies over the hand, half its width, and its two ends. The hand is at 0. */
const HIGH = 0.088, R = 0.046, FRONT = -0.3, END = 0.62;
/** Seconds after a shot when the next rocket comes into view, and when it is in. */
const COMES = 0.45, IN = 1.25;
const ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

export class Bazooka {
  readonly group = new THREE.Group();
  /** Where the rocket leaves, and where the fire comes out behind. */
  readonly muzzle = new THREE.Object3D(); readonly vent = new THREE.Object3D();
  private readonly rocket: THREE.Mesh;
  constructor() {
    const s = new Shapes(), pipe = (r0: number, r1: number, z0: number, z1: number, color: string, inside = false) => { const g = new THREE.CylinderGeometry(r1, r0, z1 - z0, 16, 1, true).rotateX(Math.PI / 2); if (inside) { const i = g.index!; for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); } const n = g.getAttribute('normal'); for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k)); } s.add(g, color, [0, HIGH, (z0 + z1) / 2], true); };
    const ring = (z: number, r0: number, r1: number, front: boolean, color: string) => { const g = new THREE.RingGeometry(r0, r1, 16); if (front) g.rotateY(Math.PI); s.add(g, color, [0, HIGH, z], true); };
    pipe(R, R, FRONT, END, '#59653f'); pipe(R - 0.005, R - 0.005, FRONT, END, '#1c1f1a', true); ring(FRONT, R - 0.005, R + 0.006, true, '#333a29');
    pipe(R + 0.006, R + 0.006, FRONT, FRONT + 0.035, '#333a29'); ring(FRONT + 0.035, R, R + 0.006, false, '#333a29'); // a rim at the front
    pipe(R + 0.004, R + 0.004, -0.13, -0.095, '#d9a21f'); pipe(R + 0.007, R + 0.007, 0.13, 0.33, '#2a2d27'); ring(0.13, R, R + 0.007, true, '#2a2d27'); // a yellow band, and what lies on the shoulder
    pipe(R, R + 0.03, END, END + 0.09, '#333a29'); pipe(R - 0.004, R + 0.026, END, END + 0.09, '#161815', true); // wider behind
    const part = (color: string, w: number, h: number, l: number, x: number, y: number, z: number, tilt = 0) => s.add(new THREE.BoxGeometry(w, h, l).rotateX(tilt), color, [x, y, z]);
    part('#22251f', 0.026, 0.1, 0.042, 0, -0.042, 0.022, 0.22); part('#22251f', 0.024, 0.04, 0.13, 0, 0.026, -0.012); // grip, and what holds it to the tube
    part('#16191b', 0.008, 0.006, 0.045, 0, -0.03, -0.025); part('#16191b', 0.008, 0.032, 0.006, 0, -0.016, -0.046); // guard
    part('#22251f', 0.012, 0.03, 0.05, -R - 0.004, HIGH + 0.028, -0.1); part('#0d0f10', 0.026, 0.03, 0.075, -R - 0.016, HIGH + 0.052, -0.1); part('#7fb7c9', 0.018, 0.021, 0.002, -R - 0.016, HIGH + 0.052, -0.062); // a sight on the left
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.12 });
    this.rocket = new THREE.Mesh(rocket(), paint); this.muzzle.position.set(0, HIGH, FRONT - 0.05); this.vent.position.set(0, HIGH, END + 0.12);
    this.group.add(new THREE.Mesh(s.build(), paint), this.rocket, this.muzzle, this.vent); this.update(Infinity);
  }
  /** `t` seconds after the last shot. Gives how far the tube is lowered for the next rocket, 0 to 1. */
  update(t: number): number {
    const k = ease((t - COMES) / (IN - COMES)), up = ease((t - COMES) / 0.3); this.rocket.visible = t > COMES;
    this.rocket.position.set((1 - k) * 0.03, HIGH - (1 - up) * 0.3, FRONT - 0.005 - (1 - k) * 0.34); this.rocket.rotation.set((1 - up) * 0.6, 0, (1 - k) * 0.8);
    return ease((t - 0.2) / 0.3) * (1 - ease((t - IN + 0.05) / (RELOAD - IN)));
  }
}
