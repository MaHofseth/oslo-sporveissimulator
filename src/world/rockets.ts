/**
 * The bazooka's rockets, from the tube to what they do: they fly (rockets/flight.ts), leave smoke behind them (rockets/smoke.ts), and where one goes off a house gets a hole
 * (Damage.blast), cars are thrown aside, trams lose their windows and are blackened, and what must stand, such as streets, bridges and tunnels, gets a black place (rockets/scorch.ts).
 * Nobody is hurt: people duck and run. The work is spread over the pictures after the bang, a step for each.
 */
import * as THREE from 'three';
import type { Damage } from './damage';
import { on, type Marks } from './marks';
import { Flight, type Hit, type Sky } from './rockets/flight';
import { rocket } from './rockets/model';
import { Scorch } from './rockets/scorch';
import { Smoke } from './rockets/smoke';
import { spared, type Lay } from './rockets/spared';
import { isWater, strike, type Crown, type Struck } from './struck';
import { regrow, tear } from './torn';
import type { Traffic } from './traffic';

/** So many fly at once. */
export const MOST = 4;
export const BANG = {
  /** Metres: half as wide as the hole, how far cars are thrown and trams lose their windows, how near is right in front of one's own eyes, how far off people run, and within how many metres they are thrown. Then how wide the hole is that it leaves in the leaves of a tree, and how far round the trunk it blows them away. */
  hole: 2.1, cars: 5.5, panes: 3.2, face: 2.4, fright: 40, throws: 7, leaves: 0.6, crown: 2,
} as const;
/** A tram or a train near by, or the player's van. */
export interface Hull { group: THREE.Object3D; /** Points along the middle of it. */ body: readonly { x: number; y: number; z: number }[] }
export interface Host extends Lay {
  scene: THREE.Object3D;
  /** What stands still in a direction: the town, without anything that drives or walks. `leaves` hears of the trees it goes through. */
  look(from: THREE.Vector3, dir: THREE.Vector3, far: number, leaves: (crown: Crown) => void): Struck[];
  /** Trams, trains and the player's van within so many metres. */
  hulls(at: THREE.Vector3, far: number): readonly Hull[];
  ground(x: number, y: number, z: number): number | undefined;
  /** The windows of a hull within `r` metres break, all or so many at a time. Says how many. */
  shatter(hull: THREE.Object3D, at: THREE.Vector3, r: number, most?: number): number;
  /** A hull is hit itself, and pressed in along `way`. True if that was too much for it, and it has blown up. */
  strike(hull: THREE.Object3D, at: THREE.Vector3, way: THREE.Vector3): boolean;
  /** It is heard and felt, and people run. `hard` from 0 to 1: less for one that goes off right in front of one's face, or in the air. */
  bang(at: THREE.Vector3, hard: number): void;
  /** Trees, poles and the like within `r` metres are knocked over. */
  fell?(at: THREE.Vector3, r: number): void;
}
const TINT = { trail: new THREE.Color('#c9c5bd'), back: new THREE.Color('#d8d2c6'), dark: new THREE.Color('#4a4642'), dust: new THREE.Color('#a59c8e'), leaf: new THREE.Color('#6a8745'), moss: new THREE.Color('#4a6334'), fire: new THREE.Color('#ffab3d'), hot: new THREE.Color('#fff0b8') };
/** So many windows of a tram break in one picture. */
const PANES = 3;
/** Seconds until a tram that was hit is black. */
const SOOT = 0.7;
const some = (v: number) => (Math.random() - 0.5) * 2 * v;

interface Shell { flight: Flight; /** From where it would be to where it is seen: it leaves the tube, and flies where the eyes look. */ aside: THREE.Vector3; /** What it was fired inside of. */ within?: THREE.Object3D; smoked: number; spin: number; /** Leaves on its way: after how many metres, and from where to where. */ crowns: { far: number; from: THREE.Vector3; to: THREE.Vector3 }[]; /** The trees among them, each once. */ known: Set<string> }
export class Rockets {
  readonly group = new THREE.Group();
  readonly smoke = new Smoke(); readonly scorch = new Scorch();
  private readonly shells: Shell[] = [];
  private readonly mesh: THREE.InstancedMesh;
  /** What is still to be done after a bang, a piece for each picture. */
  private readonly later: (() => void)[] = [];

  constructor(private readonly host: Host, private readonly traffic: Pick<Traffic, 'bang' | 'drivers'>, private readonly damage: Pick<Damage, 'blast' | 'facets'>, private readonly marks: Pick<Marks, 'add'>) {
    this.mesh = new THREE.InstancedMesh(rocket(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 }), MOST); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.name = 'rockets'; this.mesh.userData.flesh = true;
    this.group.name = 'rockets'; this.group.add(this.mesh, this.smoke.points, this.scorch.mesh);
  }
  get count(): number { return this.shells.length; }
  /** Where the first of them is, if any flies. */ get ahead(): THREE.Vector3 | undefined { return this.shells[0]?.flight.at; }
  /** Where the nearest one is, for its sound. */
  nearest(ear: THREE.Vector3): number { return Math.min(Infinity, ...this.shells.map((s) => s.flight.at.distanceTo(ear))); }

  /** One is fired from the eyes. `muzzle` and `vent` are the ends of the tube, and `within` is what one sits or stands inside of. Says whether there was room for one more. */
  fire(eyes: THREE.Vector3, dir: THREE.Vector3, muzzle: THREE.Vector3, vent: THREE.Vector3, within?: THREE.Object3D): boolean {
    if (this.shells.length >= MOST) return false;
    const sky: Sky = { ground: (x, y, z) => this.host.ground(x, y, z), town: (from, way, far) => this.town(from, way, far, shell), movers: (from, way, far) => this.movers(from, way, far, shell) }, shell: Shell = { flight: new Flight(eyes, dir, sky), aside: muzzle.clone().sub(eyes), within, smoked: 0, spin: Math.random() * 6, crowns: [], known: new Set() };
    this.shells.push(shell); const { smoke } = this, { x, y, z } = dir;
    smoke.add({ ...spread(muzzle), life: 0.07, from: 0.5, to: 0.9, much: 0.9, glow: 1, tint: TINT.hot }); smoke.add({ ...spread(vent), life: 0.09, from: 0.6, to: 1.1, much: 0.9, glow: 1, tint: TINT.fire });
    for (let i = 0; i < 16; i++) { const v = 3 + Math.random() * 9; smoke.add({ ...spread(vent, 0.05), vx: -x * v + some(1.4), vy: -y * v + some(1) + 0.3, vz: -z * v + some(1.4), life: 0.7 + Math.random() * 0.9, from: 0.15, to: 1 + Math.random() * 1.1, much: 0.34, tint: TINT.back, drag: 4, rise: 0.3 }); }
    return true;
  }

  private town(from: THREE.Vector3, dir: THREE.Vector3, far: number, { crowns, known, flight }: Shell): Hit | undefined {
    const met: Crown[] = [], s = this.host.look(from, dir, far, (c) => met.push(c))[0], on = (d: number) => from.clone().addScaledVector(dir, d);
    for (const c of met) { const id = `${c.on.id} ${c.copy}`; if (known.has(id) || (s && c.far > s.far)) continue; known.add(id); crowns.push({ far: flight.gone + c.far, from: on(c.far - 0.8), to: on(Math.min(c.end + 0.8, s ? s.far : Infinity)) }); }
    crowns.sort((a, b) => a.far - b.far); return s && { what: 'town', at: s.at, out: s.out, far: s.far, on: s };
  }
  /** Through the leaves of a tree, some of which come down. */
  private rustle({ from, to }: Shell['crowns'][number]): void {
    tear(from, to, BANG.leaves); for (const p of [from, to]) for (let i = 0; i < 9; i++) this.smoke.add({ ...spread(p, 0.6), vx: some(1.6), vy: 0.6 + some(1), vz: some(1.6), life: 1 + Math.random() * 1.2, from: 0.13, to: 0.09, much: 0.95, tint: i % 2 ? TINT.leaf : TINT.moss, drag: 1.6, rise: -2.2 });
  }
  /** The first tram or car in the way. Out of one's own cab it goes through the window, which breaks. */
  private movers(from: THREE.Vector3, dir: THREE.Vector3, far: number, { within }: Shell): Hit | undefined {
    let best: Hit | undefined; const { far: d, found } = this.traffic.drivers.meets(from, dir, far); if (found) best = { what: 'car', at: from.clone().addScaledVector(dir, d), out: dir.clone().negate(), far: d, thing: found.list[found.i] };
    for (const { group } of this.host.hulls(from, 6 + far)) for (const s of strike(group, from, dir, far + 0.02)) {
      if (best && s.far >= best.far) break;
      if (group === within) {
        if (s.stuff === 'glass' && !s.last) { if (!this.host.shatter(group, s.at.clone(), 0.3)) this.marks.add(s, on(s, this.host.scene)); continue; }
        if (!strike(group, A.copy(s.at).addScaledVector(dir, 0.02), dir, 1.2).some((o) => o.last)) continue; // a wiper or a mirror, with only air behind it
      }
      best = { what: 'tram', at: s.at, out: s.out, far: s.far, on: s, thing: group }; break;
    }
    return best;
  }

  /** Every picture: they fly, and what they have done goes on. `light` is how bright it is about, 0 to 1. */
  step(dt: number, light: number): void {
    const { shells, smoke, mesh } = this; if (dt) { this.later.shift()?.(); for (const l of this.late) l.left -= dt; if (this.late[0]?.left <= 0) this.late.shift()!.run(); }
    for (let i = shells.length; i-- > 0;) {
      const s = shells[i], { flight } = s, was = B.copy(flight.at), before = flight.gone; let end: Hit | undefined; if (dt) end = flight.step(dt);
      // A piece of trail for every so many metres, wherever it was in between.
      const k0 = Math.max(0, 1 - before / 14), k1 = Math.max(0, 1 - flight.gone / 14);
      for (; s.smoked < flight.gone; s.smoked += 1.1 + s.smoked * 0.012) { const f = flight.gone > before ? Math.max(0, s.smoked - before) / (flight.gone - before) : 1; C.lerpVectors(was, flight.at, f).addScaledVector(s.aside, THREE.MathUtils.lerp(k0, k1, f)); smoke.add({ ...spread(C, 0.04), vx: some(0.25), vy: some(0.2) + 0.1, vz: some(0.25), life: 1.1 + Math.random() * 0.9, from: 0.22, to: 0.75 + Math.random() * 0.5, much: 0.42, tint: TINT.trail, rise: 0.12 }); }
      while (s.crowns.length && s.crowns[0].far <= flight.gone) this.rustle(s.crowns.shift()!);
      if (end) { shells.splice(i, 1); this.explode(end, s); continue; }
      if (dt) { C.copy(flight.at).addScaledVector(s.aside, k1).addScaledVector(flight.v, -0.006); smoke.add({ ...spread(C), life: Math.min(0.05, dt * 1.6), from: 1.5, to: 1.3, much: 0.55, glow: 1, tint: TINT.fire }); smoke.add({ ...spread(C), life: Math.min(0.04, dt * 1.6), from: 0.35, to: 0.35, much: 1, glow: 1, tint: TINT.hot }); }
    }
    mesh.count = shells.length; mesh.visible = shells.length > 0 || !this.warm; this.warm = true;
    shells.forEach((s, i) => { const { flight } = s; s.spin += dt * 9; Q.setFromUnitVectors(AHEAD, A.copy(flight.v).normalize()).multiply(R.setFromAxisAngle(AHEAD, s.spin)); mesh.setMatrixAt(i, M.compose(C.copy(flight.at).addScaledVector(s.aside, Math.max(0, 1 - flight.gone / 14)), Q, ONE)); }); if (shells.length) mesh.instanceMatrix.needsUpdate = true;
    smoke.step(dt, light);
  }
  private warm = false;
  /** What has to wait a little, the first of them first. */
  private readonly late: { left: number; run: () => void }[] = [];

  private explode(hit: Hit, shell: Shell): void {
    const { at, out, what, on: struck } = hit, { host, traffic, damage, later } = this, face = shell.flight.gone < BANG.face, wet = !!struck && isWater(struck);
    if (face) { // before one's own eyes: a flash and black smoke, and nothing is broken
      for (let i = 0; i < 10; i++) this.smoke.add({ ...spread(at, 0.1), vx: out.x + some(0.8), vy: out.y + some(0.6), vz: out.z + some(0.8), life: 0.8 + Math.random() * 0.7, from: 0.2, to: 1.1, much: 0.4, tint: TINT.dark, rise: 0.4 });
      this.smoke.add({ ...spread(at), life: 0.12, from: 1.6, to: 2.6, much: 0.8, glow: 1, tint: TINT.fire });
    } else this.burst(at, out, wet);
    host.bang(at, face ? 0.55 : what === 'air' ? 0.6 : 1); if (what === 'air') return;
    if (hit.thing && what === 'tram') { if (!face && host.strike(hit.thing as THREE.Object3D, at, out.clone().negate())) { traffic.drivers.blast(at, BANG.cars); return; } this.soot(hit); } if (wet || face) { if (face && what !== 'tram') later.push(() => this.blacken(at, out, 1.1)); return; }
    traffic.drivers.blast(at, BANG.cars); later.push(() => host.fell?.(at, BANG.crown));
    const wood = !!struck && !Array.isArray(struck.on.material) && !!struck.on.material.userData.leafy; if (wood) tear(at, at.clone().setY(at.y + 1.5), BANG.crown); // a trunk, which has leaves over it
    for (const { group, body } of host.hulls(at, BANG.panes + 3)) if (group === hit.thing || body.some((p) => Math.hypot(p.x - at.x, p.z - at.z) < BANG.panes + 1.4 && Math.abs(p.y + 1.5 - at.y) < 4)) { const some = (): void => { if (host.shatter(group, at, BANG.panes, PANES) >= PANES) later.push(some); }; later.push(some); }
    if (what === 'tram') return;
    const land = host.ground(at.x + out.x * 0.5, at.y + 0.5, at.z + out.z * 0.5), below = land !== undefined && out.y < 0.7 && at.y - land < 2.6;
    if (what === 'town' && !wood && !(struck as Struck & { on: THREE.InstancedMesh }).on.isInstancedMesh && !spared(at, out, host)) damage.blast(at, out, BANG.hole, (broken) => { if (!broken) later.push(() => this.blacken(at, out, 1.7)); }); else later.push(() => this.blacken(at, out, out.y > 0.7 ? 2.6 : 1.7));
    if (below) later.push(() => this.blacken(C.set(at.x + out.x * 0.6, land, at.z + out.z * 0.6).clone(), UP, 2.6 - (at.y - land) * 0.4));
  }
  /** Fire, smoke and dust. */
  private burst(at: THREE.Vector3, out: THREE.Vector3, wet: boolean): void {
    const { smoke } = this, { x, y, z } = A.copy(at).addScaledVector(out, 0.7); this.traffic.bang({ x, y, z }, wet ? 0.7 : 1.35);
    smoke.add({ x, y, z, life: 0.16, from: 9, to: 14, much: 0.9, glow: 1, tint: TINT.fire }); smoke.add({ x, y, z, life: 0.5, from: 7, to: 3, much: 0.35, glow: 1, tint: TINT.fire });
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, v = 2 + Math.random() * 7; smoke.add({ ...spread(A, 0.7), vx: out.x * v * 0.8 + Math.cos(a) * v * 0.7, vy: out.y * v * 0.5 + Math.random() * 3, vz: out.z * v * 0.8 + Math.sin(a) * v * 0.7, late: Math.random() * 0.18, life: 1.6 + Math.random() * 2, from: 0.8, to: 3 + Math.random() * 2.4, much: 0.4, tint: i % 3 ? TINT.dust : TINT.dark, drag: 2.6, rise: 0.35 }); }
  }
  /** A tram is blackened round where it was hit: small marks close together, each on the very surface that is there. That waits until its glass is out and its side is bent, behind the fire. */
  private soot({ at, out, thing }: Hit): void {
    const group = thing as THREE.Object3D, side = new THREE.Vector3(0, 1, 0).cross(out); if (side.lengthSq() < 0.01) side.set(1, 0, 0); side.normalize(); const up = new THREE.Vector3().crossVectors(out, side), own = new THREE.Matrix4().copy(group.matrixWorld).invert(), all = [at.clone().applyMatrix4(own), ...[out, side, up].map((v) => v.clone().transformDirection(own))];
    for (let i = 0; i < 11; i++) { const a = i * 2.4 + some(0.3), far = 0.31 * Math.sqrt(i) * (0.9 + Math.random() * 0.2); this.late.push({ left: SOOT + i * 0.02, run: () => { // it may have driven on meanwhile
      const [from, off, u, v] = all.map((p, n) => (n ? p.clone().transformDirection(group.matrixWorld) : p.clone().applyMatrix4(group.matrixWorld))); from.addScaledVector(u, Math.cos(a) * far).addScaledVector(v, Math.sin(a) * far).addScaledVector(off, 0.5);
      const s = strike(group, from, off.clone().negate(), 1.1).find((h) => h.last); if (s && s.stuff !== 'glass' && s.out.dot(off) > 0.5) this.marks.add({ ...s, at: s.at.addScaledVector(s.out, 0.025), stuff: 'soot', room: 0.55 - far * 0.2 }, on(s, this.host.scene)); } }); }
  }
  private blacken(at: THREE.Vector3, out: THREE.Vector3, r: number): void { this.scorch.add(at, out, r, this.damage.facets(at, out, r, 160)); }

  /** All of it is gone, at a new drive. */
  clear(): void { this.shells.length = this.later.length = this.late.length = this.mesh.count = 0; this.smoke.clear(); this.scorch.clear(); regrow(); }
}
const spread = (p: THREE.Vector3, by = 0) => ({ x: p.x + some(by), y: p.y + some(by), z: p.z + some(by) });
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), AHEAD = new THREE.Vector3(0, 0, -1), ONE = new THREE.Vector3(1, 1, 1), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), M = new THREE.Matrix4();
