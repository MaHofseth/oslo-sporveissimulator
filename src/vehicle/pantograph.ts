/**
 * The arm on the roof that takes power from the wire. It follows the wire down under low bridges and in tunnels: the lower arm
 * turns about its foot, the upper one about the elbow, and the head stays level under the wire. Without power it lies folded on the roof. One skinned mesh with three bones, so one draw.
 */
import * as THREE from 'three';
import { WIRE, wireAt, type Pose } from '../world/wire';
import { Mesher, at } from './mesh';
import { K, SECTIONS } from './plan';

const z = (d: number): number => (d - SECTIONS[2].centre) * K, GREY = '#30363a';
/** Height of the head's contact strips under a wire at its usual height, and how far down the arm can go. */
export const TOP = 5.46, LOWEST = 4.1;
/** Folded on the roof: the height of the strips, and how far the head has moved to the rear. */
export const FOLDED = 3.8, DRAWN = 0.35;
/** Metres from the nose of the tram back to the head. */
export const HEAD_AT = 17.45 * K;
const FOOT = { y: 3.48, z: z(18.25) }, ELBOW = { y: 4.5, z: z(18.75) }, HEAD = { y: TOP - 0.07, z: z(17.45) };
const LOWER = Math.hypot(ELBOW.y - FOOT.y, ELBOW.z - FOOT.z), UPPER = Math.hypot(HEAD.y - ELBOW.y, HEAD.z - ELBOW.z);
const lean = (a: { y: number; z: number }, b: { y: number; z: number }): number => Math.atan2(b.z - a.z, b.y - a.y);

/** Where the elbow is, always to the rear, and how far both arms have turned, with the head's strips at height `top` and the head `back` metres to the rear. */
export function fold(top: number, back = 0): { y: number; z: number; lower: number; upper: number } {
  const head = { y: top - 0.07, z: HEAD.z + back }, dy = head.y - FOOT.y, dz = head.z - FOOT.z, d = Math.hypot(dy, dz);
  const along = (LOWER ** 2 - UPPER ** 2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, LOWER ** 2 - along ** 2));
  const elbow = { y: FOOT.y + (dy * along - dz * out) / d, z: FOOT.z + (dz * along + dy * out) / d };
  return { ...elbow, lower: lean(FOOT, elbow) - lean(FOOT, ELBOW), upper: lean(elbow, head) - lean(ELBOW, HEAD) };
}

let made: THREE.BufferGeometry | undefined;
function shape(): THREE.BufferGeometry {
  if (made) return made;
  const m = new Mesher(), joints: number[] = [], weights: number[] = [];
  const part = (bone: number): void => { while (joints.length < m.triangles * 12) { joints.push(bone, 0, 0, 0); weights.push(1, 0, 0, 0); } };
  const foot = FOOT.z, elbow = ELBOW.z, head = HEAD.z;
  m.rod([0, FOOT.y, foot], [0, ELBOW.y, elbow], 0.055, GREY, 10).rod([0.12, FOOT.y, foot - 0.18], [0.12, 4.42, elbow - 0.1], 0.018, GREY, 6).rod([-0.3, ELBOW.y, elbow], [0.3, ELBOW.y, elbow], 0.035, GREY);
  part(0);
  for (const x of [-0.42, 0.42]) m.rod([x * 0.25, ELBOW.y, elbow], [x, HEAD.y, head], 0.022, GREY, 6);
  part(1);
  m.rod([-0.5, HEAD.y, head], [0.5, HEAD.y, head], 0.022, GREY, 6);
  for (const s of [-0.16, 0.16]) {
    m.box(1.05, 0.035, 0.04, GREY, 0, TOP, head + s);
    for (const x of [1, -1]) m.rod([x * 0.52, TOP, head + s], [x * 0.75, TOP - 0.06, head + s], 0.016, GREY, 6).rod([x * 0.75, TOP - 0.06, head + s], [x * 0.86, TOP - 0.2, head + s], 0.016, GREY, 6);
  }
  part(2);
  made = m.build();
  made.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(joints, 4));
  made.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  return made;
}

/** The section it stands on, how far behind that one's middle its own middle is, whether its elbow points forward, and the metres from the nose of the tram back to the head. */
export interface ArmPlace { section: number; z: number; turned: boolean; head: number }
export const SL18_ARM: ArmPlace = { section: 2, z: 0, turned: false, head: HEAD_AT };
/** For another tram, with the head so far behind the nose and the elbow towards the front. */
export const armOver = (section: number, centre: number, head: number): ArmPlace => ({ section, z: head - centre + HEAD.z, turned: true, head });

export class Pantograph {
  readonly mesh: THREE.SkinnedMesh;
  /** Height of the strips over the rails. */
  top = TOP;
  /** What the wire asks of it, and how far up it is, 0 to 1. */
  private under = TOP;
  private up = 1;
  private readonly bones = [FOOT, ELBOW, HEAD].map((p) => { const b = new THREE.Bone(); b.position.set(0, p.y, p.z); return b; });
  private x = Infinity;
  private z = Infinity;
  private readonly foot = new THREE.Object3D();

  /** `roof` is the section it stands on. */
  constructor(roof: THREE.Object3D, material: THREE.Material, private readonly place: ArmPlace = SL18_ARM) {
    this.mesh = new THREE.SkinnedMesh(shape(), material);
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false; // its bounds would be those of wherever it was first drawn
    this.stand(roof); this.foot.add(...this.bones);
    this.mesh.bind(new THREE.Skeleton(this.bones, [FOOT, ELBOW, HEAD].map((p) => at(0, -p.y, -p.z))), new THREE.Matrix4());
  }

  /** On the roof of a section, or in the same place at the other end of the tram, where front and back are the other way round. */
  stand(roof: THREE.Object3D, aft = false): void { const { z, turned } = this.place; this.foot.position.z = aft ? -z : z; this.foot.rotation.y = turned !== aft ? Math.PI : 0; roof.add(this.foot); }

  /** The head is over `s` on the track, and the arm `up` from 0, folded, to 1, at the wire. Looks up at the wire only every quarter of a metre. */
  follow(track: { pose(s: number): Pose }, s: number, up = 1): void {
    this.look(track, s);
    const t = up * up * (3 - 2 * up), top = this.under - (this.under - FOLDED) * (1 - t), back = DRAWN * (1 - t);
    if (up === this.up && Math.abs(top - this.top) < 1e-4) return;
    this.top = top; this.up = up;
    const f = fold(top, back), [lower, upper, head] = this.bones;
    lower.rotation.x = f.lower; upper.rotation.x = f.upper;
    upper.position.set(0, f.y, f.z); head.position.set(0, top - 0.07, HEAD.z + back);
  }
  private look(track: { pose(s: number): Pose }, s: number): void {
    const p = track.pose(s), moved = Math.hypot(p.x - this.x, p.z - this.z);
    if (moved < 0.25) return;
    this.x = p.x; this.z = p.z;
    const want = Math.max(LOWEST, TOP + wireAt(p, (track.pose(s + 2).y - track.pose(s - 2).y) / 4) - WIRE), most = moved > 10 ? Infinity : moved * 0.2; // the wire itself never slopes more than this against the rails
    this.under += Math.max(-most, Math.min(most, want - this.under));
  }
}
