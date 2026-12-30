import * as THREE from 'three';
import { afar } from '../../reach';
import { rooms } from '../../shade/rooms';
import type { Weather } from '../../sim/tram';
import type { Area } from '../areas';
import { brick } from '../landmarks/textures';
import type { NetworkData } from '../../map';
import { Terrain } from '../terrain';
import { share, underWay } from '../turns';
import { granite, slate, type Church } from './churches/kit';
import { turnOf, type Site } from './churches/plan';
import { decals, windows } from './lmeast/textures';
import { LAYERS, merged, type Skin } from './stortorvet/kit';
import { ashlar } from './stortorvet/textures';

/** How each building is made, by the id of its site. Several sites may share one, as it is told where it stands. */
export type Models = Record<string, (site: Site) => Church>;
/** Large, and seen from afar. */
const SIGHT: Record<Weather, number> = { clear: 1500, rain: 480, snow: 330 };
/** The brick is made pale here, so that each building can have a colour of its own. */
const TINT: Partial<Record<Skin, THREE.Color>> = { brick: new THREE.Color(1.3, 2.3, 3), stone: new THREE.Color(1.35, 1.35, 1.4) }, WHITE = new THREE.Color(1, 1, 1);
/** How far down a building goes to stand on the ground of the game, which is smoother than the real one: until the highest of the spots round it touches. Not over water, where it stands on a quay or a rock. */
export function settled(site: Site, height: (x: number, z: number) => number | undefined): number {
  const at = [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]].map(([u, v]) => height(site.x + site.ux * u + site.uz * v, site.z + site.uz * u - site.ux * v)).filter((y): y is number => y !== undefined), top = Math.max(...at);
  return at.length && top > 1.5 ? Math.min(0, Math.max(-9, top - site.ground)) : 0;
}
type Mats = Record<Skin | 'snow', THREE.MeshStandardMaterial>;

/** What all districts draw with. */
let mats: Mats | undefined;
function materials(): Mats {
  if (mats) return mats;
  const make = (o: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, ...o }), rock = ashlar(), { DoubleSide, BackSide } = THREE;
  const wall = { side: DoubleSide, shadowSide: BackSide } as const; // their far sides cast the shadows, so that sunlit fronts do not shade themselves in stripes
  return (mats = {
    brick: make({ map: brick(), ...wall }), yellow: make({ map: granite(), ...wall }), stone: make({ map: rock, ...wall }), glass: rooms(make({ map: windows(), roughness: 0.36 }), { many: 0.45 }),
    decal: make({ map: decals(), side: DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }),
    top: make({ map: rock, side: DoubleSide }), tiles: make({ map: slate(), side: DoubleSide, roughness: 0.92 }), snow: make({ vertexColors: false, color: '#eef2f6', side: DoubleSide }),
  });
}

/** Buildings one knows a district by (districts/), each made the first time somebody comes near it. Their models are fetched then, too, so the game does not wait for them at the start. */
export class District implements Area {
  readonly group = new THREE.Group();
  readonly solids: THREE.Object3D[] = [];
  private models?: Models;
  private asked = false;
  private weather: Weather = 'clear';
  private readonly places: { site: Site; group: THREE.Group; solid: THREE.Mesh; work?: Generator<void>; done?: boolean; asked?: boolean; ready?: boolean; roofs: { mesh: THREE.Mesh; skin: Skin }[] }[] = [];

  constructor(name: string, sites: readonly Site[], private readonly fetch: () => Promise<{ MODELS: Models }>, private readonly net?: NetworkData) {
    this.group.name = name;
    for (const site of sites) {
      const group = new THREE.Group(), turn = turnOf(site); group.name = site.id; group.visible = false; group.userData.seen = SIGHT.clear;
      // Out of everybody's reach until the building is made, as the list of what is solid is read once.
      const solid = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([1e6, 0, 1e6, 1e6, 0, 1e6, 1e6, 0, 1e6], 3)));
      for (const o of [group, solid]) { o.position.set(site.x, 0, site.z); o.rotation.y = turn; o.updateMatrixWorld(); }
      this.solids.push(solid); this.group.add(group); this.places.push({ site, group, solid, roofs: [] });
    }
  }

  /** Reads the ground at a place and puts it down there. */
  private async settle(p: District['places'][number], net: NetworkData): Promise<void> {
    p.asked = true; const t = new Terrain(net, import.meta.env.BASE_URL), { x, z } = p.site, keys = new Set([[-8, -8], [8, -8], [-8, 8], [8, 8]].map(([a, b]) => `${Math.floor((x + a) / t.size)}_${Math.floor((z + b) / t.size)}`));
    try { await Promise.all([...keys].map((k) => t.load(k))); } catch { setTimeout(() => { p.asked = false; }, 20_000); return; }
    const y = settled(p.site, (a, b) => t.height(a, b)); for (const o of [p.group, p.solid]) { o.position.y = y; o.updateMatrixWorld(); } p.ready = true;
  }
  private *make(p: District['places'][number], models: Models): Generator<void> {
    const m = materials(); yield;
    const model = models[p.site.id](p.site); yield;
    for (const skin of LAYERS) {
      const geometry = merged([{ model, x: 0, z: 0, turn: 0 }], skin); if (!geometry) continue;
      const mesh = new THREE.Mesh(geometry, m[skin]); mesh.castShadow = skin !== 'glass' && skin !== 'decal'; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      if (skin === 'top' || skin === 'tiles') p.roofs.push({ mesh, skin }); p.group.add(mesh); yield;
    }
    p.solid.geometry = model.collider(); p.done = true; this.setWeather(this.weather);
  }

  setWeather(w: Weather): void {
    this.weather = w; const m = mats; if (!m) return; const wet = w === 'rain';
    for (const p of this.places) for (const { mesh, skin } of p.roofs) mesh.material = w === 'snow' ? m.snow : m[skin];
    for (const skin of ['brick', 'yellow', 'stone', 'top', 'tiles'] as const) { m[skin].color.copy(TINT[skin] ?? WHITE).multiplyScalar(wet ? 0.78 : 1); m[skin].roughness = wet ? 0.6 : 0.92; }
  }
  update(camera: THREE.Vector3): void {
    for (const p of this.places) {
      const away = Math.hypot(camera.x - p.site.x, camera.z - p.site.z);
      if (!p.done && away < afar(SIGHT.clear) + 150) {
        if (this.net && !p.ready) { if (!p.asked) void this.settle(p, this.net); }
        else if (this.models) { p.work ??= this.make(p, this.models); if (share(1) && p.work.next().done) p.work = undefined; }
        else if (!this.asked) { this.asked = true; underWay(this.fetch()).then((m) => { this.models = m.MODELS; }, () => { setTimeout(() => { this.asked = false; }, 20_000); }); } // asked for again after a while
      }
      p.group.visible = away < afar(SIGHT[this.weather]);
    }
  }
  /** All at once, for the tests. */
  finish(models: Models): void { for (const p of this.places) if (!p.done) for (const _ of this.make(p, models)); }
}
