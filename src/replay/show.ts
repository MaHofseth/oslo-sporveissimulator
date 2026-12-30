/**
 * The replay in Storgata: the tram of replay/storgata.ts seen from the street, with no one about, and slower where it goes into the shop. It has a tram and a broken wall of its own,
 * so that whatever the player has done to theirs is left as it was. main.ts draws it in place of the game for as long as it goes on.
 */
import * as THREE from 'three';
import { Walls } from '../car/walls';
import { Tram } from '../sim/tram';
import type { Pose, RailView } from '../sim/types';
import type { Vehicle } from '../vehicle';
import { SL18 } from '../vehicle/plan';
import { Damage } from '../world/damage';
import { Beneath } from '../world/damage/beneath';
import { Course, CORNER, FROM, FRONT, GAP, kmh, STILL, WALL, type Point } from './storgata';

/** One view: from when until when, how fast time goes in it, and where the camera stands: metres along the front of the house, out from it and up. */
export interface View { from: number; to: number; pace: number; eye: readonly [number, number, number]; fov: number }
const REST = 3.2; // seconds that it is seen to lie there
export const VIEWS: readonly View[] = [
  { from: FROM, to: 38.3, pace: 1, eye: [12, 13, 2], fov: 46 }, { from: 38.3, to: 39.7, pace: 0.55, eye: [0, 4.5, 1.8], fov: 50 },
  { from: 39.7, to: STILL, pace: 0.35, eye: [-6, 7, 1.9], fov: 52 }, { from: STILL, to: STILL + REST, pace: 1, eye: [22, 19, 11], fov: 46 },
];
/** For whoever wants little to move: one place from which all of it is seen, and no slow motion. */
export const CALM: readonly View[] = [{ from: FROM, to: STILL + REST, pace: 0.8, eye: [22, 19, 11], fov: 46 }];
/** Where that is in town. */
export const place = (along: number, out: number): Point => [CORNER.x + FRONT.ux * along + FRONT.nx * out, CORNER.z + FRONT.uz * along + FRONT.nz * out];
/** Whether that is at the front of that shop, for a tram that has just gone into a wall. */
export const atShop = (x: number, z: number): boolean => { const dx = x - CORNER.x, dz = z - CORNER.z, out = dx * FRONT.nx + dz * FRONT.nz, along = dx * FRONT.ux + dz * FRONT.uz; return Math.abs(out) < 2 && along > -1.5 && along < 17; };

export class Show {
  readonly group = new THREE.Group();
  readonly vehicle: Vehicle; readonly damage: Damage; readonly tram: Tram;
  /** Seconds, as the tram's recorder counts them. */
  t = FROM;
  private readonly course: Course; private views = VIEWS; private view = 0; private broken = false; private fresh = true;
  private readonly under: Beneath; private readonly gaze = new THREE.Vector3();

  /** `rails` is the track the tram came on, `make` builds a tram on a track, and `high` is the height of the street. */
  constructor(rails: readonly Point[], make: (track: Pick<RailView, 'pose'>) => Vehicle, town: readonly THREE.Object3D[], private readonly high: (x: number, z: number) => number | undefined) {
    this.course = new Course(rails); this.vehicle = make({ pose: (s) => this.pose(-s) }); this.tram = new Tram({ pose: (s: number) => this.pose(-s) } as RailView, 'clear', this.vehicle.kind.drive);
    this.vehicle.setDestination('19', 'Majorstuen');
    this.damage = new Damage(town, high); this.damage.under = this.under = new Beneath((x, z) => high(x, z));
    this.group.add(this.vehicle.group, this.damage.group); this.group.visible = false; this.group.name = 'replay';
  }

  /** So far behind the nose, now. */
  pose(back: number): Pose { return this.course.pose(this.t, back, (x, z) => this.high(x, z) ?? 0); }
  get pace(): number { return this.views[this.view].pace; }
  /** Metres per second. */
  get v(): number { return kmh(this.t) / 3.6; }
  /** Whether its wheels are still on the rails. */
  get railed(): boolean { return this.t < 37.4; }

  begin(calm: boolean): void { this.views = calm ? CALM : VIEWS; this.view = 0; this.t = FROM; this.broken = false; this.fresh = true; this.group.visible = true; this.damage.clear(); this.vehicle.mend(); }
  /** All as it was before. */
  end(): void { this.damage.clear(); this.vehicle.mend(); this.group.visible = false; }

  /** Whether the camera has just been put somewhere else. Asking takes it away. */
  get cut(): boolean { const { fresh } = this; this.fresh = false; return fresh; }

  /** So many seconds of the player's time. False when it is over. */
  step(dt: number): boolean {
    const slow = dt * this.pace; this.t += slow;
    while (this.view < this.views.length - 1 && this.t >= this.views[this.view].to) { this.view++; this.fresh = true; }
    if (!this.broken && this.t >= WALL) this.smash();
    const p = this.pose(0); this.tram.v = this.v;
    this.under.look(p, [{ body: Array.from({ length: Math.floor(SL18.length / 3) + 1 }, (_, i) => this.pose(i * 3)), dx: p.dx, dz: p.dz, v: this.v }], [], slow);
    this.vehicle.update(this.tram, 15, false, slow);
    return this.t < this.views[this.views.length - 1].to;
  }
  /** The camera stands still and follows the nose. */
  film(camera: THREE.PerspectiveCamera): void {
    const { eye: [along, out, up], fov } = this.views[this.view], [x, z] = place(along, out), p = this.pose(1.5); camera.position.set(x, (this.high(x, z) ?? p.y) + up, z); camera.lookAt(this.gaze.set(p.x, p.y + 1.7, p.z));
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }
  /** The wall gives way, as wide as it was measured afterwards. The front of the tram is out of sight in there from then on, so it needs no dents. */
  private smash(): void {
    this.broken = true; const [x, z] = place(GAP.along, 0), p = this.pose(0);
    this.damage.open({ x, y: this.high(x, z) ?? p.y, z, nx: FRONT.nx, nz: FRONT.nz }, this.v, p.dx, p.dz, new Walls(), 0.37, GAP);
  }
}
