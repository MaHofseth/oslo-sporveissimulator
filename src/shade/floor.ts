import * as THREE from 'three';

/**
 * All the shade on the menu's floor, in one go: the sun's shadow, and the dark right under the vehicle where little light gets in. Each dot
 * is as dark as the darker of the two. As two layers they darkened each other where they met, and it looked like two shadows of one thing.
 */
export class FloorShade extends THREE.ShadowMaterial {
  /** Half the width and half the length of the dark underneath, how far out it fades, and how dark it is. */
  private readonly close = { value: new THREE.Vector4(1, 1, 0.3, 0) };

  constructor() {
    super({ transparent: true, depthWrite: false, fog: false });
    this.onBeforeCompile = (s) => {
      s.uniforms.close = this.close;
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 vFloor;\nvoid main() {\n vFloor = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec4 close; varying vec2 vFloor;\nvoid main() {').replace('opacity * ( 1.0 - getShadowMask() )', 'max( opacity * ( 1.0 - getShadowMask() ), under() )')
        .replace('uniform vec4 close; varying vec2 vFloor;', `uniform vec4 close; varying vec2 vFloor;
float under() {
  vec2 off = abs(vFloor) - close.xy + ROUND; // how far outside a box with round corners
  float k = 1. - smoothstep(0., close.z, length(max(off, 0.)) + min(max(off.x, off.y), 0.) - ROUND);
  return close.w * k * k;
}`).replaceAll('ROUND', ROUND.toFixed(2));
    };
  }

  /** Under a vehicle of this size. At night no shade is to be seen beside it, so it fades out before the sill. */
  fit(wide: number, long: number, night: boolean): void {
    const soft = night ? 0.3 : 0.42, inside = night ? 0.35 : 0.3; // by day it ends a hand's breadth outside the sill, or it would look like a second shadow
    this.close.value.set(wide / 2 - inside, long / 2 - inside, soft, 0.86);
  }
}
const ROUND = 0.7;
