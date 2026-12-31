import * as THREE from 'three';
import type { NetworkData } from '../../map';
import { afar } from '../../reach';
import type { TramView } from '../traffic/drivers';
import type { Weather } from '../../sim/tram';
import type { Area } from '../areas';
import { DECKS } from '../decks';
import { DeckLook, Works, drawDeck, geometry } from '../decks/model';
import { Terrain } from '../terrain';
import { share } from '../turns';
import { Buses } from './busterminal/buses';
import { depot, footbridge, fronts, roofs, trusses } from './busterminal/house';
import { columns, hall, markings, platforms, signs, under } from './busterminal/lanes';
import { Look, kit, type Kit, type Skin } from './busterminal/look';
import { LANES, PATH, at, place, standing } from './busterminal/plan';
import { solids } from './busterminal/solid';

const SIGHT: Record<Weather, number> = { clear: 900, rain: 480, snow: 330 };
/** Its middle on the map, how far it reaches from there, how long before it is seen it is made, and how near one is for more to be done in each picture. */
const [X, Z] = at(12, 5), SIZE = 200, MADE = 150, NEAR = 250, FAR_WORK = 4, NEAR_WORK = 30;
/** So near, in metres, that what is under the roof is drawn: the hall, the signs and what is painted on the ground. */
const LOW: Partial<Record<Skin, number>> = { inside: 260, glass: 320, sign: 260, lit: 420 };
const CHUNKS = ['2_1', '3_1'];

/**
 * Oslo bussterminal and Galleri Oslo over it, on both sides of Nylandsbrua: lanes for the buses from Schweigaards gate and Vaterland, twenty bays
 * towards the yard, platforms along the street, the hall between them behind glass, the house above with its vault, and the store over the yard.
 * Where all that is stands in busterminal/plan.ts.
 */
export class Busterminal implements Area {
  readonly group = new THREE.Group();
  readonly solids: THREE.Mesh[] = [];
  private look?: Look; private decks?: DeckLook;
  private readonly parts: { mesh: THREE.Object3D; at: THREE.Vector3; r: number; sight: number }[] = [];
  private work?: Generator<void>;
  private started = false;
  private terrain?: Terrain;
  private weather: Weather = 'clear';
  private buses?: Buses;
  /** Everybody the buses wait for. */
  others: () => Iterable<{ x: number; z: number }> = () => [];
  /** Milliseconds of work so far, and the longest piece of it. */
  readonly took = { all: 0, most: 0 };

  constructor(private readonly net: NetworkData) {
    standing(net);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(solids(), 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g); m.updateMatrixWorld(); this.solids.push(m);
  }
  setWeather(w: Weather): void { this.weather = w; this.look?.setWeather(w); this.decks?.setWeather(w); }

  private add(mesh: THREE.Object3D, sight = Infinity): void {
    const m = mesh as THREE.Mesh; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    const b = m.geometry.boundingSphere!; this.group.add(mesh); this.parts.push({ mesh, at: b.center.clone().add(mesh.position), r: b.radius, sight });
  }
  private async start(): Promise<void> {
    this.started = true; const terrain = this.terrain ??= new Terrain(this.net, import.meta.env.BASE_URL);
    try { await Promise.all(CHUNKS.filter((k) => this.net.chunks.includes(k)).map((k) => terrain.load(k))); } catch { this.started = false; return; } // tried again on the next frame
    this.work = this.build((x, z) => terrain.drawn(x, z) ?? 3.3); this.terrain = undefined;
  }
  private *build(ground: (x: number, z: number) => number): Generator<void> {
    this.look = new Look(); yield; this.decks = new DeckLook(); for (const s of ['road', 'stone', 'paint'] as const) { const m = this.decks.mats[s]; m.defines = { ...m.defines, AIR_GROUND: '' }; } // no snow under the house: see shade/chunks.ts
    this.setWeather(this.weather);
    const land = (u: number, v: number): number => ground(...at(u, v)), out = (k: Kit): void => { for (const skin of Object.keys(k) as Skin[]) this.lay(k, skin); };
    let k = kit(X, Z); depot(k, land); columns(k, land); if (!place.there) return out(k); // on the old map only the store in the yard stands
    yield; for (const _ of fronts(k, land)) yield; for (const _ of roofs(k)) yield; trusses(k.front); footbridge(k.front); yield; out(k); yield;
    k = kit(X, Z); for (const _ of under(k, land)) yield; out(k); yield;
    k = kit(X, Z); const to = new Works(X, Z); for (const _ of platforms(to, k, land)) yield; for (const _ of markings(to, land)) yield; for (const _ of hall(k, land)) yield; for (const _ of signs(k, land)) yield;
    const deck = DECKS.find((d) => d.plan === PATH); if (deck) drawDeck(to, deck, ground);
    out(k); yield; for (const m of this.decks.meshes(to)) { m.castShadow = false; this.add(m, m.material === this.decks.mats.paint ? 260 : Infinity); yield; }
    // The buses ask how high the ground is in every picture: from a table, so that the squares of the map need not be kept for them.
    const U = -204, V = -48, W = 206, D = 62, far = new Float32Array(W * D); for (let b = 0; b < D; b++) { for (let a = 0; a < W; a++) far[b * W + a] = land(U + a * 2, V + b * 2); yield; }
    this.buses = new Buses((u, v) => { const a = Math.max(0, Math.min(W - 1.01, (u - U) / 2)), b = Math.max(0, Math.min(D - 1.01, (v - V) / 2)), i = Math.floor(a), j = Math.floor(b), p = a - i, q = b - j, k = j * W + i; return (far[k] * (1 - p) + far[k + 1] * p) * (1 - q) + (far[k + W] * (1 - p) + far[k + W + 1] * p) * q; }); this.group.add(this.buses.group);
  }
  private lay(k: Kit, skin: Skin): void {
    const part = k[skin].part(); if (!part) return; const mesh = new THREE.Mesh(geometry(part), this.look!.mats[skin]);
    mesh.position.set(X, 0, Z); mesh.updateMatrix(); mesh.matrixAutoUpdate = false; mesh.castShadow = skin === 'front'; mesh.receiveShadow = skin === 'front' || skin === 'shade' || skin === 'web'; if (skin === 'glass') mesh.renderOrder = 3; this.add(mesh, LOW[skin]);
  }

  /** The buses within `r` metres of a place, as cars and people see them. */
  views(x: number, z: number, r: number): TramView[] { return this.buses?.views(x, z, r) ?? []; }
  /** Its lanes, for the small map of somebody near by. */
  lanes(x: number, z: number): { w: number; p: number[] }[][] { return place.there && Math.hypot(x - X, z - Z) < 700 ? [LANES] : []; }

  private toil(budget: number): void {
    const from = performance.now(); let more = true, last = from;
    while (more && last - from < budget) { more = !this.work!.next().done; const now = performance.now(); this.took.most = Math.max(this.took.most, now - last); last = now; }
    this.took.all += last - from; if (!more) this.work = undefined;
  }
  /** All of it at once, for the bench. */
  async finish(): Promise<void> { if (!this.started) await this.start(); while (this.work) this.toil(1e6); }

  update(camera: THREE.Vector3, dt = 0): void {
    const away = Math.max(0, Math.hypot(camera.x - X, camera.z - Z) - SIZE), sight = afar(SIGHT[this.weather]);
    this.group.visible = away < sight; if (away > sight + MADE) return;
    if (!this.started) void this.start();
    if (this.work) this.toil(share(away < NEAR ? NEAR_WORK : FAR_WORK));
    for (const p of this.parts) p.mesh.visible = Math.hypot(camera.x - p.at.x, camera.y - p.at.y, camera.z - p.at.z) - p.r < Math.min(p.sight, sight);
    if (this.buses) { this.buses.others = this.others; this.buses.update(camera, dt, away); }
  }
}
