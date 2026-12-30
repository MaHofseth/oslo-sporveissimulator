/**
 * What the player does not see of their own body. It has no neck (form.ts), and the shoulders are so near the eyes that they would fill the picture
 * whenever one looks down or aside, so nothing of arms and shoulders within NEAR metres of the eyes is drawn. When the head turns, the shoulders follow it
 * a little behind and the hips stay where they are, so that one always looks down one's own front. The arms above the elbow give way then, and also when one looks straight down; the lap and the forearms stay. An arm has no end
 * where that begins: it fades out, more and more clear, up from the elbow.
 */
import * as THREE from 'three';
import type { Holding } from '../hands/hand';

/** The parts of a body: an arm (also for whatever does not say), to which up to 0.48 is added on the way from the wrist to the shoulder; the chest, to which up to 0.4 is added with twice the metres from its middle; and from the waist down, with the hands. */
export const enum Part { Arm = 0, Chest = 1, Lap = 2 }
/** Metres from the eyes for an arm while one looks ahead; how far up it begins to fade and is gone with the head turned or bent (hands/hand.ts, along); metres from the middle of the chest where a shoulder begins. They are not cut off, but fade over SOFT, or over HARD where they fade up the arm as well. */
const NEAR = 0.43, UP = [0.7, 1.35] as const, SHOULDER = 0.125, SOFT = 0.12, HARD = 0.03;
/** The same for arms that reach up to an edge right in front of the eyes: only what would be in them is left out. */
const REACHES = 0.17;
/** Radians from straight ahead where the arms begin to give way, and where they have; and how far the shoulders stay behind the eyes. */
const FROM = 0.45, TO = 0.8, LATE = 0.2;
/** Radians below straight ahead where the arms begin to give way, and where they have. */
const LOW = 0.75, LOWEST = 1.05;
/** The trunk and the legs are drawn before the arms, which may fade in front of them (renderOrder). */
export const UNDER = -1;
/** What is added to an arm's part for as long as from one joint to the next. */
const ALONG = 0.24;
/** How far the shoulders are turned, radians, and how much the arms give way, 0 to 1. */
const turned = { value: new THREE.Vector2() }, close = { value: NEAR };
const wrap = (yaw: number) => Math.atan2(Math.sin(yaw), Math.cos(yaw)), share = (yaw: number) => THREE.MathUtils.smoothstep(Math.abs(wrap(yaw)), FROM, TO);
/** How far the shoulders turn when the eyes do: hardly at first, and then with them. */
const shoulders = (yaw: number) => { const w = wrap(yaw), a = Math.abs(w); return Math.sign(w) * (a - LATE * (1 - Math.exp(-a / LATE))); };
/** Where a place on a trunk comes when the eyes, at `eyes`, turn by `yaw`: round the line straight down from them, by its share `turns` (form.ts). The shader below does the same. */
export function follows(p: THREE.Vector3, turns: number, eyes: Readonly<THREE.Vector3>, yaw: number): THREE.Vector3 {
  const a = shoulders(yaw) * turns, s = Math.sin(a), c = Math.cos(a), x = p.x - eyes.x, z = p.z - eyes.z; return p.set(eyes.x + c * x + s * z, p.y, eyes.z + c * z - s * x);
}
const arms = (yaw: number, pitch: number) => Math.max(share(yaw), THREE.MathUtils.smoothstep(-pitch, LOW, LOWEST));
/** Every frame: how many radians the eyes are turned from the way the body faces, and up, and how much of an edge the hands have hold of, 0 to 1. */
export function look(yaw: number, pitch: number, holds = 0): void { turned.value.set(shoulders(yaw), arms(yaw, pitch) * (1 - holds)); close.value = NEAR + (REACHES - NEAR) * holds; }
/** How much is drawn of a place `far` metres from the eyes that belongs to `part`, 0 to 1. The shader below says the same. */
export function shows(part: number, far: number, yaw: number, pitch = 0): number {
  if (part > 1.5) return 1;
  const chest = part > 0.5, t = chest ? 0 : arms(yaw, pitch), near = !chest || part > 1 + SHOULDER * 2 ? THREE.MathUtils.smoothstep(far, NEAR, NEAR + SOFT) : 1;
  return near * (1 - t) + (1 - THREE.MathUtils.smoothstep(part / ALONG, ...UP)) * THREE.MathUtils.smoothstep(far, NEAR, NEAR + HARD) * t;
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
    before.call(m, s, r); s.uniforms.uTurned = turned; s.uniforms.uClose = close;
    s.vertexShader = `attribute float part, turns;\nuniform vec2 uTurned;\nvarying float vPart;\nvec2 follows(vec2 v) { float a = uTurned.x * turns, s = sin(a), c = cos(a); return vec2(c * v.x + s * v.y, c * v.y - s * v.x); }\n${s.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  objectNormal.xz = follows(objectNormal.xz);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vPart = part;
  vec2 eyes = -(transpose(mat3(modelViewMatrix)) * modelViewMatrix[3].xyz).xz; // in the body's own frame: the numbers of the world are too coarse here
  transformed.xz = eyes + follows(transformed.xz - eyes);`)}`;
    s.fragmentShader = `uniform vec2 uTurned;\nuniform float uClose;\nvarying float vPart;\n${s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  if (vPart < 1.5) {
    float far = length(vViewPosition), there = vPart < 0.5 || vPart > ${n(1 + SHOULDER * 2)} ? smoothstep(uClose, uClose + ${n(SOFT)}, far) : 1.;
    if (vPart < 0.5) there = mix(there, (1. - smoothstep(${n(UP[0] * ALONG)}, ${n(UP[1] * ALONG)}, vPart)) * smoothstep(uClose, uClose + ${n(HARD)}, far), uTurned.y);
    if (there < 0.01 || !gl_FrontFacing && vPart > 0.5 && there < 0.99) discard;
    diffuseColor.a *= there;
  }
  if (!gl_FrontFacing && vPart > 0.5) diffuseColor.rgb = vec3(0.009, 0.012, 0.019);`)}`;
  };
  m.customProgramCacheKey = () => `${key()} veiled`;
  return m;
}
