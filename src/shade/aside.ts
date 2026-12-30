/**
 * Leaves that stand between an outside camera and the tram it follows, or right in front of the camera, are thinned out in the picture, so that no crown hides
 * the tram or fills all of the view. It is done in the shader of the leaves (foliage in world/materials.ts): one test for each pixel of them, only while such a
 * camera is on, and nothing is reckoned for each tree. Trunks go with them, as they would be left as stumps; shadows stay.
 */
import * as THREE from 'three';

/** How much of it is on, 0 to 1, and the two ends of what is to be seen, as the camera has them. */
export const aside = { uAside: { value: 0 }, uAsideA: { value: new THREE.Vector3() }, uAsideB: { value: new THREE.Vector3() } };
/** Metres round the middle of the tram that are kept free, and until where that eases off; and how near the camera leaves always go, and until where. */
const FREE = [2.4, 5.5], CLOSE = [4, 9];

/** For this picture: `a` and `b` are the ends of what the camera follows, in the world. The camera has to stand where it will be. */
export function clearView(camera: THREE.Camera, a: Readonly<THREE.Vector3>, b: Readonly<THREE.Vector3>): void {
  camera.updateMatrixWorld(); aside.uAside.value = 1; aside.uAsideA.value.copy(a).applyMatrix4(camera.matrixWorldInverse); aside.uAsideB.value.copy(b).applyMatrix4(camera.matrixWorldInverse);
}
/** For all other cameras. */
export function noView(): void { aside.uAside.value = 0; }

const F = (n: number): string => n.toFixed(2);
export function stepsAside(s: { uniforms: Record<string, THREE.IUniform>; fragmentShader: string }): void {
  Object.assign(s.uniforms, aside);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uAside; uniform vec3 uAsideA; uniform vec3 uAsideB;').replace('#include <color_fragment>', `#include <color_fragment>
      if (uAside > 0.) {
        // How far past the tram's middle one looks here, and how far off that is.
        float off = length(vViewPosition); vec3 way = -vViewPosition / off, ab = uAsideB - uAsideA; float k = dot(way, ab), a = dot(way, uAsideA);
        vec3 at = uAsideA + ab * clamp((a * k - dot(ab, uAsideA)) / max(dot(ab, ab) - k * k, 1e-3), 0., 1.); float far = dot(way, at);
        float gone = max((1. - smoothstep(${F(FREE[0])}, ${F(FREE[1])}, distance(at, way * far))) * (1. - smoothstep(far - 4., far - 1.5, off)), 1. - smoothstep(${F(CLOSE[0])}, ${F(CLOSE[1])}, off));
        if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) < gone * uAside) discard;
      }`);
}
