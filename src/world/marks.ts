/** Where shots have gone in: a hole that stays on whatever it was made in, and goes with it. All of them are one draw call. */
import * as THREE from 'three';
import { around } from '../lean';
import { pushed, type Dent } from './damage/cut';
import { frame, isThere, placeOf, type Struck, type Stuff } from './struck';

/** So many there are at once. Then the oldest goes. */
export const MOST = 200;
const SIGHT = 130; // metres, further away nobody sees them
/** Half the width of a mark, in metres, and its number in the shader. */
const LOOKS: Record<Stuff, readonly [size: number, kind: number]> = { glass: [0.13, 0], metal: [0.05, 1], stone: [0.08, 2], plain: [0.036, 3], soot: [0.85, 4] };

/** What a mark sits on: says where that is now, or that it is out of the picture, or gone for good. */
export type Holder = (to: THREE.Matrix4) => 'seen' | 'hidden' | 'gone';
interface Mark { on: THREE.Object3D; holder: Holder; own: THREE.Matrix4; kind: number; seed: number }

/** A thing in the scene. `who` in the user data of something above it says whose it is for now, as the models of trams are handed on. */
export function on(hit: Pick<Struck, 'on' | 'copy'>, scene: THREE.Object3D): Holder {
  const whose = (): unknown => { for (let o: THREE.Object3D | null = hit.on; o; o = o.parent) if (o.userData.who !== undefined) return o.userData.who; return undefined; }, was = whose(), last = new THREE.Vector3(NaN), now = new THREE.Vector3();
  return (to) => {
    let seen = true, top: THREE.Object3D = hit.on;
    for (let o: THREE.Object3D | null = hit.on; o; o = o.parent) { seen &&= isThere(o); top = o; }
    if (top !== scene || whose() !== was) return 'gone';
    if (!seen) return 'hidden';
    hit.on.updateWorldMatrix(true, false); placeOf(hit, to);
    if (last.distanceTo(now.setFromMatrixPosition(OWN.fromArray((hit.on as THREE.InstancedMesh).instanceMatrix?.array ?? NOWHERE, (hit.on as THREE.InstancedMesh).isInstancedMesh ? hit.copy * 16 : 0))) > LEAPS) return 'gone'; // the copy is another thing now
    last.copy(now);
    return 'seen';
  };
}

export class Marks {
  readonly mesh: THREE.InstancedMesh;
  private readonly list: Mark[] = [];
  private readonly look: THREE.InstancedBufferAttribute;

  constructor() {
    const g = new THREE.PlaneGeometry(2, 2);
    this.look = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 2), 2); g.setAttribute('aMark', this.look);
    this.mesh = around(new THREE.InstancedMesh(g, material(), MOST), 0.3);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.renderOrder = 6; // after all glass
    this.mesh.name = 'marks';
  }
  get count(): number { return this.list.length; }

  /** A new one where a shot went in. */
  add(hit: Struck, holder: Holder, seed = Math.random()): void {
    const at = new THREE.Matrix4(); if (holder(at) === 'gone') return;
    const [size, kind] = LOOKS[hit.stuff], r = Math.min(size, hit.room), turn = kind === 0 || kind === 2 || kind === 4 ? seed * 6.28 : 0;
    const own = at.invert().multiply(frame({ at: P.copy(hit.at).addScaledVector(hit.out, 0.002), out: hit.out }, M)).multiply(M.makeRotationZ(turn)).multiply(M.makeScale(r, r, r));
    if (this.list.length >= MOST) this.list.shift();
    this.list.push({ on: hit.on, holder, own, kind, seed });
  }
  /** What they are on has been pressed in: they go along. `section` is what the dent is measured in. */
  press(section: THREE.Object3D, dent: Dent): void {
    const back = new THREE.Matrix4().copy(section.matrixWorld).invert();
    for (const k of this.list) {
      let o: THREE.Object3D | null = k.on; while (o && o !== section) o = o.parent; if (!o || (k.on as THREE.InstancedMesh).isInstancedMesh) continue;
      const to = new THREE.Matrix4().multiplyMatrices(back, k.on.matrixWorld); if (pushed(P.setFromMatrixPosition(k.own).applyMatrix4(to), dent)) k.own.setPosition(P.applyMatrix4(to.invert()));
    }
  }
  /** The star of a shot in glass goes, as there is more to be seen there now. */
  drop({ on }: Pick<Struck, 'on'>): void { for (let i = this.list.length; i--;) if (this.list[i].on === on && !this.list[i].kind) { this.list.splice(i, 1); return; } }
  clear(): void { this.list.length = 0; this.mesh.count = 0; }

  /** Before every picture, once everything stands where it will be seen. */
  update(camera: THREE.Vector3): void {
    const { list, mesh, look } = this; if (!list.length) { mesh.count = 0; return; }
    let n = 0;
    for (let i = 0; i < list.length; i++) {
      const k = list[i], how = k.holder(M);
      if (how === 'gone') { list.splice(i--, 1); continue; }
      if (how === 'hidden') continue;
      M.multiply(k.own); if (P.setFromMatrixPosition(M).distanceToSquared(camera) > SIGHT * SIGHT) continue;
      M.toArray(mesh.instanceMatrix.array, n * 16); look.setXY(n++, k.kind, k.seed);
    }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = look.needsUpdate = true;
  }
}
const OWN = new THREE.Matrix4(), NOWHERE = OWN.toArray(), LEAPS = 0.8; // metres from one picture to the next
const M = new THREE.Matrix4(), P = new THREE.Vector3();

/** Drawn in the shader, so there is no picture to load. The depth is drawn towards the eye a little, so that a mark never flickers against its wall. */
function material(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -10 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aMark; varying vec2 vSpot; varying vec2 vMark;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position.xy; vMark = aMark;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vSpot; varying vec2 vMark;
float dice(float n) { return fract(sin(n * 91.7 + vMark.y * 437.1) * 4375.85); }
/** A ragged edge: how far out it is in the direction of p, from 0 to 1. */
float ragged(float a, float n) { float f = a / 6.28318 * n, i = floor(f); return mix(dice(mod(i, n)), dice(mod(i + 1., n)), smoothstep(0., 1., fract(f))); }`)
      .replace('#include <color_fragment>', `
  float r = length(vSpot), a = atan(vSpot.y, vSpot.x) + 3.14159, px = fwidth(r) + 1e-5; vec3 tone = vec3(.012); float cover = 0.;
  if (vMark.x < .5) { // glass: a hole, crushed white round it, and cracks out from there with a few across
    float hole = 1. - smoothstep(.085 - px, .085 + px, r), n = 11. + floor(vMark.y * 4.), f = a / 6.28318 * n, i = floor(f + .5), lean = (dice(mod(i, n)) - .5) * .7;
    float off = abs(f + lean * (1. - r) - i - lean * .5) / n * 6.28318 * r, end = .45 + .55 * dice(mod(i, n) + 20.), wide = .017 * (1. - r / end) + .006;
    float crack = (1. - smoothstep(wide, wide + px * 1.2, off)) * step(r, end);
    float ring = .27 + .1 * ragged(a, n), far = ring + .24; crack = max(crack, .8 * max(1. - smoothstep(.007, .007 + px, abs(r - ring)), (1. - smoothstep(.006, .006 + px, abs(r - far))) * step(.45, dice(floor(f) + 40.))));
    float crushed = (1. - smoothstep(.1, .24, r)) * (.6 + .4 * dice(floor(a * 9.) + floor(r * 40.)));
    cover = max(max(crack * .95 * (1. - smoothstep(.8, 1., r)), crushed * .75), hole); tone = mix(vec3(.9, .95, .97), vec3(.012), hole);
  } else if (vMark.x < 1.5) { // metal: a round dent with a bare rim, bright above and dark below as the light falls, and a hole
    float hole = 1. - smoothstep(.3 - px, .3 + px, r), rim = smoothstep(.28, .4, r) * (1. - smoothstep(.5, .62 + .12 * ragged(a, 9.), r)), dent = 1. - smoothstep(.5, 1., r);
    tone = mix(vec3(.05), vec3(.62, .63, .64) * (.72 + .4 * sin(a * 2. + vMark.y * 6.)), rim); cover = max(max(rim, dent * .34), hole); tone = mix(tone, vec3(.008), hole);
  } else if (vMark.x < 2.5) { // stone and asphalt: a chip knocked out, paler than the face of it, and dust round it
    float edge = .5 + .28 * ragged(a, 8.), hole = 1. - smoothstep(.17 - px, .2 + px, r), chip = 1. - smoothstep(edge - .05 - px, edge + px, r), deep = smoothstep(edge, .18, r);
    tone = mix(vec3(.56, .54, .5), vec3(.2, .19, .18), deep) * (.8 + .35 * dice(floor(a * 3.) + floor(r * 9.))); cover = max(chip * .9, (1. - smoothstep(edge, 1., r)) * .22); tone = mix(tone, vec3(.015), hole); cover = max(cover, hole);
  } else if (vMark.x > 3.5) { // soot: black in the middle, with streaks out from there
    float dark = 1. - smoothstep(.1, .6 + .4 * ragged(a, 13.), r + .1 * sin(a * 5. + vMark.y * 40.)); cover = .86 * sqrt(dark) * (1. - smoothstep(.8, 1., r)); tone = vec3(.012 + .012 * ragged(a, 23.));
  } else { // plastic, wood and cloth: hardly more than a hole
    float hole = 1. - smoothstep(.42 - px, .46 + px, r), edge = .62 + .26 * ragged(a, 10.);
    cover = max(hole, (1. - smoothstep(edge - .1, edge + .1, r)) * .6); tone = mix(vec3(.34, .33, .32), vec3(.008), hole);
  }
  if (cover < .01) discard;
  diffuseColor = vec4(tone, cover);`);
  };
  m.customProgramCacheKey = () => 'marks';
  return m;
}
