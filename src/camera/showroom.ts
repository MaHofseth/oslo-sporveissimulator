/** The two ways of looking at the vehicles on the first page of the start menu: closer up from where one stands, and flying freely. */
import * as THREE from 'three';

/** How many times larger the vehicle may be drawn than what fits the stage. */
export const ZOOM = { min: 0.6, max: 8 };
export const zoomed = (by: number, times: number): number => THREE.MathUtils.clamp(by * times, ZOOM.min, ZOOM.max);
/** How far a turn of the wheel goes, as in the menu's map: a touchpad's pinch comes as a wheel with Ctrl. */
export const rolled = (e: { deltaY: number; deltaMode: number; ctrlKey: boolean }): number => -e.deltaY * (e.deltaMode ? 0.05 : e.ctrlKey ? 0.01 : 0.002);

/** How closely the turntable follows a hand, how soon it comes to rest once let go of, both a second, and how fast it goes at most, in radians a second. */
const GRIP = 22, WEAR = 1.8, MOST = 9;
/** What the van stands on: it follows a hand softly, and runs on for a moment when let go of. */
export class Turntable {
  /** Radians a second, once let go of. */
  private speed = 0;
  /** What the hand has turned that is still to be followed. */
  private owed = 0;
  private held = false;

  /** Whether it is on its way round. */
  get moving(): boolean { return this.speed !== 0 || this.owed !== 0; }
  stop(): void { this.speed = this.owed = 0; }
  grab(): void { this.held = true; this.stop(); }
  push(by: number): void { if (this.held) this.owed += by; }
  /** It runs on as fast as it was following, or, with `still`, only to where the hand left it. */
  release(still: boolean): void {
    if (!this.held) return;
    this.held = false; if (still) return;
    this.speed = THREE.MathUtils.clamp(this.owed * GRIP, -MOST, MOST); this.owed = 0;
  }
  /** How far it turns in this time. */
  step(dt: number): number {
    const by = this.owed * (1 - Math.exp(-dt * GRIP)), wear = Math.exp(-dt * WEAR), on = (this.speed * (1 - wear)) / WEAR; // just as far whatever the frame rate
    this.owed -= by; this.speed *= wear;
    if (Math.abs(this.owed) < 1e-4) this.owed = 0;
    if (Math.abs(this.speed) < 0.01) this.speed = 0;
    return by + on;
  }
}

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
