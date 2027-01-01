/** What is about whoever moves freely in the city, on wheels or on foot: ground, walls, trees, and the nearest stop. */
import * as THREE from 'three';
import { atOnce, type Pieces } from '../breath';
import type { NetworkData } from '../map';
import { lean } from '../phone';
import { TRAM } from '../sim/tram';
import type { Platform } from '../world/stops/layout';
import { DECKS } from '../world/decks';
import { SITES, surface } from '../world/land';
import { roofs } from '../world/roofs';
import { walks } from '../world/sidewalks/walks';
import { mouthWalls } from '../world/structures/town/mouths';
import { PORTALS } from '../world/structures/town/portals';
import { stepped } from '../world/steps';
import { barriers, floor as beneath, laidSoon } from '../world/areas/undergrounds/plans';
import type { Street, TramView } from '../world/traffic/drivers';
import { CityGround, KERBS, RAILS } from './ground';
import type { Ground, Hull } from './physics';
import { WALK, type Steps, type Walker } from './walker';

export interface City { height(x: number, z: number): number | undefined; streets(x: number, z: number): readonly Street[]; /** Those without traffic too. */ roads?(x: number, z: number): readonly Street[]; /** Zebra crossings and driveways. */ mouths?(x: number, z: number): readonly Street[]; readonly solids: readonly THREE.Object3D[]; readonly group: THREE.Object3D }
export interface Place { x: number; y: number; z: number }
type At = { x: number; z: number };
/** A car that somebody on foot may walk into. */
export interface Standing { x: number; y: number; z: number; dx: number; dz: number; hull: Hull }

const WALLS = 260, TREES = 150; // metres around within which walls and trees count
/** Enough for people who fall and run about. */
export const CLOSE = 60;
const LOOK = 25; // it looks for new ones after so many metres
export const HALF_TRAM = 1.33;
/** Whoever is higher up than this over the ground they stand on is on top of them, and not in their way, metres. */
const ROOF = { van: 0.9, tram: 2.6 };
const ball = new THREE.Sphere();
const SLICE = 6000; // corners of a shape at a time, when it must not take long
interface Missing { o: THREE.Mesh; trees: boolean; away: number }
/** Owns the walls of the ways down to the metro. */
const UNDER = 'underground';

/** The street, its pavements and the steps drawn on it. */
export function street(city: Pick<City, 'height'>, x: number, z: number): number | undefined { const h = city.height(x, z); if (h === undefined) return undefined; const s = stepped(x, z); return roofs.over(x, z, s === undefined ? h + walks.rise(x, z, true) : Math.max(h, s)); }

export class Around {
  readonly ground: CityGround;
  private looked = { x: Infinity, z: 0, left: 0, reach: 0 };
  private readonly stops: { name: string; x: number; z: number }[];

  /** `fixed` are shapes to bump into that are always there, next to those the city streams in, and `trams` those parked in the depots. */
  constructor(net: NetworkData, private readonly city: City, platforms: readonly Platform[], private readonly fixed: readonly THREE.Object3D[], trams: readonly THREE.Matrix4[], later = false) {
    // Steps that areas draw on the terrain are climbed one by one, by feet and by wheels alike.
    this.ground = new CityGround(net, platforms, (x, z) => street(city, x, z), true);
    this.stops = net.stops.map((s) => { const e = net.edges[s.edge], i = Math.round((s.s / e.length) * (e.y.length - 1)) * 2; return { name: s.name, x: e.p[i], z: e.p[i + 1] }; });
    if (!later) atOnce(this.build(net, platforms, trams));
  }
  /** The same in pieces, as it takes some tenths of a second: far too long for one picture. */
  static *soon(...of: [net: NetworkData, city: City, platforms: readonly Platform[], fixed: readonly THREE.Object3D[], trams: readonly THREE.Matrix4[]]): Pieces<Around> { const a = new Around(...of, true); yield* a.build(of[0], of[2], of[4]); return a; }
  private *build(net: NetworkData, platforms: readonly Platform[], trams: readonly THREE.Matrix4[]): Pieces<void> {
    if (lean) this.ground.walls.rest(); // a phone makes them where somebody comes
    yield* this.ground.lay(net, platforms);
    // Parapets and columns of road bridges, and the walls of cuttings and tunnels, up to the railing on top.
    for (const d of DECKS) { yield; const low = Math.min(...d.stations.map((q) => q.y)) - 14; d.walls(this.ground.walls, net, () => low, RAILS); }
    for (const m of PORTALS) { yield; mouthWalls(this.ground.walls, net, m); }
    for (const { cuts } of SITES) for (const c of cuts) { yield; c.walls(this.ground.walls, net, (x, z, y) => surface(x, z, y)); }
    yield;
    // The ways down to the metro's halls under the middle of town: on them one stands on their floor and not on the street over them, and
    // their sides are walls. Cars stop at the top.
    const under = yield* laidSoon(net), walls: ReturnType<typeof barriers>['walls'] = [], gates: ReturnType<typeof barriers>['gates'] = []; for (const u of under) { yield; const b = barriers([u]); walls.push(...b.walls); gates.push(...b.gates); }
    yield; const above = this.ground.height.bind(this.ground);
    this.ground.height = (x, z, y) => beneath(under, x, z, y) ?? above(x, z, y);
    for (const w of walls) this.ground.walls.add(UNDER, ...w);
    for (const w of gates) this.ground.walls.add(KERBS, ...w);
    for (const m of trams) {
      const corner = (x: number, z: number) => new THREE.Vector3(x, 0, z).applyMatrix4(m), ring = [corner(-HALF_TRAM, 0), corner(HALF_TRAM, 0), corner(HALF_TRAM, TRAM.length), corner(-HALF_TRAM, TRAM.length)];
      ring.forEach((a, i) => { const b = ring[(i + 1) % 4]; this.ground.walls.add(net, a.x, a.z, b.x, b.z, a.y, a.y + 3.5); });
    }
    this.ground.walls.settle();
  }

  /** The same for a whole tram, which ploughs through trees, kerbs and what stands on platforms. */
  readonly heavy: Ground = {
    height: (x, z, y) => this.ground.height(x, z, y), floor: (x, z, y) => this.ground.floor(x, z, y), water: (x, z) => this.ground.water(x, z), railed: (x, z, y) => this.ground.railed(x, z, y),
    touch: (x, z, r, low, high) => this.ground.walls.touch(x, z, r, low, high, (owner: unknown) => owner instanceof THREE.InstancedMesh || (typeof owner === 'string' && owner.startsWith(KERBS))),
  };

  /** The nearest stop. */
  near(to: At): { name: string; away: number } {
    let name = '', away = Infinity;
    for (const s of this.stops) { const d = Math.hypot(s.x - to.x, s.z - to.z); if (d < away) { away = d; name = s.name; } }
    return { name, away };
  }

  /**
   * Takes in the walls of houses and the trees as they come near, and forgets those left behind. `dt` is the time since the last call, `now` after a jump. `reach` is for whoever needs only the nearest walls.
   * That may take a while where there was nothing before. With `most` it does so many milliseconds of it, the nearest first, and goes on with the next call. True once all of it is there.
   */
  gather(at: At, dt: number | 'now', reach = WALLS, most = Infinity): boolean {
    const began = performance.now(), last = this.looked, whole = most === Infinity; if (whole && this.half) this.take(Infinity);
    if (dt !== 'now' && !this.todo && (last.left -= dt) > 0 && reach <= last.reach && Math.hypot(at.x - last.x, at.z - last.z) < LOOK) return true;
    if (!this.todo || whole || reach > this.todo.reach || Math.hypot(at.x - this.todo.x, at.z - this.todo.z) >= LOOK) this.todo = { x: at.x, z: at.z, reach, list: this.missing(at, reach) };
    const { list, x, z } = this.todo;
    while (this.half || list.length) {
      if (this.half) this.take(whole ? Infinity : SLICE);
      else { const { o, trees } = list.pop()!; if (!this.ground.walls.has(o)) { if (trees) this.plant(o as THREE.InstancedMesh); else this.half = { o, from: 0 }; } }
      if (performance.now() - began > most) return false;
    }
    this.looked = { x, z, left: 1, reach: this.todo.reach }; this.todo = undefined; return true;
  }
  /** What is still to be taken in round a place, the nearest last, and how far the shape is that has been begun. */
  private todo?: At & { reach: number; list: Missing[] };
  private half?: { o: THREE.Mesh; from: number; some?: boolean };
  private take(many: number): void {
    const { walls } = this.ground, { o, some } = this.half!, from = some && !walls.has(o) ? 0 : this.half!.from, g = o.geometry as THREE.BufferGeometry, pos = g.getAttribute('position'), to = from + many; o.updateWorldMatrix(true, false); // from the start again if its walls were taken away in the meantime
    walls.addShape(o, pos.array, g.index?.array, o.matrixWorld.elements, from, to); this.half = to < (g.index?.count ?? pos.count) ? { o, from: to, some: walls.has(o) } : undefined;
  }
  private plant(o: THREE.InstancedMesh): void {
    o.updateWorldMatrix(true, false); const m = o.instanceMatrix.array, e = o.matrixWorld.elements;
    for (let i = 0; i < o.count * 16; i += 16) this.ground.walls.addPost(o, m[i + 12] + e[12], m[i + 14] + e[14], m[i + 13] + e[13], m[i + 13] + e[13] + 3);
  }
  private missing(at: At, reach: number): Missing[] {
    const { walls } = this.ground, found: Missing[] = [], find = (o: THREE.Mesh, within: number, trees: boolean): void => { if (walls.has(o)) return; const away = this.away(o, at); if (away <= within) found.push({ o, trees, away }); };
    for (const o of walls.owners()) if (o instanceof THREE.Mesh && o !== this.half?.o && this.away(o, at) > WALLS * 2) walls.remove(o);
    for (const chunk of this.city.group.children) for (const o of chunk.children) if (o instanceof THREE.InstancedMesh && !o.userData.from && !o.userData.near) find(o, Math.min(TREES, reach), true); // those with a `from` are the same trees once more, for far away, and those only drawn `near` are grass
    for (const o of [...this.city.solids, ...this.fixed]) if (o instanceof THREE.Mesh) find(o, reach, false);
    return found.sort((a, b) => b.away - a.away);
  }
  private away(o: THREE.Mesh, at: At): number {
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    o.updateWorldMatrix(true, false);
    const c = ball.copy((o instanceof THREE.InstancedMesh && o.boundingSphere) || o.geometry.boundingSphere!).applyMatrix4(o.matrixWorld);
    return Math.hypot(c.center.x - at.x, c.center.z - at.z) - c.radius;
  }

  /** Sets somebody down at the first of some places with room to stand, each reached from inside a vehicle. */
  alight(w: Walker, ways: readonly { from: Place; to: Place }[], yaw: number): boolean {
    for (const { from, to } of ways) {
      if (!w.free(to.x, to.z, to.y) || this.ground.walls.clear(from.x, from.z, to.x, to.z, from.y + 1.2) < 1) continue;
      w.place(to.x, to.y, to.z, yaw);
      return true;
    }
    return false;
  }

  /** One step on foot. Cars that stand about are in the way, and so are trams, which are worse: returns true when one has hit. An open door of one's own tram lets one in. */
  stroll(w: Walker, dt: number, c: Readonly<Steps>, trams: readonly TramView[], cars: readonly Readonly<Standing>[] = []): boolean {
    this.gather(w, dt);
    w.step(dt, c);
    if (w.tram?.inside || w.climbing) return false; // whatever comes, it meets the tram first
    for (const c of cars) if (c.y - w.y < 2 && w.y - c.y < ROOF.van) w.avoid(c, c.hull.at.at(-1)!, c.hull.r + WALK.r);
    let struck = false;
    for (const { body, dx, dz, v } of trams) for (let i = 1; i < body.length; i++) {
      const a = body[i - 1], b = body[i], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l };
      if (a.y - w.y > 3 || w.y - a.y > ROOF.tram || !w.avoid(mid, l / 2, HALF_TRAM + WALK.r) || v < 2) continue;
      // Thrown clear to whichever side is nearer.
      const s = Math.sign((w.x - mid.x) * -dz + (w.z - mid.z) * dx) || 1;
      for (let k = 0; k < 8; k++) w.shove(-dz * s * 0.25, dx * s * 0.25);
      struck = true;
    }
    return struck;
  }
}
