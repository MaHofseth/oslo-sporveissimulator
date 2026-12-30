/**
 * What shots and trams do to houses, as in an arcade game: a few shots make a crater, some more a hole into a dark room, and a tram off its rails goes
 * right in. The walls are really cut open (damage/cut.ts), so whatever looks at the triangles sees the hole, too, and what has left them lies below (damage/bits.ts).
 * What a hit does is settled at once, but the cutting is spread over some pictures. It is all whole again with the next drive.
 */
import * as THREE from 'three';
import type { Walls } from '../car/walls';
import { ROOM, type Wall } from '../car/walls';
import { isUnder } from '../shade/under';
import { Bits, type Burst, type Under } from './damage/bits';
import { Dust } from './damage/dust';
import { ledges, measure, pierce, skin, sorted, span, type Hole, type Span } from './damage/cut';
import { breach, crater, depthOf, gate, grown, outline, round, type Room, type Skin } from './damage/shell';
import type { Struck } from './struck';

/** So many holes from shots there are at once, each of them one draw call when it is seen. Then the oldest is mended. */
export const MOST = 32;
/** And so many that trams have made. Then the one farthest off is mended, so that nothing closes in sight after a long way through many houses. */
export const LANES = 80;
export const HURT = {
  /** Shots until a wall is through, and how wide the first one, each one more and the most of them make it, in metres. */
  through: 4, first: 0.2, more: 0.13, widest: 1.7,
  /** How fast a tram must go into a wall to break it, in m/s, and how much of its speed that leaves it. */
  smash: 5, keeps: 0.68,
  /** The same for walls inside a house. With the boost on it gets through whatever it meets, keeps more, and never less than `least`. */
  inner: 3.5, spares: 0.7, boosted: { keeps: 0.88, spares: 0.96, least: 9, drag: 0.15 },
  /** How deep it gets in at the most, metres, and how fast the rubble brakes it, per second. */
  deepest: 13, drag: 1.5,
  /** How far a hole from an explosion goes to each side of its middle at the most, once several have joined, and what there must be of a wall for one, across and up, metres. */
  blasted: 4.6, broad: 1.6, tall: 1.9,
} as const;
const SIGHT = 420, NEAR = 160; // metres: how far off holes are drawn, and how near a mesh is made ready for them
const HALF = 1.33, HIGH = 4; // of a tram, with some air
const BUDGET = 2.5, READY = 25_000, STEPS = 350; // milliseconds of cutting for each picture, and triangles made ready and things looked at for each

interface Wound {
  at: THREE.Vector3; out: THREE.Vector3; seed: number; points: number; /** Half as wide as it is. */ r: number;
  /** How far it goes to each of its corners, and how far the wall goes on round it, for a hole that shots have made. */ rays: number[]; free?: Span;
  hole: Hole; /** What stands a little in front of the wall, as a hedge, goes down to the street, and what is behind it gives in. */ more?: Hole[]; /** What has been opened later in what is seen in it. */ cuts?: Hole[]; /** Those it has taken the place of, which go when it goes. */ over?: Wound[]; /** Shuts the gap in the walls there, and takes its room away. */ shut?: () => void; /** Deep in a house, so not seen from afar. */ within?: boolean; /** Counts how often it has grown. */ turn: number; shell?: THREE.Mesh; /** Makes what is seen in it. */ make: () => THREE.BufferGeometry; /** A tram did it. */ big?: boolean;
}
interface Remade { was: THREE.BufferGeometry; now: THREE.BufferGeometry; by: Map<Wound, number> }
interface Known { mesh: THREE.Mesh; x: number; y: number; z: number; r: number }
/** Where a tram meets a wall, which way that faces, and how fast it goes into it. */
export interface Ram { x: number; y: number; z: number; nx: number; nz: number }

export class Damage {
  readonly group = new THREE.Group();
  readonly bits = new Bits(); readonly dust = new Dust(); private foam?: Dust;
  /** How bright it is about, 0 to 1, for the dust. */
  light = 1;
  /** Something breaks: where, which way out of the wall, how much of it, 0 to 1, and whether there is glass in it. */
  onBreak: (at: THREE.Vector3, out: THREE.Vector3, hard: number, glass: boolean) => void = () => {};
  /** What pieces fall on. */
  under: Under;
  private readonly wounds: Wound[] = [];
  private readonly remade = new Map<THREE.Mesh, Remade>();
  private readonly rooms: { hole: Hole; room: Room }[] = [];
  private readonly material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  private walls?: Walls;
  /** What is still to be cut, one after the other. A step says whether a mesh has changed: then the rest waits for the next picture. */
  private jobs: Generator<boolean, void>[] = [];
  /** All that can be broken, looked up a little at a time. */
  private known?: Known[]; private found: Known[] = []; private left: THREE.Object3D[] = [];
  private turn = 0;
  private readonly eye = new THREE.Vector3(); private seen = false;
  /** Which holes a mesh was found to have no part in, as large as they were then. */
  private readonly missed = new WeakMap<THREE.BufferGeometry, WeakMap<Wound, number>>();
  /** Where nothing gave way a moment ago, so that a tram along a wall does not ask in every step. */
  private held = { x: Infinity, z: 0, until: 0 };

  /** `town` is what can be broken, `ground` the height of the street, and `homes` whether a place is in a house, by the outlines on the map: only there are rooms. */
  constructor(private readonly town: readonly THREE.Object3D[], private readonly ground: (x: number, z: number) => number | undefined = () => undefined, private readonly homes?: (x: number, z: number) => boolean) { inwards(this.material); this.group.name = 'damage'; this.group.add(this.bits.mesh, this.dust.points); this.under = { ground }; }
  get count(): number { return this.wounds.length; }
  /** Something like what is seen in a hole, so that its shader is there before the first one. */
  sample(): THREE.Mesh { const m = new THREE.Mesh(crater(round(0.2, 0.5), 0.1, 0.5), this.material); m.receiveShadow = true; return m; }
  /** Half as wide as the widest hole. */
  get widest(): number { return Math.max(0, ...this.wounds.map((w) => w.r)); }

  /** All whole again. */
  clear(): void {
    this.jobs.length = 0; this.bits.clear(); this.dust.clear(); this.foam?.clear(); this.foam?.points.removeFromParent();
    for (const [mesh, { was, now }] of this.remade) { if (mesh.geometry === now) mesh.geometry = was; now.dispose(); }
    this.remade.clear(); this.rooms.length = 0; this.walls?.mend(); this.held.until = 0;
    for (const w of this.wounds.splice(0)) this.scrap(w);
  }

  /** Shows all of it whole for a while, as for a replay, until what it gives back is called. Nothing of it may move meanwhile. */
  aside(): () => void {
    const all = [...this.remade].filter(([mesh, k]) => mesh.geometry === k.now); for (const [mesh, k] of all) mesh.geometry = k.was; this.group.visible = false;
    return () => { for (const [mesh, k] of all) if (mesh.geometry === k.was && this.remade.get(mesh) === k) mesh.geometry = k.now; this.group.visible = true; };
  }

  /** A shot has met these, nearest first. */
  shot(met: readonly Struck[]): void {
    const s = met.at(-1), into = s && this.wounds.find((w) => w.shell === s.on); if (!s) return;
    if (into) { if (!into.big && into.points < HURT.through) this.hurt(s.at, into.out, 1, into, s); return; } // deeper into the same crater
    if (s.last && Math.abs(s.out.y) < 0.5 && this.ofTown(s.on)) this.hurt(s.at, s.out, 1, undefined, s, met.some((m) => m.stuff === 'glass'));
  }
  /** A van runs into a wall, or a tram that is too slow to break it. */
  knock(at: Ram, hard: number): void { this.hurt(new THREE.Vector3(at.x, at.y, at.z), new THREE.Vector3(at.nx, 0, at.nz), 1 + Math.floor(hard / 4)); }
  /** As much as so many shots. */
  private hurt(place: THREE.Vector3, way: THREE.Vector3, much: number, into?: Wound, by?: Struck, glass = false): void {
    let w = into ?? this.wounds.find((o) => !o.big && o.out.dot(way) > 0.8 && o.at.distanceTo(place) < o.r + 0.3);
    if (!w && this.wounds.some((o) => o.big && o.at.distanceTo(place) < o.r * 0.8)) return; // at the edge of a gap a tram has made
    const old = w && { r: w.r, points: w.points, area: areaOf(w.rays, w.seed) }, at = w?.at ?? place.clone(), out = w?.out ?? way.clone().setY(0).normalize(), seed = w?.seed ?? Math.random(), frame = w?.hole.frame ?? facing(at, out), floor = this.ground(at.x, at.z);
    const meshes = this.near(at, HURT.widest + 1.5), free = w?.free ?? span(meshes, frame, 0.35, 1.1, HURT.widest + 1), room = Math.min(free.left, free.right, free.up); if (room < 0.25) return; // a post, or the narrow side of something
    const points = (old?.points ?? 0) + much, low = Math.min(free.down, floor === undefined ? Infinity : Math.max(0.15, at.y - floor - 0.05)); let through = points >= HURT.through && room > 0.45;
    // Where it hit, seen from the middle of the hole. More comes out where it has been hit before, and never the same twice.
    const dx = place.x - at.x, dz = place.z - at.z, x = dx * out.z - dz * out.x, y = place.y - at.y, r = (HURT.first + HURT.more * (Math.min(points, 9) - 1)) * (0.7 + 0.75 * Math.random() ** 1.5);
    const most = (ux: number, uy: number): number => Math.min(HURT.widest, (ux > 0 ? free.right : free.left) / Math.max(1e-6, Math.abs(ux)), (uy > 0 ? free.up : low) / Math.max(1e-6, Math.abs(uy)));
    const rays = grown(w?.rays, seed, x, y, r, Math.random, most), ring = outline(rays, seed), wide = Math.max(...rays);
    if (!old || (through && old.points < HURT.through)) { const m = measure(meshes, { frame, ring, out: 0.35, inn: 1.1 }); if (m.front < 0.7 && !old) return; if (m.back > 0.5) through = false; } // too narrow for a hole; or thin as a fence, which only gets a dent
    const hole: Hole = { frame, ring, out: 0.35, inn: through ? 1.1 : 0.42 };
    if (!w) this.add((w = { at, out, seed, points: 0, r: 0, rays, free, hole, turn: 0, make: () => EMPTY }));
    Object.assign(w, { points: through ? points : Math.min(points, HURT.through - 1), r: wide, rays, hole, turn: w.turn + 1 });
    const hall = through ? this.fit(frame, { x0: -Math.min(free.left, wide + 0.9), x1: Math.min(free.right, wide + 0.9), floor: -wide - 0.7, roof: Math.min(free.up, wide + 0.9), deep: 2.4 }, wide, 0.6, 0.8) : undefined;
    this.grow(w, () => (through ? breach(ring, 0.3, hall, seed, 0) : crater(ring, 0.1 + wide * 0.35, seed)), meshes);
    // As much falls down as has gone from the wall, and there is always some of it.
    const more = Math.max(0, areaOf(rays, seed) - (old?.area ?? 0)), k = Math.min(1, more / 1.2), pane = glass || by?.stuff === 'glass';
    this.fall({ at: place, out, many: 12 + Math.round(75 * k) + (through && (old?.points ?? 0) < HURT.through ? 18 : 0), big: 0.05 + 0.2 * Math.sqrt(more), go: 2.6 + 2.2 * Math.min(1, much / 3), wide: 0.05 + r * 0.6, high: 0.05 + r * 0.6, tint: by ? tintOf(by.on, by.corners[0]) : LIME, glass: pane ? 0.6 : 0, wood: by?.stuff === 'plain' ? 0.4 : 0 }, meshes);
    this.broke(at, out, through ? 0.3 : 0.1 + 0.15 * k, pane);
  }
  /** Something big goes into the water: spray along both sides of it, white, and down again at once. */
  splash(at: THREE.Vector3, dx: number, dz: number, half: number, k: number): void { this.foam ??= new Dust('#eef5f7', 7, 0.8); if (!this.foam.points.parent) this.group.add(this.foam.points); this.foam.splash(at, dx, dz, half, k); }
  private broke(at: THREE.Vector3, out: THREE.Vector3, hard: number, glass: boolean): void { this.dust.puff(at, out, hard < 0.4 ? hard * 0.6 : hard); this.onBreak(at, out, hard, glass); }
  /** What they fall on is there before they are down. */
  private fall(b: Burst, meshes: readonly THREE.Mesh[]): void { this.jobs.unshift(this.falling(b, meshes)); }
  private *falling(b: Burst, meshes: readonly THREE.Mesh[]): Generator<boolean, void> {
    const { at, out } = b, floor = (this.ground(at.x, at.z) ?? at.y - 6) - 0.5, far = 3, mid = { x: at.x + out.x * far * 0.8, z: at.z + out.z * far * 0.8 };
    this.bits.burst(b, this.seen ? this.eye : undefined); yield b.many > 60; b.ledges = ledges(meshes, new THREE.Box3(new THREE.Vector3(mid.x - far, floor, mid.z - far), new THREE.Vector3(mid.x + far, at.y + 0.5, mid.z + far)), 90);
  }

  /**
   * Something explodes on a wall or a roof, whose outside is `way`: a hole right through, some `r` metres to each side of its middle, which grows when the next one is
   * beside it. Nobody can get in: the walls one bumps into stay. `done` says whether there was a wall to break, a picture or two later, as all of it is work for the queue.
   */
  blast(place: THREE.Vector3, way: THREE.Vector3, r = 2.1, done: (broken: boolean) => void = () => {}): void { this.jobs.push(this.blasting(place.clone(), way.clone(), r, done)); }
  private *blasting(place: THREE.Vector3, way: THREE.Vector3, r: number, done: (broken: boolean) => void): Generator<boolean, void> {
    const roof = way.y > 0.5, out = roof ? way.normalize() : way.setY(0).normalize(), level = new THREE.Vector3(out.x, 0, out.z); if (level.lengthSq() < 1e-6) level.set(0, 0, 1); level.normalize();
    /** Where it hit, seen from the middle of a hole. */
    const from = (o: Wound) => place.clone().applyMatrix4(new THREE.Matrix4().copy(o.hole.frame).invert()), beside = (o: Wound): boolean => !!o.big && o.out.dot(out) > 0.9 && Math.abs(from(o).z) < 0.7;
    const meshes = this.near(place, HURT.blasted + 1), debris = (area: number, tint: THREE.Color): Burst => ({ at: place, out: level, many: 60 + Math.round(130 * Math.min(1, area / 9)), big: 0.42, go: 7, wide: r * 0.6, high: r * 0.6, tint, glass: 0.14, wood: 0.12 });
    const bang = (): void => { this.dust.puff(place, level, 1); this.onBreak(place, level, 0.4, true); };
    let w = this.wounds.find((o) => beside(o) && o.rays.length > 0 && Math.hypot(from(o).x, from(o).y) < Math.min(HURT.blasted, o.r + r * 0.6));
    const at = w?.at ?? place.clone(), seed = w?.seed ?? Math.random(), floor = this.ground(at.x, at.z);
    if (!w && this.wounds.some((o) => beside(o) && !o.rays.length && Math.abs(from(o).x) < o.r + 0.3 && from(o).y < 4)) { bang(); done(true); yield* this.falling(debris(1, LIME), meshes); return; } // where a tram has been already
    let frame = w?.hole.frame ?? facing(at, out), free = w?.free, shot = false;
    if (!free) {
      const small = this.wounds.filter((o) => !o.big && o.out.dot(out) > 0.8 && o.at.distanceTo(at) < HURT.blasted + 1).map((o) => ({ at: o.at.clone().applyMatrix4(new THREE.Matrix4().copy(frame).invert()), r: o.r })).filter((o) => Math.abs(o.at.z) < 0.7);
      free = span(meshes, frame, 0.35, 1.1, HURT.blasted + 1, (x, y) => small.some((o) => Math.hypot(x - o.at.x, y - o.at.y) < o.r + 0.05)); yield false; for (const k of ['left', 'right', 'up'] as const) free[k] = Math.max(0, free[k] - 0.3); // as bricks stick out of its edge
      if (small.length) shot = true;
      // One that is hit low down goes upwards, and none goes into the next one's room.
      const lift = roof || floor === undefined ? 0 : Math.max(0, Math.min(floor + 1.5 - at.y, free.up - 0.6)); if (lift) { at.y += lift; free.up -= lift; free.down += lift; frame = facing(at, out); }
      for (const o of this.wounds) if (beside(o)) { const p = from(o); if (Math.abs(p.y) > o.r + r + 1) continue; if (p.x < 0) free.right = Math.min(free.right, Math.max(0, -p.x - o.r - 0.1)); else free.left = Math.min(free.left, Math.max(0, p.x - o.r - 0.1)); }
    }
    const e = frame.elements, high = floor === undefined ? Infinity : at.y - floor, all = free; if (!w && (all.left + all.right < HURT.broad || all.up + Math.min(all.down, high) < HURT.tall)) return done(false);
    /** Never as far as the ground, which may rise along the wall, outside and in. */
    const most = (ux: number, uy: number): number => {
      const far = Math.max(0.1, Math.min(HURT.blasted, (ux > 0 ? all.right : all.left) / Math.max(1e-6, Math.abs(ux)), (uy > 0 ? all.up : all.down) / Math.max(1e-6, Math.abs(uy)))); if (roof) return far; // never nothing at all, which cannot be cut
      for (let d = 0.2; d < far; d += 0.2) for (const z of [0.35, -1.1]) { const h = this.ground(at.x + e[0] * ux * d + e[8] * z, at.z + e[2] * ux * d + e[10] * z); if (h !== undefined && at.y + uy * d < h + 0.22) return Math.max(0.1, d - 0.2); }
      return far;
    };
    const p = place.clone().applyMatrix4(new THREE.Matrix4().copy(frame).invert()), before = w ? areaOf(w.rays, seed) : 0, rays = grown(w?.rays, seed, p.x, p.y, r, Math.random, most), ring = outline(rays, seed), wide = Math.max(...rays), ys = ring.map((c) => c[1]), low = Math.min(...ys), top = Math.max(...ys);
    const m = measure(meshes, { frame, ring, out: 0.35, inn: 1.1 }); yield false; if (!w && !shot && m.front < 0.4) return done(false);
    // A room as deep as there is room for, seldom more than one can see into. What is thin as a fence has none.
    let room: Room | undefined; const x0 = -Math.min(all.left, wide + 0.9), x1 = Math.min(all.right, wide + 0.9), under = Math.max(low - 0.2, 0.04 - high), over = Math.min(all.up, top + 0.6);
    if (!roof && m.back < 0.5) for (const deep of [5, 3.6, 2.4, 1.5]) { room = { x0, x1, floor: under, roof: over, deep }; const back = measure(meshes, { frame, ring: [[x0, under], [x1, under], [x1, over], [x0, over]], out: 0, inn: deep + 0.3 }).back; yield false; if (back < 0.02) break; }
    room &&= this.fit(frame, room, wide, 0.6, 0.8);
    const hole: Hole = { frame, ring, out: 0.35, inn: roof ? 0.5 : 1.1 };
    if (!w || !this.wounds.includes(w)) this.add((w = { at, out, seed, points: 99, r: wide, rays, free: all, hole, turn: 0, big: true, make: () => EMPTY }));
    Object.assign(w, { r: wide, rays, hole, turn: w.turn + 1 });
    // What shots have made there is part of it now.
    for (const o of this.wounds.filter((o) => !o.big && o.out.dot(out) > 0.8 && o.at.distanceTo(at) < wide * 0.8)) this.instead(o, w);
    let face: Skin | undefined; if (!roof) { const wall = skin(meshes, hole, 2.5); face = (x, y) => (x < -all.left - 0.2 || x > all.right + 0.2 || y > all.up + 0.2 ? undefined : wall(x, y)); yield false; } // for the cracks and bare bricks round it
    if (!this.wounds.includes(w)) return done(false);
    this.grow(w, () => (roof ? crater(ring, 0.8, seed) : breach(ring, 0.32, room, seed, high + low < 0.6 ? 0.5 : 0, face)), meshes);
    bang(); done(true); const more = Math.max(1, areaOf(rays, seed) - before), burst = debris(more, m.tint);
    yield* this.falling({ ...burst, many: 14 + Math.round(1.5 * more), big: 0.85, go: 4.5 }, meshes); yield* this.falling(burst, meshes); // some whole lumps of it, and then the rest
  }

  /**
   * A tram goes into a wall at `v` m/s, on its way along (dx, dz). How much of its speed is left if that gives way, or 0 if it holds. `push` is how fast it goes with
   * the boost on: then it always gets through, however slow, but along a wall it slides on, unless it has got stuck there.
   */
  ram(at: Ram, v: number, dx: number, dz: number, walls: Walls, push?: number): number {
    const now = performance.now(), here = this.indoors(at.x + at.nx * 0.8, at.z + at.nz * 0.8), into = -(dx * at.nx + dz * at.nz), strong = push !== undefined && (push < 6 ? here || into > 0.35 : into > (here ? 0.35 : 0.7));
    if (v < (strong ? 0 : here ? HURT.inner : HURT.smash) || (!here && !strong && this.inside(at.x - at.nx, at.z - at.nz)) || (now < this.held.until && Math.hypot(at.x - this.held.x, at.z - this.held.z) < 2)) return 0;
    const from = { x: at.x + at.nx, z: at.z + at.nz }, meet = (far: number, skip?: unknown) => walls.meet(from.x, from.z, from.x - at.nx * far, from.z - at.nz * far, at.y + 2, skip).filter((w) => w.nx * at.nx + w.nz * at.nz > 0.6).map(({ t, nx, nz, owner }) => ({ owner, x: from.x - at.nx * far * t, y: at.y, z: from.z - at.nz * far * t, nx, nz })), fast = Math.max(v, push ?? 0);
    const first = meet(1.4)[0]; if (first && !gives(first.owner)) { this.held = { x: at.x, z: at.z, until: now + 300 }; return 0; }
    let made = false, inner = false;
    if (here) { const outer = meet(3, ROOM).find((w) => gives(w.owner)); if (outer && v < HURT.smash && !strong) return 0; /* what is seen there only lines the wall of the house */ made = !!outer && this.open(outer, fast, dx, dz, walls, undefined, undefined, 'wall'); if (!made) made = inner = this.open(at, fast, dx, dz, walls, undefined, undefined, 'room'); }
    else {
      // What it meets first may be a step or a post before the house, so the walls just behind are tried, too.
      const seen: Ram[] = [at, ...meet(3.5).filter((w) => gives(w.owner))].filter((w, i, all) => all.findIndex((o) => Math.hypot(o.x - w.x, o.z - w.z) < 0.25 && o.nx * w.nx + o.nz * w.nz > 0.99) === i);
      made = seen.some((w) => this.open(w, fast, dx, dz, walls)) || (strong && this.open(at, fast, dx, dz, walls, undefined, undefined, 'wall')); // the back of a shed, or a wall that a room is behind already
      // Many a house is put together from blocks, with walls between them that no one sees. In there they are like those between two rooms.
      if (!made && this.within(at.x + at.nx * 0.6, at.z + at.nz * 0.6, at.y, walls) && this.bare(at)) made = inner = this.open(at, fast, dx, dz, walls, undefined, undefined, 'room');
    }
    if (!made) { this.held = { x: at.x, z: at.z, until: now + 300 }; return 0; }
    const k = push === undefined ? HURT : HURT.boosted; return inner ? k.spares : k.keeps;
  }
  /** The railing of a bridge gives way to a tram that goes through it at `v` m/s: `half` as much of it to each side. `at.y` is the height of the bridge there, and the normal points back onto it. */
  rail(at: Ram, v: number, half: number, walls: Walls, whose: (owner: unknown) => boolean): void {
    const out = new THREE.Vector3(at.nx, 0, at.nz), c = new THREE.Vector3(at.x, at.y + 0.66, at.z), meshes = this.near(c, half + 1); this.walls = walls;
    const hole: Hole = { frame: facing(c, out), ring: [[-half, -0.56], [half, -0.56], [half, 0.95], [-half, 0.95]], out: 1.1, inn: 1.3 }; this.add({ at: c, out, seed: Math.random(), points: 99, r: half, rays: [], hole, turn: 1, big: true, make: () => EMPTY }); this.grow(this.wounds[this.wounds.length - 1], () => EMPTY.clone(), meshes);
    const gap = walls.open({ x: at.x, z: at.z, ux: at.nz, uz: -at.nx, half, out: 1.4, inn: 1.4, low: at.y - 1, high: at.y + 2, whose }); this.wounds[this.wounds.length - 1].shut = () => walls.shut(gap);
    const k = Math.min(1, 0.3 + v / 25); this.bits.burst({ at: c, out: out.clone().negate(), along: out.clone().negate(), wide: half * 0.9, high: 0.4, many: 30 + 50 * k, big: 0.22, go: 2 + v * 0.35, tint: LIME, mix: [LIME, IRON, LIME] }); this.broke(c, out.negate(), 0.5 * k, false);
  }
  /** In a house at speed the next wall gives way before it gets there, as cutting takes some pictures and it is dark in there. The same as `ram`, or 0 if there is none. */
  ahead(from: { x: number; y: number; z: number }, v: number, dx: number, dz: number, walls: Walls): number {
    if (v < 10 || !this.indoors(from.x, from.z)) return 0; const far = 1 + v * 0.25, hit = walls.meet(from.x, from.z, from.x + dx * far, from.z + dz * far, from.y + 2)[0];
    return hit ? this.ram({ x: from.x + dx * far * hit.t, y: from.y, z: from.z + dz * far * hit.t, nx: hit.nx, nz: hit.nz }, v, dx, dz, walls, v) : 0;
  }
  /**
   * Breaks a gap for a tram into a house, with a room behind it. False if that is no house, or there is nowhere to go behind the wall. From `within` a house it goes
   * through a `wall` of that, out in the open or on into the next house, or from one `room` into the next, which are only there once a tram gets so far.
   */
  open(at: Ram, v: number, dx: number, dz: number, walls: Walls, seed = Math.random(), size?: { half: number; high: number; deep: number }, within?: 'wall' | 'room'): boolean {
    this.walls = walls; const { ground: height } = this, { nx, nz } = at, ux = nz, uz = -nx, into = Math.max(0.3, -(dx * nx + dz * nz)), y0 = height(at.x + nx * 0.6, at.z + nz * 0.6); if (y0 === undefined) return false;
    const housed = (x: number, z: number): boolean => this.housed(x, z, y0, walls);
    // Room to the sides, straight in, and over it.
    const from = (s: number, d: number) => [at.x + ux * s - nx * d, at.z + uz * s - nz * d] as const, reach = (s: number, d: number, sx: number, sz: number, most: number): number => { const [x, z] = from(s, d); return walls.clear(x, z, x + sx * most, z + sz * most, y0 + 2.2) * most; };
    const mid = y0 + 1.9, normal = new THREE.Vector3(nx, 0, nz), feel = within === 'room' ? undefined : measure(this.near(new THREE.Vector3(at.x, mid, at.z), 4), { frame: facing(new THREE.Vector3(at.x, mid, at.z), normal), ring: BODY, out: 0.9, inn: 1.9 });
    // Some houses are drawn a step in front of the walls one bumps into, or behind them, as under an arcade: the hole is in what is seen. So far out that is.
    let off = 0; if (!within && !size && feel!.front < 0.45) { const wide = measure(this.near(new THREE.Vector3(at.x, mid, at.z), 8), { frame: facing(new THREE.Vector3(at.x, mid, at.z), normal), ring: BODY, out: 4, inn: 6.5 }); if (wide.front >= 0.6) off = wide.near; }
    // The last thing that is met there faces the other way: then it is out in the open behind that.
    const leaves = !!feel && feel.back > (within ? 0.3 : 0.45) && (feel.front < 0.3 || (feel.far < feel.near - 0.05 && feel.back > feel.front * 0.6)); if (within === 'wall' && feel!.front + feel!.back < 0.3) return false;
    const first = within === 'room' ? 0.5 : 1.4, behind = first + reach(0, first, -nx, -nz, HURT.deepest), joins = within === 'room' && this.inside(at.x - nx * 0.8, at.z - nz * 0.8), closed = !leaves && !joins && behind > (within === 'room' ? 1.2 : 3), solid = closed && (!!size || (this.home(...from(0, first + 0.2)) && (within === 'room' || housed(...from(0, first + 0.2))))); // else a shed, or a wall between two yards
    let deep = solid ? Math.min(behind - 0.35, size?.deep ?? (within ? HURT.deepest : 5 + v * 0.45)) : 1.2;
    if (solid && !size) for (const d of [1.5, deep / 2, deep]) if ((height(...from(0, d)) ?? y0) - y0 > 1) { if (d < 2) return false; deep = Math.max(1.2, d / 2); break; } // a hill in the house
    const back = !solid && within, sides = [1, -1].map((k) => (solid ? Math.min(...[first, deep / 2, deep - 0.3].map((d) => reach(0, d, ux * k, uz * k, 9))) - 0.3 : 9)).map((w) => (within ? Math.max(HALF + 0.35, w) : w)), [right, left] = sides;
    if (right + left < HALF * 2 + 0.6) return false;
    let half = Math.min((right + left) / 2, size?.half ?? Math.min(5, HALF / into + 0.5 + v * 0.03)), high = size?.high ?? HIGH + 0.2 + Math.min(1.9, Math.max(0, v - 6) * 0.13) * into; // at an angle it is wider, and lower
    const shift = Math.max(-left + half, Math.min(right - half, 0)), out = back ? normal.clone().negate() : normal, [mx, mz] = from(shift, back && leaves ? -feel!.far : -off), base = Math.max(y0, ...(solid ? [[0, 1.5], [0, deep / 2], [0, deep]].map(([s, d]) => height(...from(s, d)) ?? y0) : []));
    if (base - y0 > 1) return false; // that is a hillside
    const frame = facing(new THREE.Vector3(mx, mid, mz), out), core = Math.min(half - 0.1, HALF / into + 0.12), STREET = base - mid + 0.35, hole: Hole = { frame, ring: gate(half, -1.9 + 0.05, high - 1.9, seed, core), out: back ? 1.2 : 0.9, inn: (solid || back ? 1.3 : 0.9) + Math.max(0, off), ...(within && { street: STREET }) }, center = new THREE.Vector3(mx, mid, mz), meshes = this.near(center, half + high + (solid ? deep : 0));
    deep = Math.max(1.2, deep + off); const m = measure(meshes, hole); if (!within && m.front < 0.45) return false;
    if (m.top > -Infinity && m.top < high - 1.9 + 0.3) { high = m.top + 1.9 - 0.3; if (high < 2.6) { if (!within) return false; high = 4; } hole.ring = gate(half, -1.9 + 0.05, high - 1.9, seed, core); }
    let room: Room | undefined = solid ? { x0: Math.max(-left - shift, -half - 2.2), x1: Math.min(right - shift, half + 2.2), floor: base + 0.04 - mid, roof: Math.min(high - 1.9 + 1.2, Math.max(high - 1.9 + 0.1, m.top - 0.2)), deep } : undefined;
    if (room && !size) {
      // The wall at the far end may lie askew, or have a corner in it. No part of the room comes out behind it.
      const r = room, n = 9, at = Array.from({ length: n }, (_, i) => r.x0 + 0.05 + ((r.x1 - r.x0 - 0.1) * i) / (n - 1)), far = at.map((x) => first + reach(x + shift, first, -nx, -nz, HURT.deepest * 1.6) - 0.35 + off);
      if (Math.min(...far) < deep) {
        const slope = (far[n - 1] - far[0]) / (at[n - 1] - at[0]), middle = far[0] - slope * at[0];
        if (Math.abs(slope) < 1.3 && Math.min(far[0], far[n - 1]) > 1 && far.every((d, i) => Math.abs(d - middle - slope * at[i]) < 0.25)) Object.assign(r, { deep: middle, slope });
        else { r.deep = Math.max(1.2, Math.min(deep, ...far.filter((_, i) => Math.abs(at[i]) <= half + 0.05))); for (let i = n >> 1; i < n; i++) if (far[i] < r.deep) { r.x1 = Math.max(half, at[i - 1]); break; } for (let i = n >> 1; i >= 0; i--) if (far[i] < r.deep) { r.x0 = Math.min(-half, at[i + 1]); break; } }
        deep = Math.min(depthOf(r, -half), depthOf(r, half));
      }
    }
    if (room && !size && (room = this.fit(frame, room, half, 0.6 + Math.max(0, off)))) deep = Math.min(depthOf(room, -half), depthOf(room, half));
    const old: Wound[] = []; for (const w of this.wounds.filter((w) => w.at.distanceTo(center) < half && w.out.dot(out) > 0.8 && !(within && w.big))) old.push(w);
    const more: Hole[] = within ? [] : [{ frame, ring: [[-half * 0.97, -2.15], [half * 0.97, -2.15], [half * 0.97, 0.05], [-half * 0.97, 0.05]], out: 1.7, inn: -0.3, street: -1.65 }]; if (solid && deep > 1.4) more.push({ frame, ring: hole.ring, out: -1.3, inn: deep, street: STREET }); // whatever stands in there
    const lined: [Wound, Hole][] = []; if (within) { const cut: Hole = { frame, ring: hole.ring, out: within === 'wall' && !back ? 3.2 : 1, inn: back ? 3.2 : 1.3 }; /* the end of the room it was in is a little before the wall */ for (const w of this.wounds) if (w.big && w.at.distanceTo(center) < HURT.deepest * 2) { (w.cuts ??= []).push(cut); lined.push([w, cut]); this.jobs.push(this.slicing(w, cut)); } }
    const w: Wound = { at: center, out, seed, points: 99, r: half, rays: [], hole, more, turn: 1, big: true, within: within === 'room', make: () => EMPTY };
    for (const o of old) this.instead(o, w); let face: Skin | undefined; this.add(w); if (within !== 'room') this.jobs.push((function* () { face = skin(meshes, hole, 2.5); yield true; })());
    this.grow(w, () => breach(hole.ring, within === 'room' ? 0.2 : 0.35, room, seed, 1, face), meshes);
    const gap = walls.open({ x: mx, z: mz, ux: out.z, uz: -out.x, half: within ? Math.max(half, HALF + 0.4) : half, out: 2.6 + Math.max(0, -off), inn: (back ? 3.2 : solid || behind > 3 ? 1.3 : behind + 0.3) + Math.max(0, off), low: y0 - 1, high: y0 + high, rooms: !!within, whose: gives }), lining: Wall[] = []; let kept: { hole: Hole; room: Room } | undefined;
    if (room) {
      const c = (x: number, d: number) => [mx + ux * x - nx * d, mz + uz * x - nz * d] as const, low = y0 - 1, top = y0 + 6, l = depthOf(room, room.x0), r = depthOf(room, room.x1);
      for (const [a, b] of [[c(room.x0, 0.6), c(room.x0, l)], [c(room.x0, l), c(room.x1, r)], [c(room.x1, r), c(room.x1, 0.6)]]) lining.push(walls.raise(ROOM, a[0], a[1], b[0], b[1], low, top));
      this.rooms.push((kept = { hole, room }));
    }
    w.shut = () => {
      walls.shut(gap); for (const s of lining) walls.take(s); const i = kept ? this.rooms.indexOf(kept) : -1; if (i >= 0) this.rooms.splice(i, 1);
      // The rooms it was opened from are lined again there.
      for (const [o, cut] of lined) { o.cuts = o.cuts?.filter((c) => c !== cut); if (o.shell && this.wounds.includes(o)) { o.shell.userData.turn = -1; this.jobs.push(this.cutting(o, [])); } }
    };
    const k = Math.min(1, 0.45 + v / 30) * (within === 'room' ? 0.5 : 1), along = new THREE.Vector3(dx, 0, dz).normalize(), shop = { at: center, out, wide: half * 0.95, high: high * 0.42, tint: m.tint, along, room: room && { half, deep, floor: base + 0.04 } };
    this.fall({ ...shop, many: within === 'room' ? 45 : 90 + 70 * k, big: 0.16, go: 3 + v * 0.35, glass: within === 'room' ? 0 : 0.18, wood: within === 'room' ? 0.4 : 0.12 }, meshes);
    this.fall({ ...shop, many: (14 + 10 * k) * (within === 'room' ? 0.5 : 1), big: 0.55, go: 2 + v * 0.2 }, meshes); // and some whole lumps of wall
    this.broke(center, out, k, within !== 'room');
    return true;
  }
  /** In one of the rooms, or where there is none in a house that has been broken into close by. */
  private indoors(x: number, z: number): boolean { return this.inside(x, z) || (this.wounds.some((w) => w.big && Math.hypot(w.at.x - x, w.at.z - z) < HURT.deepest * 2) && !!this.homes?.(x, z)); }
  /** In a house by its outline, or within the thickness of its wall. */
  private home(x: number, z: number): boolean { const { homes } = this, by = 0.35; return !homes || homes(x, z) || homes(x + by, z) || homes(x - by, z) || homes(x, z + by) || homes(x, z - by); }
  /** As much of a room as lies in houses, at least so many metres to each side of the hole, or nothing if that is hardly any. So none ever stands out in a street or a yard, however it was found. It counts `from` so far behind the wall. */
  private fit({ elements: e }: THREE.Matrix4, room: Room, half: number, from: number, least = 1.2): Room | undefined {
    if (!this.homes) return room; const n = Math.max(2, Math.ceil((room.x1 - room.x0) / 0.5)), ok = (u: number, d: number): boolean => this.home(e[12] + e[0] * u - e[8] * d, e[14] + e[2] * u - e[10] * d);
    const far = Array.from({ length: n + 1 }, (_, i) => { const u = room.x0 + ((room.x1 - room.x0) * i) / n, l = depthOf(room, u); let d = Math.min(from, l); while (d < l && ok(u, d)) d += 0.4; return { u, d: d >= l && ok(u, l) ? Infinity : d - 0.4 - 0.05 }; });
    const deep = Math.min(...far.filter((c) => Math.abs(c.u) <= half + 0.3).map((c) => c.d)), r: Room = deep === Infinity ? { ...room } : { ...room, deep: Math.min(deep, depthOf(room, -half), depthOf(room, half)), slope: undefined }; if (r.deep < least) return undefined;
    for (const { u, d } of far) if (d < depthOf(r, u)) { if (u > half) r.x1 = Math.min(r.x1, Math.max(half, u - (room.x1 - room.x0) / n)); else if (u < -half) r.x0 = Math.max(r.x0, Math.min(-half, u + (room.x1 - room.x0) / n)); }
    return r;
  }
  /** Whether that is in a house, as one sees the backs of the walls round it from there. What has rooms of its own shows those. */
  private housed(x: number, z: number, y: number, walls: Walls): boolean { let sum = 0; for (let i = 0; i < 12; i++) { const a = (i + 0.3) * Math.PI / 6, [w] = walls.meet(x, z, x + Math.cos(a) * 60, z + Math.sin(a) * 60, y + 2.2, ROOM).filter((o) => o.front !== undefined && gives(o.owner)); sum += !w ? 0 : w.front ? -1 : 1; } return sum >= 0; }
  /** The same where houses are put together from blocks: whoever is in one goes out through more walls than into them, whichever way. */
  private within(x: number, z: number, y: number, walls: Walls): boolean { let yes = 0; for (let i = 0; i < 12; i++) { const a = (i + 0.3) * Math.PI / 6; yes += Math.sign(walls.meet(x, z, x + Math.cos(a) * 200, z + Math.sin(a) * 200, y + 2.2, ROOM).reduce((n, o) => n + (o.front === undefined || !gives(o.owner) ? 0 : o.front ? -1 : 1), 0)); } return yes > 2; }
  /** Whether nothing is drawn where that wall is. */
  private bare(at: Ram): boolean { const c = new THREE.Vector3(at.x, at.y + 1.9, at.z), m = measure(this.near(c, 4), { frame: facing(c, new THREE.Vector3(at.nx, 0, at.nz)), ring: BODY, out: 0.9, inn: 1.9 }); return m.front + m.back < 0.3; }
  /** Whether a place is in one of the rooms trams have broken into. */
  inside(x: number, z: number): boolean { return this.rooms.some(({ hole: { frame: { elements: e } }, room }) => { const dx = x - e[12], dz = z - e[14], u = dx * e[0] + dz * e[2], d = -(dx * e[8] + dz * e[10]); return d > 0.2 && d < depthOf(room, u) + 0.5 && u > room.x0 - 0.5 && u < room.x1 + 0.5; }); }

  /** Call every frame. It looks round the town a little at a time, cuts what is to be cut, and lets the pieces fall. */
  update(camera: THREE.Vector3, dt: number): void {
    this.eye.copy(camera); this.seen = true; this.look(STEPS); this.bits.step(dt, this.under); this.dust.step(dt, this.light); this.foam?.step(dt, this.light);
    for (const w of this.wounds) if (w.shell) w.shell.visible = w.at.distanceTo(camera) < (w.within ? NEAR : SIGHT);
    const began = performance.now(); while (this.jobs.length && performance.now() - began < BUDGET) if (this.work()) break;
    if (this.jobs.length || !this.wounds.length) return;
    // Streets that have been away come back whole, so they are broken once more: one hole looked after for each picture.
    if (this.turn % 32 === 0) for (const mesh of this.remade.keys()) if (!mesh.parent || !this.ofTown(mesh)) { this.remade.get(mesh)!.now.dispose(); this.remade.delete(mesh); }
    const w = this.wounds[this.turn++ % this.wounds.length]; if (w.at.distanceTo(camera) > SIGHT) return;
    const again = this.near(w.at, w.r + 4).filter((m) => { const k = this.remade.get(m); return k && k.now === m.geometry ? k.by.get(w) !== w.turn && this.missed.get(m.geometry)?.get(w) !== w.turn : this.missed.get(m.geometry)?.get(w) !== w.turn; });
    if (again.length) this.jobs.push(this.cutting(w, again));
  }
  /** The shapes a mesh has just now: the whole one, too, if it has been cut. Whoever moves corners in them moves the same in each, and counts up `needsUpdate`; the first corners of both are the same ones. */
  shapes(mesh: THREE.Mesh): readonly THREE.BufferGeometry[] { const k = this.remade.get(mesh); return k && k.now === mesh.geometry ? [k.was, k.now] : [mesh.geometry]; }
  /** Does all that is still to be done, now. */
  settle(): void { while (this.jobs.length) this.work(); }
  private work(): boolean { const { done, value } = this.jobs[0].next(); if (done) this.jobs.shift(); return !!value; }

  private ofTown(o: THREE.Object3D): boolean { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (this.town.includes(p)) return true; return false; }
  /** Goes on looking for what can be cut: whole meshes, but neither copies of one thing nor grass and shade. */
  private look(steps: number): void {
    if (!this.left.length) this.left = [...this.town];
    let ready = steps === Infinity ? 0 : READY;
    for (; steps > 0 && this.left.length; steps--) {
      const o = this.left.pop()!, m = o as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean }; if (o.userData.near || o.userData.flesh) continue;
      if (m.isMesh && !m.isInstancedMesh && !m.isSkinnedMesh && m.geometry.attributes.position && !isUnder(m)) {
        const { geometry: g } = m; if (!g.boundingSphere) { g.computeBoundingSphere(); ready -= g.attributes.position.count / 3; }
        m.updateWorldMatrix(true, false); const b = ball.copy(g.boundingSphere!).applyMatrix4(m.matrixWorld); this.found.push({ mesh: m, x: b.center.x, y: b.center.y, z: b.center.z, r: b.radius });
        if (ready > 0 && b.center.distanceTo(this.eye) < b.radius + NEAR) ready -= sorted(g);
        if (ready <= 0 && steps !== Infinity) steps = 1;
      }
      for (const c of o.children) this.left.push(c);
    }
    if (!this.left.length) { this.known = this.found; this.found = []; }
  }
  /** What there is of the town round a place that faces `way`, as triangles, nine numbers each: for what lies on it. */
  facets(at: THREE.Vector3, way: THREE.Vector3, r: number, most: number): Float32Array { return ledges(this.near(at, r), new THREE.Box3().setFromCenterAndSize(at, new THREE.Vector3().setScalar(r * 2)), most, way); }
  private near(at: THREE.Vector3, r: number): THREE.Mesh[] {
    if (!this.known) this.look(Infinity);
    return this.known!.filter((k) => (k.x - at.x) ** 2 + (k.y - at.y) ** 2 + (k.z - at.z) ** 2 < (k.r + r) ** 2 && !!k.mesh.parent && this.ofTown(k.mesh)).map((k) => k.mesh);
  }

  /** The wall gets the hole as it is now, and then what is in it is shown. */
  private grow(w: Wound, make: Wound['make'], meshes: readonly THREE.Mesh[]): void { w.make = make; this.jobs.push(this.cutting(w, meshes)); }
  /** What is seen in a hole is opened, too, where a tram has gone on through it. */
  private *slicing(w: Wound, cut: Hole): Generator<boolean, void> { if (w.shell && this.slice(w.shell, cut)) yield true; }
  private slice(shell: THREE.Mesh, cut: Hole): boolean { const g = pierce(shell.geometry, shell.matrixWorld, cut); if (g) { shell.geometry.dispose(); shell.geometry = g; } return !!g; }
  private *cutting(w: Wound, meshes: readonly THREE.Mesh[]): Generator<boolean, void> {
    const { turn } = w, off = () => w.turn !== turn || !this.wounds.includes(w);
    for (const m of meshes) { if (off()) return; if (m.parent) yield this.cut(w, m); }
    if (off() || (w.shell && w.shell.userData.turn === turn)) return;
    const m = new THREE.Mesh(w.make(), this.material); m.matrixAutoUpdate = false; m.matrix.copy(w.hole.frame); m.receiveShadow = true; m.userData.turn = turn;
    this.scrap(w); this.group.add((w.shell = m)); m.updateMatrixWorld(true); for (const c of w.cuts ?? []) this.slice(m, c); yield true;
  }
  /** The shape without a hole, or nothing if that has no part in it. */
  private through(g: THREE.BufferGeometry, m: THREE.Mesh, w: Wound): THREE.BufferGeometry | undefined {
    let now: THREE.BufferGeometry | undefined; for (const h of [w.hole, ...(w.more ?? [])]) { const next = pierce(now ?? g, m.matrixWorld, h); if (next) { now?.dispose(); now = next; } } return now;
  }
  /** Whether that has changed the mesh. */
  private cut(w: Wound, m: THREE.Mesh): boolean {
    let k = this.remade.get(m);
    if (k && m.geometry !== k.now) { k.now.dispose(); this.remade.delete(m); k = undefined; } // it has been made anew by whoever it belongs to
    if (k?.by.get(w) === w.turn || this.missed.get(m.geometry)?.get(w) === w.turn) return false;
    const g = this.through(m.geometry, m, w);
    if (!g) { let c = this.missed.get(m.geometry); if (!c) this.missed.set(m.geometry, (c = new WeakMap())); c.set(w, w.turn); return false; }
    if (k) { k.now.dispose(); k.now = g; } else this.remade.set(m, (k = { was: m.geometry, now: g, by: new Map() })), k.was.dispose(); // off the graphics card, as it is not drawn
    k.by.set(w, w.turn); m.geometry = g; return true;
  }
  private scrap(w: Wound): void { w.shell?.removeFromParent(); w.shell?.geometry.dispose(); w.shell = undefined; }
  /** One hole takes the place of another. What that opened stays open for as long as the new one is there: a tram may stand in both. */
  private instead(old: Wound, w: Wound): void { this.wounds.splice(this.wounds.indexOf(old), 1); this.scrap(old); (w.over ??= []).push(old, ...(old.over ?? [])); }
  private add(w: Wound): void {
    this.wounds.push(w); const all = this.wounds.filter((o) => !o.big === !w.big); if (all.length <= (w.big ? LANES : MOST)) return;
    const far = (o: Wound): number => o.at.distanceToSquared(w.at), old = w.big ? all.reduce((a, o) => (far(o) > far(a) ? o : a)) : all[0]; // there may be a tram in one near by
    this.wounds.splice(this.wounds.indexOf(old), 1); this.jobs.push(this.mending(old));
  }
  /** The oldest hole goes, with the room behind it: whatever it was in is cut anew from the start, without it, and then there is a wall again to run into. */
  private *mending(old: Wound): Generator<boolean, void> {
    const gone = [old, ...(old.over ?? [])];
    for (const [mesh, k] of [...this.remade]) {
      if (!gone.some((w) => k.by.has(w))) continue; let g = k.was; const by = new Map<Wound, number>(), as = () => (k.was.attributes.position as THREE.BufferAttribute).version; let then = as();
      for (let i = 0, all = [...k.by.keys()]; i < all.length; i++) {
        if (as() !== then) { then = as(); if (g !== k.was) g.dispose(); g = k.was; by.clear(); i = 0; } const w = all[i]; // somebody has moved its corners meanwhile
        if (!this.wounds.includes(w)) continue; const next = this.through(g, mesh, w); if (next) { if (g !== k.was) g.dispose(); g = next; by.set(w, w.turn); } if (i < all.length - 1) yield false; }
      if (this.remade.get(mesh) !== k) { if (g !== k.was) g.dispose(); continue; }
      if (mesh.geometry === k.now) mesh.geometry = g; k.now.dispose(); k.now = g; k.by = by; if (g === k.was) this.remade.delete(mesh); yield true;
    }
    for (const w of gone) { this.scrap(w); w.shut?.(); }
  }
}

/** Houses and the rooms in them give way. Bridges, tunnels, cuttings and the ways down to the metro hold: their walls are nobody's shape. */
/** Faces of a room that look the other way are not drawn: it is only there for whoever looks into it. */
function inwards(m: THREE.MeshStandardMaterial): void {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aInner; varying float vInner;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvInner = aInner;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vInner;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vInner > .5 && !gl_FrontFacing) discard;');
  };
  m.customProgramCacheKey = () => 'broken';
}
const gives = (owner: unknown): boolean => owner === ROOM || owner instanceof THREE.Mesh;
const BODY: Hole['ring'] = [[-1.3, -1.6], [1.3, -1.6], [1.3, 1.6], [-1.3, 1.6]]; // as much of a wall as a tram meets
/** Nothing to be seen, but with a list of corners, as whoever cuts or shoots at it asks for that. */
const EMPTY = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
const ball = new THREE.Sphere(), LIME = new THREE.Color('#b0a798'), IRON = new THREE.Color('#5c6266');
/** How large a hole is, in square metres. */
const areaOf = (rays: readonly number[], seed: number): number => { const ring = outline(rays, seed); return ring.reduce((s, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + (x * v - y * u) / 2; }, 0); };
/** The colour of a mesh at one of its corners. */
export function tintOf(o: { geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[] }, corner: number): THREE.Color {
  const m = (Array.isArray(o.material) ? o.material[0] : o.material) as THREE.MeshStandardMaterial, c = new THREE.Color().copy(m.color ?? LIME), a = o.geometry.attributes.color as THREE.BufferAttribute | undefined;
  if (m.vertexColors && a) c.multiply(new THREE.Color(a.getX(corner), a.getY(corner), a.getZ(corner))); else if (m.map) c.multiply(LIME);
  return c;
}
/** A place on a wall that faces `out`, or on a roof. */
function facing(at: THREE.Vector3, out: THREE.Vector3): THREE.Matrix4 { const side = new THREE.Vector3(0, 1, 0).cross(out); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize(); return new THREE.Matrix4().makeBasis(side, new THREE.Vector3().crossVectors(out, side), out).setPosition(at); }
