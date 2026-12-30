/** The outside cameras of the game in the town: what clear.ts is told about houses, land, bridges, trams and what is thin. */
import type * as THREE from 'three';
import type { Walls } from '../car/walls';
import { below, lens } from '../world/land';
import type { TramView } from '../world/traffic/drivers';
import { Clear, type Course, type Wish } from './clear';
import { Roofs } from './roofs';
import type { Tubes } from './tunnel';

/** How far it keeps over a roof, and to the side of whatever is thin: no more than it takes for nothing to be cut open in the picture. */
const OVER = 0.6, /** Lower than this it is a floor or a kerb, which it slides over. */ LOW = 2, BESIDE = 0.25, /** And to the side of a house. */ ASIDE = 0.3;
/** Half the width of a tram and its height with what is on the roof, for a camera, over how many metres beside its own it slides up on to that, and for how many seconds ahead the others are taken to be where they are now. */
const HALF = 1.7, HIGH = 4.2, EDGE = 1.2, SOON = 0.5;
/** How far to each side of what it follows there has to be a roof for that to be in a hall, and how high that is at least, metres. */
const WIDE = 2.5, INDOORS = 2.5;
/** Milliseconds in each picture for taking in new houses. */
const WORK = 0.5;

export interface City { height(x: number, z: number): number | undefined; solids(): readonly THREE.Object3D[]; /** What is built by hand, as it is drawn. */ drawn?: readonly THREE.Object3D[] }
/** What it follows, as places along the middle of it, and half its width and its height if it is no tram. */
export interface Own { body: readonly { x: number; y: number; z: number }[]; half?: number; high?: number }
/** What else it keeps clear of: what it follows, over whose roof it slides, other trams, and for a camera near the ground the trunks of trees, parapets and gates. */
export interface Beside { own?: Own; trams?: readonly TramView[]; walls?: Pick<Walls, 'touch'>; /** How far over the land it stays. */ land: number }

export class Round {
  readonly roofs = new Roofs();
  private beside: Beside = { land: 1 }; private used = false;
  private readonly clear = new Clear((x, y, z, t) => this.ask(x, y, z, t), (x, y, z) => this.floor(x, y, z));
  constructor(private readonly city: City, private readonly tubes: Tubes) {}

  /** Once a picture, before any camera is placed: after another camera than these it begins anew. */
  begin(): void { if (!this.used) this.clear.rest(); this.used = false; }
  /** Forgets where it was, as for another camera. */
  rest(): void { this.clear.rest(); }
  /** The share of the chosen distance it is at now: 1 where nothing is in its place. */
  get share(): number { return this.clear.share; }

  /** Whether a place on a road or a track is in a tunnel. */
  under(x: number, y: number, z: number): boolean { return below(x, z, y) !== undefined || this.tube(x, y + 1, z); }
  private tube(x: number, y: number, z: number): boolean { return !!this.tubes.inside(x, y, z, (a, b) => this.city.height(a, b)); }
  /** Whether what it follows is in a hall there: a roof on all sides of it. */
  private hall({ x, y, z }: Course): boolean { for (let k = 0; k < 4; k++) if (!(this.roofs.top(x + (k & 1 ? WIDE : -WIDE), z + (k & 2 ? WIDE : -WIDE), 0) > y + INDOORS)) return false; return true; }

  /** Puts the camera where it is to be: see Clear.view. */
  place(eye: THREE.Vector3, dt: number, at: (t: number) => Course, wish: Wish, beside: Beside): void {
    this.used = true; this.beside = beside;
    const { x, z } = at(0); this.roofs.gather(() => this.city.solids(), x, z, WORK, () => this.houses());
    const p = this.clear.view(dt, (t) => { const c = at(t); return c.under || !this.hall(c) ? c : { ...c, hall: true }; }, wish); eye.set(p.x, p.y, p.z);
  }

  /** The large things among what is drawn: those that throw a shadow. */
  private houses(): THREE.Object3D[] { const l: THREE.Object3D[] = []; for (const g of this.city.drawn ?? []) g.traverse((o) => { const m = o as THREE.InstancedMesh; if (m.isMesh && m.castShadow && !m.isInstancedMesh && m.geometry.getAttribute('position')) l.push(o); }); return l; }

  /** In a tunnel, under what is on the land. */
  private deep(x: number, y: number, z: number): boolean { return below(x, z, y - 2.5, 3.2) !== undefined || this.tube(x, y, z); }
  /** What it slides over: the land, bridges, what is low, and what it follows. */
  private floor(x: number, y: number, z: number): number {
    const { own, land } = this.beside, h = this.city.height(x, z) ?? -1e3, top = this.roofs.top(x, z, ASIDE); let to = Math.max(lens(x, y, z, h, land), top > h + LOW ? -Infinity : top + 0.3);
    if (to > y && this.deep(x, y, z)) return y;
    if (own) { const { half = HALF, high = HIGH } = own; for (const p of own.body) if (to < p.y + high) { const d = Math.hypot(p.x - x, p.z - z) - half; if (d < EDGE) to = Math.max(to, p.y + high * (1 - Math.max(0, d) / EDGE)); } }
    return to;
  }
  private ask(x: number, y: number, z: number, t: number): number {
    const { trams, walls } = this.beside, h = this.city.height(x, z) ?? -1e3, top = this.roofs.top(x, z, ASIDE); let to = top > h + LOW ? top + OVER : -Infinity;
    if (to > y && this.deep(x, y, z)) return y;
    if (trams && t < SOON) for (const { body } of trams) { const [a] = body; if (!a || Math.abs(a.x - x) > 130 || Math.abs(a.z - z) > 130) continue; for (const p of body) if (y < p.y + HIGH && to < p.y + HIGH && Math.hypot(p.x - x, p.z - z) < HALF) to = p.y + HIGH; }
    if (to <= y && walls?.touch(x, z, BESIDE, y - BESIDE, y + BESIDE)) to = y + 0.4;
    return to;
  }
}
