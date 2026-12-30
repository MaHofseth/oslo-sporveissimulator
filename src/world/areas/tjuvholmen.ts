import * as THREE from 'three';
import type { NetworkData } from '../../map';
import { afar } from '../../reach';
import type { Weather } from '../../sim/tram';
import type { Area } from '../areas';
import { Terrain } from '../terrain';
import { share } from '../turns';
import { PARTS, type Part } from './bjorvika/kit';
import { Finishes } from './bjorvika/surfaces';
import { house, LOOKS, type House } from './tjuvholmen/houses';
import { HERE, kit, type Kit3, type Spot } from './tjuvholmen/kit';
import { tjuvholmen } from './tjuvholmen/land';
import { LEVELS } from './tjuvholmen/levels';
import { glass, museum, tower } from './tjuvholmen/museum';
import { quays, type Ground } from './tjuvholmen/quays';
import { FACES, LAMPS, letters } from './tjuvholmen/surfaces';
import { harbour } from './vestbanen/plan';

const SIGHT: Record<Weather, number> = { clear: 1100, rain: 480, snow: 330 }, /** Milliseconds of a picture. */ WORK = 4, BOX = [-560, 830, 20, 1430] as const;
const TITTEN = '1039892466', MUSEUM = ['156850509', '218345909', '156850508'];

/** The houses the map leaves to this place. */
export function houses(net: Pick<NetworkData, 'landmarks'>): House[] {
  return (net.landmarks ?? []).filter((l) => l.id.startsWith('tj-')).map((l) => ({ way: l.id.slice(3), p: Array.from({ length: l.p.length / 2 }, (_, i): Spot => [l.p[i * 2], l.p[i * 2 + 1]]) }));
}
/** The pieces that are hidden and shown together: Aker brygge, Tjuvholmen, and the museum with the quays. */
export function* build(all: readonly House[], ground: Ground, kits: readonly [Kit3, Kit3, Kit3]): Generator<void> {
  for (const h of all) if (LOOKS[h.way] && LEVELS[h.way]) yield* house(kits[h.p[0][1] < 1000 || h.p[0][0] > -235 ? 0 : 1], h, all, ground);

  if (all.some((h) => MUSEUM.includes(h.way))) yield* museum(kits[2], ground);
  if (all.some((h) => h.way === TITTEN)) tower(kits[2], ground(-412.9, 1280.1));
  yield;
  yield* quays(kits[2], ground, all.map((h) => h.p));
}

/** White bars every 1.5 m by 1 m, and panes between them, some of them printed white. Laid over 6 m by 6 m. */
function panes(): THREE.Texture {
  const el = document.createElement('canvas'); el.width = el.height = 256; const c = el.getContext('2d')!;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { c.fillStyle = `rgba(${205 + ((i * 7 + j * 5) % 4) * 6},224,230,${0.34 + ((i * 3 + j * 5) % 5) * 0.035})`; c.fillRect(i * 64, (j * 256) / 6, 64, 43); }
  c.fillStyle = '#f3f6f6'; for (let i = 0; i < 4; i++) c.fillRect(i * 64, 0, 4, 256); for (let j = 0; j < 6; j++) c.fillRect(0, (j * 256) / 6, 256, 3.5);
  const t = new THREE.CanvasTexture(el); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Aker brygge behind its quay, and Tjuvholmen with Astrup Fearnley Museet: put up piece by piece as one comes near. */
export class Tjuvholmen implements Area {
  readonly group = new THREE.Group();
  readonly solids: THREE.Object3D[] = [];
  /** What the camera and the walker bump into. Out of everybody's reach until it is made, as the list of them is read once. */
  private readonly hard = [0, 1, 2].map(() => new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([1e6, 0, 1e6, 1e6, 0, 1e6, 1e6, 0, 1e6], 3)), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
  private readonly quarters: { group: THREE.Group; at: THREE.Vector3; radius: number }[] = [];
  private readonly roofs: THREE.Mesh[] = [];
  private readonly all: House[];
  private readonly terrain: Terrain;
  private finishes?: Finishes;
  private sail?: THREE.MeshStandardMaterial;
  private work?: Generator<void>;
  private started = false;
  private weather: Weather = 'clear';

  constructor(private readonly net: NetworkData) {
    this.all = houses(net); this.terrain = new Terrain(net, import.meta.env.BASE_URL);
    for (const m of this.hard) { m.updateMatrixWorld(); this.solids.push(m); }
  }

  private async start(): Promise<void> {
    this.started = true; const s = this.net.chunkSize, had = new Set(this.net.chunks), keys: string[] = [];
    for (let i = Math.floor(BOX[0] / s); i <= Math.floor(BOX[2] / s); i++) for (let j = Math.floor(BOX[1] / s); j <= Math.floor(BOX[3] / s); j++) if (had.has(`${i}_${j}`)) keys.push(`${i}_${j}`);
    try { await Promise.all(keys.map((k) => this.terrain.load(k))); } catch { this.started = false; return; } // tried again on the next frame
    this.work = this.make();
  }

  private *make(): Generator<void> {
    const ground: Ground = (x, z) => { const y = this.terrain.height(x, z) ?? 2.4; return tjuvholmen(x, z, y) ?? harbour(x, z, y); }, kits = [kit(), kit(), kit()] as const;
    yield* build(this.all, ground, kits);
    const f = (this.finishes = new Finishes(Object.values(FACES), letters(), LAMPS)), material: Record<Part, THREE.Material> = { wall: f.wall, top: f.roof, clear: f.clear, sign: f.sign }; yield;
    for (const [i, k] of kits.entries()) {
      const group = new THREE.Group(); group.userData.seen = SIGHT.clear; group.position.set(HERE.origin.x, 0, HERE.origin.z);
      for (const part of PARTS) if (k.has(part)) { const m = new THREE.Mesh(k.geometry(part), material[part]); m.castShadow = part === 'wall' || part === 'top'; m.receiveShadow = part !== 'clear'; if (part === 'top') this.roofs.push(m); group.add(m); yield; }
      if (i === 2) { const g = glass(); g.translate(-HERE.origin.x, 0, -HERE.origin.z); this.sail = new THREE.MeshStandardMaterial({ map: panes(), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.25, forceSinglePass: true }); const m = new THREE.Mesh(g, this.sail); m.receiveShadow = true; group.add(m); yield; }
      const solid = this.hard[i]; solid.geometry = k.collider(); solid.position.copy(group.position); solid.updateMatrixWorld();
      this.group.add(group); const sphere = new THREE.Box3().setFromObject(group).getBoundingSphere(new THREE.Sphere()); this.quarters.push({ group, at: sphere.center, radius: sphere.radius }); yield;
    }
    this.setWeather(this.weather);
  }

  setWeather(w: Weather): void {
    this.weather = w; const f = this.finishes; if (!f) return;
    f.setWeather(w); for (const r of this.roofs) r.material = w === 'snow' ? f.snow : f.roof;
    if (this.sail) { this.sail.opacity = 1; this.sail.color.set(w === 'rain' ? '#c2c8ca' : '#ffffff'); this.sail.emissive.set(w === 'snow' ? '#56606a' : '#000000'); }
  }

  update(camera: THREE.Vector3): void {
    if (!this.all.length) return;
    const far = Math.hypot(Math.max(0, BOX[0] - camera.x, camera.x - BOX[2]), Math.max(0, BOX[1] - camera.z, camera.z - BOX[3]));
    if (far < afar(SIGHT.clear) + 150) { if (!this.started) void this.start(); else if (this.work) this.toil(share(WORK)); }
    for (const q of this.quarters) q.group.visible = camera.distanceTo(q.at) < afar(SIGHT[this.weather]) + q.radius;
  }
  private toil(ms: number): void { if (ms <= 0) return; const from = performance.now(); do if (this.work!.next().done) { this.work = undefined; break; } while (performance.now() - from < ms); }
}
