/** The two ways of looking at the vehicles on the first page of the start menu: closer up from where one stands, and flying freely. */
import * as THREE from 'three';

/** How many times larger the vehicle may be drawn than what fits the stage. */
export const ZOOM = { min: 0.6, max: 8 };
export const zoomed = (by: number, times: number): number => THREE.MathUtils.clamp(by * times, ZOOM.min, ZOOM.max);
/** How far a turn of the wheel goes, as in the menu's map: a touchpad's pinch comes as a wheel with Ctrl. */
export const rolled = (e: { deltaY: number; deltaMode: number; ctrlKey: boolean }): number => -e.deltaY * (e.deltaMode ? 0.05 : e.ctrlKey ? 0.01 : 0.002);

/** The keys of the free camera, the same as in the game. */
export const FLY = /^(Key[WASDQE]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/;
const SPEED = 8, FAST = 28, LOW = 0.3, HIGH = 40, way = new THREE.Vector3();
/** A camera flown with the keys, over the floor and not out of sight of the vehicle. */
export class Flight {
  readonly at = new THREE.Vector3();
  readonly look = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly turn = new THREE.Quaternion();
  private readonly reach: number;

  /** From `at`, looking along `to`. */
  constructor(at: THREE.Vector3, to: THREE.Vector3) {
    this.at.copy(at); this.reach = Math.max(70, Math.hypot(at.x, at.z) + 10);
    const { x, y, z } = way.copy(to).normalize();
    this.look.set(Math.asin(y), Math.atan2(-x, -z), 0);
    this.move(0, 0, 0);
  }
  /** Turns the way the hand drags the picture. */
  swing(dx: number, dy: number): void {
    this.look.y += dx * 0.003; this.look.x = THREE.MathUtils.clamp(this.look.x + dy * 0.003, -1.5, 1.5);
  }
  /** Metres to its right, upwards on the screen, and ahead. */
  move(right: number, up: number, ahead: number): void {
    this.at.add(way.set(right, up, -ahead).applyQuaternion(this.turn.setFromEuler(this.look)));
    this.keep();
  }
  step(dt: number, held: ReadonlySet<string>): void {
    const on = (...codes: string[]) => Number(codes.some((c) => held.has(c))), by = (on('ShiftLeft', 'ShiftRight') ? FAST : SPEED) * dt;
    const right = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), ahead = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), k = by / (Math.hypot(right, ahead) || 1);
    this.at.y += (on('KeyE') - on('KeyQ')) * by;
    this.move(right * k, 0, ahead * k);
  }
  private keep(): void {
    const { at } = this, k = Math.min(1, this.reach / (Math.hypot(at.x, at.z) || 1));
    at.set(at.x * k, THREE.MathUtils.clamp(at.y, LOW, HIGH), at.z * k);
  }
}
