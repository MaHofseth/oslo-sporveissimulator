/**
 * What the player does not see of their own body. It has no neck (form.ts), and the shoulders are so near the eyes that they would fill the picture
 * whenever one looks down or aside, so nothing of arms and shoulders within NEAR metres of the eyes is drawn. When the head turns, the whole chest and
 * the upper arms give way, so that one sees what is beside the seat, as somebody who leans over does. The lap and the forearms stay.
 */
import * as THREE from 'three';

/** The parts of a body: an arm (also for whatever does not say); the chest, to which up to 0.4 is added with twice the metres from its middle; and from the waist down, with the hands. */
export const enum Part { Arm = 0, Chest = 1, Lap = 2 }
/** Metres from the eyes for an arm, always and with the head turned; metres from the middle of the chest where a shoulder begins. They are not cut off, but thin out over SOFT. */
const NEAR = 0.43, ARM = 0.515, SHOULDER = 0.125, SOFT = 0.03;
/** Radians from straight ahead where the chest begins to give way, and where it is gone. */
const FROM = 0.4, TO = 0.85;
/** How far the head is turned, 0 to 1. */
const turned = { value: 0 };
const share = (yaw: number) => THREE.MathUtils.smoothstep(Math.abs(Math.atan2(Math.sin(yaw), Math.cos(yaw))), FROM, TO);
/** Every frame: how many radians the eyes are turned from the way the body faces. */
export function look(yaw: number): void { turned.value = share(yaw); }
/** How much is drawn of a place `far` metres from the eyes that belongs to `part`, 0 to 1. The shader below says the same. */
export function shows(part: number, far: number, yaw: number): number {
  if (part > 1.5) return 1;
  const t = share(yaw), chest = part > 0.5, near = !chest || part > 1 + SHOULDER * 2 ? THREE.MathUtils.smoothstep(far, NEAR + (ARM - NEAR) * t, NEAR + (ARM - NEAR) * t + SOFT) : 1;
  return chest ? near * (1 - t) : near;
}

/** Tells the hand and the cuff of an arm, which are light, from its sleeve: they are always drawn. */
export function handed(arm: THREE.BufferGeometry): THREE.BufferGeometry {
  const { color } = arm.attributes; return arm.setAttribute('part', new THREE.BufferAttribute(Float32Array.from({ length: color.count }, (_, i) => (color.getX(i) > 0.2 ? Part.Lap : Part.Arm)), 1));
}
/** Dresses the player in a material. The cloth has an inside too, darker, where it is open towards the eyes. */
export function veiled<M extends THREE.Material>(m: M): M {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m), n = (v: number) => v.toFixed(3);
  m.side = THREE.DoubleSide;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r); s.uniforms.uTurned = turned;
    s.vertexShader = `attribute float part;\nvarying float vPart;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vPart = part;')}`;
    s.fragmentShader = `uniform float uTurned;\nvarying float vPart;\n${s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  if (vPart < 1.5) {
    float gone = mix(${n(NEAR)}, ${n(ARM)}, uTurned), there = vPart < 0.5 || vPart > ${n(1 + SHOULDER * 2)} ? smoothstep(gone, gone + ${n(SOFT)}, length(vViewPosition)) : 1.;
    if (vPart > 0.5) there *= 1. - uTurned;
    if (there <= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;
  }
  if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.009, 0.012, 0.019);`)}`;
  };
  m.customProgramCacheKey = () => `${key()} veiled`;
  return m;
}
