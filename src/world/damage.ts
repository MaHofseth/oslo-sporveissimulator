/**
 * What shots and trams do to houses, as in an arcade game: a few shots make a crater, some more a hole into a dark room, and a tram off its rails goes
 * right in. The walls are really cut open (damage/cut.ts), so whatever looks at the triangles sees the hole, too, and what has left them lies below (damage/bits.ts).
 * What a hit does is settled at once, but the cutting is spread over some pictures. It is all whole again with the next drive.
 */
import * as THREE from 'three';
import type { Walls } from '../car/walls';
import { ROOM } from '../car/walls';
import { isUnder } from '../shade/under';
import { Bits, type Burst, type Under } from './damage/bits';
import { Dust } from './damage/dust';
import { ledges, measure, pierce, skin, sorted, span, type Hole, type Span } from './damage/cut';
import { breach, crater, gate, grown, outline, type Room, type Skin } from './damage/shell';
import type { Struck } from './struck';

/** So many holes there are at once, each of them one draw call when it is seen. Then the oldest is mended. */
export const MOST = 32;
export const HURT = {
  /** Shots until a wall is through, and how wide the first one, each one more and the most of them make it, in metres. */
  through: 4, first: 0.2, more: 0.13, widest: 1.7,
  /** How fast a tram must go into a wall to break it, in m/s, and how much of its speed that leaves it. */
  smash: 5, keeps: 0.68,
  /** How deep it gets in at the most, metres, and how fast the rubble brakes it, per second. */
  deepest: 13, drag: 1.5,
} as const;
const SIGHT = 420, NEAR = 160; // metres: how far off holes are drawn, and how near a mesh is made ready for them
const HALF = 1.33, HIGH = 4; // of a tram, with some air
const BUDGET = 2.5, READY = 25_000, STEPS = 350; // milliseconds of cutting for each picture, and triangles made ready and things looked at for each

interface Wound {
  at: THREE.Vector3; out: THREE.Vector3; seed: number; points: number; /** Half as wide as it is. */ r: number;
  /** How far it goes to each of its corners, and how far the wall goes on round it, for a hole that shots have made. */ rays: number[]; free?: Span;
  hole: Hole; /** What stands a little in front of the wall, as a hedge, goes down to the street. */ foot?: Hole; /** Counts how often it has grown. */ turn: number; shell?: THREE.Mesh; /** Makes what is seen in it. */ make: () => THREE.BufferGeometry; /** A tram did it. */ big?: boolean;
}
interface Remade { was: THREE.BufferGeometry; now: THREE.BufferGeometry; by: Map<Wound, number> }
interface Known { mesh: THREE.Mesh; x: number; y: number; z: number; r: number }
/** Where a tram meets a wall, which way that faces, and how fast it goes into it. */
export interface Ram { x: number; y: number; z: number; nx: number; nz: number }

export class Damage {
  readonly group = new THREE.Group();
  readonly bits = new Bits(); readonly dust = new Dust();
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

  /** `town` is what can be broken, and `ground` the height of the street. */
  constructor(private readonly town: readonly THREE.Object3D[], private readonly ground: (x: number, z: number) => number | undefined = () => undefined) { this.group.name = 'damage'; this.group.add(this.bits.mesh, this.dust.points); this.under = { ground }; }
  get count(): number { return this.wounds.length; }
  /** Half as wide as the widest hole. */
  get widest(): number { return Math.max(0, ...this.wounds.map((w) => w.r)); }

  /** All whole again. */
  clear(): void {
    this.jobs.length = 0; this.bits.clear(); this.dust.clear();
    for (const [mesh, { was, now }] of this.remade) { if (mesh.geometry === now) mesh.geometry = was; now.dispose(); }
    this.remade.clear(); this.rooms.length = 0; this.walls?.mend(); this.held.until = 0;
    for (const w of this.wounds.splice(0)) this.scrap(w);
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
    this.grow(w, () => (through ? breach(ring, 0.3, { x0: -Math.min(free.left, wide + 0.9), x1: Math.min(free.right, wide + 0.9), floor: -wide - 0.7, roof: Math.min(free.up, wide + 0.9), deep: 2.4 }, seed, 0) : crater(ring, 0.1 + wide * 0.35, seed)), meshes);
    // As much falls down as has gone from the wall, and there is always some of it.
    const more = Math.max(0, areaOf(rays, seed) - (old?.area ?? 0)), k = Math.min(1, more / 1.2), pane = glass || by?.stuff === 'glass';
    this.fall({ at: place, out, many: 12 + Math.round(75 * k) + (through && old!.points < HURT.through ? 18 : 0), big: 0.05 + 0.2 * Math.sqrt(more), go: 2.6 + 2.2 * Math.min(1, much / 3), wide: 0.05 + r * 0.6, high: 0.05 + r * 0.6, tint: by ? tintOf(by.on, by.corners[0]) : LIME, glass: pane ? 0.6 : 0, wood: by?.stuff === 'plain' ? 0.4 : 0 }, meshes);
    this.broke(at, out, through ? 0.3 : 0.1 + 0.15 * k, pane);
  }
  private broke(at: THREE.Vector3, out: THREE.Vector3, hard: number, glass: boolean): void { this.dust.puff(at, out, hard < 0.4 ? hard * 0.6 : hard); this.onBreak(at, out, hard, glass); }
  private fall(b: Burst, meshes: readonly THREE.Mesh[]): void {
    const { at, out } = b, floor = (this.ground(at.x, at.z) ?? at.y - 6) - 0.5, far = 3, mid = { x: at.x + out.x * far * 0.8, z: at.z + out.z * far * 0.8 };
    // What they fall on is there before they are down.
    this.jobs.unshift((function* (this: Damage) { this.bits.burst(b, this.seen ? this.eye : undefined); yield b.many > 60; b.ledges = ledges(meshes, new THREE.Box3(new THREE.Vector3(mid.x - far, floor, mid.z - far), new THREE.Vector3(mid.x + far, at.y + 0.5, mid.z + far)), 90); }).call(this));
  }

  /** A tram goes into a wall at `v` m/s, on its way along (dx, dz). Does the wall give way? */
  ram(at: Ram, v: number, dx: number, dz: number, walls: Walls): boolean {
    const now = performance.now();
    if (v < HURT.smash || this.inside(at.x - at.nx, at.z - at.nz) || (now < this.held.until && Math.hypot(at.x - this.held.x, at.z - this.held.z) < 2)) return false;
    // What it meets first may be a step or a post before the house, so the walls just behind are tried, too.
    const from = { x: at.x + at.nx, z: at.z + at.nz }, REACH = 3.5, seen = [at, ...walls.meet(from.x, from.z, from.x - at.nx * REACH, from.z - at.nz * REACH, at.y + 2).filter((w) => w.nx * at.nx + w.nz * at.nz > 0.6).map(({ t, nx, nz }): Ram => ({ x: from.x - at.nx * REACH * t, y: at.y, z: from.z - at.nz * REACH * t, nx, nz }))].filter((w, i, all) => all.findIndex((o) => Math.hypot(o.x - w.x, o.z - w.z) < 0.25 && o.nx * w.nx + o.nz * w.nz > 0.99) === i);
    const made = seen.some((w) => this.open(w, v, dx, dz, walls)); if (!made) this.held = { x: at.x, z: at.z, until: now + 300 };
    return made;
  }
  /** Breaks a gap for a tram into a house, with a room behind it. False if that is no house, or there is nowhere to go behind the wall. */
  open(at: Ram, v: number, dx: number, dz: number, walls: Walls, seed = Math.random(), size?: { half: number; high: number; deep: number }): boolean {
    this.walls = walls; const { ground: height } = this, { nx, nz } = at, ux = nz, uz = -nx, into = Math.max(0.3, -(dx * nx + dz * nz)), y0 = height(at.x + nx * 0.6, at.z + nz * 0.6); if (y0 === undefined) return false;
    // Room to the sides, straight in, and over it.
    const from = (s: number, d: number) => [at.x + ux * s - nx * d, at.z + uz * s - nz * d] as const, reach = (s: number, d: number, sx: number, sz: number, most: number): number => { const [x, z] = from(s, d); return walls.clear(x, z, x + sx * most, z + sz * most, y0 + 2.2) * most; };
    const behind = 1.4 + reach(0, 1.4, -nx, -nz, HURT.deepest), solid = behind > 3; // else a shed, or a wall between two yards
    const deep = solid ? Math.min(behind - 0.35, size?.deep ?? 5 + v * 0.45) : 1.2, sides = [1, -1].map((k) => (solid ? Math.min(...[1.4, deep / 2, deep - 0.3].map((d) => reach(0, d, ux * k, uz * k, 9))) - 0.3 : 9)), [right, left] = sides;
    if (right + left < HALF * 2 + 0.6) return false;
    let half = Math.min((right + left) / 2, size?.half ?? Math.min(5, HALF / into + 0.5 + v * 0.03)), high = size?.high ?? HIGH + 0.2 + Math.min(1.9, Math.max(0, v - 6) * 0.13) * into; // at an angle it is wider, and lower
    const shift = Math.max(-left + half, Math.min(right - half, 0)), [mx, mz] = from(shift, 0), base = Math.max(y0, ...(solid ? [[0, 1.5], [0, deep / 2], [0, deep]].map(([s, d]) => height(...from(s, d)) ?? y0) : []));
    if (base - y0 > 1) return false; // that is a hillside
    const mid = y0 + 1.9, out = new THREE.Vector3(nx, 0, nz), frame = facing(new THREE.Vector3(mx, mid, mz), out), core = Math.min(half - 0.1, HALF / into + 0.12), hole: Hole = { frame, ring: gate(half, -1.9 + 0.05, high - 1.9, seed, core), out: 0.9, inn: solid ? 1.3 : 0.9 }, center = new THREE.Vector3(mx, mid, mz), meshes = this.near(center, half + high);
    const m = measure(meshes, hole); if (m.front < 0.45) return false;
    if (m.top < high - 1.9 + 0.3) { high = m.top + 1.9 - 0.3; if (high < 2.6) return false; hole.ring = gate(half, -1.9 + 0.05, high - 1.9, seed, core); }
    const room: Room | undefined = solid ? { x0: Math.max(-left - shift, -half - 2.2), x1: Math.min(right - shift, half + 2.2), floor: base + 0.04 - mid, roof: Math.min(high - 1.9 + 1.2, Math.max(high - 1.9 + 0.1, m.top - 0.2)), deep } : undefined;
    for (const w of this.wounds.filter((w) => w.at.distanceTo(center) < half && w.out.dot(out) > 0.8)) { this.wounds.splice(this.wounds.indexOf(w), 1); this.scrap(w); }
    const w: Wound = { at: center, out, seed, points: 99, r: half, rays: [], hole, foot: { frame, ring: [[-half * 0.97, -2.15], [half * 0.97, -2.15], [half * 0.97, 0.05], [-half * 0.97, 0.05]], out: 1.7, inn: -0.3, street: -1.65 }, turn: 1, big: true, make: () => EMPTY };
    let face: Skin | undefined; this.add(w); this.jobs.push((function* () { face = skin(meshes, hole, 2.5); yield true; })());
    this.grow(w, () => breach(hole.ring, 0.35, room, seed, 1, face), meshes);
    walls.open({ x: mx, z: mz, ux, uz, half, out: 2.6, inn: solid ? 1.3 : behind + 0.3, low: y0 - 1, high: y0 + high });
    if (room) {
      const c = (x: number, d: number) => [mx + ux * x - nx * d, mz + uz * x - nz * d] as const, low = y0 - 1, top = y0 + 6;
      for (const [a, b] of [[c(room.x0, 0.6), c(room.x0, deep)], [c(room.x0, deep), c(room.x1, deep)], [c(room.x1, deep), c(room.x1, 0.6)]]) walls.add(ROOM, a[0], a[1], b[0], b[1], low, top);
      this.rooms.push({ hole, room });
    }
    const k = Math.min(1, 0.45 + v / 30), along = new THREE.Vector3(dx, 0, dz).normalize(), shop = { at: center, out, wide: half * 0.95, high: high * 0.42, tint: m.tint, along, room: room && { half, deep, floor: base + 0.04 } };
    this.fall({ ...shop, many: 90 + 70 * k, big: 0.16, go: 3 + v * 0.35, glass: 0.18, wood: 0.12 }, meshes);
    this.fall({ ...shop, many: 14 + 10 * k, big: 0.55, go: 2 + v * 0.2 }, meshes); // and some whole lumps of wall
    this.broke(center, out, k, true);
    return true;
  }
  /** Whether a place is in one of the rooms trams have broken into. */
  inside(x: number, z: number): boolean { return this.rooms.some(({ hole: { frame: { elements: e } }, room }) => { const dx = x - e[12], dz = z - e[14], u = dx * e[0] + dz * e[2], d = -(dx * e[8] + dz * e[10]); return d > 0.2 && d < room.deep + 0.5 && u > room.x0 - 0.5 && u < room.x1 + 0.5; }); }

  /** Call every frame. It looks round the town a little at a time, cuts what is to be cut, and lets the pieces fall. */
  update(camera: THREE.Vector3, dt: number): void {
    this.eye.copy(camera); this.seen = true; this.look(STEPS); this.bits.step(dt, this.under); this.dust.step(dt, this.light);
    for (const w of this.wounds) if (w.shell) w.shell.visible = w.at.distanceTo(camera) < SIGHT;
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
  private near(at: THREE.Vector3, r: number): THREE.Mesh[] {
    if (!this.known) this.look(Infinity);
    return this.known!.filter((k) => (k.x - at.x) ** 2 + (k.y - at.y) ** 2 + (k.z - at.z) ** 2 < (k.r + r) ** 2 && !!k.mesh.parent && this.ofTown(k.mesh)).map((k) => k.mesh);
  }

  /** The wall gets the hole as it is now, and then what is in it is shown. */
  private grow(w: Wound, make: Wound['make'], meshes: readonly THREE.Mesh[]): void { w.make = make; this.jobs.push(this.cutting(w, meshes)); }
  private *cutting(w: Wound, meshes: readonly THREE.Mesh[]): Generator<boolean, void> {
    const { turn } = w, off = () => w.turn !== turn || !this.wounds.includes(w);
    for (const m of meshes) { if (off()) return; if (m.parent) yield this.cut(w, m); }
    if (off() || (w.shell && w.shell.userData.turn === turn)) return;
    const m = new THREE.Mesh(w.make(), this.material); m.matrixAutoUpdate = false; m.matrix.copy(w.hole.frame); m.receiveShadow = true; m.userData.turn = turn;
    this.scrap(w); this.group.add((w.shell = m)); m.updateMatrixWorld(true); yield true;
  }
  /** The shape without a hole, or nothing if that has no part in it. */
  private through(g: THREE.BufferGeometry, m: THREE.Mesh, w: Wound): THREE.BufferGeometry | undefined {
    const a = pierce(g, m.matrixWorld, w.hole), b = w.foot && pierce(a ?? g, m.matrixWorld, w.foot); if (a && b) a.dispose(); return b ?? a;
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
  private add(w: Wound): void {
    this.wounds.push(w); if (this.wounds.length <= MOST) return;
    const old = this.wounds.find((o) => !o.big) ?? this.wounds[0]; // what trams have opened stays the longest: there may be one in it
    this.wounds.splice(this.wounds.indexOf(old), 1); this.jobs.push(this.mending(old));
  }
  /** The oldest hole goes: whatever it was in is cut anew from the start, without it. */
  private *mending(old: Wound): Generator<boolean, void> {
    for (const [mesh, k] of [...this.remade]) {
      if (!k.by.has(old)) continue; let g = k.was; const by = new Map<Wound, number>(), as = () => (k.was.attributes.position as THREE.BufferAttribute).version; let then = as();
      for (let i = 0, all = [...k.by.keys()]; i < all.length; i++) {
        if (as() !== then) { then = as(); if (g !== k.was) g.dispose(); g = k.was; by.clear(); i = 0; } const w = all[i]; // somebody has moved its corners meanwhile
        if (!this.wounds.includes(w)) continue; const next = this.through(g, mesh, w); if (next) { if (g !== k.was) g.dispose(); g = next; by.set(w, w.turn); } if (i < all.length - 1) yield false; }
      if (this.remade.get(mesh) !== k) { if (g !== k.was) g.dispose(); continue; }
      if (mesh.geometry === k.now) mesh.geometry = g; k.now.dispose(); k.now = g; k.by = by; if (g === k.was) this.remade.delete(mesh); yield true;
    }
    this.scrap(old);
  }
}

const EMPTY = new THREE.BufferGeometry(), ball = new THREE.Sphere(), LIME = new THREE.Color('#b0a798');
/** How large a hole is, in square metres. */
const areaOf = (rays: readonly number[], seed: number): number => { const ring = outline(rays, seed); return ring.reduce((s, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + (x * v - y * u) / 2; }, 0); };
/** The colour of a mesh at one of its corners. */
export function tintOf(o: { geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[] }, corner: number): THREE.Color {
  const m = (Array.isArray(o.material) ? o.material[0] : o.material) as THREE.MeshStandardMaterial, c = new THREE.Color().copy(m.color ?? LIME), a = o.geometry.attributes.color as THREE.BufferAttribute | undefined;
  if (m.vertexColors && a) c.multiply(new THREE.Color(a.getX(corner), a.getY(corner), a.getZ(corner))); else if (m.map) c.multiply(LIME);
  return c;
}
/** A place on a wall that faces `out`, which lies level. */
function facing(at: THREE.Vector3, out: THREE.Vector3): THREE.Matrix4 { const up = new THREE.Vector3(0, 1, 0); return new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, out).normalize(), up, out).setPosition(at); }
