/**
 * On a phone only. A shader that can leave dots out takes from the graphics of a phone what they are best at: to paint each dot once, whatever lies behind it, and that
 * in every picture. So there the test of aside.ts is in no shader but that of the leaves, which had holes before. Once an outside camera is used, what is large enough to
 * hide a vehicle (houses, landmarks, bridges) gets a second set of shaders with it, made a few at a time in the background, and wears that only while such a camera is
 * on. Whoever stays in the cab has none of them, and the start is as it was. Until all that has been found has its shader, all of it stays as it is, or windows would hang in the air where a wall has gone.
 */
import * as THREE from 'three';
import { compiled } from '../dress';

/** Metres across from which something hides a vehicle, and how many things are looked at in a picture. */
const LARGE = 9, LOOKS = 150;
/** Shaders in the making at a time, as in ahead.ts. */
const AT_ONCE = 3;
type Solid = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
interface One { of: THREE.Material; o: Solid; twin?: THREE.Material; ready?: boolean }
type Many = Solid & Partial<Pick<THREE.InstancedMesh, 'isInstancedMesh' | 'instanceColor'>>;

/** Whether it may hide a vehicle: large, as all houses of a square are together, their windows and signs too, or those would hang in the air; and neither the ground nor a vehicle. */
export function hides(o: THREE.Object3D): o is Solid {
  const m = o as Solid; if (!m.isMesh || Array.isArray(m.material) || !(m.material as THREE.MeshStandardMaterial).isMeshStandardMaterial || (m as { isSkinnedMesh?: boolean }).isSkinnedMesh || (m as { isInstancedMesh?: boolean }).isInstancedMesh) return false;
  const d = m.material.defines ?? {}; if ('AIR_PUDDLES' in d || 'AIR_GROUND' in d || 'AIR_STAYS' in d || 'AIR_COAT' in d) return false;
  if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); return m.geometry.boundingSphere!.radius * 2 > LARGE;
}
/** What decides which shader a thing gets besides its material. */
const kindOf = (o: Many): string => `${o.isInstancedMesh ? 'i' : ''}${o.instanceColor ? 'c' : ''}${o.receiveShadow}${o.geometry.attributes.uv ? 'u' : ''}${o.geometry.attributes.color?.itemSize ?? 0}${o.geometry.attributes.normal ? '' : 'f'}`;

export class Thins {
  /** Whatever wears a material, by kind, as all of it changes with it: large things and small ones; and of those materials that are to have a second shader, the kinds that have been asked for. */
  private readonly kinds = new Map<THREE.Material, Map<string, Solid>>(); private readonly mine = new Set<THREE.Material>();
  private readonly all = new Map<string, One>(); private readonly queue: One[] = []; private left: THREE.Object3D[] = []; private making = 0; private on = false; private found = false; private due = false;
  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly scene: THREE.Scene, private readonly camera: THREE.Camera, private readonly groups: readonly THREE.Object3D[], private readonly make = compiled) {}
  /** How many shaders have been made, for whoever counts them. */
  get made(): number { return [...this.all.values()].filter((o) => o.ready).length; }

  /** Once a picture. `outside`: something is to give way in it. */
  step(outside: boolean): void {
    if (outside !== this.on) { this.on = outside; this.due = true; }
    if (this.due && this.found && !this.queue.length && !this.making) { this.due = false; for (const one of this.all.values()) this.wear(one.of); } // off again as well: until then nothing wears it
    if (!outside) return;
    if (!this.left.length) { this.found = this.all.size > 0; this.left = [...this.groups]; }
    for (let n = 0; n < LOOKS && this.left.length; n++) { const o = this.left.pop()!; if (!o.visible) continue; this.meet(o); for (const c of o.children) this.left.push(c); }
    const one = this.making < AT_ONCE ? this.queue.shift() : undefined; if (one) { this.making++; void this.prepare(one).finally(() => { this.making--; }); }
  }
  private meet(o: THREE.Object3D): void {
    const m = o as Solid; if (!m.isMesh || Array.isArray(m.material)) return; const { material } = m, kind = kindOf(m); let kinds = this.kinds.get(material); if (!kinds) this.kinds.set(material, kinds = new Map());
    if (hides(o)) this.mine.add(material); if (!kinds.has(kind)) kinds.set(kind, m); if (!this.mine.has(material)) return;
    for (const [k, like] of kinds) { const key = `${material.id} ${k}`; if (this.all.has(key)) continue; const one = { of: material, o: like }; this.all.set(key, one); this.queue.push(one); }
  }
  private async prepare(one: One): Promise<void> {
    const { of, o } = one, twin = one.twin = of.clone(), many = o as Many, like = many.isInstancedMesh ? Object.assign(new THREE.InstancedMesh(o.geometry, twin, 1), { instanceColor: many.instanceColor ?? null }) : new THREE.Mesh(o.geometry, twin); like.receiveShadow = o.receiveShadow; // with the same shader as `of` will have, which then finds it made
    twin.onBeforeCompile = of.onBeforeCompile; const key = of.customProgramCacheKey(); twin.customProgramCacheKey = () => key; twin.defines = { ...of.defines, AIR_THINS: '' };
    await this.make(this.renderer, like, this.camera, this.scene); one.ready = this.due = true;
  }
  private wear(m: THREE.Material): void { const has = 'AIR_THINS' in (m.defines ?? {}); if (has === this.on) return; const { AIR_THINS: _, ...rest } = (m.defines ?? {}) as Record<string, unknown>; m.defines = this.on ? { ...rest, AIR_THINS: '' } : rest; m.needsUpdate = true; }
}
