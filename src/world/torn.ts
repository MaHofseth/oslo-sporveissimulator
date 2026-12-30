/** Holes in the leaves of trees and bushes, where a rocket has flown through: the shader of the leaves (foliage in materials.ts) leaves out what lies within them. Bark stays. */
import * as THREE from 'three';

/** So many there are at once. A new one takes the place of the oldest, which grows together again. */
export const MOST = 16;
const some = (): THREE.Vector4[] => Array.from({ length: MOST }, () => new THREE.Vector4());
/** From where, with how wide, and to where. Shared by the leaves of all trees. */
export const torn = { uTorn: { value: 0 }, uTornA: { value: some() }, uTornB: { value: some() } };
let next = 0;

export function tear(from: Readonly<THREE.Vector3>, to: Readonly<THREE.Vector3>, r: number): void {
  torn.uTornA.value[next].set(from.x, from.y, from.z, r); torn.uTornB.value[next].set(to.x, to.y, to.z, 0); next = (next + 1) % MOST; torn.uTorn.value = Math.min(MOST, torn.uTorn.value + 1);
}
/** All of them have grown together. */
export function regrow(): void { next = torn.uTorn.value = 0; }

const HEAD = `uniform float uTorn; uniform vec4 uTornA[${MOST}]; uniform vec4 uTornB[${MOST}]; varying vec4 vTorn; varying vec3 vTornAt;`;
/** Each tree finds the few holes that are in it, once for each corner, so that a pixel has no more than those to look at. Without any it costs nothing. */
export function pierceable(s: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }): void {
  Object.assign(s.uniforms, torn);
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <project_vertex>', `#include <project_vertex>
      vTorn = vec4(0.);
      if (uTorn > .5) {
        vec4 tornAt = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          tornAt = instanceMatrix * tornAt; vec2 stem = (modelMatrix * instanceMatrix[3]).xz; float broad = 3.2 * max(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz)); int found = 0;
          for (int i = 0; i < ${MOST}; i++) {
            if (float(i) >= uTorn || found > 3) break;
            vec2 a = uTornA[i].xz, ab = uTornB[i].xz - a; float along = clamp(dot(stem - a, ab) / max(dot(ab, ab), 1e-4), 0., 1.);
            if (distance(stem, a + ab * along) < broad + uTornA[i].w) { float n = float(i) + 1.; if (found == 0) vTorn.x = n; else if (found == 1) vTorn.y = n; else if (found == 2) vTorn.z = n; else vTorn.w = n; found++; }
          }
        #else
          vTorn = vec4(-1.); // many trees in one: every hole is looked at
        #endif
        vTornAt = (modelMatrix * tornAt).xyz;
      }`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}
    /** Below 0 within a hole, and metres to its edge outside. The edge is ragged, by twigs as long as a hand. */
    float tornBy(int i) {
      vec3 a = uTornA[i].xyz, ab = uTornB[i].xyz - a, p = vTornAt - a; float r = uTornA[i].w, d = length(p - ab * clamp(dot(p, ab) / max(dot(ab, ab), 1e-4), 0., 1.));
      return d - r * (.86 + .16 * sin(vTornAt.x * 9. + vTornAt.y * 7.) + .14 * sin(vTornAt.z * 11. - vTornAt.y * 13. + 2.) + .1 * sin(vTornAt.y * 23. + vTornAt.x * 17.));
    }`).replace('#include <color_fragment>', `#include <color_fragment>
      if (abs(vTorn.x) > .5 && diffuseColor.g >= diffuseColor.r) {
        float edge = 9.;
        if (vTorn.x < 0.) { for (int i = 0; i < ${MOST}; i++) { if (float(i) >= uTorn) break; edge = min(edge, tornBy(i)); } }
        else { edge = tornBy(int(vTorn.x + .5) - 1); if (vTorn.y > .5) edge = min(edge, tornBy(int(vTorn.y + .5) - 1)); if (vTorn.z > .5) edge = min(edge, tornBy(int(vTorn.z + .5) - 1)); if (vTorn.w > .5) edge = min(edge, tornBy(int(vTorn.w + .5) - 1)); }
        if (edge < 0.) discard;
        diffuseColor.rgb *= mix(.45, 1., smoothstep(0., .3, edge)); // singed
      }`);
}
