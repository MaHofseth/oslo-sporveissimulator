/** The outside cameras of the game in the town: what clear.ts is told about houses, land, bridges, trams and what is thin. */
import type * as THREE from 'three';
import type { Walls } from '../car/walls';
import { below, lens } from '../world/land';
import type { TramView } from '../world/traffic/drivers';
import { Clear, type Course, type Wish } from './clear';
import { Roofs } from './roofs';
import type { Tubes } from './tunnel';

/** How far it keeps over a roof, so that the roof does not fill the picture, and to the side of whatever is thin. */
const OVER = 2.5, /** Lower than this it is a floor or a kerb. */ LOW = 2, BESIDE = 0.35;
/** Half the width of a tram and its height with what is on the roof, for a camera, and for how many seconds ahead they are taken to be where they are now. */
const HALF = 2.1, HIGH = 4.5, SOON = 0.5;
/** Milliseconds in each picture for taking in new houses. */
const WORK = 0.5;

export interface City { height(x: number, z: number): number | undefined; solids(): readonly THREE.Object3D[]; /** What is built by hand, as it is drawn. */ drawn?: readonly THREE.Object3D[] }
/** What else it keeps clear of: trams, and for a camera near the ground the trunks of trees, parapets and gates. */
export interface Beside { trams?: readonly TramView[]; walls?: Pick<Walls, 'touch'>; /** How far over the land it stays. */ land: number }

export class Round {
  readonly roofs = new Roofs();
  private beside: Beside = { land: 1 }; private used = false;
  private readonly clear = new Clear((x, y, z, t) => this.ask(x, y, z, t));
  constructor(private readonly city: City, private readonly tubes: Tubes) {}

  /** Once a picture, before any camera is placed: after another camera than these it begins anew. */
  begin(): void { if (!this.used) this.clear.rest(); this.used = false; }
  /** Forgets where it was, as for another camera. */
  rest(): void { this.clear.rest(); }
  /** How much higher it looks from than the player has chosen, radians. */
  get lift(): number { return this.clear.lift; }

  /** Whether a place on a road or a track is in a tunnel. */
  under(x: number, y: number, z: number): boolean { return below(x, z, y) !== undefined || !!this.tubes.inside(x, y + 1, z, (a, b) => this.city.height(a, b)); }

  /** Puts the camera where it is to be: see Clear.view. */
  place(eye: THREE.Vector3, dt: number, at: (t: number) => Course, wish: Wish, beside: Beside): void {
    this.used = true; this.beside = beside;
    const { x, z } = at(0); this.roofs.gather(() => this.city.solids(), x, z, WORK, () => this.houses());
    const p = this.clear.view(dt, at, wish); eye.set(p.x, p.y, p.z);
  }

  /** The large things among what is drawn: those that throw a shadow. */
  private houses(): THREE.Object3D[] { const l: THREE.Object3D[] = []; for (const g of this.city.drawn ?? []) g.traverse((o) => { const m = o as THREE.InstancedMesh; if (m.isMesh && m.castShadow && !m.isInstancedMesh && m.geometry.getAttribute('position')) l.push(o); }); return l; }

  private ask(x: number, y: number, z: number, t: number): number {
    const { trams, walls, land } = this.beside, h = this.city.height(x, z) ?? -1e3, top = this.roofs.top(x, z); let to = Math.max(lens(x, y, z, h, land), top > h + LOW ? top + OVER : top);
    if (to > y && (below(x, z, y - 2.5, 3.2) !== undefined || this.tubes.inside(x, y, z, (a, b) => this.city.height(a, b)))) return y; // in a tunnel, under what is on the land
    if (trams && t < SOON) for (const { body } of trams) { const [a] = body; if (!a || Math.abs(a.x - x) > 130 || Math.abs(a.z - z) > 130) continue; for (const p of body) if (y < p.y + HIGH && to < p.y + HIGH && Math.hypot(p.x - x, p.z - z) < HALF) to = p.y + HIGH; }
    if (to <= y && walls?.touch(x, z, BESIDE, y - BESIDE, y + BESIDE)) to = y + 0.4;
    return to;
  }
}
