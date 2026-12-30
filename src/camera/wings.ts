/** Flying the free camera with the keys, in the game and on the start menu, the way one flies in Minecraft. */
import * as THREE from 'three';

/** The keys it takes. Q and E do nothing up there, so that they do not do what they do on the ground, such as getting out of the van. */
export const FLY = /^(Key[WASDQE]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space)$/;
/** How soon the second tap has to come, in milliseconds. */
const TWICE = 300;
const AHEAD = ['KeyW', 'ArrowUp'];

/** W A S D go level, wherever one looks; Space is up and Shift down. Ahead tapped twice and held is fast. */
export class Wings {
  /** Whether it goes fast, for as long as the way ahead is held. */
  fast = false;
  private tapped = { code: '', at: -Infinity };

  /** A key has gone down, at a time in milliseconds. Not for the repeats of one that is held. */
  press(code: string, at: number): void {
    if (AHEAD.includes(code) && code === this.tapped.code && at - this.tapped.at < TWICE) this.fast = true;
    this.tapped = { code, at };
  }
  /** Moves `at` by the keys held, looking `yaw` round. The speeds are in metres a second. */
  step(at: THREE.Vector3, yaw: number, held: ReadonlySet<string>, dt: number, speed: { slow: number; fast: number }): void {
    const on = (...codes: string[]) => Number(codes.some((c) => held.has(c)));
    if (!on(...AHEAD)) this.fast = false;
    const right = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), ahead = on(...AHEAD) - on('KeyS', 'ArrowDown');
    const by = (this.fast ? speed.fast : speed.slow) * dt, k = by / (Math.hypot(right, ahead) || 1), sin = Math.sin(yaw), cos = Math.cos(yaw);
    at.x += (right * cos - ahead * sin) * k;
    at.z -= (right * sin + ahead * cos) * k;
    at.y += (on('Space') - on('ShiftLeft', 'ShiftRight')) * by;
  }
}
