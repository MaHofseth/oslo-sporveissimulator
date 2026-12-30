/**
 * Dents in a tram: from walls it runs into, from cars, and small ones from shots. The metal is really pressed in (world/damage/cut.ts), on shapes of this tram's own,
 * as all trams of a type share theirs. A tram stands more than a house does: it only gets bent, and drives as before.
 */
import * as THREE from 'three';
import { dent, pushed, type Dent } from '../world/damage/cut';
import { isUnder } from '../shade/under';
import { solidity } from '../world/struck';
import { roomOf, without } from './glazing';

/** So many dents a tram has at the most, and how deep all those in one place are together, metres: from blows, and from shots. */
export const BENT = { most: 28, blow: 0.5, shot: 0.12 } as const;
/** Milliseconds for that in one picture: a rocket bends much at once. */
const BUDGET = 2.5;
interface Bent { now?: THREE.BufferGeometry; done: number }
interface Panel { section: number; /** Where it is in that. */ place: THREE.Matrix4; mesh: THREE.Mesh; /** What it is without dents: the door of the cab gives it other shapes as it opens. */ base: THREE.BufferGeometry; kinds: Map<THREE.BufferGeometry, Bent>; /** A pane goes from it, and a dent does nothing to it, as with rain on the glass. */ glass: boolean; flat?: boolean }
/** Some more glass that hangs in a section, but not in its own shapes: in the cab. */
export interface More { section: number; mesh: THREE.Mesh; place: THREE.Matrix4 }

export class Dents {
  private readonly list: ({ section: number; dent: Dent; room?: undefined } | { section: number; dent?: undefined; /** A pane that is gone. */ room: THREE.Box3 })[] = []; private dents = 0;
  private readonly panels: Panel[] = [];
  /** `trim` is the shell of the front cab, which hangs in the first section without being a part of it. */
  constructor(private readonly sections: readonly THREE.Object3D[], private readonly trim: { mesh: THREE.Mesh; place: THREE.Matrix4 }, private readonly more: () => readonly More[] = () => []) {}
  get count(): number { return this.dents; }
  /** Whether there is anything to see to. */ get any(): boolean { return !!this.list.length; }

  /** Presses it in at a place in the measure of a section. Gives what has been done, or nothing if that place cannot take more. */
  add(section: number, at: THREE.Vector3, way: THREE.Vector3, r: number, deep: number, most: number = BENT.blow, folds?: number): Dent | undefined {
    if (this.dents >= BENT.most) return undefined;
    const there = this.list.reduce((s, o) => { const d = o.dent && o.section === section ? o.dent.at.distanceTo(at) : Infinity; return o.dent && d < o.dent.r + r * 0.5 ? s + o.dent.deep * (1 - d / (o.dent.r + r * 0.5)) : s; }, 0), left = Math.min(deep, most - there); if (left < 0.012) return undefined;
    this.gather(section);
    const one: Dent = { at: at.clone(), way: way.clone().normalize(), r, deep: left, seed: Math.random(), folds }; this.list.push({ section, dent: one }); this.dents++; return one;
  }
  /** A pane has fallen out: whatever is drawn of it goes, there and in the cab. */
  open(section: number, pane: THREE.Box3): void { this.list.push({ section, room: roomOf(pane) }); this.gather(section); }
  /** Finds the shapes of a section, once more when there may be new ones: the panes as seen from within, or the cab. */
  gather(section: number): void {
    const has = (m: THREE.Mesh): boolean => this.panels.some((p) => p.mesh === m), put = (m: THREE.Mesh, place: THREE.Matrix4, flat = false): void => { this.panels.push({ section, place, mesh: m, base: m.geometry, kinds: new Map(), glass: glazed(m), flat }); };
    if (!section && !has(this.trim.mesh)) put(this.trim.mesh, this.trim.place);
    for (const body of this.sections[section].children) if (!(body as THREE.Mesh).isMesh && !body.userData.flesh) for (const o of body.children) {
      const m = o as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean }; if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || isUnder(m) || has(m)) continue;
      body.updateMatrix(); m.updateMatrix(); put(m, new THREE.Matrix4().multiplyMatrices(body.matrix, m.matrix));
    }
    for (const { section: at, mesh, place } of this.more()) if (at === section && !has(mesh)) put(mesh, place, true);
  }
  /** The tram is drawn from its other end from now on: every dent and every hole stays where it is. */
  turnAbout(): void {
    const all = this.list.map((o) => ({ ...o, section: this.sections.length - 1 - o.section, ...(o.dent ? { dent: { ...o.dent, at: about(o.dent.at.clone()), way: about(o.dent.way.clone()) } } : { room: boxAbout(o.room) }) }) as typeof o), { dents } = this;
    this.clear(); this.dents = dents; this.list.push(...all); for (const i of new Set(all.map((o) => o.section))) this.gather(i);
  }
  /** What a mesh is without dents, if it is one of these. */
  whole(m: THREE.Mesh): THREE.BufferGeometry { const p = this.panels.find((o) => o.mesh === m); return p && [...p.kinds.values()].some((k) => k.now === m.geometry) ? p.base : m.geometry; }
  /** How far a door there has gone in with the side around it, which is as stiff as a board. Changes `move`. */
  shift(section: number, x: number, y: number, z: number, move: THREE.Matrix4): boolean {
    P.set(x, y, z); let any = false; for (const o of this.list) if (o.dent && o.section === section) any = pushed(P, o.dent) || any;
    if (any) move.makeTranslation(P.x - x, 0, P.z - z); return any;
  }
  /** Before every picture: bends one shape at most, no longer than BUDGET at a time, and sees to it that the bent ones are shown. From the driver's seat the cab's own shell is shown whole, or it would lie in the desk. */
  keep(seated = false, all = false): void {
    if (!this.list.length) return; let busy = false; const began = performance.now(), late = (): boolean => !all && performance.now() - began > BUDGET;
    for (const p of this.panels) {
      const shown = p.mesh.geometry; if (![...p.kinds.values()].some((k) => k.now === shown)) p.base = shown;
      let k = p.kinds.get(p.base); if (!k) p.kinds.set(p.base, (k = { done: 0 }));
      if (k.done < this.list.length && (!busy || all) && !late()) {
        for (let first = true; k.done < this.list.length && (first || !late()); k.done++, first = false) { const { section, dent: d, room } = this.list[k.done]; if (section !== p.section || (room ? !p.glass : p.flat)) continue; const g = room ? without(k.now ?? p.base, p.place, room) : dent(k.now ?? p.base, p.place, d); if (g) { k.now?.dispose(); k.now = g; if (d) busy = true; } }
      }
      p.mesh.geometry = seated && p.mesh === this.trim.mesh ? p.base : k.now ?? p.base;
    }
  }
  /** Puts the whole shapes back for a moment, for whoever cuts them up anew. `keep` shows the bent ones again. */
  lift(): void { for (const p of this.panels) if (p.kinds.get(p.base)?.now === p.mesh.geometry) p.mesh.geometry = p.base; }
  clear(): void { this.lift(); for (const p of this.panels) for (const k of p.kinds.values()) k.now?.dispose(); this.panels.length = this.list.length = this.dents = 0; }
}

const P = new THREE.Vector3();
const about = (v: THREE.Vector3): THREE.Vector3 => v.set(-v.x, v.y, -v.z);
/** A box as it lies in the section at the other end, which is just like this one, turned round. */
export const boxAbout = ({ min: a, max: b }: THREE.Box3): THREE.Box3 => new THREE.Box3(new THREE.Vector3(-b.x, a.y, -b.z), new THREE.Vector3(-a.x, b.y, -a.z));
const glazed = (m: THREE.Mesh): boolean => solidity((Array.isArray(m.material) ? m.material[0] : m.material) as never) === 'glass' || !!m.userData.pane;

/** Where a tram touches a wall the most: metres behind its nose, metres to the right, and which way the wall pushes, to the right and backwards. */
export interface Touching { back: number; x: number; right: number; aft: number }
export function touching(pose: (back: number) => { x: number; y: number; z: number; dx: number; dz: number }, length: number, half: number, touch: (x: number, z: number, r: number, low: number, high: number) => { nx: number; nz: number; depth: number } | undefined, ahead: boolean): Touching | undefined {
  let best: Touching | undefined, most = 0; const end = 1.2, r = half + 0.2;
  for (let back = end; back <= length - end + 1e-6; back += (length - 2 * end) / Math.ceil((length - 2 * end) / 1.2)) {
    const p = pose(back), hit = touch(p.x, p.z, r, p.y + 0.6, p.y + 3.2); if (!hit) continue;
    const right = -p.dz * hit.nx + p.dx * hit.nz, aft = -(p.dx * hit.nx + p.dz * hit.nz), nose = back < end + 0.1, tail = back > length - end - 0.1, deep = hit.depth * (nose && ahead && aft > 0.4 ? 3 : tail && !ahead && aft < -0.4 ? 3 : 1); if (deep <= most) continue;
    most = deep; best = { back: nose && aft > 0.4 ? 0 : tail && aft < -0.4 ? length : back, x: -right * half, right, aft };
  }
  return best;
}
