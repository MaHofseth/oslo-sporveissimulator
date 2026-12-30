/**
 * What shots and trams do to houses, as in an arcade game: a few shots make a crater, some more a hole into a dark room, and a tram off its rails goes
 * right in. The walls are really cut open (damage/cut.ts), so whatever looks at the triangles sees the hole, too. It is all whole again with the next drive.
 */
import * as THREE from 'three';
import type { Walls } from '../car/walls';
import { ROOM } from '../car/walls';
import { isUnder } from '../shade/under';
import { measure, pierce, span, type Hole, type Span } from './damage/cut';
import { breach, crater, gate, round, type Room } from './damage/shell';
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
const SIGHT = 420, LOOK = 0.4; // metres, and seconds between looks for walls that have come back
const HALF = 1.33, HIGH = 4; // of a tram, with some air

interface Wound { at: THREE.Vector3; out: THREE.Vector3; seed: number; points: number; r: number; /** The wall round it, for a hole shots have made. */ free?: Span; hole: Hole; shell: THREE.Mesh; /** A tram did it. */ big?: boolean }
interface Remade { was: THREE.BufferGeometry; now: THREE.BufferGeometry; by: Set<Wound> }
/** Where a tram meets a wall, which way that faces, and how fast it goes into it. */
export interface Ram { x: number; y: number; z: number; nx: number; nz: number }

export class Damage {
  readonly group = new THREE.Group();
  /** Something breaks: where, which way out of the wall, and how much of it, 0 to 1. */
  onBreak: (at: THREE.Vector3, out: THREE.Vector3, hard: number) => void = () => {};
  private readonly wounds: Wound[] = [];
  private readonly remade = new Map<THREE.Mesh, Remade>();
  private readonly rooms: { hole: Hole; room: Room }[] = [];
  private readonly material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
  private walls?: Walls;
  private wait = 0;
  /** Which holes a mesh was found to have no part in. */
  private readonly missed = new WeakMap<THREE.BufferGeometry, WeakSet<Wound>>();
  /** Where nothing gave way a moment ago, so that a tram along a wall does not ask in every step. */
  private held = { x: Infinity, z: 0, until: 0 };

  /** `town` is what can be broken, and `ground` the height of the street. */
  constructor(private readonly town: readonly THREE.Object3D[], private readonly ground: (x: number, z: number) => number | undefined = () => undefined) { this.group.name = 'damage'; }
  get count(): number { return this.wounds.length; }
  /** Half as wide as the widest hole. */
  get widest(): number { return Math.max(0, ...this.wounds.map((w) => w.r)); }

  /** All whole again. */
  clear(): void {
    for (const [mesh, { was, now }] of this.remade) { if (mesh.geometry === now) mesh.geometry = was; now.dispose(); }
    this.remade.clear(); this.rooms.length = 0; this.walls?.mend(); this.held.until = 0;
    for (const w of this.wounds.splice(0)) this.scrap(w);
  }

  /** A shot has met these, nearest first. */
  shot(met: readonly Struck[]): void {
    const s = met.at(-1), into = s && this.wounds.find((w) => w.shell === s.on);
    if (into) { if (!into.big && into.points < HURT.through) this.hurt(into.at, into.out, 1); return; } // deeper into the same crater
    if (s?.last && Math.abs(s.out.y) < 0.5 && this.ofTown(s.on)) this.hurt(s.at, s.out, 1);
  }
  /** A van runs into a wall, or a tram that is too slow to break it. */
  knock(at: Ram, hard: number): void { this.hurt(new THREE.Vector3(at.x, at.y, at.z), new THREE.Vector3(at.nx, 0, at.nz), 1 + Math.floor(hard / 4)); }
  /** As much as so many shots. */
  private hurt(place: THREE.Vector3, way: THREE.Vector3, much: number): void {
    const old = this.wounds.find((w) => !w.big && w.out.dot(way) > 0.8 && w.at.distanceTo(place) < w.r + 0.35), points = (old?.points ?? 0) + much;
    if (!old && this.wounds.some((w) => w.big && w.at.distanceTo(place) < w.r * 0.8)) return; // at the edge of a gap a tram has made
    if (old && old.r >= HURT.widest) return;
    const seed = old?.seed ?? Math.random(), at = old?.at ?? place.clone(), out = old?.out ?? way.clone().setY(0).normalize(), frame = old?.hole.frame ?? facing(at, out), floor = this.ground(at.x, at.z);
    const meshes = this.near(at, HURT.widest + 1.5), free = old?.free ?? span(meshes, frame, 0.35, 1.1, HURT.widest + 1), room = Math.min(free.left, free.right, free.up); if (room < 0.25) return; // a post, or the narrow side of something
    const r = Math.max(old?.r ?? 0, Math.min(HURT.widest, room, HURT.first + HURT.more * (points - 1), floor === undefined ? Infinity : Math.max(0.15, at.y - floor - 0.05)));
    let through = points >= HURT.through && room > 0.45; const was = !!old && old.points >= HURT.through, ring = round(r, seed);
    if (!old || (through && !was)) { const m = measure(meshes, { frame, ring, out: 0.35, inn: 1.1 }); if (m.front < 0.75 && !old) return; if (m.back > 0.5) through = false; } // too narrow for a hole; or thin as a fence, which only gets a dent
    const hole: Hole = { frame, ring, out: 0.35, inn: through ? 1.1 : 0.42 };
    if (old) this.scrap(old);
    const w: Wound = { at, out, seed, points: through ? points : Math.min(points, HURT.through - 1), r, free, hole, shell: this.show(frame, through ? breach(ring, 0.3, { x0: -Math.min(free.left, r + 0.9), x1: Math.min(free.right, r + 0.9), floor: -r - 0.7, roof: Math.min(free.up, r + 0.9), deep: 2.4 }, seed, 0) : crater(ring, 0.1 + r * 0.35, seed)) };
    if (old) this.wounds[this.wounds.indexOf(old)] = w; else this.add(w);
    this.cut(w, meshes, old); this.onBreak(at, out, through ? 0.3 : 0.12);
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
    let half = Math.min((right + left) / 2, size?.half ?? Math.min(5, HALF / into + 0.5 + v * 0.03)), high = size?.high ?? HIGH + Math.min(3.5, Math.max(0, v - 8) * 0.18);
    const shift = Math.max(-left + half, Math.min(right - half, 0)), [mx, mz] = from(shift, 0), base = Math.max(y0, ...(solid ? [[0, 1.5], [0, deep / 2], [0, deep]].map(([s, d]) => height(...from(s, d)) ?? y0) : []));
    if (base - y0 > 1) return false; // that is a hillside
    const mid = y0 + 1.9, frame = facing(new THREE.Vector3(mx, mid, mz), new THREE.Vector3(nx, 0, nz)), hole: Hole = { frame, ring: gate(half, -1.9 + 0.05, high - 1.9, seed), out: 0.9, inn: solid ? 1.3 : 0.9 }, center = new THREE.Vector3(mx, mid, mz), meshes = this.near(center, half + high);
    const m = measure(meshes, hole); if (m.front < 0.45) return false;
    if (m.top < high - 1.9 + 0.3) { high = m.top + 1.9 - 0.3; if (high < 2.6) return false; (hole as { ring: Hole['ring'] }).ring = gate(half, -1.9 + 0.05, high - 1.9, seed); }
    const room: Room | undefined = solid ? { x0: Math.max(-left - shift, -half - 2.2), x1: Math.min(right - shift, half + 2.2), floor: base + 0.04 - mid, roof: Math.min(high - 1.9 + 0.5, Math.max(high - 1.9 + 0.1, m.top - 0.2)), deep } : undefined;
    for (const w of this.wounds.filter((w) => w.at.distanceTo(center) < half && w.out.dot(center.clone().set(nx, 0, nz)) > 0.8)) { this.wounds.splice(this.wounds.indexOf(w), 1); this.scrap(w); }
    const w: Wound = { at: center, out: new THREE.Vector3(nx, 0, nz), seed, points: 99, r: half, hole, big: true, shell: this.show(frame, breach(hole.ring, 0.35, room, seed)) };
    this.add(w); this.cut(w, meshes);
    walls.open({ x: mx, z: mz, ux, uz, half, out: 2.6, inn: solid ? 1.3 : behind + 0.3, low: y0 - 1, high: y0 + high });
    if (room) {
      const c = (x: number, d: number) => [mx + ux * x - nx * d, mz + uz * x - nz * d] as const, low = y0 - 1, top = y0 + 6;
      for (const [a, b] of [[c(room.x0, 0.6), c(room.x0, deep)], [c(room.x0, deep), c(room.x1, deep)], [c(room.x1, deep), c(room.x1, 0.6)]]) walls.add(ROOM, a[0], a[1], b[0], b[1], low, top);
      this.rooms.push({ hole, room });
    }
    this.onBreak(center, w.out, Math.min(1, 0.45 + v / 30));
    return true;
  }
  /** Whether a place is in one of the rooms trams have broken into. */
  inside(x: number, z: number): boolean { return this.rooms.some(({ hole: { frame: { elements: e } }, room }) => { const dx = x - e[12], dz = z - e[14], u = dx * e[0] + dz * e[2], d = -(dx * e[8] + dz * e[10]); return d > 0.2 && d < room.deep + 0.5 && u > room.x0 - 0.5 && u < room.x1 + 0.5; }); }

  /** Call every frame. Streets that have been away come back whole, so they are broken once more. */
  update(camera: THREE.Vector3, dt: number): void {
    if (!this.wounds.length) return;
    for (const w of this.wounds) w.shell.visible = w.at.distanceTo(camera) < SIGHT;
    if ((this.wait -= dt) > 0) return;
    this.wait = LOOK;
    for (const mesh of this.remade.keys()) if (!mesh.parent || !this.ofTown(mesh)) { this.remade.get(mesh)!.now.dispose(); this.remade.delete(mesh); }
    const seen = this.wounds.filter((w) => w.shell.visible); if (!seen.length) return;
    const all = this.meshes(); for (const w of seen) this.cut(w, all.filter((m) => close(m, w.at, w.r + 4)));
  }

  private ofTown(o: THREE.Object3D): boolean { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (this.town.includes(p)) return true; return false; }
  /** What can be cut: whole meshes, but neither copies of one thing nor grass and shade. */
  private meshes(): THREE.Mesh[] {
    const out: THREE.Mesh[] = [], look = (o: THREE.Object3D): void => {
      const m = o as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean };
      if (o.userData.near || o.userData.flesh) return;
      if (m.isMesh && !m.isInstancedMesh && !m.isSkinnedMesh && m.geometry.attributes.position && !isUnder(m)) out.push(m);
      for (const c of o.children) look(c);
    };
    for (const t of this.town) look(t);
    return out;
  }
  private near(at: THREE.Vector3, r: number): THREE.Mesh[] { return this.meshes().filter((m) => close(m, at, r)); }

  private cut(w: Wound, meshes: readonly THREE.Mesh[], old?: Wound): void {
    for (const m of meshes) {
      let k = this.remade.get(m);
      if (k && m.geometry !== k.now) { k.now.dispose(); this.remade.delete(m); k = undefined; } // it has been made anew by whoever it belongs to
      if (k?.by.has(w) || this.missed.get(m.geometry)?.has(w)) continue;
      const g = pierce(m.geometry, m.matrixWorld, w.hole);
      if (!g) { let c = this.missed.get(m.geometry); if (!c) this.missed.set(m.geometry, c = new WeakSet()); c.add(w); if (old) k?.by.delete(old); continue; }
      if (k) { k.now.dispose(); k.now = g; } else this.remade.set(m, k = { was: m.geometry, now: g, by: new Set() }), k.was.dispose(); // off the graphics card, as it is not drawn
      if (old) k.by.delete(old);
      k.by.add(w); m.geometry = g;
    }
  }
  private show(frame: THREE.Matrix4, g: THREE.BufferGeometry): THREE.Mesh { const m = new THREE.Mesh(g, this.material); m.matrixAutoUpdate = false; m.matrix.copy(frame); m.receiveShadow = true; m.updateMatrixWorld(true); this.group.add(m); return m; }
  private scrap(w: Wound): void { w.shell.removeFromParent(); w.shell.geometry.dispose(); }
  private add(w: Wound): void {
    this.wounds.push(w); if (this.wounds.length <= MOST) return;
    const old = this.wounds.find((o) => !o.big) ?? this.wounds[0]; // what trams have opened stays the longest: there may be one in it
    this.wounds.splice(this.wounds.indexOf(old), 1); this.scrap(old);
    for (const [mesh, k] of this.remade) if (k.by.has(old)) {
      const rest = [...k.by].filter((o) => o !== old && this.wounds.includes(o)); if (mesh.geometry === k.now) mesh.geometry = k.was;
      k.now.dispose(); this.remade.delete(mesh); for (const o of rest) this.cut(o, [mesh]);
    }
  }
}

const ball = new THREE.Sphere();
function close(m: THREE.Mesh, at: THREE.Vector3, r: number): boolean {
  if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
  m.updateWorldMatrix(true, false); ball.copy(m.geometry.boundingSphere!).applyMatrix4(m.matrixWorld);
  return ball.center.distanceTo(at) < ball.radius + r;
}
/** A place on a wall that faces `out`, which lies level. */
function facing(at: THREE.Vector3, out: THREE.Vector3): THREE.Matrix4 { const up = new THREE.Vector3(0, 1, 0); return new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, out).normalize(), up, out).setPosition(at); }
