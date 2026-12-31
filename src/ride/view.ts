/** What the player sees of their own ride: their own body with both hands on the bar (grip.ts), and from behind the whole of it; and where the camera is. */
import * as THREE from 'three';
import type { Walker } from '../car/walker';
import { WALK } from '../car/walker';
import { UNIFORM } from '../world/traffic';
import { Grip } from './grip';
import { Herd, seat, sit } from './model';
import type { Make, Ride } from './physics';

/** The eyes, up and back from the middle of it on the ground; where they look by themselves; and the field of view, degrees. */
export const EYES: Record<Make, { y: number; z: number }> = { bike: { y: 1.63, z: 0.34 }, scooter: { y: 1.66, z: 0.34 } };
export const GAZE = -0.2, FOV = 74;
const STEP_ON = 0.45; // seconds
const ease = (t: number) => t * t * (3 - 2 * t), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export interface Seen { /** With their own eyes, not from behind. */ eyes: boolean; /** The right hand has something to do. */ busy: boolean; /** It waves. */ waves: boolean; color: readonly number[]; city: boolean; since: number }

/** The cameras behind the van and what is ridden have always been this much nearer than their distance says. */
export const NEARER = 0.91;
/** From behind: the rider's pitch that is a level view, and the one it begins with; how high up the ride the camera looks, and how much higher than on its arc it is. */
const LEVEL = 0.24, OUTSIDE = -0.04, AIM = 1.25, UP = 0.15;
export class RideView {
  readonly group = new THREE.Group();
  private readonly herds = { bike: new Herd('bike', 1), scooter: new Herd('scooter', 1), rider: new Herd('rider', 1) };
  readonly grip = new Grip();
  private readonly seat = seat();
  private off = 0; private still = 1; private up = 0; private time = 0;
  /** From behind: how far the camera is late round a bend, radians, where the rider looked last, and how high the ride is taken to be. */
  private late = 0; private gaze = 0; private high = 0; private own = false;
  /** How far the camera stays behind, and when the player last turned it by hand. */
  dist = 4.4; turned = -Infinity;
  /** Where the eyes were before getting on. */
  private readonly from = new THREE.Vector3(); private started = -1;
  constructor() { this.group.add(this.grip.group, ...Object.values(this.herds).map((h) => h.mesh)); this.group.visible = false; }
  /** The rider's pitch with the camera behind them as low as it goes, half a metre over the ground at any distance, and as high as it goes. */
  get steepest(): number { return LEVEL + Math.asin(Math.min(0.9, (AIM + UP - 0.5) / (this.dist * NEARER))); }
  readonly flattest = LEVEL - 1.4;
  /** How high the ride is for a camera behind it: a little late. */
  get height(): number { return this.high; }
  hide(): void { this.group.visible = false; this.started = -1; }

  update(dt: number, ride: Ride, { eyes, busy, waves, color, city }: Seen): void {
    const { herds, grip, group } = this, { make } = ride;
    this.time += dt; group.visible = true;
    this.off = Math.max(0, Math.min(1, this.off + (busy ? dt : -dt) * 5)); this.up = Math.max(0, Math.min(1, this.up + (waves ? dt : -dt) * 4));
    this.still += ((ride.speed < 0.5 && !ride.pedalling ? 1 : 0) - this.still) * (1 - Math.exp(-dt * 9));
    // Set down by the mesh's own place, and not by its copy's: the numbers in a shader are too coarse 10 km from the middle of the map.
    const tip = Math.max(0, this.still - 0.2) * 0.05 * (make === 'bike' ? 1 : 0.5);
    const rock = make === 'bike' && ride.pedalling ? Math.sin(ride.crank) * 0.09 * Math.max(0, ride.work - 0.5) : 0; // thrown from side to side in a sprint
    TURN.set(ride.pitch, ride.yaw, -ride.lean + tip + rock, 'YXZ');
    for (const h of Object.values(herds)) { h.begin(); h.mesh.position.set(ride.x, ride.y, ride.z); }
    AT.makeRotationFromEuler(TURN);
    POSE[0] = ride.steer; POSE[1] = (ride.rolled / (make === 'bike' ? 0.34 : 0.12)) % (Math.PI * 2); POSE[2] = ride.crank % (Math.PI * 2); POSE[3] = city ? 1 : 0;
    herds[make].add(AT, POSE, color);
    sit(this.seat, { make, steer: ride.steer, crank: ride.crank, still: ease(this.still), hard: ride.work, wave: ease(this.up), wag: Math.sin(this.time * 9), own: eyes, jolt: -ride.jolt * 0.6 });
    herds.rider.add(AT, this.seat.hip, this.seat.feet, this.seat.left, this.seat.right, UNIFORM);
    for (const h of Object.values(herds)) h.end();
    grip.group.visible = eyes;
    if (eyes) { grip.group.position.set(ride.x, ride.y, ride.z); grip.group.quaternion.setFromEuler(TURN); grip.update(dt, make, this.seat, ride.steer, ease(this.off), ride.braking && ride.speed > 0.3); }
  }

  /** With their own eyes the view comes back to the road ahead when nobody has turned it for a while. From outside it goes round with the ride, and stays from where the player looks. */
  private look(dt: number, w: Walker, ride: Ride, eyes: boolean): void {
    if (!eyes && this.started >= 0.8) { w.yaw += wrap(ride.gaze - this.gaze); return; }
    const first = this.started >= 0 && this.started < 0.8, gone = performance.now() - this.turned;
    if (!first && (gone < 2200 || ride.speed < 1)) return;
    const k = 1 - Math.exp(-dt * (first ? 9 : 2.2)), way = wrap(ride.gaze - w.yaw);
    w.yaw += way * k; w.pitch += ((eyes ? GAZE : OUTSIDE) - w.pitch) * k;
  }

  camera(dt: number, camera: THREE.PerspectiveCamera, w: Walker, ride: Ride, eyes: boolean, place: (at: THREE.Vector3, yaw: number, wish: { pitch: number; dist: number; up: number }) => void): void {
    const fresh = this.started < 0;
    if (eyes !== this.own) { if (!eyes && !fresh) w.pitch = OUTSIDE; this.own = eyes; }
    if (fresh) { this.started = 0; this.from.copy(camera.position); if (this.from.distanceTo(V.set(ride.x, ride.y + WALK.eye, ride.z)) > 4) this.started = STEP_ON; }
    this.started += dt;
    this.look(dt, w, ride, eyes);
    this.late = fresh ? 0 : Math.max(-0.6, Math.min(0.6, (this.late - wrap(ride.gaze - this.gaze)) * Math.exp(-dt * 4.5))); this.gaze = ride.gaze;
    this.high = fresh || Math.abs(ride.y - this.high) > 2 ? ride.y : this.high + (ride.y - this.high) * (1 - Math.exp(-dt * 11)); // kerbs and hops shake the ride, not the view
    const { y, z } = EYES[ride.make], s = Math.sin(ride.yaw), c = Math.cos(ride.yaw), out = Math.sin(ride.lean) * y * 0.75, bob = ride.pedalling ? Math.sin(ride.crank * 2) * 0.006 : 0;
    // Round the bar rather than the neck: looking back, one sees over the shoulder.
    V.set(ride.x + s * z + c * out, ride.y + y + ride.jolt * 0.55 + bob - (1 - Math.cos(ride.lean)) * y * 0.5 - Math.sin(ride.pitch) * z, ride.z + c * z - s * out);
    if (eyes) {
      const t = ease(Math.min(1, this.started / STEP_ON));
      camera.position.lerpVectors(this.from, V, t);
      camera.rotation.set(w.pitch + ride.pitch * 0.6, w.yaw, -ride.lean * 0.34 * t * Math.cos(w.yaw - ride.yaw), 'YXZ');
    } else {
      // Where the camera is there, clear of houses and trees, is worked out for all that are outside: src/camera/round.ts.
      V.set(ride.x, this.high + AIM, ride.z);
      place(V, w.yaw + this.late, { pitch: LEVEL - Math.min(w.pitch, this.steepest), dist: this.dist * NEARER, up: UP });
      camera.lookAt(V);
    }
  }
}
const AT = new THREE.Matrix4(), TURN = new THREE.Euler(), V = new THREE.Vector3(), POSE = [0, 0, 0, 0];
