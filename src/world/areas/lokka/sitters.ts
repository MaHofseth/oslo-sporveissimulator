import * as THREE from 'three';
import { sitting, watch } from '../../stops/manners';
import { FIELDS, LOOK, Folk, wardrobe } from '../../stops/people';
import { seats, type Table } from './street';

const ROOM = 56, SIGHT = 120;
type Seat = { x: number; y: number; z: number; yaw: number; /** Hit by a shot, and when, by the crowd's clock. */ gone?: number };

/** People at the tables outside the cafés, on dry days. One draw call; they sit as the passengers in the trams do (see ABOARD in stops/people.ts). */
export class Sitters {
  readonly mesh: THREE.InstancedMesh;
  private readonly list: Seat[];
  private readonly folk: Folk;
  private readonly fields: THREE.InstancedBufferAttribute[];
  private readonly last = new THREE.Vector3(Infinity, 0, 0);
  /** Which seat every copy is in. */
  private readonly shown: number[] = [];
  constructor(tables: readonly Table[], y: (x: number, z: number) => number) {
    this.list = tables.flatMap((t, i) => seats(t).filter((_, k) => (i * 7 + k * 5) % 4 < 3).map((s) => ({ ...s, y: y(s.x, s.z) }))); // some chairs stay empty
    this.folk = new Folk(this.list.map(() => ({ sheltered: true })), 41); this.folk.dress('clear');
    const { geometry: src, aboard } = wardrobe(), g = new THREE.BufferGeometry(); g.setIndex(src.index); g.setDrawRange(0, src.drawRange.count);
    for (const n of ['position', 'normal', 'part']) g.setAttribute(n, src.attributes[n]);
    const add = (name: string, k: number): THREE.InstancedBufferAttribute => { const a = new THREE.InstancedBufferAttribute(new Float32Array(ROOM * k), k); g.setAttribute(name, a); return a; };
    this.fields = FIELDS.map(([n, k]) => add(n, k));
    const pose = add('iPose', 4), glow = add('iGlow', 1);
    for (let i = 0; i < ROOM; i++) { pose.setXYZW(i, 1, 0.45, 0, i % 5 ? -1 : 0.4); glow.setX(i, 1.05); }
    this.mesh = new THREE.InstancedMesh(g, aboard, ROOM); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.visible = false;
    sitting.add(this.mesh);
    this.mesh.userData.fell = (n: number) => { const i = this.shown[n], s = this.list[i]; s.gone = 0; this.last.x = Infinity; return { looks: this.folk.looks.slice(i * LOOK, (i + 1) * LOOK), tall: this.folk.tall[i], x: s.x, y: s.y, z: s.z, yaw: s.yaw, stride: 0 }; };
  }
  /** Those near the camera take the places there are. */
  update(camera: THREE.Vector3, dry: boolean): void {
    const now = wardrobe().time.value;
    if (!dry) { this.mesh.visible = false; return; }
    if (camera.distanceToSquared(this.last) > 64) {
      this.last.copy(camera); let n = 0;
      for (let i = 0; i < this.list.length && n < ROOM; i++) {
        const s = this.list[i], k = this.folk.tall[i]; s.gone ||= s.gone === 0 ? now + 0.001 : undefined; if (s.gone) { if (Math.abs(now - s.gone) < 60 || watch.sees(s.x, s.y, s.z)) continue; s.gone = undefined; } if ((s.x - camera.x) ** 2 + (s.z - camera.z) ** 2 > SIGHT * SIGHT) continue;
        M.compose(V.set(s.x, s.y, s.z), Q.setFromAxisAngle(UP, s.yaw), S.set(0.5 * k + 0.5, k, 0.5 * k + 0.5)).toArray(this.mesh.instanceMatrix.array, n * 16);
        let at = i * LOOK; FIELDS.forEach(([, w], f) => { (this.fields[f].array as Float32Array).set(this.folk.looks.subarray(at, at + w), n * w); at += w; }); this.shown[n++] = i;
      }
      this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; for (const f of this.fields) f.needsUpdate = true;
    }
    this.mesh.visible = this.mesh.count > 0;
  }
}
const M = new THREE.Matrix4(), V = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
