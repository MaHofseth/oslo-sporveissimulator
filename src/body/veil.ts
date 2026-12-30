/**
 * What the player does not see of their own body. It has no neck (form.ts), and the shoulders are so near the eyes that they would fill the picture
 * whenever one looks down or aside, so nothing of arms and shoulders within NEAR metres of the eyes is drawn. When the head turns, the whole chest and
 * the arms above the elbow give way (the arms also when one looks straight down), so that one sees what is beside the seat, as somebody who leans over does. The lap and the forearms stay. An arm has no end
 * where that begins: it fades out, more and more clear, up from the elbow.
 */
import * as THREE from 'three';
import type { Holding } from '../hands/hand';

/** The parts of a body: an arm (also for whatever does not say), to which up to 0.48 is added on the way from the wrist to the shoulder; the chest, to which up to 0.4 is added with twice the metres from its middle; and from the waist down, with the hands. */
export const enum Part { Arm = 0, Chest = 1, Lap = 2 }
/** Metres from the eyes for an arm while one looks ahead; how far up it begins to fade and is gone with the head turned or bent (hands/hand.ts, along); metres from the middle of the chest where a shoulder begins. They are not cut off, but fade over SOFT, or over HARD where they fade up the arm as well. */
const NEAR = 0.43, UP = [0.7, 1.35] as const, SHOULDER = 0.125, SOFT = 0.12, HARD = 0.03;
/** Radians from straight ahead where the chest begins to give way, and where it is gone. */
const FROM = 0.45, TO = 0.8;
/** Radians below straight ahead where the arms begin to give way, and where they have. */
const LOW = 0.75, LOWEST = 1.05;
/** The trunk and the legs are drawn before the arms, which may fade in front of them (renderOrder). */
export const UNDER = -1;
/** What is added to an arm's part for as long as from one joint to the next. */
const ALONG = 0.24;
/** How much the chest gives way, and the arms, 0 to 1. */
const turned = { value: new THREE.Vector2() };
const share = (yaw: number) => THREE.MathUtils.smoothstep(Math.abs(Math.atan2(Math.sin(yaw), Math.cos(yaw))), FROM, TO);
const arms = (yaw: number, pitch: number) => Math.max(share(yaw), THREE.MathUtils.smoothstep(-pitch, LOW, LOWEST));
/** Every frame: how many radians the eyes are turned from the way the body faces, and up. */
export function look(yaw: number, pitch: number): void { turned.value.set(share(yaw), arms(yaw, pitch)); }
/** How much is drawn of a place `far` metres from the eyes that belongs to `part`, 0 to 1. The shader below says the same. */
export function shows(part: number, far: number, yaw: number, pitch = 0): number {
  if (part > 1.5) return 1;
  const chest = part > 0.5, t = chest ? share(yaw) : arms(yaw, pitch), near = !chest || part > 1 + SHOULDER * 2 ? THREE.MathUtils.smoothstep(far, NEAR, NEAR + SOFT) : 1;
  return near * (1 - t) + (chest ? 0 : (1 - THREE.MathUtils.smoothstep(part / ALONG, ...UP)) * THREE.MathUtils.smoothstep(far, NEAR, NEAR + HARD) * t);
}

/** Tells the hand and the cuff of an arm, which are light, from its sleeve: they are always drawn. */
export function handed({ geometry, along }: Holding): THREE.BufferGeometry {
  const { color } = geometry.attributes; return geometry.setAttribute('part', new THREE.BufferAttribute(along.map((u, i) => (color.getX(i) > 0.2 ? Part.Lap : Part.Arm + u * ALONG)), 1));
}
/** Dresses the player in a material that can fade. The cloth of the chest has an inside too, darker, where it is open towards the eyes; a chest that fades has none, and a sleeve is as light inside as out, or its end would be a dark ball. */
export function veiled<M extends THREE.Material>(m: M): M {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m), n = (v: number) => v.toFixed(3);
  m.side = THREE.DoubleSide; m.transparent = true; m.forceSinglePass = true;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r); s.uniforms.uTurned = turned;
    s.vertexShader = `attribute float part;\nvarying float vPart;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vPart = part;')}`;
    s.fragmentShader = `uniform vec2 uTurned;\nvarying float vPart;\n${s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  if (vPart < 1.5) {
    float far = length(vViewPosition), there = vPart < 0.5 || vPart > ${n(1 + SHOULDER * 2)} ? smoothstep(${n(NEAR)}, ${n(NEAR + SOFT)}, far) : 1.;
    there = mix(there, vPart > 0.5 ? 0. : (1. - smoothstep(${n(UP[0] * ALONG)}, ${n(UP[1] * ALONG)}, vPart)) * smoothstep(${n(NEAR)}, ${n(NEAR + HARD)}, far), vPart > 0.5 ? uTurned.x : uTurned.y);
    if (there < 0.01 || !gl_FrontFacing && vPart > 0.5 && there < 0.99) discard;
    diffuseColor.a *= there;
  }
  if (!gl_FrontFacing && vPart > 0.5) diffuseColor.rgb = vec3(0.009, 0.012, 0.019);`)}`;
  };
  m.customProgramCacheKey = () => `${key()} veiled`;
  return m;
}
