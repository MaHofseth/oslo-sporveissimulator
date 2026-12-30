/** Gets a place ready that one may soon be at, while the player still chooses: its streets, and the special places round it. No graphics of its own. */
import * as THREE from 'three';
import { quiet } from './breath';
import { failed } from './failed';
import { unseen, type Told } from './progress';

/** What has to be there before a picture is shown, metres: under ground one sees the station only. The rest comes while driving, nearest first. */
export const NEARBY = { open: 600, tunnel: 250 };
/** The longest a picture waits for the special places in a tunnel, ms: only the station itself is seen there, and that is finished before (`Undergrounds.finish`). */
export const BELOW = 800;
/** Milliseconds: of each go for the special places, between two of them, and between two looks once all is there, as a place is only kept for a few seconds. */
const GO = 12, PAUSE = 24, AGAIN = 2000;
/** The pause while nobody touches the page. */
const SHORT = 4;

export class Scout {
  private turn = 0;
  constructor(private readonly world: { ready(x: number, z: number, told?: Told, within?: number): Promise<void> }, private readonly areas: { update(at: THREE.Vector3, dt?: number, passing?: [], build?: number): void; readonly busy: boolean }) {}

  /** Goes on until `stop`, or until it is sent somewhere else. */
  async go(to: { x: number; y?: number; z: number }, within?: number): Promise<void> {
    const turn = ++this.turn, at = new THREE.Vector3(to.x, to.y ?? 0, to.z);
    while (turn === this.turn) {
      await this.world.ready(to.x, to.z, unseen, within).catch(failed);
      do {
        if (turn !== this.turn) return;
        this.areas.update(at, 0, [], GO);
        await new Promise((done) => setTimeout(done, this.areas.busy ? quiet() ? SHORT : PAUSE : AGAIN));
      } while (this.areas.busy);
    }
  }
  /** Nobody goes there after all: what is at `back` counts again. Without it, whoever moves asks for the place themselves. */
  stop(back?: { x: number; z: number }): void {
    if (!this.turn) return;
    this.turn++;
    if (back) void this.world.ready(back.x, back.z, unseen, 0).catch(failed);
  }
}
