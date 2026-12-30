import * as THREE from 'three';
import type { NetworkData } from '../../map';
import { afar } from '../../reach';
import { lamps } from '../../shade/lamps';
import { rooms } from '../../shade/rooms';
import type { Weather } from '../../sim/tram';
import type { Area } from '../areas';
import { geometry } from '../decks/model';
import { Mesher } from '../mesh';
import { plainOf } from '../plain';
import { Terrain } from '../terrain';
import { share } from '../turns';
import { LIT } from './gronland/kit';
import { block, type Land, type Level, type Set } from './liabakken/blocks';
import { grounds, type Way } from './liabakken/grounds';
import { BLOCKS, type Block } from './liabakken/plan';
import { board, brick } from './liabakken/skins';

/** They stand on a slope and are seen from across the valley. */
const SIGHT: Record<Weather, number> = { clear: 1400, rain: 480, snow: 330 }, WORK = 3;
/** The slope from the north to the south, in parts that are drawn by themselves. */
const EDGES = [-5700, -5600, -5455, -5350, -5250, -4900];
/** The squares of the map they stand in, from the first to the last. */
const SQUARES = { i: [-10, -10], j: [-12, -11] } as const, LAYERS = ['wall', 'brick', 'board', 'roof', 'glass', 'loose'] as const;
interface Place { at: [number, number]; blocks: Block[]; group: THREE.Group; hard: THREE.Mesh; work?: Generator<void>; done: boolean }

/** The terrace blocks at Liabakken and the ground between them, see liabakken/plan.ts. Made the first time somebody comes near. */
export class Liabakken implements Area {
  readonly group = new THREE.Group();
  readonly solids: THREE.Object3D[] = [];
  private readonly places: Place[] = [];
  private mats?: Record<Exclude<(typeof LAYERS)[number], 'loose'> | 'snow', THREE.MeshStandardMaterial>;
  private readonly roofs: THREE.Mesh[] = [];
  /** The ground of the map there and its streets and paths, once they are read. */
  private land?: Land; private ways: Way[] = []; private asked = false;
  private weather: Weather = 'clear';
  /** Milliseconds the longest piece of work took, for tests. */
  took = 0;

  /** Without a map, in tests, the ground is what the plan says of each block, and nothing lies between them. */
  constructor(private readonly net?: NetworkData) {
    EDGES.forEach((to, i) => {
      const blocks = BLOCKS.filter((b) => b.at[1] < to && b.at[1] >= (EDGES[i - 1] ?? -Infinity)), at = [0, 1].map((c) => Math.round(blocks.reduce((a, b) => a + b.at[c] / blocks.length, 0))) as [number, number];
      // Out of everybody's reach until the blocks are made, as the list of what is solid is read once.
      const group = new THREE.Group(), hard = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([1e6, 0, 1e6, 1e6, 0, 1e6, 1e6, 0, 1e6], 3)));
      group.visible = false; group.userData.seen = SIGHT.clear + 120; group.name = `liabakken-${i}`; hard.updateMatrixWorld(); this.group.add(group); this.solids.push(hard); this.places.push({ at, blocks, group, hard, done: false });
    });
  }
  private async read(net: NetworkData): Promise<void> {
    this.asked = true; const t = new Terrain(net, import.meta.env.BASE_URL), had = new Set(net.chunks), keys: string[] = []; for (let i = SQUARES.i[0]; i <= SQUARES.i[1]; i++) for (let j = SQUARES.j[0]; j <= SQUARES.j[1]; j++) if (had.has(`${i}_${j}`)) keys.push(`${i}_${j}`);
    try { await Promise.all(keys.map((k) => t.load(k))); } catch { setTimeout(() => { this.asked = false; }, 20_000); return; }
    for (const c of t.cells.values()) this.ways.push(...(c.data?.roads ?? []), ...plainOf(c.data, c.i * t.size, c.j * t.size).roads);
    this.land = (x, z) => t.drawn(x, z) ?? 200;
  }
  private *make(p: Place): Generator<void> {
    const set: Set = { wall: new Mesher(...p.at), glass: new Mesher(...p.at), brick: new Mesher(...p.at, true), board: new Mesher(...p.at, true), roof: new Mesher(...p.at), loose: new Mesher(...p.at) }, walls: number[] = [], levels: Level[] = [];
    for (const b of p.blocks) yield* block(set, b, walls, levels, this.land);
    if (this.land) { const { lamps: posts } = yield* grounds(set, p.blocks, levels, this.ways, this.land, walls); for (const [x, z] of posts) lamps.add(x, this.land(x, z) + 3.6, z, { power: 0.9 }); yield; }
    p.hard.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(walls, 3)); yield;
    if (!this.mats) {
      const plain = (more: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, ...more }), bricks = brick(); yield; const boards = board(); yield;
      this.mats = { wall: plain(), brick: plain({ map: bricks }), board: plain({ map: boards }), roof: plain(), snow: plain({ vertexColors: false, color: '#eef2f6' }), glass: rooms(plain({ roughness: 0.25, metalness: 0.1 }), { pane: LIT, many: 0.7 }) };
    }
    for (const k of LAYERS) { const part = set[k]!.part(); yield; if (!part) continue; const m = new THREE.Mesh(geometry(part), this.mats[k === 'loose' ? 'wall' : k]); m.userData.holds = k !== 'loose'; m.position.set(p.at[0], 0, p.at[1]); m.castShadow = k !== 'glass'; m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; if (k === 'roof') this.roofs.push(m); p.group.add(m); yield; }
    p.done = true; this.setWeather(this.weather);
  }

  setWeather(w: Weather): void {
    this.weather = w; const m = this.mats; if (!m) return;
    for (const k of ['wall', 'brick', 'board', 'roof'] as const) { m[k].color.set(w === 'rain' ? '#b4b4b4' : '#ffffff'); m[k].roughness = w === 'rain' ? 0.6 : 0.88; } for (const r of this.roofs) r.material = w === 'snow' ? m.snow : m.roof;
  }
  update(camera: THREE.Vector3): void {
    for (const p of this.places) {
      const far = Math.max(0, Math.hypot(camera.x - p.at[0], camera.z - p.at[1]) - 120); p.group.visible = far < afar(SIGHT[this.weather]);
      if (!p.done && far < afar(SIGHT.clear) + 100 && this.net && !this.land) { if (!this.asked) void this.read(this.net); } else if (!p.done && far < afar(SIGHT.clear) + 100) { p.work ??= this.make(p); this.toil(p, share(WORK)); }
    }
  }
  private toil(p: Place, budget: number): void { const t0 = performance.now(); let t = t0; while (!p.done && t - t0 < budget) { p.work!.next(); const now = performance.now(); this.took = Math.max(this.took, now - t); t = now; } }
  /** All of it at once, for the tests. */
  finish(): void { for (const p of this.places) { p.work ??= this.make(p); this.toil(p, Infinity); } }
}
