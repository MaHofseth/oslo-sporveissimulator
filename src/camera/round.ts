/** The outside cameras of the game in the town: what clear.ts is told about the land, what is followed, and tunnels. */
import type * as THREE from 'three';
import { aloft, below } from '../world/land';
import { Clear, type Course, type Wish } from './clear';
import { Narrow } from './outside';
import type { Tubes } from './tunnel';

/** Half the width of a tram and its height with what is on the roof, for a camera, and over how many metres beside its own it slides up on to that. */
const HALF = 1.7, HIGH = 4.2, EDGE = 1.2;

export interface City { height(x: number, z: number): number | undefined }
/** What it follows, as places along the middle of it, and half its width and its height if it is no tram. */
export interface Own { body: readonly { x: number; y: number; z: number }[]; half?: number; high?: number }
/** What it slides over besides the land, and how far over that it stays. `tube`: tunnel.ts sees to the tunnels. */
export interface Beside { own?: Own; land: number; tube?: true }

export class Round {
  private beside: Beside = { land: 1 }; private used = false;
  /** What it follows is in a tunnel, or was a moment ago and the camera still is: what is up on the land does not count. */
  deep = false;
  private readonly narrow = new Narrow();
  private readonly clear = new Clear((x, y, z) => this.floor(x, y, z));
  constructor(private readonly city: City, private readonly tubes: Tubes) {}

  /** Once a picture, before any camera is placed: after another camera than these it begins anew. */
  begin(): void { if (!this.used) this.rest(); this.used = false; }
  /** Forgets where it was, as for another camera. */
  rest(): void { this.clear.rest(); this.narrow.rest(); this.deep = false; }

  /** Whether a place on a road or a track is in a tunnel. */
  under(x: number, y: number, z: number): boolean { return below(x, z, y) !== undefined || this.tube(x, y + 1, z); }
  private tube(x: number, y: number, z: number): boolean { return !!this.tubes.inside(x, y, z, (a, b) => this.city.height(a, b)); }

  /** Puts the camera where it is to be: see Clear.view. */
  place(eye: THREE.Vector3, dt: number, at: (t: number) => Course, wish: Wish, beside: Beside): void {
    this.used = true; this.beside = beside; const now = at(0); this.deep = !beside.tube && (!!now.under || (this.deep && this.under(eye.x, now.y - 1.5, eye.z)));
    const dist = beside.tube ? wish.dist : this.narrow.view(dt, !!now.under || !!at(wish.far / 2).under || !!at(wish.far).under, wish.dist);
    const p = this.clear.view(dt, at, { ...wish, dist }); eye.set(p.x, p.y, p.z);
  }

  /** What it slides over: the land, and what it follows. */
  private floor(x: number, y: number, z: number): number {
    const { own, land } = this.beside; let to = this.deep ? -Infinity : aloft(x, y, z, this.city.height(x, z) ?? -1e3, land);
    if (own) { const { half = HALF, high = HIGH } = own; for (const p of own.body) if (to < p.y + high) { const d = Math.hypot(p.x - x, p.z - z) - half; if (d < EDGE) to = Math.max(to, p.y + high * (1 - Math.max(0, d) / EDGE)); } }
    return to;
  }
}
